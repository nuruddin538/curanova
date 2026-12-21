"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth.client";

export default function AuthTestPage() {
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const testAuthentication = async () => {
    setLoading(true);
    setResult("");

    try {
      // Get JWT token from Better Auth
      const { data, error } = await authClient.token();

      if (error || !data?.token) {
        setResult(error?.message || "Please sign in first.");
        return;
      }

      // Send JWT to Express backend
      const response = await fetch("http://localhost:5000/api/v1/auth/me", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${data.token}`,
        },
      });

      const responseData = await response.json();

      setResult(
        JSON.stringify(
          {
            status: response.status,
            ...responseData,
          },
          null,
          2
        )
      );
    } catch (error) {
      setResult(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 p-8 text-white">
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-3xl font-bold">CuraNova Authentication Test</h1>

        <p className="text-slate-400">
          Test Better Auth JWT verification with Express API.
        </p>

        <button
          onClick={testAuthentication}
          disabled={loading}
          className="rounded-lg bg-teal-600 px-6 py-3 font-semibold hover:bg-teal-700 disabled:opacity-50"
        >
          {loading ? "Testing..." : "Test Authentication"}
        </button>

        {result && (
          <pre className="overflow-x-auto rounded-lg bg-slate-900 p-5 text-sm">
            {result}
          </pre>
        )}
      </div>
    </main>
  );
}
