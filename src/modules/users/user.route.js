import express from "express";
import { getUsers, createUser, updateUser } from "./user.controller.js";
import { verifyAuth, verifyRole } from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/", verifyAuth, verifyRole("admin"), getUsers);
router.post("/", createUser);
router.patch("/:id", updateUser);

export default router;
