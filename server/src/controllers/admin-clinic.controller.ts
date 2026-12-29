import type { RequestHandler } from "express";
import { Types } from "mongoose";

import Clinic from "../models/clinic.model.js";

const getRouteParam = (
  value: string | string[] | undefined
): string | undefined => {
  return Array.isArray(value) ? value[0] : value;
};

const sendError = (
  res: Parameters<RequestHandler>[1],
  status: number,
  message: string
) => {
  res.status(status).json({
    success: false,
    message,
  });
};

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);

const isDuplicateError = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === 11000;

const text = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

// GET /api/v1/admin/clinics
export const getAdminClinics: RequestHandler = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const search = text(req.query.search);
    const status = text(req.query.status) || "all";
    const verification = text(req.query.verification) || "all";

    const filter: Record<string, unknown> = {};

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");

      filter.$or = [
        { name: regex },
        { slug: regex },
        { "address.city": regex },
        { "address.district": regex },
      ];
    }

    if (status === "active") {
      filter.isActive = true;
    }

    if (status === "inactive") {
      filter.isActive = false;
    }

    if (["pending", "approved", "rejected"].includes(verification)) {
      filter.verificationStatus = verification;
    }

    const [clinics, total] = await Promise.all([
      Clinic.find(filter)
        .populate("operatorIds", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),

      Clinic.countDocuments(filter).exec(),
    ]);

    res.status(200).json({
      success: true,
      data: clinics,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("getAdminClinics error:", error);
    sendError(res, 500, "Unable to load clinics.");
  }
};

// POST /api/v1/admin/clinics
// Clinics added directly by Admin are approved.
export const createAdminClinic: RequestHandler = async (req, res) => {
  try {
    const name = text(req.body?.name);
    const description = text(req.body?.description);

    const street = text(req.body?.address?.street);
    const area = text(req.body?.address?.area);
    const city = text(req.body?.address?.city);
    const district = text(req.body?.address?.district);
    const postalCode = text(req.body?.address?.postalCode);
    const country = text(req.body?.address?.country) || "Bangladesh";

    const phone = text(req.body?.contact?.phone);
    const email = text(req.body?.contact?.email);
    const website = text(req.body?.contact?.website);

    if (
      !name ||
      name.length > 150 ||
      !description ||
      description.length > 1000 ||
      !street ||
      !city ||
      !district ||
      !phone
    ) {
      sendError(
        res,
        400,
        "Clinic name, description, street, city, district and contact phone are required."
      );
      return;
    }

    if (
      phone.length > 20 ||
      email.length > 254 ||
      website.length > 2048 ||
      country.length > 100
    ) {
      sendError(
        res,
        400,
        "One or more clinic contact or address fields exceed the allowed length."
      );
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      sendError(res, 400, "Enter a valid clinic email address.");
      return;
    }

    if (website && !/^https?:\/\//i.test(website)) {
      sendError(
        res,
        400,
        "Clinic website must start with http:// or https://."
      );
      return;
    }

    const baseSlug = slugify(name);

    if (!baseSlug) {
      sendError(res, 400, "A valid clinic slug could not be generated.");
      return;
    }

    const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const existing = await Clinic.findOne({
      name: {
        $regex: `^${escapedName}$`,
        $options: "i",
      },
    })
      .lean()
      .exec();

    if (existing) {
      sendError(res, 409, "A clinic with this name already exists.");
      return;
    }

    let slug = baseSlug;
    let suffix = 2;

    while (await Clinic.exists({ slug })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const clinic = await Clinic.create({
      name,
      slug,
      description,

      address: {
        street,
        ...(area ? { area } : {}),
        city,
        district,
        ...(postalCode ? { postalCode } : {}),
        country,
      },

      contact: {
        phone,
        ...(email ? { email } : {}),
        ...(website ? { website } : {}),
      },

      facilities: Array.isArray(req.body?.facilities)
        ? req.body.facilities.map(text).filter(Boolean).slice(0, 30)
        : [],

      openingHours: [],
      operatorIds: [],

      verificationStatus: "approved",
      reviewedAt: new Date(),
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: "Clinic added and approved successfully.",
      data: clinic,
    });
  } catch (error) {
    console.error("createAdminClinic error:", error);

    if (isDuplicateError(error)) {
      sendError(res, 409, "A clinic with this name or slug already exists.");
      return;
    }

    sendError(res, 500, "Unable to create clinic.");
  }
};

// PATCH /api/v1/admin/clinics/:clinicId
export const updateAdminClinic: RequestHandler = async (req, res) => {
  try {
    const clinicId = getRouteParam(req.params.clinicId);

    if (!clinicId || !Types.ObjectId.isValid(clinicId)) {
      sendError(res, 400, "Invalid clinic ID.");
      return;
    }

    const clinic = await Clinic.findById(clinicId).exec();

    if (!clinic) {
      sendError(res, 404, "Clinic not found.");
      return;
    }

    const body = req.body ?? {};
    const updates: Record<string, unknown> = {};

    if (body.name !== undefined) {
      const name = text(body.name);

      if (!name || name.length > 150) {
        sendError(
          res,
          400,
          "Clinic name is required and must be within 150 characters."
        );
        return;
      }

      const slug = slugify(name);
      const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const duplicate = await Clinic.findOne({
        _id: { $ne: clinic._id },
        $or: [
          {
            name: {
              $regex: `^${escapedName}$`,
              $options: "i",
            },
          },
          { slug },
        ],
      })
        .lean()
        .exec();

      if (duplicate) {
        sendError(res, 409, "Another clinic already uses this name.");
        return;
      }

      updates.name = name;
      updates.slug = slug;
    }

    if (body.description !== undefined) {
      const value = text(body.description);

      if (!value || value.length > 1000) {
        sendError(res, 400, "Invalid clinic description.");
        return;
      }

      updates.description = value;
    }

    if (body.address !== undefined) {
      const address = body.address ?? {};

      const nextAddress = {
        street: text(address.street),
        ...(text(address.area) ? { area: text(address.area) } : {}),
        city: text(address.city),
        district: text(address.district),
        ...(text(address.postalCode)
          ? { postalCode: text(address.postalCode) }
          : {}),
        country: text(address.country) || "Bangladesh",
      };

      if (!nextAddress.street || !nextAddress.city || !nextAddress.district) {
        sendError(res, 400, "Street, city and district are required.");
        return;
      }

      updates.address = nextAddress;
    }

    if (body.contact !== undefined) {
      const contact = body.contact ?? {};

      const nextContact = {
        phone: text(contact.phone),
        ...(text(contact.email)
          ? { email: text(contact.email).toLowerCase() }
          : {}),
        ...(text(contact.website) ? { website: text(contact.website) } : {}),
      };

      if (!nextContact.phone) {
        sendError(res, 400, "Clinic contact phone is required.");
        return;
      }

      if (
        nextContact.email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextContact.email)
      ) {
        sendError(res, 400, "Enter a valid clinic email address.");
        return;
      }

      if (nextContact.website && !/^https?:\/\//i.test(nextContact.website)) {
        sendError(
          res,
          400,
          "Clinic website must start with http:// or https://."
        );
        return;
      }

      updates.contact = nextContact;
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== "boolean") {
        sendError(res, 400, "Invalid clinic active status.");
        return;
      }

      updates.isActive = body.isActive;
    }

    if (body.verificationStatus !== undefined) {
      if (
        !["pending", "approved", "rejected"].includes(body.verificationStatus)
      ) {
        sendError(res, 400, "Invalid clinic verification status.");
        return;
      }

      updates.verificationStatus = body.verificationStatus;
      updates.reviewedAt = new Date();

      const authUser = res.locals.authUser;

      if (authUser?.profileId && Types.ObjectId.isValid(authUser.profileId)) {
        updates.reviewedBy = new Types.ObjectId(authUser.profileId);
      }

      if (body.verificationStatus !== "rejected") {
        updates.rejectionReason = undefined;
      }
    }

    if (body.rejectionReason !== undefined) {
      const reason = text(body.rejectionReason);

      if (reason.length > 1000) {
        sendError(res, 400, "Rejection reason is too long.");
        return;
      }

      updates.rejectionReason = reason || undefined;
    }

    clinic.set(updates);
    await clinic.save();

    res.status(200).json({
      success: true,
      message: "Clinic updated successfully.",
      data: clinic,
    });
  } catch (error) {
    console.error("updateAdminClinic error:", error);

    if (isDuplicateError(error)) {
      sendError(res, 409, "Another clinic already uses this name or slug.");
      return;
    }

    sendError(res, 500, "Unable to update clinic.");
  }
};
