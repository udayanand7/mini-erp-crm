import { Request, Response } from "express";
import { z } from "zod";
import { MovementType } from "@prisma/client";
import { prisma } from "../../utils/prisma";
import { ApiError, asyncHandler } from "../../middleware/error";

const productSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  sku: z.string().min(1, "SKU is required"),
  category: z.string().optional(),
  unitPrice: z.number().nonnegative("Unit price must be zero or more"),
  currentStock: z.number().int().nonnegative().optional(),
  minStockAlert: z.number().int().nonnegative().optional(),
  location: z.string().optional(),
});

const stockAdjustSchema = z.object({
  quantity: z.number().int().positive("Quantity must be a positive number"),
  movementType: z.nativeEnum(MovementType),
  reason: z.string().min(1, "Reason is required"),
});

// GET /products?search=&lowStock=true&page=&pageSize=
export const listProducts = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(1, parseInt(String(req.query.page ?? "1"), 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(String(req.query.pageSize ?? "20"), 10) || 20));
  const search = String(req.query.search ?? "").trim();
  const lowStockOnly = req.query.lowStock === "true";

  const where = {
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { sku: { contains: search, mode: "insensitive" as const } },
            { category: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  let items = await prisma.product.findMany({
    where,
    orderBy: { name: "asc" },
  });

  if (lowStockOnly) {
    items = items.filter((p) => p.currentStock <= p.minStockAlert);
  }

  const total = items.length;
  const paged = items.slice((page - 1) * pageSize, page * pageSize);

  res.json({ items: paged, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
});

export const getProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await prisma.product.findUnique({
    where: { id: req.params.id },
    include: { stockMovements: { orderBy: { createdAt: "desc" }, take: 50 } },
  });
  if (!product) throw new ApiError(404, "Product not found");
  res.json(product);
});

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const data = productSchema.parse(req.body);

  const existingSku = await prisma.product.findUnique({ where: { sku: data.sku } });
  if (existingSku) throw new ApiError(409, "A product with this SKU already exists");

  const product = await prisma.product.create({
    data: {
      ...data,
      currentStock: data.currentStock ?? 0,
      minStockAlert: data.minStockAlert ?? 0,
    },
  });
  res.status(201).json(product);
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const data = productSchema.partial().parse(req.body);
  const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new ApiError(404, "Product not found");

  const product = await prisma.product.update({
    where: { id: req.params.id },
    data,
  });
  res.json(product);
});

// Manual stock adjustment (separate from challan-driven deductions).
// Every change is written to StockMovement so there's a full audit trail.
export const adjustStock = asyncHandler(async (req: Request, res: Response) => {
  const { quantity, movementType, reason } = stockAdjustSchema.parse(req.body);

  const product = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!product) throw new ApiError(404, "Product not found");

  const delta = movementType === "IN" ? quantity : -quantity;
  const newStock = product.currentStock + delta;

  if (newStock < 0) {
    throw new ApiError(409, `Insufficient stock. Current stock is ${product.currentStock}, cannot remove ${quantity}.`);
  }

  const [updatedProduct] = await prisma.$transaction([
    prisma.product.update({ where: { id: product.id }, data: { currentStock: newStock } }),
    prisma.stockMovement.create({
      data: {
        productId: product.id,
        quantity,
        movementType,
        reason,
        createdBy: req.user!.userId,
      },
    }),
  ]);

  res.json(updatedProduct);
});
