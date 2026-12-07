import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware";
import { search } from "../controllers/searchController";

const router = Router();

router.get("/", authMiddleware, search);

export default router;