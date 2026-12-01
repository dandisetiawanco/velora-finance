"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useVelora } from "@/features/VeloraContext";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TactileButton } from "@/components/ui/TactileButton";
import { ErrorPanel, LoadingPanel } from "@/components/ui/ResilientStates";
import { CashFlowBarChart } from "@/components/charts/CashFlowBarChart";
import { SpendingDonutChart } from "@/components/charts/SpendingDonutChart";
import { formatIDR, formatShortDate } from "@/lib/money";
import type { BudgetWithUsage, DashboardSummary, SavingsGoalRecord } from "@/types/finance";

interface DashboardPayload {
  summary: DashboardSummary;
  budgets: BudgetWithUsage[];
  goals: SavingsGoalRecord[];
}

function BalanceSparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1, max - min);
  const width = 128;
  const height = 36;
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * width;
      const y = height - 4 - ((v - min) / range) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      <polyline
        fill="none"
        stroke="#BDF478"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

export function OverviewDashboard() {
  const router = useRouter();
  const { workspaceId, workspaceType, period, dataVersion, openAddTransaction } = useVelora();
  const [rangeMode, setRangeMode] = useState<"6m" | "12m">("6m");
  const [payload, setPayload] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = () => {
    setError(null);
    const months = rangeMode === "12m" ? 12 : 6;
    fetch(`/api/dashboard?workspaceId=${workspaceId}&period=${period}&months=${months}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load financial overview");
        return res.json();
      })
      .then((data) => {
        setPayload(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load dashboard");
        setLoading(false);
      });
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, period, rangeMode, dataVersion]);

  if (loading && !payload) {
    return <LoadingPanel label="Loading VELORA flagship dashboard..." />;
  }

  if (error || !payload) {
    return <ErrorPanel message={error ?? "Overview failed to load"} onRetry={loadData} />;
  }

  const { summary, budgets, goals } = payload;
  const topCat = summary.spendingBreakdown[0];
  const sparkValues = summary.monthlySeries.map((m) => m.closingBalance);

  return (
    <div>
      {/* Hero Header + Expressive Quick Actions */}
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">Your money, in focus.</h1>
          <p className="vl-subtitle">
            Here&apos;s what&apos;s happening with your finances today | {summary.workspace.name} ({summary.period} Sample IDR)
          </p>
        </div>

        <div className="vl-quick-actions" aria-label="Quick financial actions">
          <button
            type="button"
            className="vl-chip-action vl-chip-income"
            onClick={() => openAddTransaction({ tab: "income" })}
          >
            + Income
          </button>
          <button
            type="button"
            className="vl-chip-action vl-chip-expense"
            onClick={() => openAddTransaction({ tab: "expense" })}
          >
            - Expense
          </button>
          <button
            type="button"
            className="vl-chip-action vl-chip-transfer"
            onClick={() => openAddTransaction({ tab: "transfer" })}
          >
            Transfer
          </button>
          <button
            type="button"
            className="vl-chip-action vl-chip-budget"
            onClick={() => router.push("/budgets")}
          >
            Budget
          </button>
          <button
            type="button"
            className="vl-chip-action vl-chip-invoice"
            onClick={() => router.push("/invoices")}
          >
            Invoice
          </button>
          <button
            type="button"
            className="vl-chip-action vl-chip-goal"
            onClick={() => router.push("/goals")}
          >
            + Goal
          </button>
        </div>
      </div>

      {/* Top Asymmetric KPI Grid matching FigCraft 03-01 */}
      <section aria-label="Key financial totals" className="vl-kpi-grid">
        {/* Hero Meta Blue Total Balance Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="vl-card-hero-blue"
        >
          <div
            style={{
              position: "relative",
              zIndex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.06em",
                color: "#DCEBFF",
                textTransform: "uppercase",
              }}
            >
              TOTAL BALANCE | {summary.activeAccountCount} ACCOUNTS
            </span>
            <span className="vl-badge vl-badge-lime" style={{ fontSize: 11.5 }}>
              Savings Rate {summary.savingsRate.toFixed(1)}%
            </span>
          </div>

          <div className="vl-hero-balance" style={{ position: "relative", zIndex: 1 }}>
            <AnimatedCounter value={summary.totalBalance} />
          </div>

          <div
            style={{
              position: "relative",
              zIndex: 1,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div>
              <div className="tabular-nums" style={{ fontSize: 13, fontWeight: 700, color: "#BDF478" }}>
                {formatIDR(summary.netCashFlow, { signed: true })} net this month
              </div>
              <div style={{ fontSize: 12, color: "#DCEBFF", marginTop: 3 }}>
                Opening: {formatIDR(summary.openingBalance)} | Manual ledger
              </div>
            </div>
            <BalanceSparkline values={sparkValues} />
          </div>
        </motion.div>

        {/* Total Income Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.05 }}
          className="vl-card"
        >
          <div className="vl-label-upper">Total Income</div>
          <div className="vl-kpi-value">
            <AnimatedCounter value={summary.totalIncome} />
          </div>
          <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginBottom: 12 }}>
            {summary.incomeSourceCount} income source{summary.incomeSourceCount === 1 ? "" : "s"} ({summary.period})
          </div>
          <StatusBadge tone="mint">
            {summary.incomeDeltaPercent >= 0 ? "+" : ""}
            {summary.incomeDeltaPercent.toFixed(1)}% vs prior
          </StatusBadge>
        </motion.div>

        {/* Total Expenses Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.1 }}
          className="vl-card"
        >
          <div className="vl-label-upper">Total Expenses</div>
          <div className="vl-kpi-value">
            <AnimatedCounter value={summary.totalExpenses} />
          </div>
          <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginBottom: 12 }}>
            {summary.budgetUtilizationPercent.toFixed(1)}% of {formatIDR(summary.totalBudgetAllocated, { compact: true })} budget
          </div>
          <StatusBadge tone={summary.expenseDeltaPercent <= 0 ? "orange" : "red"}>
            {summary.expenseDeltaPercent >= 0 ? "+" : ""}
            {summary.expenseDeltaPercent.toFixed(1)}% vs prior
          </StatusBadge>
        </motion.div>

        {/* Net Cash Flow Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.15 }}
          className="vl-card"
        >
          <div className="vl-label-upper">Net Cash Flow</div>
          <div
            className={`vl-kpi-value ${summary.netCashFlow >= 0 ? "vl-net-cash-value" : ""}`}
            style={
              summary.netCashFlow < 0
                ? { color: "var(--semantic-expense-text)" }
                : undefined
            }
          >
            <AnimatedCounter value={summary.netCashFlow} />
          </div>
          <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginBottom: 12 }}>
            {summary.savingsRate.toFixed(1)}% retained income
          </div>
          <StatusBadge tone="blue">
            {formatIDR(summary.netDeltaAmount, { signed: true, compact: true })} vs prior
          </StatusBadge>
        </motion.div>
      </section>

      {/* Middle Analytics Row: Cash Flow Grouped Bar Chart + Spending Breakdown Donut */}
      <section aria-label="Cash flow and spending analytics" className="vl-grid-main">
        <div className="vl-card">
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
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
                Cash Flow Analytics: Income vs Expenses
              </h2>
              <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "var(--text-secondary)" }}>
                Reconciled monthly ledger totals from SQLite ({rangeMode === "6m" ? "6 months" : "12 months"})
              </p>
            </div>
            <div
              role="group"
              aria-label="Chart range"
              style={{
                display: "inline-flex",
                padding: 3,
                borderRadius: 10,
                backgroundColor: "var(--surface-muted)",
                border: "1px solid var(--border-default)",
              }}
            >
              {(["6m", "12m"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setRangeMode(mode)}
                  aria-pressed={rangeMode === mode}
                  style={{
                    minHeight: 30,
                    padding: "0 12px",
                    borderRadius: 7,
                    border: "none",
                    fontFamily: "inherit",
                    fontSize: 12.5,
                    fontWeight: 700,
                    backgroundColor: rangeMode === mode ? "var(--surface-card)" : "transparent",
                    color: rangeMode === mode ? "var(--text-primary)" : "var(--text-muted)",
                  }}
                >
                  {mode === "6m" ? "Monthly" : "Yearly"}
                </button>
              ))}
            </div>
          </div>
          <CashFlowBarChart data={summary.monthlySeries} />
        </div>

        <div className="vl-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Spending Breakdown</h2>
            <p style={{ margin: "4px 0 14px", fontSize: 12.5, color: "var(--text-secondary)" }}>
              {summary.period} total: {formatIDR(summary.totalExpenses)} ({summary.spendingBreakdown.length} categories)
            </p>
            <SpendingDonutChart
              items={summary.spendingBreakdown}
              totalSpent={summary.totalExpenses}
            />
          </div>

          {topCat && (
            <div
              style={{
                marginTop: 14,
                paddingTop: 12,
                borderTop: "1px solid var(--border-default)",
                fontSize: 12.5,
                color: "var(--text-secondary)",
              }}
            >
              Top category:{" "}
              <strong style={{ color: "var(--text-primary)" }}>
                {topCat.categoryName} ({formatIDR(topCat.amount)})
              </strong>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Row: Recent Transactions + Right Stack (Expressive Lime Insight + Financial Health) */}
      <section aria-label="Recent transactions and financial insights" className="vl-grid-main">
        {/* Recent Transactions */}
        <div className="vl-card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 14,
            }}
          >
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Recent Transactions</h2>
            <Link
              href="/transactions"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                fontSize: 13,
                fontWeight: 700,
                color: "var(--brand-meta-blue)",
                textDecoration: "none",
              }}
            >
              <span>View all {summary.periodTransactionCount} entries</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="vl-table-wrap">
            <table className="vl-table" style={{ fontSize: 12.5 }}>
              <caption className="visually-hidden">
                Recent financial transactions for {summary.period}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Merchant / Description</th>
                  <th scope="col">Category</th>
                  <th scope="col">Account</th>
                  <th scope="col">Date</th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Amount
                  </th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {summary.recentTransactions.slice(0, 5).map((tx) => (
                  <tr key={tx.id}>
                    <td style={{ maxWidth: 185 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span
                          aria-hidden="true"
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 6,
                            backgroundColor: tx.categoryColor,
                            opacity: 0.9,
                            flexShrink: 0,
                          }}
                        />
                        <Link
                          href={`/transactions?highlight=${tx.id}`}
                          style={{
                            fontWeight: 700,
                            color: "var(--text-primary)",
                            textDecoration: "none",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {tx.description}
                        </Link>
                      </div>
                    </td>
                    <td style={{ color: "var(--text-secondary)", fontWeight: 500, whiteSpace: "nowrap" }}>
                      {tx.categoryName.replace(" & Rent", "").replace(" & Dining", "")}
                    </td>
                    <td style={{ color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                      {tx.accountName.replace(" Main Checking", "").replace(" Checking", "").replace(" Wallet", "").replace(" Savings", "")}
                    </td>
                    <td style={{ color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                      {formatShortDate(tx.date)}
                    </td>
                    <td
                      className="tabular-nums"
                      style={{
                        textAlign: "right",
                        fontWeight: 800,
                        whiteSpace: "nowrap",
                        color:
                          tx.type === "income"
                            ? "var(--semantic-income-text)"
                            : "var(--semantic-expense-text)",
                      }}
                    >
                      {formatIDR(tx.type === "income" ? tx.amount : -tx.amount, { signed: true })}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {tx.type === "income" ? (
                        <StatusBadge tone="mint">+ Cleared</StatusBadge>
                      ) : tx.status === "recurring" ? (
                        <StatusBadge tone="blue">Recurring</StatusBadge>
                      ) : (
                        <StatusBadge tone="neutral">Cleared</StatusBadge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Stack: Expressive Fresh Lime Velora Insight + Financial Health */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.16 }}
            className="vl-card-lime"
          >
            <div
              style={{
                fontSize: 10.5,
                fontWeight: 800,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "#101828",
                opacity: 0.78,
              }}
            >
              VELORA INSIGHT | RULE-BASED PREVIEW
            </div>
            <h2 style={{ margin: "6px 0 8px", fontSize: 21, fontWeight: 800, color: "#101828" }}>
              {summary.highlightInsight.headline}
            </h2>
            <p style={{ margin: "0 0 16px", fontSize: 13.5, lineHeight: 1.48, color: "#182230" }}>
              {summary.highlightInsight.body}
            </p>
            <TactileButton
              variant="midnight"
              size="sm"
              onClick={() => router.push("/intelligence")}
              rightIcon={<ArrowRight size={15} />}
            >
              Explore Insights
            </TactileButton>
          </motion.div>

          {/* Financial Health Card */}
          <div className="vl-card">
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 800 }}>Financial Health</h2>
              <span
                className="tabular-nums"
                style={{ fontSize: 20, fontWeight: 800, color: "var(--brand-meta-blue)" }}
              >
                {summary.financialHealth.score} / 100
              </span>
            </div>
            <p style={{ margin: "4px 0 14px", fontSize: 11.5, color: "var(--text-muted)" }}>
              Conceptual indicator from local ledger data (not a credit score)
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {[
                {
                  label: "Savings Progress",
                  pct: summary.financialHealth.savingsProgress,
                  color: "#24B47E",
                },
                {
                  label: "Budget Discipline",
                  pct: summary.financialHealth.budgetDiscipline,
                  color: "#0866FF",
                },
                {
                  label: "Emergency Fund",
                  pct: summary.financialHealth.emergencyFund,
                  color: "#FF7139",
                },
                {
                  label: "Spend Consistency",
                  pct: summary.financialHealth.spendConsistency,
                  color: "#C9BCFF",
                },
              ].map((m) => (
                <div key={m.label}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12,
                      fontWeight: 600,
                      marginBottom: 5,
                    }}
                  >
                    <span>{m.label}</span>
                    <span className="tabular-nums">{m.pct}%</span>
                  </div>
                  <div className="vl-progress-track">
                    <div
                      className="vl-progress-fill"
                      style={{ width: `${Math.min(100, m.pct)}%`, backgroundColor: m.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Compact Budgets & Savings Snapshot Row */}
      <section aria-label="Budget progress and savings goals snapshot" className="vl-grid-2">
        <div className="vl-card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 14,
            }}
          >
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Budget Utilization Snapshot</h2>
            <Link
              href="/budgets"
              style={{ fontSize: 13, fontWeight: 700, color: "var(--brand-meta-blue)", textDecoration: "none" }}
            >
              Manage Budgets
            </Link>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {budgets.slice(0, 4).map((b) => (
              <div key={b.id}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 13,
                    marginBottom: 5,
                  }}
                >
                  <span style={{ fontWeight: 700 }}>{b.categoryName}</span>
                  <span className="tabular-nums" style={{ color: "var(--text-secondary)" }}>
                    <strong>{formatIDR(b.spent)}</strong> / {formatIDR(b.amount)} ({b.utilizationPercent.toFixed(0)}%)
                  </span>
                </div>
                <div className="vl-progress-track">
                  <div
                    className="vl-progress-fill"
                    style={{
                      width: `${Math.min(100, b.utilizationPercent)}%`,
                      backgroundColor:
                        b.state === "exceeded"
                          ? "#EF4444"
                          : b.state === "near_limit"
                          ? "#F59E0B"
                          : b.categoryColor,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="vl-card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 14,
            }}
          >
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Top Savings Goals</h2>
            <Link
              href="/goals"
              style={{ fontSize: 13, fontWeight: 700, color: "var(--brand-meta-blue)", textDecoration: "none" }}
            >
              All {goals.length} Goals
            </Link>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {goals.slice(0, 4).map((g) => (
              <div key={g.id}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 13,
                    marginBottom: 5,
                  }}
                >
                  <span style={{ fontWeight: 700 }}>
                    {g.name}{" "}
                    {g.status === "completed" && (
                      <StatusBadge tone="lime" className="tabular-nums">
                        * 100%
                      </StatusBadge>
                    )}
                  </span>
                  <span className="tabular-nums" style={{ color: "var(--text-secondary)" }}>
                    <strong>{formatIDR(g.currentAmount, { compact: true })}</strong> /{" "}
                    {formatIDR(g.targetAmount, { compact: true })} ({g.progressPercent.toFixed(0)}%)
                  </span>
                </div>
                <div className="vl-progress-track">
                  <div
                    className="vl-progress-fill"
                    style={{
                      width: `${Math.min(100, g.progressPercent)}%`,
                      backgroundColor: g.status === "completed" ? "#24B47E" : g.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer Attribution */}
      <footer
        style={{
          marginTop: 22,
          paddingTop: 14,
          borderTop: "1px solid var(--border-default)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          fontSize: 12,
          color: "var(--text-muted)",
        }}
      >
        <span>
          VELORA Financial Intelligence | Make every rupiah count |{" "}
          {workspaceType === "business" ? "Business Studio" : "Personal"} Local SQLite Ledger
        </span>
        <span>
          Engineered by{" "}
          <a
            href="https://www.ngoprekdigital.site/"
            target="_blank"
            rel="noreferrer"
            style={{ color: "var(--brand-meta-blue)", fontWeight: 700, textDecoration: "none" }}
          >
            NGOPREK DIGITAL
          </a>{" "}
          | Connect. Collaborate. Create.
        </span>
      </footer>
    </div>
  );
}
