"use client";

import { FormEvent, useState } from "react";

type InvoiceRow = {
  id: string;
  invoice_number: string;
  issue_date: string;
  due_date: string | null;
  status: string;
  subtotal: number;
  total: number;
  amount_paid: number;
  balance_due: number;
  student_id: string | null;
};

type PaymentRow = {
  id: string;
  invoice_id: string;
  amount: number;
  payment_method: string;
  payment_date: string;
  status: string;
};

type InvoiceItemRow = {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

type ParentBillingManagerProps = {
  schoolId: string;
  invoices: InvoiceRow[];
  payments: PaymentRow[];
  invoiceItems: InvoiceItemRow[];
  studentNameById: Record<string, string>;
  receiptByPaymentId: Record<string, string>;
};

export function ParentBillingManager({
  schoolId,
  invoices: initialInvoices,
  payments: initialPayments,
  invoiceItems,
  studentNameById,
  receiptByPaymentId
}: ParentBillingManagerProps) {
  const [invoices, setInvoices] = useState(initialInvoices);
  const [payments, setPayments] = useState(initialPayments);
  const [error, setError] = useState<string | null>(null);

  const [payInvoiceId, setPayInvoiceId] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("bank_transfer");
  const [payDate, setPayDate] = useState("");
  const [payReference, setPayReference] = useState("");

  const cardStyle = { background: "#fff", border: "1px solid #d5e0f0", borderRadius: 12, padding: 14 } as const;
  const inputStyle = { padding: "8px 10px", border: "1px solid #bfd0e8", borderRadius: 8 } as const;
  const primaryButtonStyle = { border: 0, borderRadius: 8, background: "#0f243d", color: "#fff", padding: "8px 10px", cursor: "pointer" } as const;

  async function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!payInvoiceId) {
      setError("Select an invoice.");
      return;
    }

    const response = await fetch(`/api/schools/${schoolId}/invoices/${payInvoiceId}/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: Number(payAmount),
        paymentMethod: payMethod,
        paymentDate: payDate || null,
        reference: payReference || null
      })
    });

    const body = await response.json();
    if (!response.ok) {
      setError(body?.error?.message ?? "Failed to submit payment.");
      return;
    }

    setPayments((prev) => [body.data, ...prev]);

    const updated = body?.meta?.invoice as
      | { id: string; status?: string; total?: number; amount_paid?: number; balance_due?: number }
      | undefined;

    if (updated?.id) {
      setInvoices((prev) =>
        prev.map((invoice) =>
          invoice.id === updated.id
            ? {
                ...invoice,
                status: String(updated.status ?? invoice.status),
                total: Number(updated.total ?? invoice.total),
                amount_paid: Number(updated.amount_paid ?? invoice.amount_paid),
                balance_due: Number(updated.balance_due ?? invoice.balance_due)
              }
            : invoice
        )
      );
    }

    setPayInvoiceId("");
    setPayAmount("");
    setPayMethod("bank_transfer");
    setPayDate("");
    setPayReference("");
  }

  return (
    <section style={{ display: "grid", gap: 12 }}>
      <form onSubmit={submitPayment} style={{ ...cardStyle, display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Make Payment</h2>
        <select value={payInvoiceId} onChange={(event) => setPayInvoiceId(event.target.value)} required style={inputStyle}>
          <option value="">Select invoice</option>
          {invoices.filter((row) => row.balance_due > 0).map((invoice) => (
            <option key={invoice.id} value={invoice.id}>
              {invoice.invoice_number} - Balance {invoice.balance_due}
            </option>
          ))}
        </select>
        <input value={payAmount} onChange={(event) => setPayAmount(event.target.value)} type="number" min={0.01} step="0.01" placeholder="Amount" required style={inputStyle} />
        <select value={payMethod} onChange={(event) => setPayMethod(event.target.value)} style={inputStyle}>
          <option value="bank_transfer">Bank Transfer</option>
          <option value="cash">Cash</option>
          <option value="card">Card</option>
          <option value="other">Other</option>
        </select>
        <input value={payDate} onChange={(event) => setPayDate(event.target.value)} type="date" style={inputStyle} />
        <input value={payReference} onChange={(event) => setPayReference(event.target.value)} placeholder="Reference" style={inputStyle} />
        <button type="submit" style={primaryButtonStyle}>
          Submit Payment
        </button>
      </form>

      {error ? <p style={{ margin: 0, color: "#a31621" }}>{error}</p> : null}

      {invoices.map((invoice) => {
        const items = invoiceItems.filter((row) => row.invoice_id === invoice.id);
        const invoicePayments = payments.filter((row) => row.invoice_id === invoice.id);

        return (
          <article key={invoice.id} style={cardStyle}>
            <h2 style={{ margin: 0 }}>{invoice.invoice_number}</h2>
            <p style={{ margin: "6px 0", color: "#4e6280" }}>
              Student: {invoice.student_id ? studentNameById[invoice.student_id] ?? "Unknown student" : "-"}
            </p>
            <p style={{ margin: "6px 0", color: "#4e6280" }}>
              Issue: {invoice.issue_date} | Due: {invoice.due_date ?? "-"} | Status: {invoice.status}
            </p>
            <p style={{ margin: "6px 0" }}>
              Subtotal: {invoice.subtotal} | Total: {invoice.total}
            </p>
            <p style={{ margin: "6px 0", color: "#4e6280" }}>
              Paid: {invoice.amount_paid} | Remaining Balance: {invoice.balance_due}
            </p>

            <div style={{ marginTop: 10 }}>
              <strong>Items</strong>
              <div style={{ display: "grid", gap: 6, marginTop: 6 }}>
                {items.map((item) => (
                  <div key={item.id} style={{ border: "1px solid #e0e8f5", borderRadius: 8, padding: 8 }}>
                    <p style={{ margin: 0 }}>{item.description}</p>
                    <p style={{ margin: 0, color: "#4e6280" }}>
                      {item.quantity} x {item.unit_price} = {item.line_total}
                    </p>
                  </div>
                ))}
                {items.length === 0 ? <p style={{ margin: 0, color: "#4e6280" }}>No items on this invoice.</p> : null}
              </div>
            </div>

            <div style={{ marginTop: 10 }}>
              <strong>Payments</strong>
              <div style={{ display: "grid", gap: 6, marginTop: 6 }}>
                {invoicePayments.map((payment) => (
                  <div key={payment.id} style={{ border: "1px solid #e0e8f5", borderRadius: 8, padding: 8 }}>
                    <p style={{ margin: 0 }}>
                      Amount: {payment.amount} | {payment.payment_method}
                    </p>
                    <p style={{ margin: 0, color: "#4e6280" }}>
                      Date: {payment.payment_date} | Status: {payment.status} | Receipt: {receiptByPaymentId[payment.id] ?? "Pending verification"}
                    </p>
                  </div>
                ))}
                {invoicePayments.length === 0 ? <p style={{ margin: 0, color: "#4e6280" }}>No payments submitted yet.</p> : null}
              </div>
            </div>
          </article>
        );
      })}

      {invoices.length === 0 ? <p style={{ margin: 0, color: "#4e6280" }}>No invoices available for your linked children.</p> : null}
    </section>
  );
}
