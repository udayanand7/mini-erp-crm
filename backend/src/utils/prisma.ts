import { PrismaClient } from "@prisma/client";

// Reuse a single PrismaClient instance across the app to avoid exhausting
// the database connection pool during development hot-reloads.
export const prisma = new PrismaClient();
