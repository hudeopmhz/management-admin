"use client";

import { FormEvent, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function InviteAcceptPage() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function acceptInvite() {
    setError(null);
    setMessage(null);

    const response = await fetch("/api/auth/invite/accept", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to accept invite.");
      return false;
    }

    setMessage("Invite accepted. Redirecting to dashboard...");
    window.location.assign("/dashboard");
    return true;
  }

  async function signUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email, password });

      if (!signInError && signInData.session) {
        await acceptInvite();
        return;
      }

      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({ email, password });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (signUpData.session) {
        await acceptInvite();
        return;
      }

      setMessage("Account created. If email confirmation is required, complete it, sign in, then click 'I am logged in, accept invite'.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 420, background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 20, display: "grid", gap: 12 }}>
        <h1 style={{ margin: 0 }}>Accept Parent Invite</h1>
        <p style={{ margin: 0, color: "#4e6280" }}>Token: {token ? "Provided" : "Missing"}</p>

        <form onSubmit={signUp} style={{ display: "grid", gap: 8 }}>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email"
            required
            style={{ padding: "9px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}
          />
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            required
            minLength={6}
            style={{ padding: "9px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}
          />
          <button type="submit" disabled={!token || loading} style={{ border: 0, borderRadius: 8, background: "#0f243d", color: "#fff", padding: "9px 12px", cursor: "pointer" }}>
            {loading ? "Working..." : "Create Account / Sign In / Accept Invite"}
          </button>
        </form>

        <button
          type="button"
          onClick={acceptInvite}
          disabled={!token}
          style={{ border: 0, borderRadius: 8, background: "#153a5f", color: "#fff", padding: "9px 12px", cursor: "pointer" }}
        >
          I am logged in, accept invite
        </button>

        {message ? <p style={{ margin: 0, color: "#0f5132" }}>{message}</p> : null}
        {error ? <p style={{ margin: 0, color: "#a31621" }}>{error}</p> : null}
      </div>
    </main>
  );
}
