import type { RequestHandler } from "express";

import Department from "../../models/department.model.js";

export const getPublicDepartments: RequestHandler = async (_req, res, next) => {
  try {
    const departments = await Department.find({ isActive: true })
      .select("name slug description icon image sortOrder")
      .sort({ sortOrder: 1, name: 1 })
      .lean()
      .exec();

    res.status(200).json({
      success: true,
      message: "Departments retrieved successfully.",
      data: departments.map((department) => ({
        id: department._id.toString(),
        name: department.name,
        slug: department.slug,
        description: department.description,
        icon: department.icon ?? null,
        image: department.image ?? null,
      })),
    });
  } catch (error) {
    next(error);
  }
};
