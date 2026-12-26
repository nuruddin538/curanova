"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUp,
  Bot,
  CheckCircle2,
  HeartPulse,
  LoaderCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { apiRequest } from "@/lib/services/api";

type Urgency = "routine" | "soon" | "urgent" | "emergency";

interface RecommendedDepartment {
  id: string;
  name: string;
  slug: string;
  description: string;
}

interface RecommendedDoctor {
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
}

interface AIResponse {
  message: string;
  urgency: Urgency;
  departmentNames: string[];
  reason: string;
  departments: RecommendedDepartment[];
  doctors: RecommendedDoctor[];
  disclaimer: string;
}

interface ChatApiResponse {
  success: true;
  message: string;
  data: AIResponse;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  result?: AIResponse;
}

const initialMessage: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hello! I'm CuraNova AI Health Assistant. I can help you understand general health concerns, provide initial triage guidance, and suggest relevant medical departments available on CuraNova.\n\nWhat health concern would you like to discuss today?",
};

const suggestions = [
  "I have a frequent headache.",
  "I have been experiencing stomach pain.",
  "Which department should I visit for heart concerns?",
  "I want to understand my seasonal allergies.",
];

const urgencyStyles: Record<Urgency, string> = {
  routine: "bg-emerald-50 text-emerald-700 border-emerald-200",
  soon: "bg-amber-50 text-amber-700 border-amber-200",
  urgent: "bg-orange-50 text-orange-700 border-orange-200",
  emergency: "bg-rose-50 text-rose-700 border-rose-200",
};

const urgencyLabels: Record<Urgency, string> = {
  routine: "General guidance",
  soon: "Consult a doctor soon",
  urgent: "Prompt medical assessment",
  emergency: "Emergency care",
};

function DoctorCard({ doctor }: { doctor: RecommendedDoctor }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-3 transition hover:border-teal-200 hover:shadow-sm">
      <div className="flex items-start gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-teal-50 text-teal-700">
          {doctor.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={doctor.avatarUrl}
              alt={doctor.name}
              className="size-full object-cover"
            />
          ) : (
            <Stethoscope size={22} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="truncate text-sm font-bold text-slate-900">
            {doctor.name}
          </h4>

          <p className="mt-0.5 text-xs text-slate-500">
            {doctor.professionalTitle}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            {doctor.experienceYears} years experience
            {doctor.totalReviews > 0
              ? ` · ${doctor.averageRating.toFixed(1)} rating`
              : ""}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <span className="text-xs font-semibold text-teal-800">
          Online: ৳{doctor.consultationFees.online}
        </span>

        <Link
          href={`/doctors?search=${encodeURIComponent(doctor.name)}`}
          className="rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-800"
        >
          View Doctor
        </Link>
      </div>
    </article>
  );
}

function AssistantResultCard({ result }: { result: AIResponse }) {
  return (
    <div className="mt-4 space-y-4">
      <div
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
          urgencyStyles[result.urgency]
        }`}
      >
        {result.urgency === "emergency" ? (
          <AlertTriangle size={14} />
        ) : (
          <CheckCircle2 size={14} />
        )}

        {urgencyLabels[result.urgency]}
      </div>

      {result.departments.length > 0 && (
        <section>
          <div className="mb-2 flex items-center gap-2">
            <HeartPulse size={16} className="text-teal-700" />
            <h4 className="text-sm font-bold text-slate-800">
              Recommended Departments
            </h4>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {result.departments.map((department) => (
              <Link
                key={department.id}
                href={`/doctors?department=${department.id}`}
                className="rounded-xl border border-teal-100 bg-teal-50/70 p-3 transition hover:border-teal-300 hover:bg-teal-50"
              >
                <p className="text-sm font-bold text-teal-900">
                  {department.name}
                </p>

                <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600">
                  {department.description}
                </p>

                <span className="mt-2 inline-block text-xs font-semibold text-teal-800">
                  Explore doctors →
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {result.reason && (
        <p className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">
          <span className="font-semibold text-slate-800">
            Recommendation context:{" "}
          </span>
          {result.reason}
        </p>
      )}

      {result.doctors.length > 0 && (
        <section>
          <div className="mb-2 flex items-center gap-2">
            <Stethoscope size={16} className="text-teal-700" />
            <h4 className="text-sm font-bold text-slate-800">
              Available Specialists
            </h4>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {result.doctors.map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} />
            ))}
          </div>
        </section>
      )}

      {result.departments.length > 0 && result.doctors.length === 0 && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
          We found relevant departments, but there are currently no approved
          specialists accepting patients in those departments.
        </p>
      )}

      <p className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-500">
        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-teal-700" />
        {result.disclaimer}
      </p>
    </div>
  );
}

export default function AIAssistantClient() {
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);

  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isSending]);

  const sendMessage = async (messageText?: string) => {
    const content = (messageText ?? input).trim();

    if (!content || isSending) return;

    if (content.length > 2000) {
      toast.error("Please keep your message under 2,000 characters.");
      return;
    }

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
    };

    const nextMessages = [...messages, userMessage];

    setMessages(nextMessages);
    setInput("");
    setIsSending(true);

    try {
      const response = await apiRequest<ChatApiResponse>("/ai/chat", {
        method: "POST",
        body: {
          messages: nextMessages
            .filter((message) => message.id !== "welcome")
            .slice(-8)
            .map((message) => ({
              role: message.role,
              content: message.content,
            })),
        },
      });

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: response.data.message,
        result: response.data,
      };

      setMessages((current) => [...current, assistantMessage]);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to get a response. Please try again."
      );
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  const resetConversation = () => {
    setMessages([initialMessage]);
    setInput("");
    toast.success("Conversation cleared.");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage();
  };

  return (
    <main className="min-h-[calc(100vh-64px)] bg-[#F3F8F6] px-3 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-5xl">
        <section className="mb-5 overflow-hidden rounded-3xl bg-gradient-to-br from-[#073B3A] via-[#075B53] to-[#0B806C] p-5 text-white shadow-lg sm:p-7">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-50">
                <Sparkles size={14} />
                CURANOVA AI HEALTH ASSISTANT
              </div>

              <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                How can I help you today?
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-50/85">
                Share your health concerns and receive initial guidance,
                department recommendations, and relevant specialist suggestions.
              </p>
            </div>

            <div className="hidden size-24 shrink-0 items-center justify-center rounded-3xl border border-white/20 bg-white/10 sm:flex">
              <HeartPulse size={52} strokeWidth={1.4} />
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Bot size={22} />
              </div>

              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  CuraNova Health Assistant
                </h2>

                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-emerald-700">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  AI-powered health guidance
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={resetConversation}
              disabled={isSending}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RotateCcw size={14} />
              New conversation
            </button>
          </div>

          <div className="min-h-[420px] max-h-[65vh] space-y-5 overflow-y-auto bg-[#FBFDFC] px-3 py-5 sm:px-6 sm:py-6">
            {messages.map((message) => {
              const isUser = message.role === "user";

              return (
                <div
                  key={message.id}
                  className={`flex items-start gap-2.5 sm:gap-3 ${
                    isUser ? "flex-row-reverse" : ""
                  }`}
                >
                  <div
                    className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
                      isUser
                        ? "bg-slate-200 text-slate-700"
                        : "bg-teal-700 text-white"
                    }`}
                  >
                    {isUser ? <UserRound size={18} /> : <Bot size={19} />}
                  </div>

                  <div
                    className={`min-w-0 max-w-[88%] sm:max-w-[82%] ${
                      isUser ? "text-right" : ""
                    }`}
                  >
                    <div
                      className={`inline-block rounded-2xl px-4 py-3 text-left text-sm leading-6 ${
                        isUser
                          ? "rounded-tr-md bg-teal-700 text-white"
                          : "rounded-tl-md border border-slate-200 bg-white text-slate-700 shadow-sm"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">
                        {message.content}
                      </p>
                    </div>

                    {!isUser && message.result && (
                      <div className="text-left">
                        <AssistantResultCard result={message.result} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-start gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-teal-700 text-white">
                  <Bot size={19} />
                </div>

                <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
                  <LoaderCircle
                    size={16}
                    className="animate-spin text-teal-700"
                  />
                  Analyzing your message...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {messages.length === 1 && (
            <div className="border-t border-slate-100 bg-white px-4 py-4 sm:px-6">
              <p className="mb-3 text-xs font-semibold text-slate-500">
                SUGGESTED QUESTIONS
              </p>

              <div className="flex flex-wrap gap-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={isSending}
                    onClick={() => void sendMessage(suggestion)}
                    className="rounded-full border border-teal-100 bg-teal-50/70 px-3 py-2 text-left text-xs font-medium text-teal-800 transition hover:border-teal-300 hover:bg-teal-50 disabled:opacity-50"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-slate-100 bg-white p-3 sm:p-5">
            <form onSubmit={handleSubmit}>
              <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-teal-400 focus-within:ring-2 focus-within:ring-teal-100">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void sendMessage();
                    }
                  }}
                  placeholder="Describe your symptoms or ask a health question..."
                  rows={2}
                  maxLength={2000}
                  disabled={isSending}
                  className="max-h-36 min-h-12 flex-1 resize-y bg-transparent px-2 py-2 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-60"
                />

                <button
                  type="submit"
                  disabled={!input.trim() || isSending}
                  aria-label="Send message"
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {isSending ? (
                    <LoaderCircle size={19} className="animate-spin" />
                  ) : (
                    <ArrowUp size={20} />
                  )}
                </button>
              </div>

              <div className="mt-2 flex items-center justify-between gap-3 px-1">
                <p className="text-[11px] text-slate-400">
                  Enter to send · Shift + Enter for a new line
                </p>

                <p className="text-[11px] tabular-nums text-slate-400">
                  {input.length}/2000
                </p>
              </div>
            </form>
          </div>
        </section>

        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle size={19} className="mt-0.5 shrink-0 text-amber-700" />

          <div>
            <h3 className="text-sm font-bold text-amber-900">
              Important medical disclaimer
            </h3>

            <p className="mt-1 text-xs leading-5 text-amber-800">
              This AI assistant provides general health information and initial
              guidance only. It cannot diagnose medical conditions, prescribe
              medication, or replace a qualified healthcare professional. If you
              think you are experiencing an emergency, seek emergency medical
              care immediately.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
