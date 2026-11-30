import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";
import {
  createServiceInDB,
  deleteServiceFormDB,
  detailServiceFromDB,
  getAllServicesFromDB,
  toggleUpdateServiceinDB,
  updateServiceInDB,
  updateServiceStatusInDB,
} from "./service.service.js";

export const getServices = async (req, res) => {
  try {
    const {
      vendorId,
      isActive,
      status,
      limit,
      search,
      category,
      location,
      sortBy,
    } = req.query;
    const parsedLimit =
      limit !== undefined && Number(limit) > 0 ? Number(limit) : undefined;
    const services = await getAllServicesFromDB({
      vendorId,
      isActive,
      status,
      limit: parsedLimit,
      search,
      category,
      location,
      sortBy,
    });
    res.status(200).json({ success: true, data: services });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createService = async (req, res, next) => {
  try {
    const { title, category, price, location, description } = req.body;
    if (
      !title?.trim() ||
      !category?.trim() ||
      !location?.trim() ||
      !description?.trim() ||
      price === undefined ||
      Number.isNaN(Number(price)) ||
      Number(price) < 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Title, category, valid price, location, and description are required",
      });
    }

    const db = getDB();
    const userFilter = ObjectId.isValid(req.user.id)
      ? { $or: [{ _id: new ObjectId(req.user.id) }, { _id: req.user.id }] }
      : { _id: req.user.id };
    const vendorDoc = await db.collection("user").findOne(userFilter);
    const vendorTier = vendorDoc?.vendorTier === "premium" ? "premium" : "free";

    if (vendorTier === "free") {
      const existingCount = await db.collection("services").countDocuments({
        vendorId: req.user.id,
        isActive: { $ne: false },
        status: { $ne: "rejected" },
      });

      if (existingCount >= 3) {
        return res.status(403).json({
          success: false,
          code: "FREE_LIMIT_REACHED",
          message:
            "Free plan vendors can publish up to 3 services. Upgrade to Premium for unlimited listings.",
        });
      }
    }

    const payload = {
      ...req.body,
      price: Number(price),
      vendorId: req.user.id,
      vendorEmail: req.body.vendorEmail || req.user.email,
    };
    const result = await createServiceInDB(payload);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const detailService = async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid service ID" });
    }
    const service = await detailServiceFromDB(id);
    if (!service) {
      return res
        .status(404)
        .json({ success: false, message: "Service not found" });
    }

    res.status(200).json({
      success: true,
      data: service,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch service details",
    });
  }
};

export const updatedService = async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid service ID" });
    }

    const existing = await detailServiceFromDB(id);
    if (!existing) {
      return res
        .status(404)
        .json({ success: false, message: "Service not found" });
    }

    if (req.user?.role !== "admin" && existing.vendorId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You can only edit your own services",
      });
    }

    const allowedFields = {};
    const editableKeys = [
      "title",
      "category",
      "price",
      "priceUnit",
      "location",
      "capacity",
      "description",
      "image",
      "featuredImage",
      "images",
    ];
    for (const key of editableKeys) {
      if (req.body[key] !== undefined) {
        allowedFields[key] = req.body[key];
      }
    }

    const result = await updateServiceInDB(id, allowedFields);

    res.status(200).json({
      success: true,
      message: "Service updated",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update service",
    });
  }
};

export const toggleUpdateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;
    if (!ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid service ID" });
    }

    const existing = await detailServiceFromDB(id);
    if (!existing) {
      return res
        .status(404)
        .json({ success: false, message: "Service not found" });
    }

    if (req.user?.role !== "admin" && existing.vendorId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You can only update your own services",
      });
    }

    const result = await toggleUpdateServiceinDB(id, Boolean(isActive));

    res.status(200).json({
      success: true,
      message: "Service availability updated",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update service",
    });
  }
};

export const updateServiceStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid service ID" });
    }

    if (!status || !["approved", "pending", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved, pending, or rejected",
      });
    }

    const result = await updateServiceStatusInDB(id, status);

    if (result.matchedCount === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Service not found" });
    }

    res.status(200).json({
      success: true,
      message: "Service status updated",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update service status",
    });
  }
};

export const deleteService = async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid service ID" });
    }

    const existing = await detailServiceFromDB(id);
    if (!existing) {
      return res
        .status(404)
        .json({ success: false, message: "Service not found" });
    }

    if (req.user?.role !== "admin" && existing.vendorId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You can only delete your own services",
      });
    }

    const result = await deleteServiceFormDB(id);

    res.status(200).json({
      success: true,
      message: "Service deleted",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to delete service",
    });
  }
};
