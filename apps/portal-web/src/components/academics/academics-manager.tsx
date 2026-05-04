"use client";

import { FormEvent, useState } from "react";

type YearRow = {
  id: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
};

type ClassRow = {
  id: string;
  academic_year_id: string;
  name: string;
  level: string | null;
  capacity: number | null;
};

type StaffRow = {
  id: string;
  full_name: string;
  email: string;
};

type AcademicsManagerProps = {
  schoolId: string;
  initialYears: YearRow[];
  initialClasses: ClassRow[];
  staff: StaffRow[];
};

export function AcademicsManager({ schoolId, initialYears, initialClasses, staff }: AcademicsManagerProps) {
  const [years, setYears] = useState(initialYears);
  const [classes, setClasses] = useState(initialClasses);
  const [error, setError] = useState<string | null>(null);

  const [yearName, setYearName] = useState("");
  const [yearStart, setYearStart] = useState("");
  const [yearEnd, setYearEnd] = useState("");

  const [classYearId, setClassYearId] = useState("");
  const [className, setClassName] = useState("");
  const [classLevel, setClassLevel] = useState("");
  const [classCapacity, setClassCapacity] = useState("");

  const [assignClassId, setAssignClassId] = useState("");
  const [assignStaffId, setAssignStaffId] = useState("");

  async function createYear(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const response = await fetch(`/api/schools/${schoolId}/academic-years`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: yearName, startDate: yearStart, endDate: yearEnd })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to create academic year.");
      return;
    }

    setYears((prev) => [body.data, ...prev]);
    setYearName("");
    setYearStart("");
    setYearEnd("");
  }

  async function createClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const response = await fetch(`/api/schools/${schoolId}/classes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        academicYearId: classYearId,
        name: className,
        level: classLevel,
        capacity: classCapacity ? Number(classCapacity) : null
      })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to create class.");
      return;
    }

    setClasses((prev) => [body.data, ...prev]);
    setClassYearId("");
    setClassName("");
    setClassLevel("");
    setClassCapacity("");
  }

  async function assignTeacher(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!assignClassId || !assignStaffId) {
      setError("Select class and staff.");
      return;
    }

    const response = await fetch(`/api/schools/${schoolId}/classes/${assignClassId}/teachers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ staffId: assignStaffId })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to assign teacher.");
      return;
    }

    setAssignClassId("");
    setAssignStaffId("");
  }

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <form onSubmit={createYear} style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16, display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Create Academic Year</h2>
        <input value={yearName} onChange={(event) => setYearName(event.target.value)} placeholder="Year name (e.g. 2026)" required style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }} />
        <input value={yearStart} onChange={(event) => setYearStart(event.target.value)} type="date" style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }} />
        <input value={yearEnd} onChange={(event) => setYearEnd(event.target.value)} type="date" style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }} />
        <button type="submit" style={{ border: 0, borderRadius: 8, background: "#0f243d", color: "#fff", padding: "8px 10px", cursor: "pointer" }}>Create Year</button>
      </form>

      <form onSubmit={createClass} style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16, display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Create Class</h2>
        <select value={classYearId} onChange={(event) => setClassYearId(event.target.value)} required style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}>
          <option value="">Select year</option>
          {years.map((row) => (
            <option key={row.id} value={row.id}>{row.name}</option>
          ))}
        </select>
        <input value={className} onChange={(event) => setClassName(event.target.value)} placeholder="Class name" required style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }} />
        <input value={classLevel} onChange={(event) => setClassLevel(event.target.value)} placeholder="Level (optional)" style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }} />
        <input value={classCapacity} onChange={(event) => setClassCapacity(event.target.value)} type="number" min={1} placeholder="Capacity" style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }} />
        <button type="submit" style={{ border: 0, borderRadius: 8, background: "#153a5f", color: "#fff", padding: "8px 10px", cursor: "pointer" }}>Create Class</button>
      </form>

      <form onSubmit={assignTeacher} style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16, display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Assign Teacher to Class</h2>
        <select value={assignClassId} onChange={(event) => setAssignClassId(event.target.value)} style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}>
          <option value="">Select class</option>
          {classes.map((row) => (
            <option key={row.id} value={row.id}>{row.name}</option>
          ))}
        </select>
        <select value={assignStaffId} onChange={(event) => setAssignStaffId(event.target.value)} style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}>
          <option value="">Select staff</option>
          {staff.map((row) => (
            <option key={row.id} value={row.id}>{row.full_name} ({row.email})</option>
          ))}
        </select>
        <button type="submit" style={{ border: 0, borderRadius: 8, background: "#1a4f75", color: "#fff", padding: "8px 10px", cursor: "pointer" }}>Assign Teacher</button>
      </form>

      {error ? <p style={{ margin: 0, color: "#a31621" }}>{error}</p> : null}

      <div style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0 }}>Academic Years</h2>
        <div style={{ display: "grid", gap: 8 }}>
          {years.map((row) => (
            <div key={row.id} style={{ border: "1px solid #e0e8f5", borderRadius: 8, padding: 10 }}>
              <strong>{row.name}</strong>
              <p style={{ margin: 0, color: "#4e6280" }}>{row.start_date ?? "-"} to {row.end_date ?? "-"}</p>
            </div>
          ))}
          {years.length === 0 ? <p style={{ margin: 0 }}>No years yet.</p> : null}
        </div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0 }}>Classes</h2>
        <div style={{ display: "grid", gap: 8 }}>
          {classes.map((row) => (
            <div key={row.id} style={{ border: "1px solid #e0e8f5", borderRadius: 8, padding: 10 }}>
              <strong>{row.name}</strong>
              <p style={{ margin: 0, color: "#4e6280" }}>Level: {row.level ?? "-"} | Capacity: {row.capacity ?? "-"}</p>
            </div>
          ))}
          {classes.length === 0 ? <p style={{ margin: 0 }}>No classes yet.</p> : null}
        </div>
      </div>
    </section>
  );
}
