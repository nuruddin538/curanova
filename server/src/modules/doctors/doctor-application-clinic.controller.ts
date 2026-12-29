import type { RequestHandler } from "express";
import Clinic from "../../models/clinic.model.js";

/** Public list of active, verified clinics for operator applications. */
export const getApplicationClinics: RequestHandler = async (
  _req,
  res,
  next
) => {
  try {
    const search =
      typeof _req.query.search === "string" ? _req.query.search.trim() : "";
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const clinics = await Clinic.find({
      isActive: true,
      verificationStatus: "approved",
      ...(search ? { name: new RegExp(escapedSearch, "i") } : {}),
    })
      .select("name slug address contact")
      .sort({ name: 1 })
      .limit(100)
      .lean()
      .exec();
    res.status(200).json({
      success: true,
      message: "Available clinics retrieved successfully.",
      data: clinics.map((clinic) => ({
        id: String(clinic._id),
        name: clinic.name,
        address: [
          clinic.address.street,
          clinic.address.area,
          clinic.address.city,
          clinic.address.district,
          clinic.address.country,
        ]
          .filter(Boolean)
          .join(", "),
        phone: clinic.contact.phone,
      })),
    });
  } catch (error) {
    next(error);
  }
};
