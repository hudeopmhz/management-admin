"use client";

import { FormEvent, useState } from "react";

export default function PublicEnquiryPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const schoolId = process.env.NEXT_PUBLIC_DEFAULT_SCHOOL_ID || "11111111-1111-1111-1111-111111111111";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const response = await fetch(`/api/schools/${schoolId}/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, message })
      });

      const body = await response.json();
      if (!response.ok) {
        setError(body?.error?.message ?? "Failed to submit enquiry.");
        return;
      }

      setResult("Enquiry submitted successfully.");
      setFullName("");
      setEmail("");
      setPhone("");
      setMessage("");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "linear-gradient(135deg, #f7fbff 0%, #eaf2fb 100%)" }}>
      <form onSubmit={onSubmit} style={{ width: "100%", maxWidth: 520, background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 20, display: "grid", gap: 10 }}>
        <h1 style={{ marginTop: 0 }}>School Enquiry</h1>
        <p style={{ margin: 0, color: "#4e6280" }}>Public admissions enquiry form.</p>

        <input
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          placeholder="Full name"
          required
          style={{ padding: "10px 12px", border: "1px solid #bfd0e8", borderRadius: 8 }}
        />
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email"
          type="email"
          required
          style={{ padding: "10px 12px", border: "1px solid #bfd0e8", borderRadius: 8 }}
        />
        <input
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="Phone"
          style={{ padding: "10px 12px", border: "1px solid #bfd0e8", borderRadius: 8 }}
        />
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Message"
          rows={4}
          style={{ padding: "10px 12px", border: "1px solid #bfd0e8", borderRadius: 8 }}
        />

        {result ? <p style={{ margin: 0, color: "#0f5132" }}>{result}</p> : null}
        {error ? <p style={{ margin: 0, color: "#a31621" }}>{error}</p> : null}

        <button type="submit" disabled={loading} style={{ border: 0, borderRadius: 8, background: "#0f243d", color: "#fff", padding: "10px 12px", cursor: "pointer" }}>
          {loading ? "Submitting..." : "Submit Enquiry"}
        </button>
      </form>
    </main>
  );
}
