import { Request, Response } from "express";
import { z } from "zod";
import { ChallanStatus } from "@prisma/client";
import { prisma } from "../../utils/prisma";
import { ApiError, asyncHandler } from "../../middleware/error";

const lineItemSchema = z.object({
  productId: z.string().uuid("A valid product is required"),
  quantity: z.number().int().positive("Quantity must be a positive number"),
});

const createChallanSchema = z.object({
  customerId: z.string().uuid("A valid customer is required"),
  items: z.array(lineItemSchema).min(1, "At least one product line is required"),
});

// Generates a sequential, human-readable challan number, e.g. CH-2026-0001.
// Uses the count of challans created so far this year as the sequence.
async function generateChallanNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const countThisYear = await prisma.challan.count({
    where: { createdAt: { gte: new Date(`${year}-01-01T00:00:00.000Z`) } },
  });
  const sequence = String(countThisYear + 1).padStart(4, "0");
  return `CH-${year}-${sequence}`;
}

// GET /challans?status=&customerId=&page=&pageSize=
export const listChallans = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(1, parseInt(String(req.query.page ?? "1"), 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(String(req.query.pageSize ?? "20"), 10) || 20));
  const status = req.query.status as ChallanStatus | undefined;
  const customerId = req.query.customerId as string | undefined;

  const where = {
    ...(status ? { status } : {}),
    ...(customerId ? { customerId } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.challan.findMany({
      where,
      include: { customer: { select: { name: true, mobile: true } }, items: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.challan.count({ where }),
  ]);

  res.json({ items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
});

export const getChallan = asyncHandler(async (req: Request, res: Response) => {
  const challan = await prisma.challan.findUnique({
    where: { id: req.params.id },
    include: { customer: true, items: true, author: { select: { name: true } } },
  });
  if (!challan) throw new ApiError(404, "Challan not found");
  res.json(challan);
});

// Creates a challan in Draft status. Product name/SKU/price are snapshotted
// onto each line item at creation time, so the challan stays historically
// accurate even if the underlying product is edited or repriced later.
export const createChallan = asyncHandler(async (req: Request, res: Response) => {
  const { customerId, items } = createChallanSchema.parse(req.body);

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new ApiError(404, "Customer not found");

  const productIds = items.map((i) => i.productId);
  const products = await prisma.product.findMany({ where: { id: { in: productIds } } });

  if (products.length !== new Set(productIds).size) {
    throw new ApiError(404, "One or more selected products could not be found");
  }

  const productMap = new Map(products.map((p) => [p.id, p]));
  const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);
  const challanNumber = await generateChallanNumber();

  const challan = await prisma.challan.create({
    data: {
      challanNumber,
      customerId,
      status: ChallanStatus.DRAFT,
      totalQuantity,
      createdBy: req.user!.userId,
      items: {
        create: items.map((i) => {
          const product = productMap.get(i.productId)!;
          return {
            productId: product.id,
            productNameSnapshot: product.name,
            skuSnapshot: product.sku,
            priceSnapshot: product.unitPrice,
            quantity: i.quantity,
          };
        }),
      },
    },
    include: { items: true, customer: true },
  });

  res.status(201).json(challan);
});

// Confirms a Draft challan: deducts stock for every line item inside a
// single DB transaction. If ANY item has insufficient stock, the entire
// transaction is rolled back and a 409 is returned naming the product —
// no partial deductions ever happen.
export const confirmChallan = asyncHandler(async (req: Request, res: Response) => {
  const challan = await prisma.challan.findUnique({
    where: { id: req.params.id },
    include: { items: { include: { product: true } } },
  });
  if (!challan) throw new ApiError(404, "Challan not found");
  if (challan.status !== ChallanStatus.DRAFT) {
    throw new ApiError(409, `Only Draft challans can be confirmed. This challan is ${challan.status}.`);
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      for (const item of challan.items) {
        // Re-fetch inside the transaction to guard against concurrent changes.
        const product = await tx.product.findUniqueOrThrow({ where: { id: item.productId } });

        if (product.currentStock < item.quantity) {
          // Throwing inside $transaction rolls back every write made so far.
          throw new ApiError(
            409,
            `Insufficient stock for "${product.name}" (SKU ${product.sku}). Available: ${product.currentStock}, requested: ${item.quantity}.`
          );
        }

        await tx.product.update({
          where: { id: product.id },
          data: { currentStock: { decrement: item.quantity } },
        });

        await tx.stockMovement.create({
          data: {
            productId: product.id,
            quantity: item.quantity,
            movementType: "OUT",
            reason: `Sales Challan ${challan.challanNumber}`,
            createdBy: req.user!.userId,
          },
        });
      }

      return tx.challan.update({
        where: { id: challan.id },
        data: { status: ChallanStatus.CONFIRMED },
        include: { items: true, customer: true },
      });
    });

    res.json(updated);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw err;
  }
});

export const cancelChallan = asyncHandler(async (req: Request, res: Response) => {
  const challan = await prisma.challan.findUnique({ where: { id: req.params.id } });
  if (!challan) throw new ApiError(404, "Challan not found");
  if (challan.status === ChallanStatus.CONFIRMED) {
    throw new ApiError(409, "Confirmed challans cannot be cancelled directly. Reverse stock manually first.");
  }

  const updated = await prisma.challan.update({
    where: { id: req.params.id },
    data: { status: ChallanStatus.CANCELLED },
  });
  res.json(updated);
});
