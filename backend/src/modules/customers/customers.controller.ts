import { Request, Response } from "express";
import { z } from "zod";
import { CustomerStatus, CustomerType } from "@prisma/client";
import { prisma } from "../../utils/prisma";
import { ApiError, asyncHandler } from "../../middleware/error";

const customerSchema = z.object({
  name: z.string().min(1, "Customer name is required"),
  mobile: z.string().min(6, "A valid mobile number is required"),
  email: z.string().email().optional().or(z.literal("")).optional(),
  businessName: z.string().optional(),
  gstNumber: z.string().optional(),
  type: z.nativeEnum(CustomerType).optional(),
  address: z.string().optional(),
  status: z.nativeEnum(CustomerStatus).optional(),
  followUpDate: z.string().datetime().optional().nullable(),
});

const noteSchema = z.object({
  note: z.string().min(1, "Note text is required"),
});

// GET /customers?search=&status=&page=&pageSize=
export const listCustomers = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(1, parseInt(String(req.query.page ?? "1"), 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(String(req.query.pageSize ?? "20"), 10) || 20));
  const search = String(req.query.search ?? "").trim();
  const status = req.query.status as CustomerStatus | undefined;

  const where = {
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { mobile: { contains: search } },
            { businessName: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.customer.count({ where }),
  ]);

  res.json({ items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
});

export const getCustomer = asyncHandler(async (req: Request, res: Response) => {
  const customer = await prisma.customer.findUnique({
    where: { id: req.params.id },
    include: { notes: { orderBy: { createdAt: "desc" }, include: { author: { select: { name: true } } } } },
  });
  if (!customer) throw new ApiError(404, "Customer not found");
  res.json(customer);
});

export const createCustomer = asyncHandler(async (req: Request, res: Response) => {
  const data = customerSchema.parse(req.body);
  const customer = await prisma.customer.create({
    data: {
      ...data,
      email: data.email || undefined,
      followUpDate: data.followUpDate ? new Date(data.followUpDate) : undefined,
    },
  });
  res.status(201).json(customer);
});

export const updateCustomer = asyncHandler(async (req: Request, res: Response) => {
  const data = customerSchema.partial().parse(req.body);
  const existing = await prisma.customer.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new ApiError(404, "Customer not found");

  const customer = await prisma.customer.update({
    where: { id: req.params.id },
    data: {
      ...data,
      email: data.email || undefined,
      followUpDate: data.followUpDate ? new Date(data.followUpDate) : undefined,
    },
  });
  res.json(customer);
});

export const addCustomerNote = asyncHandler(async (req: Request, res: Response) => {
  const { note } = noteSchema.parse(req.body);
  const customer = await prisma.customer.findUnique({ where: { id: req.params.id } });
  if (!customer) throw new ApiError(404, "Customer not found");

  const created = await prisma.customerNote.create({
    data: {
      customerId: req.params.id,
      note,
      createdBy: req.user!.userId,
    },
  });
  res.status(201).json(created);
});
