import { Router } from "express";
import { authMiddleware, requireRole } from "../../middleware/auth";
import { listProducts, getProduct, createProduct, updateProduct, adjustStock } from "./products.controller";

const router = Router();

router.use(authMiddleware);

router.get("/", listProducts);
router.get("/:id", getProduct);
router.post("/", requireRole("ADMIN", "WAREHOUSE"), createProduct);
router.put("/:id", requireRole("ADMIN", "WAREHOUSE"), updateProduct);
router.post("/:id/stock-movements", requireRole("ADMIN", "WAREHOUSE"), adjustStock);

export default router;
