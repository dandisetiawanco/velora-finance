"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Plus, Printer, Trash2 } from "lucide-react";
import { useVelora } from "@/features/VeloraContext";
import { TactileButton } from "@/components/ui/TactileButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { VeloraLogo } from "@/components/ui/VeloraLogo";
import { ErrorPanel, LoadingPanel } from "@/components/ui/ResilientStates";
import {
  calculateInvoiceTotals,
  formatFullDate,
  formatIDR,
  parseRupiahInput,
} from "@/lib/money";
import type { ClientWithTotals, InvoiceWithClient } from "@/types/finance";

interface InvoicesPayload {
  workspaceId: string;
  invoices: InvoiceWithClient[];
  clients: ClientWithTotals[];
}

interface DraftLine {
  description: string;
  quantity: number;
  unitPrice: number;
}

export function InvoicesPage() {
  const { isShowcaseMode, dataVersion, bumpDataVersion, pushToast } = useVelora();
  const bizWs = isShowcaseMode ? "showcase-business" : "business";

  const [data, setData] = useState<InvoicesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"list" | "editor">("list");

  // Editor form state matching FigCraft 09-02-invoice-editor-a4
  const [invoiceNumber, setInvoiceNumber] = useState("INV-2026-043");
  const [clientId, setClientId] = useState("");
  const [projectTitle, setProjectTitle] = useState("Design System Architecture & Handoff");
  const [issueDate, setIssueDate] = useState("2026-11-30");
  const [dueDate, setDueDate] = useState("2026-12-14");
  const [discountPercent, setDiscountPercent] = useState(5);
  const [taxPercent, setTaxPercent] = useState(11);
  const [notes, setNotes] = useState(
    "Manual transfer instructions: Bank Nusantara Studio Ledger #NGP-8840 (Fictional sample account)."
  );
  const [lines, setLines] = useState<DraftLine[]>([
    { description: "Design System Architecture & Token Audit", quantity: 1, unitPrice: 12000000 },
    { description: "Responsive Prototype & Handoff Workshop", quantity: 2, unitPrice: 2800000 },
  ]);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setError(null);
    fetch(`/api/invoices?workspaceId=${bizWs}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed to load invoices");
        return r.json();
      })
      .then((res: InvoicesPayload) => {
        setData(res);
        if (!clientId && res.clients[0]) {
          setClientId(res.clients[0].id);
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load invoices");
        setLoading(false);
      });
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bizWs, dataVersion]);

  const liveTotals = useMemo(() => {
    try {
      return calculateInvoiceTotals(
        lines.map((l) => ({
          quantity: Math.max(1, Math.round(l.quantity || 1)),
          unitPrice: Math.max(0, Math.round(l.unitPrice || 0)),
        })),
        Math.min(100, Math.max(0, Math.round(discountPercent || 0))),
        Math.min(100, Math.max(0, Math.round(taxPercent || 0)))
      );
    } catch {
      return {
        lineAmounts: lines.map(() => 0),
        subtotal: 0,
        discountAmount: 0,
        taxableBase: 0,
        taxAmount: 0,
        totalAmount: 0,
      };
    }
  }, [lines, discountPercent, taxPercent]);

  const openEditorWithInvoice = (inv?: InvoiceWithClient) => {
    if (inv) {
      setInvoiceNumber(inv.invoiceNumber);
      setClientId(inv.clientId);
      setProjectTitle(inv.projectTitle);
      setIssueDate(inv.issueDate);
      setDueDate(inv.dueDate);
      setDiscountPercent(inv.discountPercent);
      setTaxPercent(inv.taxPercent);
      setNotes(inv.notes);
      setLines(
        inv.items.map((it) => ({
          description: it.description,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
        }))
      );
    } else {
      const nextNum = 43 + (data?.invoices.length ?? 0);
      setInvoiceNumber(`INV-2026-0${nextNum}`);
    }
    setMode("editor");
  };

  const handleSaveInvoice = async (status: "draft" | "pending") => {
    setSaving(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: bizWs,
          clientId: clientId || data?.clients[0]?.id,
          invoiceNumber,
          projectTitle,
          issueDate,
          dueDate,
          status,
          discountPercent,
          taxPercent,
          notes,
          items: lines,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Could not save invoice");
      bumpDataVersion();
      pushToast(
        `Saved ${invoiceNumber} (${formatIDR(payload.totals.totalAmount)})`,
        status === "pending"
          ? "Saved as Pending. External email delivery is deferred in this release."
          : "Saved as draft in local SQLite ledger.",
        "success"
      );
      setMode("list");
    } catch (err) {
      pushToast("Invoice save failed", err instanceof Error ? err.message : "Error", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (
    inv: InvoiceWithClient,
    status: "draft" | "pending" | "paid" | "overdue"
  ) => {
    const res = await fetch(`/api/invoices/${inv.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId: bizWs, status }),
    });
    if (res.ok) {
      bumpDataVersion();
      pushToast(
        `${inv.invoiceNumber} marked ${status}`,
        "Studio AR totals recalculated immediately.",
        "success"
      );
    }
  };

  if (loading && !data) return <LoadingPanel label="Loading studio invoices..." />;
  if (error || !data) return <ErrorPanel message={error ?? "Invoices unavailable"} onRetry={load} />;

  const selectedClient = data.clients.find((c) => c.id === clientId) ?? data.clients[0];

  if (mode === "editor") {
    return (
      <div>
        <div className="vl-page-header no-print">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <TactileButton
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft size={15} />}
              onClick={() => setMode("list")}
            >
              Back to Invoices
            </TactileButton>
            <div>
              <h1 className="vl-h1" style={{ fontSize: 22 }}>
                Editor: {invoiceNumber}
              </h1>
              <p className="vl-subtitle">
                Exact integer IDR calculations with print-friendly A4 preview
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <TactileButton
              variant="outline"
              leftIcon={<Printer size={16} />}
              onClick={() => window.print()}
            >
              Print / Save PDF
            </TactileButton>
            <TactileButton
              variant="lime"
              isLoading={saving}
              onClick={() => handleSaveInvoice("draft")}
            >
              Save Draft
            </TactileButton>
            <TactileButton
              variant="orange"
              isLoading={saving}
              onClick={() => handleSaveInvoice("pending")}
            >
              Save as Pending
            </TactileButton>
          </div>
        </div>

        <div className="vl-grid-2" style={{ alignItems: "start" }}>
          {/* Left Panel: Editable Form Controls */}
          <div className="vl-card no-print" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Invoice Details &amp; Line Items</h2>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div className="vl-field">
                <label htmlFor="inv-num" className="vl-label">
                  Invoice Number
                </label>
                <input
                  id="inv-num"
                  className="vl-input"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                />
              </div>
              <div className="vl-field">
                <label htmlFor="inv-client" className="vl-label">
                  Client
                </label>
                <select
                  id="inv-client"
                  className="vl-select"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                >
                  {data.clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="vl-field">
              <label htmlFor="inv-proj" className="vl-label">
                Project Title
              </label>
              <input
                id="inv-proj"
                className="vl-input"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div className="vl-field">
                <label htmlFor="inv-issue" className="vl-label">
                  Issue Date
                </label>
                <input
                  id="inv-issue"
                  type="date"
                  className="vl-input"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                />
              </div>
              <div className="vl-field">
                <label htmlFor="inv-due" className="vl-label">
                  Due Date
                </label>
                <input
                  id="inv-due"
                  type="date"
                  className="vl-input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            <div>
              <div className="vl-label-upper" style={{ marginBottom: 8 }}>
                Line Items (Editable)
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {lines.map((line, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "minmax(0, 1fr) 74px 140px auto",
                      gap: 8,
                      alignItems: "center",
                    }}
                  >
                    <input
                      aria-label={`Line item ${idx + 1} description`}
                      className="vl-input"
                      value={line.description}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l, i) => (i === idx ? { ...l, description: e.target.value } : l))
                        )
                      }
                    />
                    <input
                      aria-label={`Line item ${idx + 1} quantity`}
                      type="number"
                      min={1}
                      className="vl-input tabular-nums"
                      value={line.quantity}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l, i) =>
                            i === idx
                              ? { ...l, quantity: Math.max(1, Number.parseInt(e.target.value, 10) || 1) }
                              : l
                          )
                        )
                      }
                    />
                    <input
                      aria-label={`Line item ${idx + 1} unit price`}
                      type="text"
                      inputMode="numeric"
                      className="vl-input tabular-nums"
                      value={line.unitPrice.toLocaleString("id-ID")}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l, i) =>
                            i === idx ? { ...l, unitPrice: parseRupiahInput(e.target.value) } : l
                          )
                        )
                      }
                    />
                    <button
                      type="button"
                      aria-label={`Remove line item ${idx + 1}`}
                      disabled={lines.length <= 1}
                      onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                      className="vl-btn vl-btn-ghost vl-btn-icon"
                      style={{ minWidth: 38, minHeight: 38, color: "var(--semantic-expense-text)" }}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [
                    ...prev,
                    { description: "Additional Consulting Sprint", quantity: 1, unitPrice: 2500000 },
                  ])
                }
                style={{
                  marginTop: 10,
                  background: "none",
                  border: "none",
                  padding: 0,
                  color: "var(--brand-meta-blue)",
                  fontWeight: 700,
                  fontSize: 13.5,
                  fontFamily: "inherit",
                }}
              >
                + Add another line item
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div className="vl-field">
                <label htmlFor="inv-disc" className="vl-label">
                  Discount (%)
                </label>
                <input
                  id="inv-disc"
                  type="number"
                  min={0}
                  max={100}
                  className="vl-input tabular-nums"
                  value={discountPercent}
                  onChange={(e) =>
                    setDiscountPercent(Math.min(100, Math.max(0, Number.parseInt(e.target.value, 10) || 0)))
                  }
                />
              </div>
              <div className="vl-field">
                <label htmlFor="inv-tax" className="vl-label">
                  PPN VAT (%)
                </label>
                <input
                  id="inv-tax"
                  type="number"
                  min={0}
                  max={100}
                  className="vl-input tabular-nums"
                  value={taxPercent}
                  onChange={(e) =>
                    setTaxPercent(Math.min(100, Math.max(0, Number.parseInt(e.target.value, 10) || 0)))
                  }
                />
              </div>
            </div>

            <div className="vl-field">
              <label htmlFor="inv-notes" className="vl-label">
                Payment Instructions
              </label>
              <textarea
                id="inv-notes"
                className="vl-textarea"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 11,
                background: "var(--surface-subtle)",
                fontSize: 12,
                color: "var(--text-muted)",
              }}
            >
              Demo Notice: Calculations use exact integer IDR arithmetic. External email dispatch, payment gateways, and e-Faktur tax filings are not connected in this release.
            </div>
          </div>

          {/* Right Panel: Print-Friendly A4 Invoice Preview matching FigCraft 09-02 */}
          <div
            className="vl-card"
            style={{
              backgroundColor: "#FFFFFF",
              color: "#101828",
              padding: "32px 30px",
              borderColor: "#CBD5E1",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
              <VeloraLogo variant="light" size={26} />
              <div style={{ textAlign: "right" }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>NGOPREK DIGITAL STUDIO</div>
                <div style={{ fontSize: 12, color: "#475569" }}>ngoprekdigital.site | Jakarta, ID</div>
              </div>
            </div>

            <div
              style={{
                marginTop: 24,
                paddingBottom: 14,
                borderBottom: "2px solid #101828",
              }}
            >
              <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em" }}>
                INVOICE #{invoiceNumber}
              </div>
              <div style={{ fontSize: 12.5, color: "#475569", marginTop: 4 }}>
                Issued: {formatFullDate(issueDate)} | Due: {formatFullDate(dueDate)} | Currency: IDR
              </div>
            </div>

            <div style={{ marginTop: 18, fontSize: 13 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#64748B", letterSpacing: "0.05em" }}>
                BILL TO:
              </div>
              <div style={{ fontWeight: 700, marginTop: 4 }}>
                {selectedClient?.name ?? "PT Nusantara Retail"} (Fictional Sample Client)
              </div>
              <div style={{ color: "#475569" }}>
                {selectedClient?.address}, {selectedClient?.city}
              </div>
              <div style={{ color: "#475569" }}>{selectedClient?.contactEmail}</div>
            </div>

            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                marginTop: 22,
                fontSize: 13,
              }}
            >
              <thead>
                <tr style={{ borderBottom: "1px solid #CBD5E1", color: "#64748B", fontSize: 11 }}>
                  <th style={{ textAlign: "left", padding: "8px 0" }}>DESCRIPTION</th>
                  <th style={{ textAlign: "center", padding: "8px 6px" }}>QTY</th>
                  <th style={{ textAlign: "right", padding: "8px 6px" }}>UNIT PRICE</th>
                  <th style={{ textAlign: "right", padding: "8px 0" }}>AMOUNT</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line, idx) => (
                  <tr key={idx} style={{ borderBottom: "1px solid #E2E8F0" }}>
                    <td style={{ padding: "10px 0", fontWeight: 600 }}>{line.description}</td>
                    <td className="tabular-nums" style={{ textAlign: "center", padding: "10px 6px" }}>
                      {line.quantity}
                    </td>
                    <td className="tabular-nums" style={{ textAlign: "right", padding: "10px 6px" }}>
                      {formatIDR(line.unitPrice)}
                    </td>
                    <td className="tabular-nums" style={{ textAlign: "right", padding: "10px 0", fontWeight: 700 }}>
                      {formatIDR(liveTotals.lineAmounts[idx] ?? 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div
              className="tabular-nums"
              style={{
                marginTop: 20,
                display: "flex",
                flexDirection: "column",
                gap: 8,
                fontSize: 13.5,
                maxWidth: 320,
                marginLeft: "auto",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#475569" }}>Subtotal:</span>
                <strong>{formatIDR(liveTotals.subtotal)}</strong>
              </div>
              {discountPercent > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#475569" }}>Discount ({discountPercent}%):</span>
                  <strong style={{ color: "#C81E1E" }}>-{formatIDR(liveTotals.discountAmount)}</strong>
                </div>
              )}
              {taxPercent > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#475569" }}>PPN ({taxPercent}% illustrative):</span>
                  <strong>+{formatIDR(liveTotals.taxAmount)}</strong>
                </div>
              )}
            </div>

            <div
              style={{
                marginTop: 18,
                padding: "16px 20px",
                borderRadius: 14,
                backgroundColor: "#0866FF",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.05em" }}>
                TOTAL AMOUNT DUE (IDR)
              </span>
              <span className="tabular-nums" style={{ fontSize: 24, fontWeight: 800 }}>
                {formatIDR(liveTotals.totalAmount)}
              </span>
            </div>

            <p style={{ margin: "20px 0 0", fontSize: 11.5, color: "#64748B", lineHeight: 1.5 }}>
              {notes} Sample agency invoice generated by VELORA (not an audited tax invoice or e-Faktur filing).
            </p>
          </div>
        </div>
      </div>
    );
  }

  const paidTotal = data.invoices
    .filter((i) => i.status === "paid")
    .reduce((s, i) => s + i.totalAmount, 0);
  const openTotal = data.invoices
    .filter((i) => i.status === "pending" || i.status === "overdue")
    .reduce((s, i) => s + i.totalAmount, 0);

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">Invoices | Ngoprek Digital Studio</h1>
          <p className="vl-subtitle">
            Create draft invoices with exact line-item totals, track status, and print A4 statements.
          </p>
        </div>
        <TactileButton
          variant="orange"
          onClick={() => openEditorWithInvoice()}
          leftIcon={<Plus size={16} strokeWidth={2.8} />}
        >
          New Invoice
        </TactileButton>
      </div>

      <section className="vl-kpi-grid-4" aria-label="Invoice totals">
        <div className="vl-card">
          <div className="vl-label-upper">Total Invoices</div>
          <div className="vl-kpi-value tabular-nums">{data.invoices.length} Documents</div>
        </div>
        <div className="vl-card vl-card-border-green">
          <div className="vl-label-upper" style={{ color: "var(--semantic-income-text)" }}>
            Paid Receivables
          </div>
          <div className="vl-kpi-value tabular-nums" style={{ color: "var(--semantic-income-text)" }}>
            {formatIDR(paidTotal)}
          </div>
        </div>
        <div className="vl-card-yellow">
          <div style={{ fontSize: 11, fontWeight: 800, color: "#101828" }}>OPEN RECEIVABLES (AR)</div>
          <div className="vl-kpi-value tabular-nums" style={{ color: "#101828" }}>
            {formatIDR(openTotal)}
          </div>
        </div>
        <div className="vl-card">
          <div className="vl-label-upper">Active Clients</div>
          <div className="vl-kpi-value tabular-nums">{data.clients.length} Studios</div>
        </div>
      </section>

      <div className="vl-card">
        <div className="vl-table-wrap">
          <table className="vl-table">
            <thead>
              <tr>
                <th scope="col">Invoice #</th>
                <th scope="col">Client</th>
                <th scope="col">Project</th>
                <th scope="col">Due Date</th>
                <th scope="col" style={{ textAlign: "right" }}>
                  Total (IDR)
                </th>
                <th scope="col">Status</th>
                <th scope="col" style={{ textAlign: "right" }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {data.invoices.map((inv) => (
                <tr key={inv.id}>
                  <td style={{ fontWeight: 800 }}>{inv.invoiceNumber}</td>
                  <td style={{ fontWeight: 600 }}>{inv.clientName}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{inv.projectTitle}</td>
                  <td style={{ color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                    {formatFullDate(inv.dueDate)}
                  </td>
                  <td className="tabular-nums" style={{ textAlign: "right", fontWeight: 800 }}>
                    {formatIDR(inv.totalAmount)}
                  </td>
                  <td>
                    <select
                      aria-label={`Update status for ${inv.invoiceNumber}`}
                      value={inv.status}
                      onChange={(e) =>
                        handleStatusChange(
                          inv,
                          e.target.value as "draft" | "pending" | "paid" | "overdue"
                        )
                      }
                      className="vl-period-select"
                      style={{ minHeight: 34, fontSize: 12.5 }}
                    >
                      <option value="draft">Draft</option>
                      <option value="pending">Pending</option>
                      <option value="paid">+ Paid</option>
                      <option value="overdue">x Overdue</option>
                    </select>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <TactileButton
                      variant="outline"
                      size="xs"
                      onClick={() => openEditorWithInvoice(inv)}
                    >
                      A4 Preview
                    </TactileButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
