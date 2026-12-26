import type { RequestHandler } from "express";
import mongoose, { Types } from "mongoose";

import Department from "../models/department.model.js";
import Doctor from "../models/doctor.model.js";

const getRouteParam = (
  value: string | string[] | undefined
): string | undefined => {
  return Array.isArray(value) ? value[0] : value;
};

const slugify = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const sendError = (
  res: Parameters<RequestHandler>[1],
  status: number,
  message: string
): void => {
  res.status(status).json({
    success: false,
    message,
  });
};

const isDuplicateError = (error: unknown): boolean => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
};

// GET /api/v1/admin/departments
export const getAdminDepartments: RequestHandler = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";

    const status =
      typeof req.query.status === "string" ? req.query.status : "all";

    const filter: Record<string, unknown> = {};

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const regex = new RegExp(escaped, "i");

      filter.$or = [{ name: regex }, { slug: regex }, { description: regex }];
    }

    if (status === "active") {
      filter.isActive = true;
    } else if (status === "inactive") {
      filter.isActive = false;
    }

    const [departments, total] = await Promise.all([
      Department.find(filter)
        .sort({ sortOrder: 1, name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Department.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: departments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("getAdminDepartments error:", error);
    sendError(res, 500, "Unable to load departments.");
  }
};

// POST /api/v1/admin/departments
export const createAdminDepartment: RequestHandler = async (req, res) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";

    const description =
      typeof req.body?.description === "string"
        ? req.body.description.trim()
        : "";

    const icon = typeof req.body?.icon === "string" ? req.body.icon.trim() : "";

    const image =
      typeof req.body?.image === "string" ? req.body.image.trim() : "";

    const sortOrder = Number(req.body?.sortOrder ?? 0);

    if (!name || name.length > 100) {
      sendError(
        res,
        400,
        "Department name is required and must be within 100 characters."
      );
      return;
    }

    if (!description || description.length > 500) {
      sendError(
        res,
        400,
        "Description is required and must be within 500 characters."
      );
      return;
    }

    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      sendError(res, 400, "Sort order must be a non-negative integer.");
      return;
    }

    if (icon.length > 100 || image.length > 2048) {
      sendError(res, 400, "Icon or image value is too long.");
      return;
    }

    const slug = slugify(name);

    if (!slug) {
      sendError(
        res,
        400,
        "A valid slug could not be generated from this name."
      );
      return;
    }

    const existing = await Department.findOne({
      $or: [
        {
          name: {
            $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
            $options: "i",
          },
        },
        { slug },
      ],
    }).lean();

    if (existing) {
      sendError(
        res,
        409,
        "A department with this name or slug already exists."
      );
      return;
    }

    const department = await Department.create({
      name,
      slug,
      description,
      ...(icon ? { icon } : {}),
      ...(image ? { image } : {}),
      isActive: true,
      sortOrder,
    });

    res.status(201).json({
      success: true,
      message: "Department created successfully.",
      data: department,
    });
  } catch (error) {
    console.error("createAdminDepartment error:", error);

    if (isDuplicateError(error)) {
      sendError(
        res,
        409,
        "A department with this name or slug already exists."
      );
      return;
    }

    sendError(res, 500, "Unable to create department.");
  }
};

// PATCH /api/v1/admin/departments/:departmentId
export const updateAdminDepartment: RequestHandler = async (req, res) => {
  try {
    const departmentId = getRouteParam(req.params.departmentId);

    if (!departmentId || !Types.ObjectId.isValid(departmentId)) {
      sendError(res, 400, "Invalid department ID.");
      return;
    }

    const department = await Department.findById(departmentId);

    if (!department) {
      sendError(res, 404, "Department not found.");
      return;
    }

    const updates: Record<string, unknown> = {};

    if (req.body?.name !== undefined) {
      if (
        typeof req.body.name !== "string" ||
        !req.body.name.trim() ||
        req.body.name.trim().length > 100
      ) {
        sendError(res, 400, "Invalid department name.");
        return;
      }

      const name = req.body.name.trim();
      const slug = slugify(name);

      if (!slug) {
        sendError(res, 400, "Invalid department name.");
        return;
      }

      updates.name = name;
      updates.slug = slug;
    }

    if (req.body?.description !== undefined) {
      if (
        typeof req.body.description !== "string" ||
        !req.body.description.trim() ||
        req.body.description.trim().length > 500
      ) {
        sendError(res, 400, "Invalid department description.");
        return;
      }

      updates.description = req.body.description.trim();
    }

    if (req.body?.icon !== undefined) {
      if (typeof req.body.icon !== "string" || req.body.icon.length > 100) {
        sendError(res, 400, "Invalid department icon.");
        return;
      }

      updates.icon = req.body.icon.trim();
    }

    if (req.body?.image !== undefined) {
      if (typeof req.body.image !== "string" || req.body.image.length > 2048) {
        sendError(res, 400, "Invalid department image URL.");
        return;
      }

      updates.image = req.body.image.trim();
    }

    if (req.body?.sortOrder !== undefined) {
      const sortOrder = Number(req.body.sortOrder);

      if (!Number.isInteger(sortOrder) || sortOrder < 0) {
        sendError(res, 400, "Sort order must be a non-negative integer.");
        return;
      }

      updates.sortOrder = sortOrder;
    }

    if (req.body?.isActive !== undefined) {
      if (typeof req.body.isActive !== "boolean") {
        sendError(res, 400, "Invalid department status.");
        return;
      }

      updates.isActive = req.body.isActive;
    }

    if (updates.name || updates.slug) {
      const duplicate = await Department.findOne({
        _id: { $ne: department._id },
        $or: [
          {
            name: {
              $regex: `^${String(updates.name ?? department.name).replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
              )}$`,
              $options: "i",
            },
          },
          { slug: updates.slug ?? department.slug },
        ],
      }).lean();

      if (duplicate) {
        sendError(
          res,
          409,
          "Another department already uses this name or slug."
        );
        return;
      }
    }

    department.set(updates);
    await department.save();

    res.status(200).json({
      success: true,
      message: "Department updated successfully.",
      data: department,
    });
  } catch (error) {
    console.error("updateAdminDepartment error:", error);

    if (isDuplicateError(error)) {
      sendError(res, 409, "Another department already uses this name or slug.");
      return;
    }

    sendError(res, 500, "Unable to update department.");
  }
};

// DELETE /api/v1/admin/departments/:departmentId
export const deleteAdminDepartment: RequestHandler = async (req, res) => {
  try {
    const departmentId = getRouteParam(req.params.departmentId);

    if (!departmentId || !Types.ObjectId.isValid(departmentId)) {
      sendError(res, 400, "Invalid department ID.");
      return;
    }

    const department = await Department.findById(departmentId);

    if (!department) {
      sendError(res, 404, "Department not found.");
      return;
    }

    const linkedDoctors = await Doctor.countDocuments({
      departmentIds: department._id,
    });

    if (linkedDoctors > 0) {
      sendError(
        res,
        409,
        `This department is assigned to ${linkedDoctors} doctor profile(s). Deactivate it instead of deleting it.`
      );
      return;
    }

    await Department.deleteOne({
      _id: department._id,
    });

    res.status(200).json({
      success: true,
      message: "Department deleted successfully.",
      data: {
        id: department._id,
      },
    });
  } catch (error) {
    console.error("deleteAdminDepartment error:", error);
    sendError(res, 500, "Unable to delete department.");
  }
};
