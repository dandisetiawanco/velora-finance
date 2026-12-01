"use client";

import React, { useEffect, useState } from "react";
import { Edit3, Plus, Trash2 } from "lucide-react";
import { useVelora } from "@/features/VeloraContext";
import { TactileButton } from "@/components/ui/TactileButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { ErrorPanel, LoadingPanel } from "@/components/ui/ResilientStates";
import { formatIDR, parseRupiahInput } from "@/lib/money";
import type { BudgetWithUsage, CategoryRecord } from "@/types/finance";

interface BudgetsPayload {
  period: string;
  budgets: BudgetWithUsage[];
  categories: CategoryRecord[];
  bills: Array<{ id: string; name: string; category: string; amount: number; nextDueDate: string }>;
  totalAllocated: number;
  totalSpent: number;
  remaining: number;
  overCount: number;
  nearLimitCount: number;
}

export function BudgetsPage() {
  const { workspaceId, period, dataVersion, bumpDataVersion, pushToast } = useVelora();
  const [data, setData] = useState<BudgetsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BudgetWithUsage | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [amountStr, setAmountStr] = useState("");
  const [threshold, setThreshold] = useState("85");
  const [rollover, setRollover] = useState(false);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const loadBudgets = () => {
    setError(null);
    fetch(`/api/budgets?workspaceId=${workspaceId}&period=${period}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed to load budgets");
        return r.json();
      })
      .then((res: BudgetsPayload) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load budgets");
        setLoading(false);
      });
  };

  useEffect(() => {
    loadBudgets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, period, dataVersion]);

  const openCreate = () => {
    setEditing(null);
    setCategoryId(data?.categories[0]?.id ?? "");
    setAmountStr("1.500.000");
    setThreshold("85");
    setRollover(false);
    setNotes("");
    setModalOpen(true);
  };

  const openEdit = (b: BudgetWithUsage) => {
    setEditing(b);
    setCategoryId(b.categoryId);
    setAmountStr(b.amount.toLocaleString("id-ID"));
    setThreshold(String(b.alertThreshold));
    setRollover(b.rollover);
    setNotes(b.notes);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseRupiahInput(amountStr);
    if (amount < 10000) {
      pushToast("Invalid amount", "Enter an amount greater than Rp 10.000.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = editing
        ? await fetch(`/api/budgets/${editing.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              workspaceId,
              amount,
              alertThreshold: Number.parseInt(threshold, 10) || 85,
              rollover,
              notes,
            }),
          })
        : await fetch("/api/budgets", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              workspaceId,
              categoryId,
              period,
              amount,
              alertThreshold: Number.parseInt(threshold, 10) || 85,
              rollover,
              notes,
            }),
          });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Could not save budget");
      setModalOpen(false);
      bumpDataVersion();
      pushToast(
        editing ? "Budget updated" : "Budget saved",
        `Monthly cap set to ${formatIDR(amount)} for ${period}.`,
        "success"
      );
    } catch (err) {
      pushToast("Save failed", err instanceof Error ? err.message : "Error", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (b: BudgetWithUsage) => {
    const res = await fetch(`/api/budgets/${b.id}?workspaceId=${workspaceId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      bumpDataVersion();
      pushToast(`Removed ${b.categoryName} budget`, "Budget cap removed for this period.", "warning");
    }
  };

  if (loading && !data) return <LoadingPanel label="Loading monthly budgets..." />;
  if (error || !data) return <ErrorPanel message={error ?? "Failed to load budgets"} onRetry={loadBudgets} />;

  const overallPct =
    data.totalAllocated > 0
      ? Math.round((data.totalSpent * 1000) / data.totalAllocated) / 10
      : 0;

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">Budget Management | {period}</h1>
          <p className="vl-subtitle">
            Spending progress reconciles automatically whenever transactions are added, edited, or deleted.
          </p>
        </div>
        <TactileButton
          variant="orange"
          onClick={openCreate}
          leftIcon={<Plus size={16} strokeWidth={2.8} />}
        >
          Create Budget
        </TactileButton>
      </div>

      {/* 4 Top Summary Cards matching FigCraft 06-01-budgets */}
      <section className="vl-kpi-grid-4" aria-label="Monthly budget summary">
        <div className="vl-card-hero-blue" style={{ padding: "18px 20px" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#DCEBFF", letterSpacing: "0.05em" }}>
            TOTAL ALLOCATED BUDGET
          </div>
          <div className="vl-kpi-value" style={{ color: "#FFFFFF" }}>
            <AnimatedCounter value={data.totalAllocated} />
          </div>
        </div>

        <div className="vl-card">
          <div className="vl-label-upper">Spent This Month ({overallPct.toFixed(1)}%)</div>
          <div className="vl-kpi-value">
            <AnimatedCounter value={data.totalSpent} />
          </div>
        </div>

        <div className="vl-card vl-card-border-green">
          <div className="vl-label-upper" style={{ color: "var(--semantic-income-text)" }}>
            Remaining Budget
          </div>
          <div
            className="vl-kpi-value"
            style={{
              color:
                data.remaining >= 0
                  ? "var(--semantic-income-text)"
                  : "var(--semantic-expense-text)",
            }}
          >
            <AnimatedCounter value={data.remaining} />
          </div>
        </div>

        <div className="vl-card-yellow" style={{ padding: "18px 20px" }}>
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.05em", color: "#101828" }}>
            OVERSPENDING ALERT
          </div>
          <div className="vl-kpi-value tabular-nums" style={{ fontSize: 21, color: "#101828" }}>
            {data.overCount} Over | {data.nearLimitCount} Near Limit
          </div>
        </div>
      </section>

      {/* Budget Category Cards Grid */}
      <section className="vl-grid-3" aria-label="Category budgets">
        {data.budgets.map((b) => {
          const borderClass =
            b.state === "exceeded"
              ? "vl-card vl-card-border-red"
              : b.state === "near_limit"
              ? "vl-card vl-card-border-amber"
              : "vl-card";

          const barColor =
            b.state === "exceeded"
              ? "#EF4444"
              : b.state === "near_limit"
              ? "#F59E0B"
              : b.categoryColor;

          return (
            <div key={b.id} className={borderClass} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{b.categoryName}</h2>
                {b.state === "exceeded" ? (
                  <StatusBadge tone="red">x Over {b.utilizationPercent.toFixed(0)}%</StatusBadge>
                ) : b.state === "near_limit" ? (
                  <StatusBadge tone="yellow">! Near Limit {b.utilizationPercent.toFixed(1)}%</StatusBadge>
                ) : b.state === "fixed" ? (
                  <StatusBadge tone="blue">Fixed 100%</StatusBadge>
                ) : (
                  <StatusBadge tone="mint">+ On Track {b.utilizationPercent.toFixed(0)}%</StatusBadge>
                )}
              </div>

              <div
                className="tabular-nums"
                style={{
                  fontSize: 20,
                  fontWeight: 800,
                  color: b.state === "exceeded" ? "var(--semantic-expense-text)" : "var(--text-primary)",
                }}
              >
                {formatIDR(b.spent)}{" "}
                <span style={{ fontSize: 14.5, fontWeight: 600, color: "var(--text-muted)" }}>
                  / {formatIDR(b.amount)}
                </span>
              </div>

              <div className="vl-progress-track">
                <div
                  className="vl-progress-fill"
                  style={{
                    width: `${Math.min(100, b.utilizationPercent)}%`,
                    backgroundColor: barColor,
                  }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  fontSize: 12.5,
                }}
              >
                <span
                  style={{
                    fontWeight: 600,
                    color:
                      b.remaining < 0
                        ? "var(--semantic-expense-text)"
                        : b.state === "near_limit"
                        ? "var(--semantic-warning)"
                        : "var(--text-secondary)",
                  }}
                >
                  {b.remaining < 0
                    ? `Exceeded by ${formatIDR(Math.abs(b.remaining))}`
                    : `${formatIDR(b.remaining)} remaining`}
                  {b.notes ? ` | ${b.notes}` : ""}
                </span>

                <div style={{ display: "inline-flex", gap: 4 }}>
                  <button
                    type="button"
                    aria-label={`Edit ${b.categoryName} budget`}
                    onClick={() => openEdit(b)}
                    className="vl-btn vl-btn-ghost vl-btn-xs"
                    style={{ padding: "0 6px" }}
                  >
                    <Edit3 size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${b.categoryName} budget`}
                    onClick={() => handleDelete(b)}
                    className="vl-btn vl-btn-ghost vl-btn-xs"
                    style={{ padding: "0 6px", color: "var(--semantic-expense-text)" }}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Upcoming Budgeted Expenses */}
      {data.bills.length > 0 && (
        <section className="vl-card">
          <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 800 }}>
            Upcoming Scheduled Expenses (Next 10 Days)
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {data.bills.slice(0, 4).map((bill) => (
              <div
                key={bill.id}
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  gap: 10,
                  padding: "10px 12px",
                  borderRadius: 11,
                  background: "var(--surface-subtle)",
                  fontSize: 13.5,
                }}
              >
                <span>
                  <strong style={{ marginRight: 10 }}>{bill.nextDueDate}</strong>
                  {bill.name} ({bill.category})
                </span>
                <strong className="tabular-nums">{formatIDR(bill.amount)}</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Create / Edit Budget Modal */}
      <ModalDialog
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.categoryName} Budget` : "Create Monthly Budget"}
        subtitle={`Period: ${period} | Reconciles automatically with expense transactions.`}
      >
        <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {!editing && (
            <div className="vl-field">
              <label htmlFor="bdg-cat" className="vl-label">
                Spending Category
              </label>
              <select
                id="bdg-cat"
                className="vl-select"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="vl-field">
            <label htmlFor="bdg-amt" className="vl-label">
              Monthly Budget Cap (IDR)
            </label>
            <div className="vl-currency-group">
              <span className="vl-currency-prefix">Rp</span>
              <input
                id="bdg-amt"
                type="text"
                inputMode="numeric"
                className="vl-currency-input"
                value={amountStr}
                onChange={(e) => {
                  const n = parseRupiahInput(e.target.value);
                  setAmountStr(n > 0 ? n.toLocaleString("id-ID") : "");
                }}
                required
              />
              <span className="vl-currency-suffix">IDR</span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="vl-field">
              <label htmlFor="bdg-thresh" className="vl-label">
                Near-Limit Alert (%)
              </label>
              <input
                id="bdg-thresh"
                type="number"
                min={50}
                max={100}
                className="vl-input"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
              />
            </div>
            <div className="vl-field">
              <label htmlFor="bdg-notes" className="vl-label">
                Notes
              </label>
              <input
                id="bdg-notes"
                className="vl-input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Alert set at 85%"
              />
            </div>
          </div>

          <label
            htmlFor="bdg-rollover"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "11px 14px",
              borderRadius: 11,
              background: "var(--surface-subtle)",
              border: "1px solid var(--border-default)",
              fontSize: 13.5,
              fontWeight: 600,
            }}
          >
            <span>Carry unused budget into next month (Rollover)</span>
            <input
              id="bdg-rollover"
              type="checkbox"
              checked={rollover}
              onChange={(e) => setRollover(e.target.checked)}
              style={{ width: 18, height: 18 }}
            />
          </label>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
            <TactileButton variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </TactileButton>
            <TactileButton type="submit" variant="orange" isLoading={saving}>
              Save Budget
            </TactileButton>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
