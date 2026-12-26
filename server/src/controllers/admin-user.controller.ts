import type { RequestHandler, Response } from "express";
import mongoose, { Types } from "mongoose";

import User from "../models/user.model.js";
import type { AuthenticatedUser } from "../middlewares/auth.middleware.js";

type UserRole = "patient" | "doctor" | "operator" | "admin";
type UserStatus = "active" | "suspended";

type MutationResult =
  | {
      success: true;
      data: {
        id: Types.ObjectId;
        name: string;
        email: string;
        role: string;
        status: string;
      };
    }
  | {
      success: false;
      status: number;
      message: string;
    };

type AdminMutationLockCollection = {
  updateOne(
    filter: { _id: string },
    update: {
      $inc: { revision: number };
      $set: { updatedAt: Date };
      $setOnInsert: { createdAt: Date };
    },
    options: {
      upsert: boolean;
      session: mongoose.ClientSession;
    }
  ): Promise<unknown>;
};

const ALLOWED_ROLES: UserRole[] = ["patient", "doctor", "operator"];

const ALLOWED_STATUSES: UserStatus[] = ["active", "suspended"];

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getRouteParam = (
  value: string | string[] | undefined
): string | undefined => {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
};

const getActor = async (res: Response) => {
  const authUser = res.locals.authUser as AuthenticatedUser | undefined;

  if (!authUser?.profileId || authUser.role !== "admin") {
    return null;
  }

  const actor = await User.findById(authUser.profileId);

  if (!actor || actor.role !== "admin" || actor.status !== "active") {
    return null;
  }

  return actor;
};

const sendAdminError = (
  res: Response,
  status: number,
  message: string
): void => {
  res.status(status).json({
    success: false,
    message,
  });
};

const getSafeName = (name: string | undefined | null): string =>
  name?.trim() || "Unknown User";

const getSafeEmail = (email: string | undefined | null): string =>
  email?.trim() || "No email";

const acquireAdminMutationLock = async (
  session: mongoose.ClientSession
): Promise<void> => {
  const locks = mongoose.connection.collection(
    "admin_mutation_locks"
  ) as unknown as AdminMutationLockCollection;

  await locks.updateOne(
    { _id: "user-admin-mutations" },
    {
      $inc: { revision: 1 },
      $set: { updatedAt: new Date() },
      $setOnInsert: { createdAt: new Date() },
    },
    {
      upsert: true,
      session,
    }
  );
};

const countActiveAdmins = async (
  session: mongoose.ClientSession
): Promise<number> => {
  return User.countDocuments({
    role: "admin",
    status: "active",
  }).session(session);
};

const writeAuditLog = async ({
  actor,
  target,
  action,
  before,
  after,
  session,
}: {
  actor: {
    _id: Types.ObjectId;
    name: string;
    email: string;
  };
  target: {
    _id: Types.ObjectId;
    name: string;
    email: string;
  };
  action: string;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
  session: mongoose.ClientSession;
}): Promise<void> => {
  await mongoose.connection.collection("audit_logs").insertOne(
    {
      actorId: actor._id,
      actorName: actor.name,
      actorEmail: actor.email,
      action,
      entityType: "user",
      entityId: target._id,
      entityName: target.name,
      before,
      after,
      createdAt: new Date(),
    },
    { session }
  );
};

// GET /api/v1/admin/users
export const getAdminUsers: RequestHandler = async (req, res) => {
  try {
    const actor = await getActor(res);

    if (!actor) {
      sendAdminError(res, 403, "Active admin access is required.");
      return;
    }

    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";

    const role = typeof req.query.role === "string" ? req.query.role : "";

    const status = typeof req.query.status === "string" ? req.query.status : "";

    const filter: Record<string, unknown> = {};

    if (role && ["patient", "doctor", "operator", "admin"].includes(role)) {
      filter.role = role;
    }

    if (status && ALLOWED_STATUSES.includes(status as UserStatus)) {
      filter.status = status;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");

      filter.$or = [{ name: regex }, { email: regex }, { phoneNumber: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select(
          "_id name email role status phoneNumber avatarUrl createdAt updatedAt"
        )
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      User.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("getAdminUsers error:", error);

    sendAdminError(res, 500, "Unable to load users.");
  }
};

// GET /api/v1/admin/users/:userId
export const getAdminUserDetails: RequestHandler = async (req, res) => {
  try {
    const actor = await getActor(res);

    if (!actor) {
      sendAdminError(res, 403, "Active admin access is required.");
      return;
    }

    const userId = getRouteParam(req.params.userId);

    if (!userId || !Types.ObjectId.isValid(userId)) {
      sendAdminError(res, 400, "Invalid user ID.");
      return;
    }

    const user = await User.findById(userId)
      .select(
        "_id name email role status phoneNumber bio avatarUrl createdAt updatedAt"
      )
      .lean();

    if (!user) {
      sendAdminError(res, 404, "User not found.");
      return;
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error("getAdminUserDetails error:", error);

    sendAdminError(res, 500, "Unable to load user details.");
  }
};

// PATCH /api/v1/admin/users/:userId/status
export const updateAdminUserStatus: RequestHandler = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const actor = await getActor(res);

    if (!actor) {
      sendAdminError(res, 403, "Active admin access is required.");
      return;
    }

    const userId = getRouteParam(req.params.userId);
    const status = req.body?.status as UserStatus;

    if (!userId || !Types.ObjectId.isValid(userId)) {
      sendAdminError(res, 400, "Invalid user ID.");
      return;
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      sendAdminError(res, 400, "Status must be active or suspended.");
      return;
    }

    if (actor._id.toString() === userId && status === "suspended") {
      sendAdminError(res, 400, "You cannot suspend your own admin account.");
      return;
    }

    const result: MutationResult | undefined = await session.withTransaction(
      async (): Promise<MutationResult> => {
        await acquireAdminMutationLock(session);

        const target = await User.findById(userId).session(session);

        if (!target) {
          return {
            success: false,
            status: 404,
            message: "User not found.",
          };
        }

        if (
          target.role === "admin" &&
          target.status === "active" &&
          status === "suspended"
        ) {
          const activeAdmins = await countActiveAdmins(session);

          if (activeAdmins <= 1) {
            return {
              success: false,
              status: 400,
              message: "The last active admin cannot be suspended.",
            };
          }
        }

        const before = {
          role: target.role,
          status: target.status,
        };

        target.status = status;

        await target.save({ session });

        await writeAuditLog({
          actor: {
            _id: actor._id,
            name: getSafeName(actor.name),
            email: getSafeEmail(actor.email),
          },
          target: {
            _id: target._id,
            name: getSafeName(target.name),
            email: getSafeEmail(target.email),
          },
          action:
            status === "suspended" ? "USER_SUSPENDED" : "USER_REACTIVATED",
          before,
          after: {
            role: target.role,
            status: target.status,
          },
          session,
        });

        if (target.role === "doctor" && status === "suspended") {
          await mongoose.connection.collection("doctors").updateOne(
            { userId: target._id },
            {
              $set: {
                isAcceptingPatients: false,
                updatedAt: new Date(),
              },
            },
            { session }
          );
        }

        return {
          success: true,
          data: {
            id: target._id,
            name: getSafeName(target.name),
            email: getSafeEmail(target.email),
            role: target.role,
            status: target.status,
          },
        };
      }
    );

    if (!result) {
      sendAdminError(res, 500, "Transaction did not return a result.");
      return;
    }

    if (!result.success) {
      sendAdminError(res, result.status, result.message);
      return;
    }

    res.status(200).json({
      success: true,
      message: "User status updated successfully.",
      data: result.data,
    });
  } catch (error) {
    console.error("updateAdminUserStatus error:", error);

    sendAdminError(res, 500, "Unable to update user status.");
  } finally {
    await session.endSession();
  }
};

// PATCH /api/v1/admin/users/:userId/role
export const updateAdminUserRole: RequestHandler = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const actor = await getActor(res);

    if (!actor) {
      sendAdminError(res, 403, "Active admin access is required.");
      return;
    }

    const userId = getRouteParam(req.params.userId);
    const role = req.body?.role as UserRole;

    if (!userId || !Types.ObjectId.isValid(userId)) {
      sendAdminError(res, 400, "Invalid user ID.");
      return;
    }

    if (!ALLOWED_ROLES.includes(role)) {
      sendAdminError(
        res,
        400,
        "Role must be patient, doctor, or operator. Admin promotion is disabled."
      );
      return;
    }

    if (actor._id.toString() === userId) {
      sendAdminError(res, 400, "You cannot change your own role.");
      return;
    }

    const result: MutationResult | undefined = await session.withTransaction(
      async (): Promise<MutationResult> => {
        await acquireAdminMutationLock(session);

        const target = await User.findById(userId).session(session);

        if (!target) {
          return {
            success: false,
            status: 404,
            message: "User not found.",
          };
        }

        if (target.role === "admin" && role !== "admin") {
          if (target.status === "active") {
            const activeAdmins = await countActiveAdmins(session);

            if (activeAdmins <= 1) {
              return {
                success: false,
                status: 400,
                message: "The last active admin cannot be demoted.",
              };
            }
          }
        }

        if (role === "doctor") {
          const approvedDoctor = await mongoose.connection
            .collection("doctors")
            .findOne(
              {
                userId: target._id,
                verificationStatus: "approved",
              },
              { session }
            );

          if (!approvedDoctor) {
            return {
              success: false,
              status: 400,
              message: "This user does not have an approved doctor profile.",
            };
          }
        }

        if (role === "operator") {
          const approvedOperatorApplication = await mongoose.connection
            .collection("doctor_applications")
            .findOne(
              {
                userId: target._id,
                requestedRole: "operator",
                status: "approved",
              },
              { session }
            );

          if (!approvedOperatorApplication) {
            return {
              success: false,
              status: 400,
              message:
                "This user does not have an approved operator application.",
            };
          }
        }

        const before = {
          role: target.role,
          status: target.status,
        };

        target.role = role;

        await target.save({ session });

        await writeAuditLog({
          actor: {
            _id: actor._id,
            name: getSafeName(actor.name),
            email: getSafeEmail(actor.email),
          },
          target: {
            _id: target._id,
            name: getSafeName(target.name),
            email: getSafeEmail(target.email),
          },
          action: "USER_ROLE_CHANGED",
          before,
          after: {
            role: target.role,
            status: target.status,
          },
          session,
        });

        return {
          success: true,
          data: {
            id: target._id,
            name: getSafeName(target.name),
            email: getSafeEmail(target.email),
            role: target.role,
            status: target.status,
          },
        };
      }
    );

    if (!result) {
      sendAdminError(res, 500, "Transaction did not return a result.");
      return;
    }

    if (!result.success) {
      sendAdminError(res, result.status, result.message);
      return;
    }

    res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      data: result.data,
    });
  } catch (error) {
    console.error("updateAdminUserRole error:", error);

    sendAdminError(res, 500, "Unable to update user role.");
  } finally {
    await session.endSession();
  }
};
