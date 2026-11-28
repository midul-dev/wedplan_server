import { Router } from "express";
import { createService, deleteService, detailService, getServices, toggleUpdateStatus, updatedService, updateServiceStatus } from "./service.controller.js";


const router = Router()

router.get("/", getServices)
router.post("/", createService)
router.patch("/:id", toggleUpdateStatus)
router.patch("/:id/status", updateServiceStatus)
router.put("/:id", updatedService)
router.delete("/:id", deleteService)
router.get("/:id", detailService)

export const serviceRoutes = router;
