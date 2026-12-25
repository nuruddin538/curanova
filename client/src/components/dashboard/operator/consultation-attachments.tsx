"use client";

import { useRef, useState, type FormEvent, type ChangeEvent } from "react";
import {
  FileText,
  Loader2,
  Paperclip,
  Save,
  UploadCloud,
  Download,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  createOperatorConsultationNote,
  type ConsultationNoteAttachment,
  type OperatorConsultationNote,
} from "@/lib/api/operator-dashboard";

import {
  uploadOperatorConsultationAttachment,
  downloadOperatorConsultationAttachment,
} from "@/lib/api/operator-attachments";

interface ConsultationAttachmentsProps {
  appointmentId: string;
  notes: OperatorConsultationNote[];
  onSaved: () => Promise<void>;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_ATTACHMENTS = 5;

export default function ConsultationAttachments({
  appointmentId,
  notes,
  onSaved,
}: ConsultationAttachmentsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const [attachments, setAttachments] = useState<ConsultationNoteAttachment[]>(
    []
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  const savedAttachmentCount = notes.reduce(
    (total, note) => total + (note.attachments?.length ?? 0),
    0
  );

  const remainingAttachments = Math.max(
    0,
    MAX_ATTACHMENTS - savedAttachmentCount - attachments.length
  );

  async function handleFileSelection(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    // Allow selecting the same file again after an error.
    event.target.value = "";

    if (!file) return;

    if (remainingAttachments <= 0) {
      toast.error("This appointment has reached its 5-file attachment limit.");
      return;
    }

    if (file.type !== "application/pdf" || !/\.pdf$/i.test(file.name)) {
      toast.error("Only PDF files are allowed.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      toast.error("PDF file size cannot exceed 10 MB.");
      return;
    }

    setUploading(true);

    try {
      const result = await uploadOperatorConsultationAttachment(
        appointmentId,
        file
      );

      setAttachments((previous) => [...previous, result.attachment]);

      toast.success("PDF uploaded successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to upload PDF."
      );
    } finally {
      setUploading(false);
    }
  }

  function removeAttachment(index: number) {
    setAttachments((previous) =>
      previous.filter((_, attachmentIndex) => attachmentIndex !== index)
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!title.trim() || !content.trim()) {
      toast.error("Please complete the note title and content.");
      return;
    }

    if (uploading) {
      toast.error("Please wait until the PDF upload finishes.");
      return;
    }

    setSaving(true);

    try {
      await createOperatorConsultationNote(appointmentId, {
        title: title.trim(),
        content: content.trim(),
        attachments,
      });

      setTitle("");
      setContent("");
      setAttachments([]);

      await onSaved();

      toast.success("Consultation note saved successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save consultation note."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDownload(
    attachment: ConsultationNoteAttachment,
    key: string
  ) {
    setDownloading(key);

    try {
      await downloadOperatorConsultationAttachment(attachment);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to download PDF."
      );
    } finally {
      setDownloading(null);
    }
  }

  return (
    <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <FileText className="h-5 w-5" />
        </div>

        <div>
          <h2 className="font-serif text-lg font-bold text-slate-900">
            Consultation Notes
          </h2>
          <p className="text-xs text-slate-500">
            Record clinical observations and attach PDF documents
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="consultation-note-title"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            Note title *
          </label>

          <input
            id="consultation-note-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            maxLength={200}
            placeholder="Enter note title"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-600 focus:bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="consultation-note-content"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            Clinical notes *
          </label>

          <textarea
            id="consultation-note-content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            required
            rows={5}
            maxLength={20000}
            placeholder="Write consultation notes..."
            className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 outline-none focus:border-emerald-600 focus:bg-white"
          />
        </div>

        <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/50 p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Paperclip className="h-4 w-4 text-emerald-700" />
                PDF Attachments
              </div>

              <p className="mt-1 text-xs text-slate-500">
                PDF only · Maximum 10 MB per file · Up to 5 per appointment
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileSelection}
              className="hidden"
              disabled={uploading || remainingAttachments <= 0}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || remainingAttachments <= 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UploadCloud className="h-4 w-4" />
              )}
              {uploading ? "Uploading..." : "Upload PDF"}
            </button>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            {savedAttachmentCount + attachments.length} of {MAX_ATTACHMENTS}{" "}
            attachments used
          </p>

          {attachments.length > 0 && (
            <div className="mt-4 space-y-2">
              {attachments.map((attachment, index) => (
                <div
                  key={`${attachment.url}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-white p-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0 text-emerald-700" />
                    <span className="break-all text-sm text-slate-700">
                      {attachment.fileName}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeAttachment(index)}
                    aria-label={`Remove ${attachment.fileName}`}
                    className="shrink-0 rounded-lg p-2 text-rose-500 transition hover:bg-rose-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Consultation Note
        </button>
      </form>

      <div className="mt-7 border-t border-slate-100 pt-6">
        <h3 className="mb-4 text-sm font-bold text-slate-800">Saved Notes</h3>

        {notes.length > 0 ? (
          <div className="space-y-4">
            {notes.map((note) => (
              <article
                key={note._id}
                className="rounded-2xl border border-slate-200 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h4 className="font-semibold text-slate-900">{note.title}</h4>

                  <span className="text-xs text-slate-400">
                    {new Intl.DateTimeFormat("en-BD", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    }).format(new Date(note.createdAt))}
                  </span>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                  {note.content}
                </p>

                {note.attachments?.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {note.attachments.map((attachment, index) => {
                      const key = `${note._id}-${index}`;

                      return (
                        <div
                          key={key}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 p-3"
                        >
                          <div className="flex min-w-0 items-center gap-2 text-sm font-medium text-emerald-900">
                            <FileText className="h-4 w-4 shrink-0" />
                            <span className="break-all">
                              {attachment.fileName}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDownload(attachment, key)}
                            disabled={downloading !== null}
                            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50"
                          >
                            {downloading === key ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Download className="h-4 w-4" />
                            )}
                            Download
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
            No consultation notes have been saved yet.
          </p>
        )}
      </div>
    </section>
  );
}
