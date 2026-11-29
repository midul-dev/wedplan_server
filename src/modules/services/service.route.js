import { Router } from "express";
import { createService, deleteService, detailService, getServices, toggleUpdateStatus, updatedService, updateServiceStatus } from "./service.controller.js";
import { verifyAuth, verifyRole } from "../../middlewares/auth.middleware.js";


const router = Router()

router.get("/", getServices)
router.post("/", verifyAuth, verifyRole("vendor"), createService)
router.patch("/:id", verifyAuth, verifyRole("vendor", "admin"), toggleUpdateStatus)
router.patch("/:id/status", verifyAuth, verifyRole("admin", "vendor"), updateServiceStatus)
router.put("/:id", verifyAuth, verifyRole("admin", "vendor"), updatedService)
router.delete("/:id", verifyAuth, verifyRole("admin", "vendor"), deleteService)
router.get("/:id", verifyAuth, verifyRole("admin", "vendor", "customer"), detailService)

export const serviceRoutes = router;
