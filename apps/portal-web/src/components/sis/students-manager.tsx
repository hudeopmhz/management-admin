"use client";

import { FormEvent, useState } from "react";

type StudentRow = {
  id: string;
  first_name: string;
  last_name: string;
  preferred_name: string | null;
  date_of_birth: string | null;
  is_active: boolean;
};

type ParentRow = {
  id: string;
  email: string;
  full_name: string | null;
};

type YearRow = {
  id: string;
  name: string;
};

type ClassRow = {
  id: string;
  name: string;
};

type EnrollmentRow = {
  id: string;
  student_id: string;
  class_id: string;
  academic_year_id: string;
  status: string;
};

type StudentsManagerProps = {
  schoolId: string;
  initialStudents: StudentRow[];
  parents: ParentRow[];
  years: YearRow[];
  classes: ClassRow[];
  initialEnrollments: EnrollmentRow[];
};

export function StudentsManager({ schoolId, initialStudents, parents, years, classes, initialEnrollments }: StudentsManagerProps) {
  const [students, setStudents] = useState(initialStudents);
  const [enrollments, setEnrollments] = useState(initialEnrollments);
  const [error, setError] = useState<string | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [preferredName, setPreferredName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");

  const [guardianStudentId, setGuardianStudentId] = useState("");
  const [guardianParentId, setGuardianParentId] = useState("");

  const [enrollmentStudentId, setEnrollmentStudentId] = useState("");
  const [enrollmentClassId, setEnrollmentClassId] = useState("");
  const [enrollmentYearId, setEnrollmentYearId] = useState("");

  async function createStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const response = await fetch(`/api/schools/${schoolId}/students`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName, lastName, preferredName, dateOfBirth })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to create student.");
      return;
    }

    setStudents((prev) => [body.data, ...prev]);
    setFirstName("");
    setLastName("");
    setPreferredName("");
    setDateOfBirth("");
  }

  async function linkGuardian(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!guardianStudentId || !guardianParentId) {
      setError("Select both student and parent.");
      return;
    }

    const response = await fetch(`/api/schools/${schoolId}/students/${guardianStudentId}/guardians`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parentId: guardianParentId })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to link guardian.");
      return;
    }

    setGuardianStudentId("");
    setGuardianParentId("");
  }

  async function createEnrollment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!enrollmentStudentId || !enrollmentClassId || !enrollmentYearId) {
      setError("Select student, class and year.");
      return;
    }

    const response = await fetch(`/api/schools/${schoolId}/enrollments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: enrollmentStudentId,
        classId: enrollmentClassId,
        academicYearId: enrollmentYearId,
        status: "active"
      })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to create enrollment.");
      return;
    }

    setEnrollments((prev) => [body.data, ...prev]);
    setEnrollmentStudentId("");
    setEnrollmentClassId("");
    setEnrollmentYearId("");
  }

  function getStudentName(studentId: string): string {
    const student = students.find((row) => row.id === studentId);
    if (!student) {
      return "Unknown student";
    }

    return `${student.first_name} ${student.last_name}`;
  }

  function getClassName(classId: string): string {
    return classes.find((row) => row.id === classId)?.name ?? "Unknown class";
  }

  function getYearName(yearId: string): string {
    return years.find((row) => row.id === yearId)?.name ?? "Unknown year";
  }

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <form onSubmit={createStudent} style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16, display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Create Student</h2>
        <input value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="First name" required style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }} />
        <input value={lastName} onChange={(event) => setLastName(event.target.value)} placeholder="Last name" required style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }} />
        <input value={preferredName} onChange={(event) => setPreferredName(event.target.value)} placeholder="Preferred name (optional)" style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }} />
        <input value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} type="date" style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }} />
        <button type="submit" style={{ border: 0, borderRadius: 8, background: "#0f243d", color: "#fff", padding: "8px 10px", cursor: "pointer" }}>Create Student</button>
      </form>

      <form onSubmit={linkGuardian} style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16, display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Link Parent to Student</h2>
        <select value={guardianStudentId} onChange={(event) => setGuardianStudentId(event.target.value)} style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}>
          <option value="">Select student</option>
          {students.map((student) => (
            <option key={student.id} value={student.id}>{student.first_name} {student.last_name}</option>
          ))}
        </select>
        <select value={guardianParentId} onChange={(event) => setGuardianParentId(event.target.value)} style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}>
          <option value="">Select parent</option>
          {parents.map((parent) => (
            <option key={parent.id} value={parent.id}>{parent.full_name ?? parent.email}</option>
          ))}
        </select>
        <button type="submit" style={{ border: 0, borderRadius: 8, background: "#153a5f", color: "#fff", padding: "8px 10px", cursor: "pointer" }}>Link Guardian</button>
      </form>

      <form onSubmit={createEnrollment} style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16, display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Create Enrollment</h2>
        <select value={enrollmentStudentId} onChange={(event) => setEnrollmentStudentId(event.target.value)} style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}>
          <option value="">Select student</option>
          {students.map((student) => (
            <option key={student.id} value={student.id}>{student.first_name} {student.last_name}</option>
          ))}
        </select>
        <select value={enrollmentClassId} onChange={(event) => setEnrollmentClassId(event.target.value)} style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}>
          <option value="">Select class</option>
          {classes.map((row) => (
            <option key={row.id} value={row.id}>{row.name}</option>
          ))}
        </select>
        <select value={enrollmentYearId} onChange={(event) => setEnrollmentYearId(event.target.value)} style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}>
          <option value="">Select year</option>
          {years.map((row) => (
            <option key={row.id} value={row.id}>{row.name}</option>
          ))}
        </select>
        <button type="submit" style={{ border: 0, borderRadius: 8, background: "#1a4f75", color: "#fff", padding: "8px 10px", cursor: "pointer" }}>Create Enrollment</button>
      </form>

      {error ? <p style={{ margin: 0, color: "#a31621" }}>{error}</p> : null}

      <div style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0 }}>Students</h2>
        <div style={{ display: "grid", gap: 8 }}>
          {students.map((student) => (
            <div key={student.id} style={{ border: "1px solid #e0e8f5", borderRadius: 8, padding: 10 }}>
              <strong>{student.first_name} {student.last_name}</strong>
              <p style={{ margin: "4px 0" }}>Preferred: {student.preferred_name ?? "-"}</p>
              <p style={{ margin: 0, color: "#4e6280" }}>DOB: {student.date_of_birth ?? "-"}</p>
            </div>
          ))}
          {students.length === 0 ? <p style={{ margin: 0 }}>No students yet.</p> : null}
        </div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0 }}>Recent Enrollments</h2>
        <div style={{ display: "grid", gap: 8 }}>
          {enrollments.map((row) => (
            <div key={row.id} style={{ border: "1px solid #e0e8f5", borderRadius: 8, padding: 10 }}>
              <p style={{ margin: 0 }}>Student: {getStudentName(row.student_id)}</p>
              <p style={{ margin: 0 }}>Class: {getClassName(row.class_id)}</p>
              <p style={{ margin: 0 }}>Year: {getYearName(row.academic_year_id)}</p>
            </div>
          ))}
          {enrollments.length === 0 ? <p style={{ margin: 0 }}>No enrollments yet.</p> : null}
        </div>
      </div>
    </section>
  );
}
