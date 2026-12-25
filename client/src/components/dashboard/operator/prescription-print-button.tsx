"use client";

import { Printer } from "lucide-react";
import type { OperatorPrescription } from "@/lib/api/operator-dashboard";

interface PrescriptionPrintButtonProps {
  prescription: OperatorPrescription;
  patientName: string;
  doctorName: string;
  bookingReference?: string;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatDate(value?: string | null): string {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not specified";

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export default function PrescriptionPrintButton({
  prescription,
  patientName,
  doctorName,
  bookingReference,
}: PrescriptionPrintButtonProps) {
  const handlePrint = () => {
    const printWindow = window.open("", "_blank", "width=900,height=750");

    if (!printWindow) {
      return;
    }

    const medicines = prescription.medicines
      .map(
        (medicine, index) => `
          <tr>
            <td>${index + 1}</td>
            <td>
              <strong>${escapeHtml(medicine.name)}</strong>
              ${
                medicine.instructions
                  ? `<p class="instructions">${escapeHtml(
                      medicine.instructions
                    )}</p>`
                  : ""
              }
            </td>
            <td>${escapeHtml(medicine.dosage)}</td>
            <td>${escapeHtml(medicine.frequency)}</td>
            <td>${escapeHtml(medicine.duration)}</td>
          </tr>
        `
      )
      .join("");

    const documentHtml = `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>CuraNova Prescription</title>

          <style>
            * {
              box-sizing: border-box;
            }

            body {
              margin: 0;
              padding: 40px;
              color: #1e293b;
              background: #ffffff;
              font-family: Arial, Helvetica, sans-serif;
              font-size: 13px;
              line-height: 1.6;
            }

            .document {
              max-width: 800px;
              margin: 0 auto;
            }

            .header {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              gap: 20px;
              padding-bottom: 24px;
              border-bottom: 3px solid #0f766e;
            }

            .brand {
              color: #0f766e;
              font-size: 25px;
              font-weight: 800;
              letter-spacing: 2px;
            }

            .subtitle {
              margin-top: 4px;
              color: #64748b;
              font-size: 12px;
            }

            .prescription-label {
              color: #0f766e;
              font-size: 20px;
              font-weight: 700;
              text-align: right;
            }

            .section {
              margin-top: 28px;
            }

            .section-title {
              margin-bottom: 12px;
              padding-bottom: 7px;
              border-bottom: 1px solid #e2e8f0;
              color: #0f766e;
              font-size: 14px;
              font-weight: 700;
            }

            .patient-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 12px 30px;
            }

            .field-label {
              color: #64748b;
              font-size: 11px;
            }

            .field-value {
              margin-top: 3px;
              font-weight: 600;
              overflow-wrap: anywhere;
            }

            .diagnosis {
              padding: 14px;
              border-radius: 8px;
              background: #f0fdfa;
              border: 1px solid #ccfbf1;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 12px;
            }

            th,
            td {
              padding: 11px 8px;
              border: 1px solid #e2e8f0;
              text-align: left;
              vertical-align: top;
            }

            th {
              background: #f1f5f9;
              font-size: 11px;
            }

            td {
              font-size: 12px;
            }

            .instructions {
              margin: 5px 0 0;
              color: #64748b;
              font-size: 11px;
            }

            .advice {
              padding: 14px;
              border: 1px solid #e2e8f0;
              border-radius: 8px;
              white-space: pre-wrap;
            }

            .footer {
              margin-top: 55px;
              padding-top: 18px;
              border-top: 1px dashed #cbd5e1;
              color: #64748b;
              font-size: 11px;
              text-align: center;
            }

            .signature {
              margin: 55px 0 0 auto;
              width: 220px;
              padding-top: 8px;
              border-top: 1px solid #94a3b8;
              text-align: center;
              font-size: 11px;
            }

            @media print {
              body {
                padding: 0;
              }

              @page {
                size: A4;
                margin: 16mm;
              }
            }

            @media screen and (max-width: 600px) {
              body {
                padding: 20px;
              }

              .patient-grid {
                grid-template-columns: 1fr;
              }

              .header {
                flex-direction: column;
              }

              .prescription-label {
                text-align: left;
              }
            }
          </style>
        </head>

        <body>
          <main class="document">
            <header class="header">
              <div>
                <div class="brand">CURANOVA</div>
                <div class="subtitle">
                  Healthcare & Consultation Platform
                </div>
              </div>

              <div>
                <div class="prescription-label">PRESCRIPTION</div>
                <div class="subtitle">
                  Issued: ${escapeHtml(formatDate(prescription.issuedAt))}
                </div>
              </div>
            </header>

            <section class="section">
              <h2 class="section-title">Patient Information</h2>

              <div class="patient-grid">
                <div>
                  <div class="field-label">Patient Name</div>
                  <div class="field-value">${escapeHtml(patientName)}</div>
                </div>

                <div>
                  <div class="field-label">Doctor</div>
                  <div class="field-value">${escapeHtml(doctorName)}</div>
                </div>

                <div>
                  <div class="field-label">Booking Reference</div>
                  <div class="field-value">${escapeHtml(
                    bookingReference || "Not available"
                  )}</div>
                </div>

                <div>
                  <div class="field-label">Follow-up Date</div>
                  <div class="field-value">${escapeHtml(
                    formatDate(prescription.followUpDate)
                  )}</div>
                </div>
              </div>
            </section>

            <section class="section">
              <h2 class="section-title">Diagnosis</h2>
              <div class="diagnosis">
                ${escapeHtml(prescription.diagnosis)}
              </div>
            </section>

            <section class="section">
              <h2 class="section-title">Medication Instructions</h2>

              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Medicine</th>
                    <th>Dosage</th>
                    <th>Frequency</th>
                    <th>Duration</th>
                  </tr>
                </thead>

                <tbody>
                  ${medicines}
                </tbody>
              </table>
            </section>

            ${
              prescription.advice
                ? `
                  <section class="section">
                    <h2 class="section-title">Doctor's Advice</h2>
                    <div class="advice">${escapeHtml(prescription.advice)}</div>
                  </section>
                `
                : ""
            }

            <div class="signature">
              Authorized Healthcare Provider
            </div>

            <footer class="footer">
              This is a computer-generated prescription from CuraNova.
              Please follow your healthcare provider's instructions.
            </footer>
          </main>

          <script>
            window.onload = function () {
              window.print();
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(documentHtml);
    printWindow.document.close();
  };

  return (
    <button
      type="button"
      onClick={handlePrint}
      className="inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-800 transition hover:bg-teal-100"
    >
      <Printer size={16} />
      Print / Save PDF
    </button>
  );
}
