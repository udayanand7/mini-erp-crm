import { PrismaClient, Role, CustomerType, CustomerStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const password = "Password123!";
  const passwordHash = await bcrypt.hash(password, 10);

  const usersData = [
    { name: "Admin User", email: "admin@example.com", role: Role.ADMIN },
    { name: "Sales User", email: "sales@example.com", role: Role.SALES },
    { name: "Warehouse User", email: "warehouse@example.com", role: Role.WAREHOUSE },
    { name: "Accounts User", email: "accounts@example.com", role: Role.ACCOUNTS },
  ];

  for (const u of usersData) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, passwordHash },
    });
  }

  const admin = await prisma.user.findUniqueOrThrow({ where: { email: "admin@example.com" } });

  // Sample customer
  const customer = await prisma.customer.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      name: "Ramesh Traders",
      mobile: "9876543210",
      email: "ramesh@traders.com",
      businessName: "Ramesh Traders Pvt Ltd",
      type: CustomerType.WHOLESALE,
      status: CustomerStatus.ACTIVE,
      address: "MG Road, Ahmedabad",
    },
  });

  // Sample products
  const products = [
    { name: "Steel Rod 10mm", sku: "SKU-1001", category: "Hardware", unitPrice: 450.0, currentStock: 100, minStockAlert: 20, location: "Warehouse A" },
    { name: "Cement Bag 50kg", sku: "SKU-1002", category: "Construction", unitPrice: 380.0, currentStock: 50, minStockAlert: 10, location: "Warehouse A" },
    { name: "PVC Pipe 2inch", sku: "SKU-1003", category: "Plumbing", unitPrice: 120.0, currentStock: 200, minStockAlert: 30, location: "Warehouse B" },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: p,
    });
  }

  console.log("Seed complete.");
  console.log("Login credentials (same password for all):", password);
  usersData.forEach((u) => console.log(`  ${u.role}: ${u.email}`));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
