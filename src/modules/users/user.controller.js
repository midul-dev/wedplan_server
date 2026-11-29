import {
  getAllUsersFromDB,
  createUserInDB,
  updateUserInDB,
} from "./user.service.js";

export const getUsers = async (req, res) => {
  try {
    const { role, search } = req.query;
    const users = await getAllUsersFromDB({ role, search });
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createUser = async (req, res) => {
  try {
    const result = await createUserInDB(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, isBlocked, name, image, avatarUrl, businessName } = req.body;

    const isAdmin = req.user?.role === "admin";
    const isSelf = req.user?.id === id;

    if (!isAdmin && !isSelf) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You can only update your own profile",
      });
    }

    const updateData = {};

    if (isAdmin) {
      if (role !== undefined) updateData.role = role;
      if (isBlocked !== undefined) updateData.isBlocked = Boolean(isBlocked);
    } else if (role !== undefined || isBlocked !== undefined) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only admins can change role or block status",
      });
    }

    if (name !== undefined) updateData.name = name;
    if (image !== undefined) updateData.image = image;
    if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;
    if (businessName !== undefined) updateData.businessName = businessName;

    if (Object.keys(updateData).length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "No valid fields to update" });
    }

    const result = await updateUserInDB(id, updateData);

    if (result.matchedCount === 0) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update user",
    });
  }
};
