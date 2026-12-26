import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";

import { AuthProvider } from "@/providers/auth-provider";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "CuraNova | Next-Gen Healthcare & Specialist Care",
    template: "%s | CuraNova",
  },
  description:
    "Find verified medical specialists, book healthcare appointments, and access connected telehealth services with CuraNova.",
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Suspense
          fallback={
            <div
              className="min-h-screen"
              role="status"
              aria-label="Loading CuraNova"
            />
          }
        >
          <AuthProvider>{children}</AuthProvider>
        </Suspense>

        <Toaster position="top-right" richColors closeButton duration={3500} />
      </body>
    </html>
  );
}
