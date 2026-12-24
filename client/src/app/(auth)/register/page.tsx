"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartPulse,
  ImagePlus,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { authClient, signUp } from "@/lib/auth.client";
import AuthVisualPanel from "@/components/auth/auth-visual-panel";

type AccountType = "patient" | "professional";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export default function RegisterPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [accountType, setAccountType] = useState<AccountType>("patient");

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Please select a JPG, PNG, or WEBP image.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      toast.error("Image size must be 5 MB or less.");
      event.target.value = "";
      return;
    }

    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
    }

    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setAvatarUrl("");
    setError("");
  };

  const removeAvatar = () => {
    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
    }

    setAvatarFile(null);
    setAvatarPreview("");
    setAvatarUrl("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const uploadAvatar = async (): Promise<string | undefined> => {
    if (!avatarFile) return undefined;

    setUploadingAvatar(true);

    try {
      const formData = new FormData();
      formData.append("image", avatarFile);

      const response = await fetch("/api/upload/avatar", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok || !result.success || !result.imageUrl) {
        throw new Error(result.message || "Avatar upload failed.");
      }

      setAvatarUrl(result.imageUrl);

      return result.imageUrl as string;
    } finally {
      setUploadingAvatar(false);
    }
  };

  const validateForm = () => {
    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      return "Please complete all required fields.";
    }

    if (name.trim().length < 2) {
      return "Name must contain at least 2 characters.";
    }

    if (password.length < 6) {
      return "Password must contain at least 6 characters.";
    }

    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
      return "Password must include uppercase and lowercase letters.";
    }

    if (password !== confirmPassword) {
      return "Your passwords do not match.";
    }

    return "";
  };

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    try {
      // Upload the selected avatar before creating the account.
      const uploadedImage = await uploadAvatar();

      const result = await signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        ...(uploadedImage ? { image: uploadedImage } : {}),
        callbackURL: "/dashboard/patient",
      });

      if (result.error) {
        const message =
          result.error.message || "Could not create your account.";

        setError(message);
        toast.error(message);
        return;
      }

      toast.success("Your CuraNova account has been created.");

      if (accountType === "professional") {
        toast.info(
          "Your account is registered as a patient. Submit a professional application to become a verified specialist or operator."
        );
      }

      router.replace("/dashboard/patient");
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRegister = async () => {
    setError("");

    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard/patient",
      });
    } catch {
      const message = "Google registration could not be started.";
      setError(message);
      toast.error(message);
    }
  };

  const isSubmitting = loading || uploadingAvatar;

  return (
    <main className="min-h-screen bg-[#F2F7F5] p-3 sm:p-5 lg:p-7">
      <div className="mx-auto grid min-h-[calc(100vh-24px)] max-w-[1500px] overflow-hidden rounded-[30px] bg-white shadow-[0_25px_100px_rgba(7,59,58,0.09)] lg:grid-cols-[1.05fr_0.95fr]">
        <AuthVisualPanel mode="register" />

        <section className="flex items-center justify-center px-5 py-10 sm:px-12 lg:px-10 xl:px-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md"
          >
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#073B3A] text-[#B9F4D9]">
                <HeartPulse size={25} />
              </div>

              <span className="text-2xl font-bold tracking-tight text-[#073B3A]">
                CuraNova
              </span>
            </div>

            <div className="mb-7">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#E8F7F0] px-3 py-2 text-xs font-semibold text-[#08776A]">
                <ShieldCheck size={15} />
                JOIN OUR HEALTHCARE COMMUNITY
              </div>

              <h2 className="text-3xl font-bold tracking-tight text-[#123D37] sm:text-4xl">
                Create your account
                <span className="text-[#0B9480]">.</span>
              </h2>

              <p className="mt-3 text-sm leading-7 text-[#71827D]">
                Get started with a smarter, more connected healthcare
                experience.
              </p>
            </div>

            <form onSubmit={handleRegister} className="space-y-5">
              {/* Profile Avatar */}
              <div>
                <label className="mb-3 block text-sm font-semibold text-[#294A43]">
                  Profile photo
                  <span className="ml-2 font-normal text-[#91A29A]">
                    (Optional)
                  </span>
                </label>

                <div className="flex items-center gap-4">
                  <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-[#B9DCD0] bg-[#F0F8F4]">
                    {avatarPreview ? (
                      <Image
                        src={avatarPreview}
                        alt="Profile photo preview"
                        fill
                        unoptimized
                        className="object-cover"
                        sizes="80px"
                      />
                    ) : (
                      <UserRound size={30} className="text-[#82A99A]" />
                    )}

                    {uploadingAvatar && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
                        <LoaderCircle className="animate-spin" size={24} />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#E8F7F0] px-4 py-2.5 text-sm font-semibold text-[#08776A] transition hover:bg-[#D9F0E6] disabled:opacity-50"
                      >
                        <Camera size={16} />
                        {avatarPreview ? "Change photo" : "Upload photo"}
                      </button>

                      {avatarPreview && (
                        <button
                          type="button"
                          onClick={removeAvatar}
                          disabled={isSubmitting}
                          aria-label="Remove profile photo"
                          className="flex size-10 items-center justify-center rounded-xl border border-red-100 text-red-500 transition hover:bg-red-50"
                        >
                          <X size={17} />
                        </button>
                      )}
                    </div>

                    <p className="mt-2 text-xs leading-5 text-[#91A29A]">
                      JPG, PNG or WEBP. Maximum size 5 MB.
                      {avatarUrl && (
                        <span className="ml-1 inline-flex items-center gap-1 text-emerald-600">
                          <CheckCircle2 size={12} />
                          Uploaded
                        </span>
                      )}
                    </p>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="hidden"
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              {/* Account Type */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#294A43]">
                  I want to join as
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAccountType("patient")}
                    disabled={isSubmitting}
                    className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                      accountType === "patient"
                        ? "border-[#159C83] bg-[#EFF9F4] ring-2 ring-[#159C83]/10"
                        : "border-[#DCE8E3] bg-white hover:bg-[#FAFCFB]"
                    }`}
                  >
                    <UserRound
                      size={20}
                      className={
                        accountType === "patient"
                          ? "text-[#08776A]"
                          : "text-[#91A29A]"
                      }
                    />

                    <span>
                      <span className="block text-sm font-semibold text-[#294A43]">
                        Patient
                      </span>
                      <span className="text-xs text-[#91A29A]">
                        Find healthcare
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAccountType("professional")}
                    disabled={isSubmitting}
                    className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                      accountType === "professional"
                        ? "border-[#159C83] bg-[#EFF9F4] ring-2 ring-[#159C83]/10"
                        : "border-[#DCE8E3] bg-white hover:bg-[#FAFCFB]"
                    }`}
                  >
                    <Stethoscope
                      size={20}
                      className={
                        accountType === "professional"
                          ? "text-[#08776A]"
                          : "text-[#91A29A]"
                      }
                    />

                    <span>
                      <span className="block text-sm font-semibold text-[#294A43]">
                        Professional
                      </span>
                      <span className="text-xs text-[#91A29A]">
                        Apply to join
                      </span>
                    </span>
                  </button>
                </div>

                {accountType === "professional" && (
                  <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
                    Professional accounts require credential verification and
                    administrator approval. Your account will initially be
                    created with patient permissions.
                  </p>
                )}
              </div>

              {/* Full Name */}
              <div>
                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-semibold text-[#294A43]"
                >
                  Full name
                </label>

                <div className="flex h-13 items-center gap-3 rounded-2xl border border-[#DCE8E3] bg-[#FAFCFB] px-4 transition focus-within:border-[#159C83] focus-within:ring-4 focus-within:ring-[#159C83]/10">
                  <UserRound size={19} className="shrink-0 text-[#78938A]" />

                  <input
                    id="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                    minLength={2}
                    maxLength={100}
                    disabled={isSubmitting}
                    className="h-full w-full bg-transparent py-3 text-sm text-[#183D36] outline-none placeholder:text-[#A0B1AA]"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-[#294A43]"
                >
                  Email address
                </label>

                <div className="flex h-13 items-center gap-3 rounded-2xl border border-[#DCE8E3] bg-[#FAFCFB] px-4 transition focus-within:border-[#159C83] focus-within:ring-4 focus-within:ring-[#159C83]/10">
                  <Mail size={19} className="shrink-0 text-[#78938A]" />

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    disabled={isSubmitting}
                    className="h-full w-full bg-transparent py-3 text-sm text-[#183D36] outline-none placeholder:text-[#A0B1AA]"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-[#294A43]"
                >
                  Create password
                </label>

                <div className="flex h-13 items-center gap-3 rounded-2xl border border-[#DCE8E3] bg-[#FAFCFB] px-4 transition focus-within:border-[#159C83] focus-within:ring-4 focus-within:ring-[#159C83]/10">
                  <LockKeyhole size={19} className="shrink-0 text-[#78938A]" />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    disabled={isSubmitting}
                    className="h-full w-full bg-transparent py-3 text-sm text-[#183D36] outline-none placeholder:text-[#A0B1AA]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="text-[#78938A] transition hover:text-[#08776A]"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>

                <p className="mt-2 text-xs text-[#91A29A]">
                  At least 6 characters, one uppercase and one lowercase letter.
                </p>
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-semibold text-[#294A43]"
                >
                  Confirm password
                </label>

                <div className="flex h-13 items-center gap-3 rounded-2xl border border-[#DCE8E3] bg-[#FAFCFB] px-4 transition focus-within:border-[#159C83] focus-within:ring-4 focus-within:ring-[#159C83]/10">
                  <LockKeyhole size={19} className="shrink-0 text-[#78938A]" />

                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                    disabled={isSubmitting}
                    className="h-full w-full bg-transparent py-3 text-sm text-[#183D36] outline-none placeholder:text-[#A0B1AA]"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword((previous) => !previous)
                    }
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                    className="text-[#78938A] transition hover:text-[#08776A]"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="group flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-[#08796D] font-semibold text-white shadow-lg shadow-[#08796D]/20 transition duration-300 hover:-translate-y-0.5 hover:bg-[#06675D] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle size={19} className="animate-spin" />
                    {uploadingAvatar
                      ? "Uploading profile photo..."
                      : "Creating your account..."}
                  </>
                ) : (
                  <>
                    Create my account
                    <ArrowRight
                      size={19}
                      className="transition group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>
            </form>

            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-[#E5ECE8]" />
              <span className="text-xs font-medium text-[#9AA9A3]">OR</span>
              <div className="h-px flex-1 bg-[#E5ECE8]" />
            </div>

            <button
              type="button"
              onClick={handleGoogleRegister}
              disabled={isSubmitting}
              className="flex h-13 w-full items-center justify-center gap-3 rounded-2xl border border-[#DCE8E3] bg-white text-sm font-semibold text-[#294A43] transition hover:border-[#9FC8B9] hover:bg-[#F8FCFA] disabled:opacity-50"
            >
              <span className="text-lg font-bold text-[#4285F4]">G</span>
              Sign up with Google
            </button>

            <p className="mt-7 text-center text-sm text-[#7A8D85]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-bold text-[#08796D] transition hover:text-[#064E48]"
              >
                Sign in
              </Link>
            </p>

            <p className="mt-5 text-center text-xs leading-6 text-[#A0AEA8]">
              By creating an account, you agree to use CuraNova responsibly.
              <br />
              Your health information deserves privacy and care.
            </p>
          </motion.div>
        </section>
      </div>
    </main>
  );
}
