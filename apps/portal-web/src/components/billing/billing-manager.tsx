"use client";

import { FormEvent, useState } from "react";

type FeePlanRow = {
  id: string;
  name: string;
  billing_cycle: string;
  amount: number;
  currency: string;
  is_active: boolean;
};

type FeeStructureRow = {
  id: string;
  student_id: string;
  fee_plan_id: string;
  start_date: string;
  end_date: string | null;
  billing_day: number;
  auto_generate: boolean;
  notes: string | null;
};

type InvoiceRow = {
  id: string;
  invoice_number: string;
  parent_id: string | null;
  student_id: string | null;
  fee_plan_id: string | null;
  issue_date: string;
  due_date: string | null;
  status: string;
  subtotal: number;
  total: number;
  amount_paid: number;
  balance_due: number;
  notes?: string | null;
};

type PaymentRow = {
  id: string;
  invoice_id: string;
  amount: number;
  payment_method: string;
  payment_date: string;
  status: string;
};

type ReceiptRow = {
  id: string;
  payment_id: string;
  receipt_number: string;
  issued_at: string;
};

type InvoiceItemRow = {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

type ParentRow = {
  id: string;
  full_name: string | null;
  email: string;
};

type StudentRow = {
  id: string;
  first_name: string;
  last_name: string;
};

type BillingManagerProps = {
  schoolId: string;
  initialFeePlans?: FeePlanRow[];
  initialFeeStructures?: FeeStructureRow[];
  initialInvoices?: InvoiceRow[];
  initialInvoiceItems?: InvoiceItemRow[];
  initialPayments?: PaymentRow[];
  initialReceipts?: ReceiptRow[];
  parents?: ParentRow[];
  students?: StudentRow[];
};

export function BillingManager({
  schoolId,
  initialFeePlans,
  initialFeeStructures,
  initialInvoices,
  initialInvoiceItems,
  initialPayments,
  initialReceipts,
  parents,
  students
}: BillingManagerProps) {
  const [feePlans, setFeePlans] = useState(initialFeePlans ?? []);
  const [feeStructures, setFeeStructures] = useState(initialFeeStructures ?? []);
  const [invoices, setInvoices] = useState(initialInvoices ?? []);
  const [invoiceItems, setInvoiceItems] = useState(initialInvoiceItems ?? []);
  const [payments, setPayments] = useState(initialPayments ?? []);
  const [receipts, setReceipts] = useState(initialReceipts ?? []);
  const [error, setError] = useState<string | null>(null);

  const safeParents = parents ?? [];
  const safeStudents = students ?? [];

  const [planName, setPlanName] = useState("");
  const [planCycle, setPlanCycle] = useState("monthly");
  const [planAmount, setPlanAmount] = useState("");
  const [planCurrency, setPlanCurrency] = useState("USD");

  const [structureStudentId, setStructureStudentId] = useState("");
  const [structureFeePlanId, setStructureFeePlanId] = useState("");
  const [structureStartDate, setStructureStartDate] = useState("");
  const [structureEndDate, setStructureEndDate] = useState("");
  const [structureBillingDay, setStructureBillingDay] = useState("1");
  const [structureNotes, setStructureNotes] = useState("");

  const [generateMonth, setGenerateMonth] = useState("");
  const [generationResult, setGenerationResult] = useState<string | null>(null);

  const [invoiceFeePlanId, setInvoiceFeePlanId] = useState("");
  const [invoiceParentId, setInvoiceParentId] = useState("");
  const [invoiceStudentId, setInvoiceStudentId] = useState("");
  const [invoiceIssueDate, setInvoiceIssueDate] = useState("");
  const [invoiceDueDate, setInvoiceDueDate] = useState("");
  const [invoiceNotes, setInvoiceNotes] = useState("");

  const [itemInvoiceId, setItemInvoiceId] = useState("");
  const [itemDescription, setItemDescription] = useState("");
  const [itemQuantity, setItemQuantity] = useState("1");
  const [itemUnitPrice, setItemUnitPrice] = useState("");

  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  const [editInvoiceDueDate, setEditInvoiceDueDate] = useState("");
  const [editInvoiceStatus, setEditInvoiceStatus] = useState("issued");
  const [editInvoiceNotes, setEditInvoiceNotes] = useState("");

  const [editingItemInvoiceId, setEditingItemInvoiceId] = useState<string | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemDescription, setEditItemDescription] = useState("");
  const [editItemQuantity, setEditItemQuantity] = useState("1");
  const [editItemUnitPrice, setEditItemUnitPrice] = useState("0");

  const [deletingInvoiceId, setDeletingInvoiceId] = useState<string | null>(null);

  async function createFeePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const response = await fetch(`/api/schools/${schoolId}/fee-plans`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: planName,
        billingCycle: planCycle,
        amount: Number(planAmount),
        currency: planCurrency
      })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to create fee plan.");
      return;
    }

    setFeePlans((prev) => [body.data, ...prev]);
    setPlanName("");
    setPlanCycle("monthly");
    setPlanAmount("");
    setPlanCurrency("USD");
  }

  async function createFeeStructure(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setGenerationResult(null);

    const response = await fetch(`/api/schools/${schoolId}/student-fee-structures`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: structureStudentId,
        feePlanId: structureFeePlanId,
        startDate: structureStartDate || null,
        endDate: structureEndDate || null,
        billingDay: Number(structureBillingDay),
        notes: structureNotes || null,
        autoGenerate: true
      })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to create fee structure.");
      return;
    }

    setFeeStructures((prev) => [body.data, ...prev]);
    setStructureStudentId("");
    setStructureFeePlanId("");
    setStructureStartDate("");
    setStructureEndDate("");
    setStructureBillingDay("1");
    setStructureNotes("");
  }

  async function runMonthlyGeneration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setGenerationResult(null);

    const response = await fetch(`/api/schools/${schoolId}/billing/monthly-generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetMonth: generateMonth || null })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to generate monthly invoices.");
      return;
    }

    const created = Number(body?.data?.createdCount ?? 0);
    const skipped = Number(body?.data?.skippedCount ?? 0);
    setGenerationResult(`Monthly generation complete. Created: ${created}, Skipped: ${skipped}.`);
  }

  async function createInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const response = await fetch(`/api/schools/${schoolId}/invoices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        feePlanId: invoiceFeePlanId || null,
        parentId: invoiceParentId || null,
        studentId: invoiceStudentId || null,
        issueDate: invoiceIssueDate || null,
        dueDate: invoiceDueDate || null,
        notes: invoiceNotes || null
      })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to create invoice.");
      return;
    }

    setInvoices((prev) => [body.data, ...prev]);
    setInvoiceFeePlanId("");
    setInvoiceParentId("");
    setInvoiceStudentId("");
    setInvoiceIssueDate("");
    setInvoiceDueDate("");
    setInvoiceNotes("");
  }

  async function verifyPayment(paymentId: string, status: "confirmed" | "failed" | "refunded") {
    setError(null);

    const response = await fetch(`/api/schools/${schoolId}/payments/${paymentId}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to verify payment.");
      return;
    }

    setPayments((prev) => prev.map((row) => (row.id === paymentId ? body.data : row)));

    const updated = body?.meta?.invoice as
      | { id: string; subtotal?: number; total?: number; amount_paid?: number; balance_due?: number; status?: string }
      | undefined;

    if (updated?.id) {
      setInvoices((prev) =>
        prev.map((invoice) =>
          invoice.id === updated.id
            ? {
                ...invoice,
                subtotal: Number(updated.subtotal ?? invoice.subtotal),
                total: Number(updated.total ?? invoice.total),
                amount_paid: Number(updated.amount_paid ?? invoice.amount_paid),
                balance_due: Number(updated.balance_due ?? invoice.balance_due),
                status: String(updated.status ?? invoice.status)
              }
            : invoice
        )
      );
    }

    if (body?.meta?.receipt?.id) {
      setReceipts((prev) => [body.meta.receipt, ...prev.filter((row) => row.id !== body.meta.receipt.id)]);
    }
  }

  async function addInvoiceItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!itemInvoiceId) {
      setError("Select an invoice.");
      return;
    }

    const response = await fetch(`/api/schools/${schoolId}/invoices/${itemInvoiceId}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        description: itemDescription,
        quantity: Number(itemQuantity),
        unitPrice: Number(itemUnitPrice)
      })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to add invoice item.");
      return;
    }

    setInvoiceItems((prev) => [body.data, ...prev]);

    if (body?.meta?.invoice?.id) {
      const updated = body.meta.invoice as {
        id: string;
        subtotal?: number;
        total?: number;
        amount_paid?: number;
        balance_due?: number;
        status?: string;
      };
      setInvoices((prev) =>
        prev.map((invoice) =>
          invoice.id === updated.id
            ? {
                ...invoice,
                subtotal: Number(updated.subtotal ?? invoice.subtotal),
                total: Number(updated.total ?? invoice.total),
                amount_paid: Number(updated.amount_paid ?? invoice.amount_paid),
                balance_due: Number(updated.balance_due ?? invoice.balance_due),
                status: String(updated.status ?? invoice.status)
              }
            : invoice
        )
      );
    }

    setItemInvoiceId("");
    setItemDescription("");
    setItemQuantity("1");
    setItemUnitPrice("");
  }

  function openEditInvoiceModal(invoice: InvoiceRow) {
    setEditingInvoiceId(invoice.id);
    setEditInvoiceDueDate(invoice.due_date ?? "");
    setEditInvoiceStatus(invoice.status);
    setEditInvoiceNotes(invoice.notes ?? "");
  }

  function closeEditInvoiceModal() {
    setEditingInvoiceId(null);
    setEditInvoiceDueDate("");
    setEditInvoiceStatus("issued");
    setEditInvoiceNotes("");
  }

  async function submitEditInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingInvoiceId) {
      return;
    }

    setError(null);

    const response = await fetch(`/api/schools/${schoolId}/invoices/${editingInvoiceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dueDate: editInvoiceDueDate, status: editInvoiceStatus, notes: editInvoiceNotes })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to update invoice.");
      return;
    }

    setInvoices((prev) => prev.map((row) => (row.id === editingInvoiceId ? body.data : row)));
    closeEditInvoiceModal();
  }

  function openDeleteInvoiceModal(invoiceId: string) {
    setDeletingInvoiceId(invoiceId);
  }

  function closeDeleteInvoiceModal() {
    setDeletingInvoiceId(null);
  }

  async function confirmDeleteInvoice() {
    if (!deletingInvoiceId) {
      return;
    }

    setError(null);

    const response = await fetch(`/api/schools/${schoolId}/invoices/${deletingInvoiceId}`, {
      method: "DELETE"
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to delete invoice.");
      return;
    }

    setInvoices((prev) => prev.filter((row) => row.id !== deletingInvoiceId));
    setInvoiceItems((prev) => prev.filter((row) => row.invoice_id !== deletingInvoiceId));
    setPayments((prev) => prev.filter((row) => row.invoice_id !== deletingInvoiceId));
    closeDeleteInvoiceModal();
  }

  function getInvoiceItemsCount(invoiceId: string): number {
    return invoiceItems.filter((row) => row.invoice_id === invoiceId).length;
  }

  function getInvoiceItems(invoiceId: string): InvoiceItemRow[] {
    return invoiceItems.filter((row) => row.invoice_id === invoiceId);
  }

  function getReceiptNumber(paymentId: string): string {
    return receipts.find((row) => row.payment_id === paymentId)?.receipt_number ?? "-";
  }

  async function deleteInvoiceItem(invoiceId: string, itemId: string) {
    setError(null);

    const response = await fetch(`/api/schools/${schoolId}/invoices/${invoiceId}/items/${itemId}`, {
      method: "DELETE"
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to delete invoice item.");
      return;
    }

    setInvoiceItems((prev) => prev.filter((row) => row.id !== itemId));

    const updated = body?.meta?.invoice as
      | { id: string; subtotal?: number; total?: number; amount_paid?: number; balance_due?: number; status?: string }
      | undefined;
    if (updated?.id) {
      setInvoices((prev) =>
        prev.map((invoice) =>
          invoice.id === updated.id
            ? {
                ...invoice,
                subtotal: Number(updated.subtotal ?? invoice.subtotal),
                total: Number(updated.total ?? invoice.total),
                amount_paid: Number(updated.amount_paid ?? invoice.amount_paid),
                balance_due: Number(updated.balance_due ?? invoice.balance_due),
                status: String(updated.status ?? invoice.status)
              }
            : invoice
        )
      );
    }
  }

  function openEditItemModal(invoiceId: string, item: InvoiceItemRow) {
    setEditingItemInvoiceId(invoiceId);
    setEditingItemId(item.id);
    setEditItemDescription(item.description);
    setEditItemQuantity(String(item.quantity));
    setEditItemUnitPrice(String(item.unit_price));
  }

  function closeEditItemModal() {
    setEditingItemInvoiceId(null);
    setEditingItemId(null);
    setEditItemDescription("");
    setEditItemQuantity("1");
    setEditItemUnitPrice("0");
  }

  async function submitEditItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingItemInvoiceId || !editingItemId) {
      return;
    }

    setError(null);

    const response = await fetch(`/api/schools/${schoolId}/invoices/${editingItemInvoiceId}/items/${editingItemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        description: editItemDescription,
        quantity: Number(editItemQuantity),
        unitPrice: Number(editItemUnitPrice)
      })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to edit invoice item.");
      return;
    }

    setInvoiceItems((prev) => prev.map((row) => (row.id === editingItemId ? body.data : row)));

    const updated = body?.meta?.invoice as
      | { id: string; subtotal?: number; total?: number; amount_paid?: number; balance_due?: number; status?: string }
      | undefined;
    if (updated?.id) {
      setInvoices((prev) =>
        prev.map((invoice) =>
          invoice.id === updated.id
            ? {
                ...invoice,
                subtotal: Number(updated.subtotal ?? invoice.subtotal),
                total: Number(updated.total ?? invoice.total),
                amount_paid: Number(updated.amount_paid ?? invoice.amount_paid),
                balance_due: Number(updated.balance_due ?? invoice.balance_due),
                status: String(updated.status ?? invoice.status)
              }
            : invoice
        )
      );
    }

    closeEditItemModal();
  }

  function getParentLabel(parentId: string | null): string {
    if (!parentId) {
      return "-";
    }

    const parent = safeParents.find((row) => row.id === parentId);
    return parent ? parent.full_name ?? parent.email : "Unknown parent";
  }

  function getStudentLabel(studentId: string | null): string {
    if (!studentId) {
      return "-";
    }

    const student = safeStudents.find((row) => row.id === studentId);
    return student ? `${student.first_name} ${student.last_name}` : "Unknown student";
  }

  function getFeePlanLabel(feePlanId: string): string {
    const feePlan = feePlans.find((row) => row.id === feePlanId);
    return feePlan ? `${feePlan.name} (${feePlan.currency} ${feePlan.amount})` : "Unknown fee plan";
  }

  const cardStyle = { background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16 } as const;
  const inputStyle = { padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 } as const;
  const primaryButtonStyle = { border: 0, borderRadius: 8, background: "#0f243d", color: "#fff", padding: "8px 10px", cursor: "pointer" } as const;

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
      <form onSubmit={createFeePlan} style={{ ...cardStyle, display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Create Fee Plan</h2>
        <input value={planName} onChange={(event) => setPlanName(event.target.value)} placeholder="Plan name" required style={inputStyle} />
        <select value={planCycle} onChange={(event) => setPlanCycle(event.target.value)} style={inputStyle}>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="term">Term</option>
          <option value="yearly">Yearly</option>
          <option value="custom">Custom</option>
        </select>
        <input value={planAmount} onChange={(event) => setPlanAmount(event.target.value)} type="number" min={0} step="0.01" placeholder="Amount" required style={inputStyle} />
        <input value={planCurrency} onChange={(event) => setPlanCurrency(event.target.value)} placeholder="Currency (e.g. USD)" maxLength={5} style={inputStyle} />
        <button type="submit" style={primaryButtonStyle}>Create Fee Plan</button>
      </form>

      <form onSubmit={createFeeStructure} style={{ ...cardStyle, display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Tie Student Fee Structure</h2>
        <select value={structureStudentId} onChange={(event) => setStructureStudentId(event.target.value)} required style={inputStyle}>
          <option value="">Select student</option>
          {safeStudents.map((student) => (
            <option key={student.id} value={student.id}>{student.first_name} {student.last_name}</option>
          ))}
        </select>
        <select value={structureFeePlanId} onChange={(event) => setStructureFeePlanId(event.target.value)} required style={inputStyle}>
          <option value="">Select monthly fee plan</option>
          {feePlans.filter((plan) => plan.billing_cycle === "monthly").map((plan) => (
            <option key={plan.id} value={plan.id}>{plan.name} ({plan.currency} {plan.amount})</option>
          ))}
        </select>
        <input value={structureStartDate} onChange={(event) => setStructureStartDate(event.target.value)} type="date" style={inputStyle} />
        <input value={structureEndDate} onChange={(event) => setStructureEndDate(event.target.value)} type="date" style={inputStyle} />
        <input value={structureBillingDay} onChange={(event) => setStructureBillingDay(event.target.value)} type="number" min={1} max={28} placeholder="Billing day (1-28)" style={inputStyle} />
        <input value={structureNotes} onChange={(event) => setStructureNotes(event.target.value)} placeholder="Notes" style={inputStyle} />
        <button type="submit" style={primaryButtonStyle}>Save Fee Structure</button>
      </form>

      <form onSubmit={runMonthlyGeneration} style={{ ...cardStyle, display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Generate Monthly Invoices</h2>
        <input value={generateMonth} onChange={(event) => setGenerateMonth(event.target.value)} type="date" style={inputStyle} />
        <button type="submit" style={primaryButtonStyle}>Generate Now</button>
        {generationResult ? <p style={{ margin: 0, color: "#1b5e20" }}>{generationResult}</p> : null}
      </form>

      <form onSubmit={createInvoice} style={{ ...cardStyle, display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Create Invoice</h2>
        <select value={invoiceFeePlanId} onChange={(event) => setInvoiceFeePlanId(event.target.value)} style={inputStyle}>
          <option value="">Select fee plan (optional)</option>
          {feePlans.map((row) => (
            <option key={row.id} value={row.id}>{row.name} ({row.currency} {row.amount})</option>
          ))}
        </select>
        <select value={invoiceParentId} onChange={(event) => setInvoiceParentId(event.target.value)} style={inputStyle}>
          <option value="">Select parent (optional)</option>
          {safeParents.map((row) => (
            <option key={row.id} value={row.id}>{row.full_name ?? row.email}</option>
          ))}
        </select>
        <select value={invoiceStudentId} onChange={(event) => setInvoiceStudentId(event.target.value)} style={inputStyle}>
          <option value="">Select student (optional)</option>
          {safeStudents.map((row) => (
            <option key={row.id} value={row.id}>{row.first_name} {row.last_name}</option>
          ))}
        </select>
        <input value={invoiceIssueDate} onChange={(event) => setInvoiceIssueDate(event.target.value)} type="date" style={inputStyle} />
        <input value={invoiceDueDate} onChange={(event) => setInvoiceDueDate(event.target.value)} type="date" style={inputStyle} />
        <input value={invoiceNotes} onChange={(event) => setInvoiceNotes(event.target.value)} placeholder="Notes (optional)" style={inputStyle} />
        <button type="submit" style={primaryButtonStyle}>Create Invoice</button>
      </form>
      </div>

      <div style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16, display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Payment Verification</h2>
        <p style={{ margin: 0, color: "#4e6280" }}>Parents submit payments. Admin verifies them here.</p>
      </div>

      <form onSubmit={addInvoiceItem} style={{ ...cardStyle, display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Add Invoice Item</h2>
        <select value={itemInvoiceId} onChange={(event) => setItemInvoiceId(event.target.value)} required style={inputStyle}>
          <option value="">Select invoice</option>
          {invoices.map((row) => (
            <option key={row.id} value={row.id}>{row.invoice_number}</option>
          ))}
        </select>
        <input value={itemDescription} onChange={(event) => setItemDescription(event.target.value)} placeholder="Description" required style={inputStyle} />
        <input value={itemQuantity} onChange={(event) => setItemQuantity(event.target.value)} type="number" min={0.01} step="0.01" placeholder="Quantity" required style={inputStyle} />
        <input value={itemUnitPrice} onChange={(event) => setItemUnitPrice(event.target.value)} type="number" min={0} step="0.01" placeholder="Unit price" required style={inputStyle} />
        <button type="submit" style={primaryButtonStyle}>Add Item</button>
      </form>

      {error ? <p style={{ margin: 0, color: "#a31621" }}>{error}</p> : null}

      <div style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0 }}>Student Fee Structures</h2>
        <div style={{ display: "grid", gap: 8 }}>
          {feeStructures.map((row) => (
            <div key={row.id} style={{ border: "1px solid #e0e8f5", borderRadius: 8, padding: 10 }}>
              <p style={{ margin: 0 }}>
                Student: {getStudentLabel(row.student_id)}
              </p>
              <p style={{ margin: "4px 0", color: "#4e6280" }}>
                Plan: {getFeePlanLabel(row.fee_plan_id)}
              </p>
              <p style={{ margin: "4px 0", color: "#4e6280" }}>
                Start: {row.start_date} | End: {row.end_date ?? "-"} | Billing day: {row.billing_day}
              </p>
            </div>
          ))}
          {feeStructures.length === 0 ? <p style={{ margin: 0 }}>No student fee structures yet.</p> : null}
        </div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0 }}>Invoices</h2>
        <div style={{ display: "grid", gap: 8 }}>
          {invoices.map((row) => (
            <div key={row.id} style={{ border: "1px solid #e0e8f5", borderRadius: 8, padding: 10 }}>
              <strong>{row.invoice_number}</strong>
              <p style={{ margin: "4px 0" }}>Parent: {getParentLabel(row.parent_id)}</p>
              <p style={{ margin: "4px 0" }}>Student: {getStudentLabel(row.student_id)}</p>
              <p style={{ margin: "4px 0", color: "#4e6280" }}>Items: {getInvoiceItemsCount(row.id)}</p>
              <p style={{ margin: "4px 0", color: "#4e6280" }}>
                Paid: {row.amount_paid} | Balance: {row.balance_due}
              </p>
              <p style={{ margin: 0, color: "#4e6280" }}>Status: {row.status} | Total: {row.total}</p>
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button type="button" onClick={() => openEditInvoiceModal(row)} style={{ border: "1px solid #9fb4d8", borderRadius: 6, background: "#f8fbff", padding: "4px 8px", cursor: "pointer" }}>
                  Edit Invoice
                </button>
                <button type="button" onClick={() => openDeleteInvoiceModal(row.id)} style={{ border: "1px solid #d8a0a0", borderRadius: 6, background: "#fff8f8", padding: "4px 8px", cursor: "pointer" }}>
                  Delete Invoice
                </button>
              </div>
              <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
                {getInvoiceItems(row.id).map((item) => (
                  <div key={item.id} style={{ border: "1px solid #e7edf7", borderRadius: 8, padding: 8 }}>
                    <p style={{ margin: 0 }}>{item.description}</p>
                    <p style={{ margin: "4px 0", color: "#4e6280" }}>
                      {item.quantity} x {item.unit_price} = {item.line_total}
                    </p>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button type="button" onClick={() => openEditItemModal(row.id, item)} style={{ border: "1px solid #9fb4d8", borderRadius: 6, background: "#f8fbff", padding: "4px 8px", cursor: "pointer" }}>
                        Edit
                      </button>
                      <button type="button" onClick={() => deleteInvoiceItem(row.id, item.id)} style={{ border: "1px solid #d8a0a0", borderRadius: 6, background: "#fff8f8", padding: "4px 8px", cursor: "pointer" }}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {invoices.length === 0 ? <p style={{ margin: 0 }}>No invoices yet.</p> : null}
        </div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0 }}>Recent Payments</h2>
        <div style={{ display: "grid", gap: 8 }}>
          {payments.map((row) => (
            <div key={row.id} style={{ border: "1px solid #e0e8f5", borderRadius: 8, padding: 10 }}>
              <p style={{ margin: 0 }}>Invoice: {invoices.find((invoice) => invoice.id === row.invoice_id)?.invoice_number ?? row.invoice_id}</p>
              <p style={{ margin: 0 }}>Amount: {row.amount}</p>
              <p style={{ margin: 0 }}>Receipt: {getReceiptNumber(row.id)}</p>
              <p style={{ margin: 0, color: "#4e6280" }}>Method: {row.payment_method} | Status: {row.status}</p>
              {row.status === "recorded" ? (
                <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                  <button type="button" onClick={() => verifyPayment(row.id, "confirmed")} style={{ border: "1px solid #8bbd9a", borderRadius: 6, background: "#f4fff7", padding: "4px 8px", cursor: "pointer" }}>
                    Verify
                  </button>
                  <button type="button" onClick={() => verifyPayment(row.id, "failed")} style={{ border: "1px solid #d8a0a0", borderRadius: 6, background: "#fff8f8", padding: "4px 8px", cursor: "pointer" }}>
                    Mark Failed
                  </button>
                </div>
              ) : null}
            </div>
          ))}
          {payments.length === 0 ? <p style={{ margin: 0 }}>No payments yet.</p> : null}
        </div>
      </div>

      {editingInvoiceId ? (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,36,61,0.45)", display: "grid", placeItems: "center", padding: 16, zIndex: 1000 }}>
          <form onSubmit={submitEditInvoice} style={{ width: "100%", maxWidth: 460, background: "#fff", borderRadius: 12, border: "1px solid #d5e0f0", padding: 16, display: "grid", gap: 10 }}>
            <h3 style={{ margin: 0 }}>Edit Invoice</h3>
            <input value={editInvoiceDueDate} onChange={(event) => setEditInvoiceDueDate(event.target.value)} type="date" style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }} />
            <select value={editInvoiceStatus} onChange={(event) => setEditInvoiceStatus(event.target.value)} style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }}>
              <option value="draft">Draft</option>
              <option value="issued">Issued</option>
              <option value="partial">Partial</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
              <option value="void">Void</option>
            </select>
            <input value={editInvoiceNotes} onChange={(event) => setEditInvoiceNotes(event.target.value)} placeholder="Notes" style={{ padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 }} />
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button type="button" onClick={closeEditInvoiceModal} style={{ border: "1px solid #9fb4d8", borderRadius: 8, background: "#f8fbff", padding: "8px 10px", cursor: "pointer" }}>
                Cancel
              </button>
              <button type="submit" style={{ border: 0, borderRadius: 8, background: "#0f243d", color: "#fff", padding: "8px 10px", cursor: "pointer" }}>
                Save Changes
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {editingItemId ? (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,36,61,0.45)", display: "grid", placeItems: "center", padding: 16, zIndex: 1000 }}>
          <form onSubmit={submitEditItem} style={{ width: "100%", maxWidth: 460, background: "#fff", borderRadius: 12, border: "1px solid #d5e0f0", padding: 16, display: "grid", gap: 10 }}>
            <h3 style={{ margin: 0 }}>Edit Invoice Item</h3>
            <input value={editItemDescription} onChange={(event) => setEditItemDescription(event.target.value)} required placeholder="Description" style={inputStyle} />
            <input value={editItemQuantity} onChange={(event) => setEditItemQuantity(event.target.value)} type="number" min={0.01} step="0.01" required placeholder="Quantity" style={inputStyle} />
            <input value={editItemUnitPrice} onChange={(event) => setEditItemUnitPrice(event.target.value)} type="number" min={0} step="0.01" required placeholder="Unit price" style={inputStyle} />
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button type="button" onClick={closeEditItemModal} style={{ border: "1px solid #9fb4d8", borderRadius: 8, background: "#f8fbff", padding: "8px 10px", cursor: "pointer" }}>
                Cancel
              </button>
              <button type="submit" style={primaryButtonStyle}>
                Save Item
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {deletingInvoiceId ? (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,36,61,0.45)", display: "grid", placeItems: "center", padding: 16, zIndex: 1000 }}>
          <div style={{ width: "100%", maxWidth: 420, background: "#fff", borderRadius: 12, border: "1px solid #d5e0f0", padding: 16, display: "grid", gap: 10 }}>
            <h3 style={{ margin: 0 }}>Delete Invoice</h3>
            <p style={{ margin: 0, color: "#4e6280" }}>This will also remove related items and payments. This action cannot be undone.</p>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button type="button" onClick={closeDeleteInvoiceModal} style={{ border: "1px solid #9fb4d8", borderRadius: 8, background: "#f8fbff", padding: "8px 10px", cursor: "pointer" }}>
                Cancel
              </button>
              <button type="button" onClick={confirmDeleteInvoice} style={{ border: 0, borderRadius: 8, background: "#8b1e1e", color: "#fff", padding: "8px 10px", cursor: "pointer" }}>
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
