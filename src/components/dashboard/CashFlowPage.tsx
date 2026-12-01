"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useVelora } from "@/features/VeloraContext";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ErrorPanel, LoadingPanel } from "@/components/ui/ResilientStates";
import {
  BalanceForecastChart,
  type ForecastPoint,
} from "@/components/charts/BalanceForecastChart";
import { CashWaterfallChart } from "@/components/charts/CashWaterfallChart";
import { CashFlowBarChart } from "@/components/charts/CashFlowBarChart";
import { formatIDR } from "@/lib/money";
import type { DashboardSummary } from "@/types/finance";

export function CashFlowPage() {
  const { workspaceId, period, dataVersion } = useVelora();
  const [months, setMonths] = useState<6 | 12>(6);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [bills, setBills] = useState<Array<{ id: string; name: string; amount: number; nextDueDate: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setError(null);
    fetch(`/api/dashboard?workspaceId=${workspaceId}&period=${period}&months=${months}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed to load cash flow analytics");
        return r.json();
      })
      .then((res) => {
        setSummary(res.summary);
        setBills(res.bills ?? []);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load cash flow");
        setLoading(false);
      });
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, period, months, dataVersion]);

  if (loading && !summary) return <LoadingPanel label="Calculating reconciled cash flow bridge..." />;
  if (error || !summary) return <ErrorPanel message={error ?? "Cash flow unavailable"} onRetry={load} />;

  // Build historical + illustrative 3-month projection series clearly separating historical from forecast
  const avgMonthlyNet =
    summary.monthlySeries.length > 0
      ? Math.round(
          summary.monthlySeries.reduce((s, p) => s + p.net, 0) / summary.monthlySeries.length
        )
      : summary.netCashFlow;

  const forecastPoints: ForecastPoint[] = summary.monthlySeries.map((pt, idx) => {
    const isLast = idx === summary.monthlySeries.length - 1;
    return {
      label: isLast ? `${pt.label} (Now)` : pt.label,
      historical: pt.closingBalance,
      baseline: isLast ? pt.closingBalance : null,
      optimistic: isLast ? pt.closingBalance : null,
      conservative: isLast ? pt.closingBalance : null,
      isProjected: false,
    };
  });

  const projLabels = ["Dec 26 (Est)", "Jan 27 (Est)", "Feb 27 (Est)"];
  const baseStep = Math.max(0, summary.netCashFlow || avgMonthlyNet);
  let baseRunning = summary.closingBalance;
  let optRunning = summary.closingBalance;
  let consRunning = summary.closingBalance;

  for (const label of projLabels) {
    baseRunning += baseStep;
    optRunning += Math.round(baseStep * 1.25);
    consRunning += Math.round(baseStep * 0.65);
    forecastPoints.push({
      label,
      historical: null,
      baseline: baseRunning,
      optimistic: optRunning,
      conservative: consRunning,
      isProjected: true,
    });
  }

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">Cash Flow Analytics | {period} &amp; Monthly Bridge</h1>
          <p className="vl-subtitle">
            Exact reconciliation: Opening Balance + Cash Inflow - Cash Outflow = Closing Balance.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <div
            role="group"
            aria-label="Date range"
            style={{
              display: "inline-flex",
              padding: 3,
              borderRadius: 11,
              background: "var(--surface-muted)",
              border: "1px solid var(--border-default)",
            }}
          >
            {([6, 12] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={months === m}
                onClick={() => setMonths(m)}
                style={{
                  minHeight: 34,
                  padding: "0 14px",
                  borderRadius: 8,
                  border: "none",
                  fontFamily: "inherit",
                  fontSize: 13,
                  fontWeight: 700,
                  background: months === m ? "var(--surface-card)" : "transparent",
                  color: months === m ? "var(--text-primary)" : "var(--text-muted)",
                }}
              >
                {m} Months
              </button>
            ))}
          </div>
          <Link href="/reports" className="vl-btn vl-btn-orange">
            Generate Report
          </Link>
        </div>
      </div>

      {/* 5 Reconciled Cash Bridge KPIs matching FigCraft 05-01 */}
      <section className="vl-kpi-grid-5" aria-label="Cash flow bridge summary">
        <div className="vl-card">
          <div className="vl-label-upper">Opening Balance</div>
          <div className="vl-kpi-value" style={{ fontSize: 21 }}>
            <AnimatedCounter value={summary.openingBalance} />
          </div>
        </div>
        <div className="vl-card vl-card-border-green">
          <div className="vl-label-upper" style={{ color: "var(--semantic-income-text)" }}>
            Cash Inflow (+)
          </div>
          <div className="vl-kpi-value" style={{ fontSize: 21, color: "var(--semantic-income-text)" }}>
            <AnimatedCounter value={summary.totalIncome} signed />
          </div>
        </div>
        <div className="vl-card vl-card-border-orange">
          <div className="vl-label-upper" style={{ color: "var(--semantic-expense-text)" }}>
            Cash Outflow (-)
          </div>
          <div className="vl-kpi-value" style={{ fontSize: 21, color: "var(--semantic-expense-text)" }}>
            <AnimatedCounter value={-summary.totalExpenses} />
          </div>
        </div>
        <div className="vl-card-lime" style={{ padding: "18px 20px", boxShadow: "none" }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: "#101828", letterSpacing: "0.05em" }}>
            NET CASH FLOW
          </div>
          <div className="vl-kpi-value" style={{ fontSize: 21, color: "#101828" }}>
            <AnimatedCounter value={summary.netCashFlow} signed />
          </div>
        </div>
        <div className="vl-card-hero-blue" style={{ padding: "18px 20px" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#DCEBFF", letterSpacing: "0.05em" }}>
            CLOSING BALANCE
          </div>
          <div className="vl-kpi-value" style={{ fontSize: 21, color: "#FFFFFF" }}>
            <AnimatedCounter value={summary.closingBalance} />
          </div>
        </div>
      </section>

      {/* Historical Cash Flow Trend & Illustrative 3-Month Forecast */}
      <section className="vl-card" style={{ marginBottom: 18 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 14,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 17.5, fontWeight: 800 }}>
              Historical Cash Flow Trend &amp; Illustrative 3-Month Forecast
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "var(--text-secondary)" }}>
              Solid line = recorded balance from SQLite | Dashed band = illustrative projection (estimates only, not guaranteed)
            </p>
          </div>
          <StatusBadge tone="lavender">~ Illustrative Projection</StatusBadge>
        </div>

        <BalanceForecastChart data={forecastPoints} height={265} />
      </section>

      {/* Monthly Bar Comparison */}
      <section className="vl-card" style={{ marginBottom: 18 }}>
        <h2 style={{ margin: "0 0 12px", fontSize: 17, fontWeight: 800 }}>
          Monthly Inflow vs Outflow Comparison ({months} Months)
        </h2>
        <CashFlowBarChart data={summary.monthlySeries} height={220} />
      </section>

      {/* Bottom 2 Columns: Income Sources & Waterfall Cash Bridge */}
      <section className="vl-grid-2">
        <div className="vl-card">
          <h2 style={{ margin: "0 0 14px", fontSize: 17, fontWeight: 800 }}>
            Income Sources ({formatIDR(summary.totalIncome)})
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {summary.incomeBreakdown.map((src) => (
              <div key={src.categoryId}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 13.5,
                    fontWeight: 700,
                    marginBottom: 6,
                  }}
                >
                  <span>{src.categoryName}</span>
                  <span className="tabular-nums">
                    {formatIDR(src.amount)} ({src.percent.toFixed(1)}%)
                  </span>
                </div>
                <div className="vl-progress-track">
                  <div
                    className="vl-progress-fill"
                    style={{ width: `${src.percent}%`, backgroundColor: src.color }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: 18,
              paddingTop: 14,
              borderTop: "1px solid var(--border-default)",
            }}
          >
            <h3 style={{ margin: "0 0 10px", fontSize: 14.5, fontWeight: 800 }}>
              Upcoming Cash Flow Highlights
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13 }}>
              {bills.slice(0, 3).map((b) => (
                <div key={b.id} style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-secondary)" }}>
                    <strong>{b.nextDueDate}</strong> {b.name}
                  </span>
                  <span className="tabular-nums" style={{ fontWeight: 700, color: "var(--semantic-expense-text)" }}>
                    -{formatIDR(b.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="vl-card">
          <h2 style={{ margin: "0 0 4px", fontSize: 17, fontWeight: 800 }}>
            Waterfall Cash Bridge ({period})
          </h2>
          <p className="tabular-nums" style={{ margin: "0 0 14px", fontSize: 12.5, color: "var(--text-secondary)" }}>
            {formatIDR(summary.openingBalance, { compact: true })} +{" "}
            {formatIDR(summary.totalIncome, { compact: true })} -{" "}
            {formatIDR(summary.totalExpenses, { compact: true })} ={" "}
            {formatIDR(summary.closingBalance, { compact: true })} exact reconciliation
          </p>
          <CashWaterfallChart
            opening={summary.openingBalance}
            inflow={summary.totalIncome}
            outflow={summary.totalExpenses}
            closing={summary.closingBalance}
          />
          <div
            style={{
              marginTop: 12,
              padding: "10px 14px",
              borderRadius: 11,
              backgroundColor: "var(--semantic-income-bg)",
              border: "1px solid var(--semantic-income)",
              fontSize: 12.5,
              fontWeight: 700,
              color: "var(--semantic-income-text)",
            }}
          >
            Liquidity Coverage: Current closing balance covers{" "}
            {(summary.closingBalance / Math.max(1, summary.totalExpenses)).toFixed(1)}x monthly
            expenses.
          </div>
        </div>
      </section>
    </div>
  );
}
