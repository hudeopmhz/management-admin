"use client";

import { useMemo, useState } from "react";

type EnquiryRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  message: string | null;
  status: string;
  notes: string | null;
  created_at: string;
};

type ApplicationRow = {
  id: string;
  enquiry_id: string | null;
  applicant_name: string;
  applicant_email: string;
  status: string;
  notes: string | null;
  created_at: string;
};

type EnquiryManagerProps = {
  schoolId: string;
  initialEnquiries: EnquiryRow[];
  initialApplications: ApplicationRow[];
};

const statusOptions = ["new", "contacted", "applied", "closed"] as const;

export function EnquiryManager({ schoolId, initialEnquiries, initialApplications }: EnquiryManagerProps) {
  const [enquiries, setEnquiries] = useState(initialEnquiries);
  const [applications, setApplications] = useState(initialApplications);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return enquiries.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        row.full_name.toLowerCase().includes(query) ||
        row.email.toLowerCase().includes(query) ||
        (row.message ?? "").toLowerCase().includes(query)
      );
    });
  }, [enquiries, search, statusFilter]);

  async function updateEnquiry(enquiryId: string, patch: { status?: string; notes?: string | null }) {
    setError(null);

    const response = await fetch(`/api/schools/${schoolId}/enquiries/${enquiryId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch)
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to update enquiry.");
      return;
    }

    setEnquiries((prev) => prev.map((row) => (row.id === enquiryId ? body.data : row)));
  }

  async function createApplication(row: EnquiryRow) {
    setError(null);

    const response = await fetch(`/api/schools/${schoolId}/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enquiryId: row.id })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to create application.");
      return;
    }

    setApplications((prev) => [body.data, ...prev]);
    await updateEnquiry(row.id, { status: "applied" });
  }

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16, display: "grid", gap: 12 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search enquiries"
            style={{ padding: "9px 10px", border: "1px solid #bfd0e8", borderRadius: 8, minWidth: 220 }}
          />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            style={{ padding: "9px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}
          >
            <option value="all">All status</option>
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        {error ? <p style={{ margin: 0, color: "#a31621" }}>{error}</p> : null}

        <div style={{ display: "grid", gap: 10 }}>
          {filtered.map((row) => (
            <div key={row.id} style={{ border: "1px solid #e0e8f5", borderRadius: 10, padding: 12, display: "grid", gap: 8 }}>
              <div>
                <strong>{row.full_name}</strong>
                <p style={{ margin: "4px 0" }}>{row.email}</p>
                <p style={{ margin: "4px 0", color: "#4e6280" }}>{row.phone ?? "No phone"}</p>
                <p style={{ margin: 0 }}>{row.message ?? "No message"}</p>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <label style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                  <span>Status:</span>
                  <select
                    value={row.status}
                    onChange={(event) => updateEnquiry(row.id, { status: event.target.value })}
                    style={{ padding: "6px 8px", border: "1px solid #bfd0e8", borderRadius: 8 }}
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() => createApplication(row)}
                  style={{ border: 0, borderRadius: 8, background: "#153a5f", color: "#fff", padding: "7px 10px", cursor: "pointer" }}
                >
                  Convert to Application
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 ? <p style={{ margin: 0 }}>No enquiries yet.</p> : null}
        </div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0 }}>Applications</h2>
        <div style={{ display: "grid", gap: 8 }}>
          {applications.map((row) => (
            <div key={row.id} style={{ border: "1px solid #e0e8f5", borderRadius: 10, padding: 10 }}>
              <strong>{row.applicant_name}</strong>
              <p style={{ margin: "4px 0" }}>{row.applicant_email}</p>
              <p style={{ margin: 0, color: "#4e6280" }}>Status: {row.status}</p>
            </div>
          ))}
          {applications.length === 0 ? <p style={{ margin: 0 }}>No applications yet.</p> : null}
        </div>
      </div>
    </section>
  );
}
