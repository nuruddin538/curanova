import type { RequestHandler } from "express";
import mongoose, { Types } from "mongoose";

import Doctor from "../../models/doctor.model.js";
import User from "../../models/user.model.js";
import Department from "../../models/department.model.js";
import { DOCTOR_VERIFICATION_STATUS } from "../../config/constants.js";

interface BetterAuthUser {
  _id: string;
  name?: string;
  email?: string;
  image?: string;
}

type DoctorSort = Record<string, 1 | -1>;

const getDatabase = () => {
  const database = mongoose.connection.db;

  if (!database) {
    throw new Error("Database connection is not established.");
  }

  return database;
};

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getQueryString = (value: unknown): string => {
  return typeof value === "string" ? value.trim() : "";
};

const parseNumericQuery = (value: unknown): number | undefined => {
  if (value === undefined || value === "") {
    return undefined;
  }

  if (typeof value !== "string" && typeof value !== "number") {
    return Number.NaN;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : Number.NaN;
};

const sendBadRequest = (
  res: Parameters<RequestHandler>[1],
  message: string
) => {
  res.status(400).json({
    success: false,
    message,
  });
};

export const getAllDoctors: RequestHandler = async (req, res, next) => {
  try {
    const requestedPage = parseNumericQuery(req.query.page);
    const requestedLimit = parseNumericQuery(req.query.limit);

    if (
      requestedPage !== undefined &&
      (!Number.isInteger(requestedPage) || requestedPage < 1)
    ) {
      sendBadRequest(res, "Page must be a positive integer.");
      return;
    }

    if (
      requestedLimit !== undefined &&
      (!Number.isInteger(requestedLimit) || requestedLimit < 1)
    ) {
      sendBadRequest(res, "Limit must be a positive integer.");
      return;
    }

    const page = requestedPage ?? 1;
    const limit = Math.min(requestedLimit ?? 12, 24);
    const skip = (page - 1) * limit;

    const search = getQueryString(req.query.search).slice(0, 100);
    const department = getQueryString(req.query.department);

    const location = (
      getQueryString(req.query.location) || getQueryString(req.query.city)
    ).slice(0, 100);

    const minFee = parseNumericQuery(req.query.minFee);
    const maxFee = parseNumericQuery(req.query.maxFee);
    const minRating = parseNumericQuery(req.query.minRating);

    if (minFee !== undefined && (!Number.isFinite(minFee) || minFee < 0)) {
      sendBadRequest(
        res,
        "Minimum consultation fee must be a valid non-negative number."
      );
      return;
    }

    if (maxFee !== undefined && (!Number.isFinite(maxFee) || maxFee < 0)) {
      sendBadRequest(
        res,
        "Maximum consultation fee must be a valid non-negative number."
      );
      return;
    }

    if (minFee !== undefined && maxFee !== undefined && minFee > maxFee) {
      sendBadRequest(
        res,
        "Minimum consultation fee cannot exceed maximum consultation fee."
      );
      return;
    }

    if (
      minRating !== undefined &&
      (!Number.isFinite(minRating) || minRating < 0 || minRating > 5)
    ) {
      sendBadRequest(res, "Minimum rating must be between 0 and 5.");
      return;
    }

    const sort = getQueryString(req.query.sort) || "rating";

    const sortOptions: Record<string, DoctorSort> = {
      rating: {
        averageRating: -1,
        totalReviews: -1,
      },
      experience: {
        experienceYears: -1,
        averageRating: -1,
      },
      "fee-low": {
        "consultationFees.online": 1,
      },
      "fee-high": {
        "consultationFees.online": -1,
      },
      reviews: {
        totalReviews: -1,
        averageRating: -1,
      },
    };

    if (!Object.prototype.hasOwnProperty.call(sortOptions, sort)) {
      sendBadRequest(
        res,
        "Invalid sorting option. Use rating, experience, fee-low, fee-high, or reviews."
      );
      return;
    }

    const sortOption = sortOptions[sort];

    const filter: Record<string, unknown> = {
      verificationStatus: DOCTOR_VERIFICATION_STATUS.APPROVED,
      "consultationFees.online": {
        $gte: minFee ?? 0,
        $lte: maxFee ?? Number.MAX_SAFE_INTEGER,
      },
      averageRating: {
        $gte: minRating ?? 0,
      },
    };

    if (department) {
      if (!Types.ObjectId.isValid(department)) {
        sendBadRequest(res, "Invalid department filter.");
        return;
      }

      filter.departmentIds = new Types.ObjectId(department);
    }

    if (location) {
      const locationRegex = new RegExp(escapeRegex(location), "i");

      const clinics = await getDatabase()
        .collection("clinics")
        .find(
          {
            $or: [
              { city: locationRegex },
              { address: locationRegex },
              { "location.city": locationRegex },
              { "location.address": locationRegex },
            ],
          },
          {
            projection: { _id: 1 },
          }
        )
        .toArray();

      const clinicIds = clinics.map((clinic) => clinic._id);

      if (clinicIds.length === 0) {
        res.status(200).json({
          success: true,
          message: "No doctors found for this location.",
          data: [],
          pagination: {
            page,
            limit,
            total: 0,
            totalPages: 0,
          },
        });
        return;
      }

      filter.clinicIds = {
        $in: clinicIds,
      };
    }

    if (search) {
      const searchRegex = new RegExp(escapeRegex(search), "i");

      const authUsers = await getDatabase()
        .collection<BetterAuthUser>("user")
        .find(
          {
            $or: [{ name: searchRegex }, { email: searchRegex }],
          },
          {
            projection: { _id: 1 },
          }
        )
        .toArray();

      const authUserIds = authUsers.map((user) => user._id);

      const profiles = authUserIds.length
        ? await User.find({
            authUserId: { $in: authUserIds },
          })
            .select("_id")
            .lean()
            .exec()
        : [];

      const profileIds = profiles.map((profile) => profile._id);

      const matchingDepartments = await Department.find({
        name: searchRegex,
        isActive: true,
      })
        .select("_id")
        .lean()
        .exec();

      const departmentIds = matchingDepartments.map((item) => item._id);

      const searchConditions: Record<string, unknown>[] = [
        { professionalTitle: searchRegex },
      ];

      if (profileIds.length > 0) {
        searchConditions.push({
          userId: { $in: profileIds },
        });
      }

      if (departmentIds.length > 0) {
        searchConditions.push({
          departmentIds: { $in: departmentIds },
        });
      }

      filter.$or = searchConditions;
    }

    const [doctors, total] = await Promise.all([
      Doctor.find(filter)
        .populate({
          path: "userId",
          select: "authUserId avatarUrl bio",
        })
        .populate({
          path: "departmentIds",
          select: "name slug icon image",
        })
        .populate({
          path: "clinicIds",
          select: "name",
        })
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),

      Doctor.countDocuments(filter).exec(),
    ]);

    const authUserIds = doctors
      .map((doctor) => {
        const profile = doctor.userId as unknown as {
          authUserId?: string;
        } | null;

        return profile?.authUserId;
      })
      .filter((id): id is string => Boolean(id));

    const authUsers = authUserIds.length
      ? await getDatabase()
          .collection<BetterAuthUser>("user")
          .find(
            {
              _id: { $in: authUserIds },
            },
            {
              projection: {
                _id: 1,
                name: 1,
                email: 1,
                image: 1,
              },
            }
          )
          .toArray()
      : [];

    const authUserMap = new Map(authUsers.map((user) => [user._id, user]));

    const data = doctors.map((doctor) => {
      const profile = doctor.userId as unknown as {
        authUserId?: string;
        avatarUrl?: string;
        bio?: string;
      } | null;

      const authUser = profile?.authUserId
        ? authUserMap.get(profile.authUserId)
        : undefined;

      return {
        id: String(doctor._id),
        name: authUser?.name || "Medical Specialist",
        avatarUrl:
          profile?.avatarUrl?.trim() || authUser?.image?.trim() || null,
        professionalTitle: doctor.professionalTitle,
        qualifications: doctor.qualifications,
        experienceYears: doctor.experienceYears,
        consultationFees: doctor.consultationFees,
        consultationModes: doctor.consultationModes,
        languages: doctor.languages,
        averageRating: doctor.averageRating,
        totalReviews: doctor.totalReviews,
        isAcceptingPatients: doctor.isAcceptingPatients,
        departments: doctor.departmentIds,
        clinics: doctor.clinicIds,
      };
    });

    res.status(200).json({
      success: true,
      message: "Doctors retrieved successfully.",
      data,
      filters: {
        search: search || null,
        department: department || null,
        location: location || null,
        minFee: minFee ?? null,
        maxFee: maxFee ?? null,
        minRating: minRating ?? null,
        sort,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// GET PUBLIC DOCTOR PROFILE
// GET /api/v1/doctors/:doctorId
// ============================================

export const getPublicDoctorById: RequestHandler = async (req, res, next) => {
  try {
    const doctorIdParam = req.params.doctorId;
    const doctorId = Array.isArray(doctorIdParam)
      ? doctorIdParam[0]
      : doctorIdParam;

    if (typeof doctorId !== "string" || !Types.ObjectId.isValid(doctorId)) {
      res.status(400).json({ success: false, message: "Invalid doctor ID." });
      return;
    }

    const doctor = await Doctor.findOne({
      _id: new Types.ObjectId(doctorId),
      verificationStatus: DOCTOR_VERIFICATION_STATUS.APPROVED,
    })
      .populate({ path: "userId", select: "authUserId avatarUrl bio" })
      .populate({
        path: "departmentIds",
        select: "name slug icon image",
        match: { isActive: true },
      })
      .populate({ path: "clinicIds", select: "name slug address contact" })
      .lean()
      .exec();

    if (!doctor) {
      res.status(404).json({
        success: false,
        message: "Doctor profile not found.",
      });
      return;
    }

    const profile = doctor.userId as unknown as {
      authUserId?: string;
      avatarUrl?: string;
      bio?: string;
    } | null;

    const database = getDatabase();

    const authUser = profile?.authUserId
      ? await database
          .collection<BetterAuthUser>("user")
          .findOne(
            { _id: profile.authUserId },
            { projection: { _id: 1, name: 1, image: 1 } }
          )
      : null;

    res.status(200).json({
      success: true,
      message: "Doctor profile retrieved successfully.",
      data: {
        id: String(doctor._id),
        name: authUser?.name || "Medical Specialist",
        avatarUrl:
          profile?.avatarUrl?.trim() || authUser?.image?.trim() || null,
        bio: profile?.bio || "",
        professionalTitle: doctor.professionalTitle,
        qualifications: doctor.qualifications || [],
        experienceYears: doctor.experienceYears,
        consultationFees: doctor.consultationFees,
        consultationModes: doctor.consultationModes || [],
        languages: doctor.languages || [],
        averageRating: doctor.averageRating || 0,
        totalReviews: doctor.totalReviews || 0,
        isAcceptingPatients: doctor.isAcceptingPatients,
        isSpecialistVerified: doctor.isSpecialistVerified,
        departments: doctor.departmentIds || [],
        clinics: doctor.clinicIds || [],
      },
    });
  } catch (error) {
    next(error);
  }
};
