import { Router } from "express";
import { authMiddleware } from "../../middleware/auth";
import {
  listCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  addCustomerNote,
} from "./customers.controller";

const router = Router();

router.use(authMiddleware);

router.get("/", listCustomers);
router.get("/:id", getCustomer);
router.post("/", createCustomer);
router.put("/:id", updateCustomer);
router.post("/:id/notes", addCustomerNote);

export default router;
