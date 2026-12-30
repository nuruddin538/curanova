import type { RequestHandler } from "express";
import mongoose, { Types } from "mongoose";
import { GoogleGenAI, type Content } from "@google/genai";
import { z } from "zod";

import { env } from "../../config/env.js";
import Doctor from "../../models/doctor.model.js";
import Department from "../../models/department.model.js";
import {
  DOCTOR_VERIFICATION_STATUS,
  USER_ROLES,
} from "../../config/constants.js";

const ai = env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: env.GEMINI_API_KEY })
  : null;

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(2000),
});

const chatSchema = z.object({
  messages: z.array(messageSchema).min(1).max(12),
});

const resultSchema = z.object({
  message: z.string().min(1).max(5000),
  urgency: z.enum(["routine", "soon", "urgent", "emergency"]),
  departmentNames: z.array(z.string()).max(4).default([]),
  reason: z.string().max(1000).default(""),
});

type AssistantResult = z.infer<typeof resultSchema>;

const EMERGENCY_PATTERN =
  /\b(chest pain|severe chest|difficulty breathing|cannot breathe|can't breathe|shortness of breath|unconscious|severe bleeding|stroke|face drooping|one-sided weakness|seizure|suicidal|overdose|anaphylaxis|severe allergic reaction)\b|বুকে প্রচণ্ড ব্যথা|শ্বাস নিতে পারছি না|শ্বাসকষ্ট|অজ্ঞান|অতিরিক্ত রক্তপাত|স্ট্রোক|আত্মহত্যা/i;

const getDatabase = () => {
  const database = mongoose.connection.db;

  if (!database) {
    throw new Error("Database connection is not established.");
  }

  return database;
};

const emergencyResponse: AssistantResult = {
  message:
    "Your symptoms may indicate a medical emergency. Please do not wait for an online response. Contact local emergency services or go to the nearest hospital emergency department now. If possible, ask someone nearby to help you.",
  urgency: "emergency",
  departmentNames: [],
  reason: "Potential emergency symptoms were detected.",
};

const buildSystemInstruction = (departmentNames: string[]) => `
You are CuraNova AI Health Assistant, a cautious healthcare information assistant.

Your responsibilities:
1. Understand the patient's symptoms and general healthcare question.
2. Give brief, understandable initial triage guidance.
3. Recommend only relevant medical departments from this exact database list:
${
  departmentNames.length
    ? departmentNames.map((name) => `- ${name}`).join("\n")
    : "- No active departments are currently available."
}
4. Never invent doctors, clinics, departments, diagnoses, test results, or medical facts.
5. Do not diagnose a disease or claim certainty.
6. Do not prescribe medicines, dosages, or treatment plans.
7. Ask a short follow-up question when essential information is missing.
8. For potentially serious symptoms, advise prompt in-person medical assessment.
9. For emergency symptoms, clearly advise immediate emergency care.
10. Do not recommend a department that is not in the supplied list.

Return ONLY valid JSON in this exact structure:
{
  "message": "Your patient-facing response",
  "urgency": "routine | soon | urgent | emergency",
  "departmentNames": ["Exact department name from the supplied list"],
  "reason": "Short reason for the recommendation"
}

Urgency guide:
- routine: general information or mild non-urgent concern
- soon: should arrange a medical consultation soon
- urgent: needs prompt medical assessment
- emergency: immediate emergency care is needed

Always use cautious, empathetic language. Never present this assistant as a substitute for a licensed healthcare professional.
`;

const extractJson = (text: string): unknown => {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start < 0 || end <= start) {
      throw new Error("AI returned an invalid response.");
    }

    return JSON.parse(cleaned.slice(start, end + 1));
  }
};

export const sendAIMessage: RequestHandler = async (req, res, next) => {
  try {
    const authUser = res.locals.authUser as
      | { id: string; profileId: string; role: string }
      | undefined;

    if (!authUser || authUser.role !== USER_ROLES.PATIENT) {
      res.status(403).json({
        success: false,
        message: "The AI Health Assistant is available to patient accounts.",
      });
      return;
    }

    const validation = chatSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid chat message.",
        errors: validation.error.flatten(),
      });
      return;
    }

    if (!ai) {
      res.status(503).json({
        success: false,
        message:
          "AI Assistant is not configured. Please contact the administrator.",
      });
      return;
    }

    const messages = validation.data.messages;
    const latestMessage = messages[messages.length - 1];

    if (!latestMessage || latestMessage.role !== "user") {
      res.status(400).json({
        success: false,
        message: "The latest chat message must be from the patient.",
      });
      return;
    }

    if (EMERGENCY_PATTERN.test(latestMessage.content)) {
      res.status(200).json({
        success: true,
        message: "Emergency guidance generated.",
        data: {
          ...emergencyResponse,
          departments: [],
          doctors: [],
          disclaimer:
            "CuraNova AI provides general information only. It does not replace professional medical advice.",
        },
      });
      return;
    }

    const activeDepartments = await Department.find({
      isActive: true,
    })
      .select("_id name slug description")
      .sort({ sortOrder: 1, name: 1 })
      .lean()
      .exec();

    const departmentNames = activeDepartments.map(
      (department) => department.name
    );

    const contents: Content[] = messages.slice(-8).map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    }));

    // Gemini can return 503 when a model is temporarily overloaded.
    // Try the primary model first, then a lighter fallback model.
    const generationConfig = {
      contents,
      config: {
        systemInstruction: buildSystemInstruction(departmentNames),
        temperature: 0.25,
        maxOutputTokens: 1200,
        responseMimeType: "application/json" as const,
      },
    };

    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null =
      null;
    let providerError: unknown;
    const retryableStatuses = new Set([429, 500, 502, 503, 504]);
    const modelCandidates = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];

    for (const model of modelCandidates) {
      // Two attempts per model: one initial request and one short retry.
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          response = await ai.models.generateContent({
            ...generationConfig,
            model,
          });
          providerError = undefined;
          break;
        } catch (error) {
          providerError = error;
          const status = Number(
            error && typeof error === "object" && "status" in error
              ? (error as { status?: unknown }).status
              : 0
          );

          if (!retryableStatuses.has(status)) {
            break;
          }

          if (attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 900));
          }
        }
      }

      if (response) break;

      const lastStatus = Number(
        providerError &&
          typeof providerError === "object" &&
          "status" in providerError
          ? (providerError as { status?: unknown }).status
          : 0
      );

      // Do not waste time trying another model for auth, validation or other
      // non-transient provider errors.
      if (!retryableStatuses.has(lastStatus)) break;
    }

    if (!response) {
      const status = Number(
        providerError &&
          typeof providerError === "object" &&
          "status" in providerError
          ? (providerError as { status?: unknown }).status
          : 0
      );

      if (
        status === 429 ||
        status === 503 ||
        status === 500 ||
        status === 502 ||
        status === 504
      ) {
        res.status(503).json({
          success: false,
          message:
            "CuraNova AI is temporarily busy. Please wait a few seconds and try again.",
          code: "AI_PROVIDER_TEMPORARILY_UNAVAILABLE",
        });
        return;
      }

      throw providerError instanceof Error
        ? providerError
        : new Error("The AI service could not generate a response.");
    }

    const generatedText = response.text?.trim();

    if (!generatedText) {
      throw new Error("The AI service returned an empty response.");
    }

    const parsedResult = resultSchema.safeParse(extractJson(generatedText));

    if (!parsedResult.success) {
      throw new Error(
        "The AI service returned an unsupported response format."
      );
    }

    const result = parsedResult.data;

    const normalizedNames = new Set(
      result.departmentNames.map((name) => name.trim().toLowerCase())
    );

    const recommendedDepartments = activeDepartments.filter((department) =>
      normalizedNames.has(department.name.trim().toLowerCase())
    );

    const departmentIds = recommendedDepartments.map(
      (department) => department._id
    );

    let recommendedDoctors: Array<{
      id: string;
      name: string;
      avatarUrl: string | null;
      professionalTitle: string;
      experienceYears: number;
      averageRating: number;
      totalReviews: number;
      consultationFees: {
        online: number;
        inPerson: number;
      };
      departments: Array<{
        id: string;
        name: string;
        slug: string;
      }>;
    }> = [];

    if (departmentIds.length > 0) {
      const doctors = await Doctor.find({
        verificationStatus: DOCTOR_VERIFICATION_STATUS.APPROVED,
        isAcceptingPatients: true,
        departmentIds: { $in: departmentIds },
      })
        .populate({
          path: "userId",
          select: "authUserId avatarUrl",
        })
        .populate({
          path: "departmentIds",
          select: "name slug",
        })
        .sort({
          averageRating: -1,
          totalReviews: -1,
        })
        .limit(4)
        .lean()
        .exec();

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
            .collection<{
              _id: string;
              name?: string;
              image?: string;
            }>("user")
            .find(
              {
                _id: { $in: authUserIds },
              },
              {
                projection: {
                  _id: 1,
                  name: 1,
                  image: 1,
                },
              }
            )
            .toArray()
        : [];

      const authUserMap = new Map(authUsers.map((user) => [user._id, user]));

      recommendedDoctors = doctors.map((doctor) => {
        const profile = doctor.userId as unknown as {
          authUserId?: string;
          avatarUrl?: string;
        } | null;

        const authUser = profile?.authUserId
          ? authUserMap.get(profile.authUserId)
          : undefined;

        const populatedDepartments = doctor.departmentIds as unknown as Array<{
          _id: Types.ObjectId;
          name: string;
          slug: string;
        }>;

        return {
          id: String(doctor._id),
          name: authUser?.name || "Medical Specialist",
          avatarUrl: authUser?.image || profile?.avatarUrl || null,
          professionalTitle: doctor.professionalTitle,
          experienceYears: doctor.experienceYears,
          averageRating: doctor.averageRating,
          totalReviews: doctor.totalReviews,
          consultationFees: doctor.consultationFees,
          departments: populatedDepartments.map((department) => ({
            id: String(department._id),
            name: department.name,
            slug: department.slug,
          })),
        };
      });
    }

    res.status(200).json({
      success: true,
      message: "AI response generated successfully.",
      data: {
        ...result,
        departments: recommendedDepartments.map((department) => ({
          id: String(department._id),
          name: department.name,
          slug: department.slug,
          description: department.description,
        })),
        doctors: recommendedDoctors,
        disclaimer:
          "CuraNova AI provides general health information and initial guidance only. It cannot diagnose conditions or replace advice from a qualified healthcare professional.",
      },
    });
  } catch (error) {
    next(error);
  }
};
