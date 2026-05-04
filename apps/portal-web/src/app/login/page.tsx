"use client";

import { FormEvent, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const nextPath = searchParams.get("next") || "/dashboard";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      window.location.assign(nextPath);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 20,
        background: "linear-gradient(135deg, #f6f9ff 0%, #e4ecf9 100%)"
      }}
    >
      <form
        onSubmit={onSubmit}
        style={{
          width: "100%",
          maxWidth: 380,
          background: "#ffffff",
          borderRadius: 12,
          padding: 24,
          boxShadow: "0 12px 32px rgba(15, 36, 61, 0.12)",
          display: "grid",
          gap: 12
        }}
      >
        <h1 style={{ margin: 0, fontSize: 24 }}>Portal Login</h1>
        <p style={{ margin: 0, color: "#415a77", fontSize: 14 }}>Sign in with your school account.</p>

        <label style={{ display: "grid", gap: 6 }}>
          <span>Email</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
            style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #bfd0e8" }}
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="current-password"
            style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #bfd0e8" }}
          />
        </label>

        {error ? (
          <p
            style={{
              margin: 0,
              padding: "8px 10px",
              background: "#ffe8e8",
              borderRadius: 8,
              color: "#9b1c1c",
              fontSize: 13
            }}
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          style={{
            border: 0,
            borderRadius: 8,
            background: "#0f243d",
            color: "#fff",
            padding: "10px 14px",
            cursor: "pointer"
          }}
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}
