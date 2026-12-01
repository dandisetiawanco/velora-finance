"use client";

import React, { useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";
import { useVelora } from "@/features/VeloraContext";
import { TactileButton } from "@/components/ui/TactileButton";
import { VeloraLogo } from "@/components/ui/VeloraLogo";
import { ErrorPanel, LoadingPanel } from "@/components/ui/ResilientStates";
import { formatIDR } from "@/lib/money";
import type { BudgetWithUsage, DashboardSummary, SavingsGoalRecord } from "@/types/finance";

export default function ReportsPage() {
  const { workspaceId, period, dataVersion } = useVelora();
  const [data, setData] = useState<{
    summary: DashboardSummary;
    budgets: BudgetWithUsage[];
    goals: SavingsGoalRecord[];
  } | null>(null);
  const [selectedReport, setSelectedReport] = useState<string>("income-expense");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/dashboard?workspaceId=${workspaceId}&period=${period}&months=6`)
      .then((r) => r.json())
      .then((res) => setData(res))
      .catch(() => setError("Could not load financial report data"));
  }, [workspaceId, period, dataVersion]);

  if (error) return <ErrorPanel message={error} />;
  if (!data) return <LoadingPanel label="Preparing financial statements from SQLite..." />;

  const { summary, budgets, goals } = data;
  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalGoalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);

  const reports = [
    {
      id: "income-expense",
      title: "01. Income & Expense Report",
      meta: `In ${formatIDR(summary.totalIncome, { compact: true })} | Out ${formatIDR(summary.totalExpenses, { compact: true })} | Net ${formatIDR(summary.netCashFlow, { signed: true, compact: true })}`,
    },
    {
      id: "cash-flow",
      title: "02. Cash Flow Statement",
      meta: `Open ${formatIDR(summary.openingBalance, { compact: true })} -> Close ${formatIDR(summary.closingBalance, { compact: true })} bridge`,
    },
    {
      id: "budgets",
      title: "03. Budget Performance",
      meta: `${summary.budgetUtilizationPercent.toFixed(1)}% utilization across ${budgets.length} categories`,
    },
    {
      id: "categories",
      title: "04. Category Spending Detail",
      meta: summary.spendingBreakdown
        .slice(0, 3)
        .map((c) => `${c.categoryName} ${c.percent.toFixed(1)}%`)
        .join(", "),
    },
    {
      id: "savings",
      title: "05. Savings Progress Report",
      meta: `${formatIDR(totalSaved, { compact: true })} / ${formatIDR(totalGoalTarget, { compact: true })} across ${goals.length} goals`,
    },
    {
      id: "executive",
      title: "06. Executive Print Statement",
      meta: `Print-ready KPI summary for ${period}`,
    },
  ];

  return (
    <div>
      <div className="vl-page-header no-print">
        <div>
          <h1 className="vl-h1">Financial Reports Center | Statements &amp; Exports</h1>
          <p className="vl-subtitle">
            Management summaries generated from live SQLite ledger totals (not audited statutory filings).
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <a
            href={`/api/transactions/export?workspaceId=${workspaceId}&period=${period}`}
            download
            className="vl-btn vl-btn-outline"
          >
            <Download size={16} aria-hidden="true" />
            <span>Export CSV</span>
          </a>
          <TactileButton
            variant="orange"
            leftIcon={<Printer size={16} />}
            onClick={() => window.print()}
          >
            Print / Save PDF Report
          </TactileButton>
        </div>
      </div>

      {/* Report Selector Grid matching FigCraft 10-01 */}
      <section className="vl-grid-3 no-print" aria-label="Available financial reports">
        {reports.map((rep) => {
          const active = selectedReport === rep.id;
          return (
            <button
              key={rep.id}
              type="button"
              onClick={() => setSelectedReport(rep.id)}
              className="vl-card"
              style={{
                textAlign: "left",
                fontFamily: "inherit",
                borderColor: active ? "var(--brand-meta-blue)" : undefined,
                borderWidth: active ? 2 : 1,
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <strong style={{ fontSize: 15.5, color: active ? "var(--brand-meta-blue)" : "var(--text-primary)" }}>
                {rep.title}
              </strong>
              <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>{rep.meta}</span>
            </button>
          );
        })}
      </section>

      {/* Printable Executive Financial Statement */}
      <section
        className="vl-card"
        style={{
          padding: "28px 30px",
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 12,
            paddingBottom: 16,
            borderBottom: "2px solid var(--border-default)",
          }}
        >
          <div>
            <VeloraLogo size={26} />
            <h2 style={{ margin: "12px 0 4px", fontSize: 22, fontWeight: 800 }}>
              Executive Financial Statement ({period})
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
              Workspace: {summary.workspace.name} | Reconciled directly from SQLite records
            </p>
          </div>
          <div style={{ textAlign: "right", fontSize: 12.5, color: "var(--text-muted)" }}>
            <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>NGOPREK DIGITAL</div>
            <div>VELORA Financial Intelligence</div>
            <div>Currency: IDR (Exact Integer)</div>
          </div>
        </div>

        <div className="vl-kpi-grid-4" style={{ marginBottom: 0 }}>
          <div className="vl-card" style={{ background: "var(--surface-subtle)" }}>
            <div className="vl-label-upper">Opening Balance</div>
            <div className="vl-kpi-value tabular-nums" style={{ fontSize: 20 }}>
              {formatIDR(summary.openingBalance)}
            </div>
          </div>
          <div className="vl-card" style={{ background: "var(--surface-subtle)" }}>
            <div className="vl-label-upper">Total Income</div>
            <div className="vl-kpi-value tabular-nums" style={{ fontSize: 20, color: "var(--semantic-income-text)" }}>
              {formatIDR(summary.totalIncome, { signed: true })}
            </div>
          </div>
          <div className="vl-card" style={{ background: "var(--surface-subtle)" }}>
            <div className="vl-label-upper">Total Expenses</div>
            <div className="vl-kpi-value tabular-nums" style={{ fontSize: 20, color: "var(--semantic-expense-text)" }}>
              {formatIDR(-summary.totalExpenses)}
            </div>
          </div>
          <div className="vl-card" style={{ background: "var(--surface-subtle)" }}>
            <div className="vl-label-upper">Closing Balance</div>
            <div className="vl-kpi-value tabular-nums" style={{ fontSize: 20, color: "var(--brand-meta-blue)" }}>
              {formatIDR(summary.closingBalance)}
            </div>
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 10px", fontSize: 15.5, fontWeight: 800 }}>
            Category Spending Reconciliation
          </h3>
          <div className="vl-table-wrap">
            <table className="vl-table">
              <thead>
                <tr>
                  <th scope="col">Category</th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Spent (IDR)
                  </th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Share
                  </th>
                </tr>
              </thead>
              <tbody>
                {summary.spendingBreakdown.map((c) => (
                  <tr key={c.categoryId}>
                    <td style={{ fontWeight: 700 }}>{c.categoryName}</td>
                    <td className="tabular-nums" style={{ textAlign: "right", fontWeight: 700 }}>
                      {formatIDR(c.amount)}
                    </td>
                    <td className="tabular-nums" style={{ textAlign: "right", color: "var(--text-secondary)" }}>
                      {c.percent.toFixed(1)}%
                    </td>
                  </tr>
                ))}
                <tr>
                  <td style={{ fontWeight: 800 }}>Total Reconciled Expenses</td>
                  <td className="tabular-nums" style={{ textAlign: "right", fontWeight: 800 }}>
                    {formatIDR(summary.totalExpenses)}
                  </td>
                  <td className="tabular-nums" style={{ textAlign: "right", fontWeight: 800 }}>
                    100.0%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
