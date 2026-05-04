"use client";

import { FormEvent, useMemo, useState } from "react";

type StaffRow = {
  id: string;
  full_name: string;
  email: string;
  job_title: string | null;
  is_active: boolean;
  created_at: string;
};

type StaffManagerProps = {
  schoolId: string;
  initialRows: StaffRow[];
};

export function StaffManager({ schoolId, initialRows }: StaffManagerProps) {
  const [rows, setRows] = useState(initialRows);
  const [search, setSearch] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return rows;
    }

    return rows.filter((row) => {
      return (
        row.full_name.toLowerCase().includes(query) ||
        row.email.toLowerCase().includes(query) ||
        (row.job_title ?? "").toLowerCase().includes(query)
      );
    });
  }, [rows, search]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch(`/api/schools/${schoolId}/staff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, jobTitle })
      });

      const body = await response.json();
      if (!response.ok) {
        setError(body?.error?.message ?? "Failed to create staff member.");
        return;
      }

      setRows((prev) => [body.data, ...prev]);
      setFullName("");
      setEmail("");
      setJobTitle("");
    } catch {
      setError("Unable to reach API.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <form onSubmit={onSubmit} style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16, display: "grid", gap: 10 }}>
        <h2 style={{ margin: 0 }}>Add Staff</h2>
        <input
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          placeholder="Full name"
          required
          style={{ padding: "9px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}
        />
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email"
          type="email"
          required
          style={{ padding: "9px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}
        />
        <input
          value={jobTitle}
          onChange={(event) => setJobTitle(event.target.value)}
          placeholder="Job title (optional)"
          style={{ padding: "9px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}
        />
        {error ? <p style={{ margin: 0, color: "#a31621" }}>{error}</p> : null}
        <button type="submit" disabled={loading} style={{ border: 0, borderRadius: 8, background: "#0f243d", color: "#fff", padding: "9px 12px", cursor: "pointer" }}>
          {loading ? "Saving..." : "Create Staff"}
        </button>
      </form>

      <div style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Staff List</h2>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search"
            style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}
          />
        </div>
        <div style={{ display: "grid", gap: 10 }}>
          {filtered.map((row) => (
            <div key={row.id} style={{ border: "1px solid #e0e8f5", borderRadius: 10, padding: 10 }}>
              <strong>{row.full_name}</strong>
              <p style={{ margin: "4px 0" }}>{row.email}</p>
              <p style={{ margin: 0, color: "#4e6280" }}>{row.job_title ?? "No title"}</p>
            </div>
          ))}
          {filtered.length === 0 ? <p style={{ margin: 0 }}>No staff found.</p> : null}
        </div>
      </div>
    </section>
  );
}
