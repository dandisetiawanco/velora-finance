"use client";

import React, { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useVelora } from "@/features/VeloraContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TactileButton } from "@/components/ui/TactileButton";
import { ErrorPanel, LoadingPanel } from "@/components/ui/ResilientStates";
import { formatFullDate, formatIDR } from "@/lib/money";

interface BillRow {
  id: string;
  name: string;
  category: string;
  amount: number;
  dueDay: number;
  nextDueDate: string;
  status: "upcoming" | "paid" | "reminder";
  notes: string;
}

export default function BillsPage() {
  const { workspaceId, dataVersion, bumpDataVersion, pushToast } = useVelora();
  const [data, setData] = useState<{
    bills: BillRow[];
    monthlyTotal: number;
    annualizedTotal: number;
    dueSoonCount: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    fetch(`/api/bills?workspaceId=${workspaceId}`)
      .then((r) => r.json())
      .then((res) => setData(res))
      .catch(() => setError("Could not load recurring bills"));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, dataVersion]);

  const togglePaid = async (bill: BillRow) => {
    const nextStatus = bill.status === "paid" ? "upcoming" : "paid";
    const res = await fetch("/api/bills", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: bill.id, workspaceId, status: nextStatus }),
    });
    if (res.ok) {
      bumpDataVersion();
      pushToast(
        nextStatus === "paid" ? `Marked "${bill.name}" paid` : `Marked "${bill.name}" upcoming`,
        "Manual reminder status updated in SQLite.",
        "success"
      );
    }
  };

  if (error) return <ErrorPanel message={error} onRetry={load} />;
  if (!data) return <LoadingPanel label="Loading recurring bills and subscriptions..." />;

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">Bills &amp; Subscriptions | Manual Payment Reminders</h1>
          <p className="vl-subtitle">
            Track recurring monthly obligations manually. VELORA never auto-debits external bank accounts.
          </p>
        </div>
        <StatusBadge tone="yellow">Reminder Mode (No Auto-Debit)</StatusBadge>
      </div>

      {/* Top 3 KPIs matching FigCraft 07-01 */}
      <section className="vl-grid-3">
        <div className="vl-card-hero-blue" style={{ padding: "18px 20px" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#DCEBFF" }}>MONTHLY RECURRING COST</div>
          <div className="vl-kpi-value tabular-nums" style={{ color: "#FFFFFF" }}>
            {formatIDR(data.monthlyTotal)} / mo
          </div>
        </div>
        <div className="vl-card">
          <div className="vl-label-upper">Annualized Recurring Cost</div>
          <div className="vl-kpi-value tabular-nums">{formatIDR(data.annualizedTotal)} / yr</div>
        </div>
        <div className="vl-card-yellow">
          <div style={{ fontSize: 11, fontWeight: 800, color: "#101828" }}>REMINDER MODE (NO AUTO-DEBIT)</div>
          <div className="vl-kpi-value tabular-nums" style={{ fontSize: 20, color: "#101828" }}>
            {data.dueSoonCount} bills pending manual pay
          </div>
        </div>
      </section>

      <div className="vl-card">
        <h2 style={{ margin: "0 0 14px", fontSize: 17, fontWeight: 800 }}>
          Active Recurring Services &amp; Household Bills ({data.bills.length} Items)
        </h2>
        <div className="vl-table-wrap">
          <table className="vl-table">
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Category</th>
                <th scope="col">Due Date</th>
                <th scope="col" style={{ textAlign: "right" }}>
                  Amount
                </th>
                <th scope="col">Status</th>
                <th scope="col" style={{ textAlign: "right" }}>
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {data.bills.map((bill) => (
                <tr key={bill.id}>
                  <td style={{ fontWeight: 700 }}>{bill.name}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{bill.category}</td>
                  <td style={{ color: "var(--text-muted)" }}>{formatFullDate(bill.nextDueDate)}</td>
                  <td className="tabular-nums" style={{ textAlign: "right", fontWeight: 800 }}>
                    {formatIDR(bill.amount)}
                  </td>
                  <td>
                    {bill.status === "paid" ? (
                      <StatusBadge tone="mint">+ Paid</StatusBadge>
                    ) : bill.status === "reminder" ? (
                      <StatusBadge tone="blue">Reminder Set</StatusBadge>
                    ) : (
                      <StatusBadge tone="yellow">! Upcoming</StatusBadge>
                    )}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <TactileButton
                      variant={bill.status === "paid" ? "outline" : "lime"}
                      size="xs"
                      leftIcon={bill.status === "paid" ? undefined : <Check size={13} />}
                      onClick={() => togglePaid(bill)}
                    >
                      {bill.status === "paid" ? "Undo Paid" : "Mark Paid"}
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
