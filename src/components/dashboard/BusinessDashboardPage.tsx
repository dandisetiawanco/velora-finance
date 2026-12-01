"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useVelora } from "@/features/VeloraContext";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TactileButton } from "@/components/ui/TactileButton";
import { ErrorPanel, LoadingPanel } from "@/components/ui/ResilientStates";
import { CashFlowBarChart } from "@/components/charts/CashFlowBarChart";
import { formatIDR, formatShortDate } from "@/lib/money";
import type { DashboardSummary } from "@/types/finance";

const CLIENT_BAR_COLORS = ["#0866FF", "#24B47E", "#FFD447", "#FF7139"];

export function BusinessDashboardPage() {
  const router = useRouter();
  const { isShowcaseMode, setWorkspaceType, period, dataVersion } = useVelora();
  const bizWorkspaceId = isShowcaseMode ? "showcase-business" : "business";

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setWorkspaceType("business");
  }, [setWorkspaceType]);

  const load = () => {
    setError(null);
    fetch(`/api/dashboard?workspaceId=${bizWorkspaceId}&period=${period}&months=5`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed to load business dashboard");
        return r.json();
      })
      .then((res) => {
        setSummary(res.summary);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load business overview");
        setLoading(false);
      });
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bizWorkspaceId, period, dataVersion]);

  if (loading && !summary) return <LoadingPanel label="Loading Ngoprek Digital Studio ledger..." />;
  if (error || !summary || !summary.businessMetrics) {
    return <ErrorPanel message={error ?? "Business data unavailable"} onRetry={load} />;
  }

  const bm = summary.businessMetrics;

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">Ngoprek Digital Studio | Business Finance Overview</h1>
          <p className="vl-subtitle">
            Separated agency ledger ({period}). Simplified management workspace for creative studios (not a statutory accounting system).
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <TactileButton
            variant="outline"
            onClick={() => {
              setWorkspaceType("personal");
              router.push("/");
            }}
          >
            Switch to Personal
          </TactileButton>
          <TactileButton
            variant="orange"
            onClick={() => router.push("/invoices?editor=1")}
            leftIcon={<Plus size={16} strokeWidth={2.8} />}
          >
            Create Invoice
          </TactileButton>
        </div>
      </div>

      {/* Top 4 Business KPI Cards matching FigCraft 08-01-business-dashboard */}
      <section className="vl-kpi-grid-4" aria-label="Studio financial summary">
        <div className="vl-card-hero-midnight">
          <div style={{ fontSize: 11, fontWeight: 700, color: "#9BCBFF", letterSpacing: "0.05em" }}>
            MONTHLY REVENUE ({period})
          </div>
          <div className="vl-kpi-value" style={{ color: "#FFFFFF" }}>
            <AnimatedCounter value={summary.totalIncome} />
          </div>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: "#BDF478" }}>
            {summary.incomeDeltaPercent >= 0 ? "+" : ""}
            {summary.incomeDeltaPercent.toFixed(1)}% vs prior | {bm.clientContributions.length} active client retainers
          </div>
        </div>

        <div className="vl-card">
          <div className="vl-label-upper">Operating Expenses</div>
          <div className="vl-kpi-value">
            <AnimatedCounter value={summary.totalExpenses} />
          </div>
          <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
            {summary.totalIncome > 0
              ? `${((summary.totalExpenses * 100) / summary.totalIncome).toFixed(1)}% of revenue (Payroll, Infra)`
              : "Operating overhead"}
          </div>
        </div>

        <div className="vl-card vl-card-border-green">
          <div className="vl-label-upper" style={{ color: "var(--semantic-income-text)" }}>
            Net Operating Profit
          </div>
          <div className="vl-kpi-value" style={{ color: "var(--semantic-income-text)" }}>
            <AnimatedCounter value={summary.netCashFlow} />
          </div>
          <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--semantic-income-text)" }}>
            {bm.profitMarginPercent.toFixed(1)}% margin | Reconciled P&amp;L
          </div>
        </div>

        <div className="vl-card-yellow">
          <div style={{ fontSize: 11, fontWeight: 800, color: "#101828", letterSpacing: "0.05em" }}>
            AR (UNPAID) / AP (DUE)
          </div>
          <div className="vl-kpi-value tabular-nums" style={{ fontSize: 17.5, color: "#101828" }}>
            AR {formatIDR(bm.openArTotal, { compact: true })} | AP{" "}
            {formatIDR(bm.upcomingApTotal, { compact: true })}
          </div>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: "#182230" }}>
            {bm.overdueCount} invoice overdue ({formatIDR(bm.overdueTotal, { compact: true })})
          </div>
        </div>
      </section>

      {/* Middle Row: Agency Revenue vs Operating Expenses + Client Revenue Contribution */}
      <section className="vl-grid-main">
        <div className="vl-card">
          <h2 style={{ margin: "0 0 4px", fontSize: 17, fontWeight: 800 }}>
            Agency Revenue vs Operating Expenses
          </h2>
          <p style={{ margin: "0 0 14px", fontSize: 12.5, color: "var(--text-secondary)" }}>
            Separated Ngoprek Digital Studio SQLite ledger (fictional agency dataset)
          </p>
          <CashFlowBarChart
            data={summary.monthlySeries}
            incomeLabel="Billed Revenue (Blue)"
            expenseLabel="Operating Expenses (Orange)"
          />
        </div>

        <div className="vl-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
                Client Revenue Contribution
              </h2>
              <Link
                href="/clients"
                style={{ fontSize: 12.5, fontWeight: 700, color: "var(--brand-meta-blue)", textDecoration: "none" }}
              >
                All Clients
              </Link>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {bm.clientContributions.map((cli, idx) => (
                <div
                  key={cli.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1fr) auto auto",
                    gap: 12,
                    alignItems: "center",
                    fontSize: 13.5,
                  }}
                >
                  <span style={{ fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <span
                      aria-hidden="true"
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: 999,
                        backgroundColor: CLIENT_BAR_COLORS[idx % CLIENT_BAR_COLORS.length],
                      }}
                    />
                    {cli.name}
                  </span>
                  <span className="tabular-nums" style={{ color: "var(--text-muted)", fontSize: 12.5 }}>
                    {cli.revenueSharePercent.toFixed(1)}%
                  </span>
                  <strong className="tabular-nums">{formatIDR(cli.totalBilled)}</strong>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 18 }}>
            <div
              style={{
                display: "flex",
                height: 10,
                borderRadius: 999,
                overflow: "hidden",
                gap: 2,
                marginBottom: 10,
              }}
            >
              {bm.clientContributions.map((cli, idx) => (
                <div
                  key={cli.id}
                  style={{
                    width: `${cli.revenueSharePercent}%`,
                    backgroundColor: CLIENT_BAR_COLORS[idx % CLIENT_BAR_COLORS.length],
                  }}
                />
              ))}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Healthy concentration: Top client is{" "}
              {bm.clientContributions[0]?.revenueSharePercent.toFixed(1) ?? 0}% of monthly revenue.
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Row: Accounts Receivable & Recent Invoices + Operating Expenses */}
      <section className="vl-grid-main">
        <div className="vl-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 800 }}>
              Accounts Receivable &amp; Recent Invoices (Paid {formatIDR(bm.paidInvoicesTotal, { compact: true })} + Open{" "}
              {formatIDR(bm.openArTotal, { compact: true })})
            </h2>
            <Link
              href="/invoices"
              style={{ fontSize: 13, fontWeight: 700, color: "var(--brand-meta-blue)", textDecoration: "none" }}
            >
              Manage Invoices
            </Link>
          </div>

          <div className="vl-table-wrap">
            <table className="vl-table">
              <thead>
                <tr>
                  <th scope="col">Invoice</th>
                  <th scope="col">Client</th>
                  <th scope="col">Project</th>
                  <th scope="col">Due / Paid</th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Amount
                  </th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {bm.recentInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td style={{ fontWeight: 800 }}>{inv.invoiceNumber}</td>
                    <td style={{ fontWeight: 600 }}>{inv.clientName}</td>
                    <td style={{ color: "var(--text-secondary)" }}>{inv.projectTitle}</td>
                    <td style={{ color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                      {inv.paidDate ? `Paid ${formatShortDate(inv.paidDate)}` : `Due ${formatShortDate(inv.dueDate)}`}
                    </td>
                    <td className="tabular-nums" style={{ textAlign: "right", fontWeight: 800 }}>
                      {formatIDR(inv.totalAmount)}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {inv.status === "paid" ? (
                        <StatusBadge tone="mint">+ Paid</StatusBadge>
                      ) : inv.status === "overdue" ? (
                        <StatusBadge tone="red">x Overdue</StatusBadge>
                      ) : inv.status === "draft" ? (
                        <StatusBadge tone="lavender">Draft</StatusBadge>
                      ) : (
                        <StatusBadge tone="yellow">Pending</StatusBadge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="vl-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 14 }}>
          <div>
            <h2 style={{ margin: "0 0 14px", fontSize: 16.5, fontWeight: 800 }}>
              Operating Expenses ({formatIDR(summary.totalExpenses, { compact: true })})
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {summary.spendingBreakdown.map((cat) => (
                <div
                  key={cat.categoryId}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1fr) auto auto",
                    gap: 10,
                    alignItems: "center",
                    fontSize: 13.5,
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{cat.categoryName}</span>
                  <strong className="tabular-nums">{formatIDR(cat.amount)}</strong>
                  <span className="tabular-nums" style={{ color: "var(--text-muted)", fontSize: 12 }}>
                    {cat.percent.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 12,
              background: "var(--surface-subtle)",
              border: "1px solid var(--border-default)",
              fontSize: 12.5,
              color: "var(--text-secondary)",
            }}
          >
            <strong style={{ color: "var(--text-primary)" }}>
              Upcoming AP Due ({formatIDR(bm.upcomingApTotal, { compact: true })}):
            </strong>{" "}
            Contractor Sprint B (Rp 8.5M, Dec 04) + Cloud AWS/Vercel (Rp 3.7M, Dec 06).
          </div>
        </div>
      </section>
    </div>
  );
}
