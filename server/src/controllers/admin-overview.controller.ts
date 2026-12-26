import type { RequestHandler } from "express";

import { getAdminOverview } from "../services/admin-overview.service.js";

export const getAdminOverviewController: RequestHandler = async (_req, res) => {
  try {
    const data = await getAdminOverview();

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Admin overview error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve admin dashboard overview.",
    });
  }
};
