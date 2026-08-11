import { Router } from "express";
import { authMiddleware, requireRole } from "../../middleware/auth";
import { listChallans, getChallan, createChallan, confirmChallan, cancelChallan } from "./challans.controller";

const router = Router();

router.use(authMiddleware);

router.get("/", listChallans);
router.get("/:id", getChallan);
router.post("/", requireRole("ADMIN", "SALES"), createChallan);
router.patch("/:id/confirm", requireRole("ADMIN", "SALES"), confirmChallan);
router.patch("/:id/cancel", requireRole("ADMIN", "SALES"), cancelChallan);

export default router;
