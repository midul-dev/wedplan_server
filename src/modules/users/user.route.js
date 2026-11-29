import express from "express";
import { getUsers, createUser, updateUser } from "./user.controller.js";
import { verifyAuth, verifyRole } from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/", verifyAuth, verifyRole("admin"), getUsers);
router.post("/", verifyAuth, verifyRole("admin"), createUser);
router.patch("/:id", verifyAuth, updateUser);

export default router;
