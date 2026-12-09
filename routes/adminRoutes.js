import { Router } from "express";
import { listUsers } from "../controllers/adminController.js";
import { adminOnly } from "../middleware/auth.js";
const router = Router();
router.get("/users", adminOnly, listUsers);
export default router;
