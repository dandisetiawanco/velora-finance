"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useVelora } from "@/features/VeloraContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TactileButton } from "@/components/ui/TactileButton";
import { ErrorPanel, LoadingPanel } from "@/components/ui/ResilientStates";
import {
  BalanceForecastChart,
  type ForecastPoint,
} from "@/components/charts/BalanceForecastChart";
import { formatIDR } from "@/lib/money";
import type { DashboardSummary } from "@/types/finance";

export default function ForecastingPage() {
  const { workspaceId, period, dataVersion, pushToast } = useVelora();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [incomeAdj, setIncomeAdj] = useState(0);
  const [expenseAdj, setExpenseAdj] = useState(-5);
  const [horizon, setHorizon] = useState<3 | 6 | 12>(6);

  useEffect(() => {
    fetch(`/api/dashboard?workspaceId=${workspaceId}&period=${period}&months=6`)
      .then((r) => r.json())
      .then((res) => setSummary(res.summary))
      .catch(() => setError("Could not load forecasting baseline"));
  }, [workspaceId, period, dataVersion]);

  const scenario = useMemo(() => {
    if (!summary) return null;
    const baseIncome = summary.totalIncome;
    const baseExpense = summary.totalExpenses;
    const adjIncome = Math.round((baseIncome * (100 + incomeAdj)) / 100);
    const adjExpense = Math.round((baseExpense * (100 + expenseAdj)) / 100);
    const monthlyBaseNet = adjIncome - adjExpense;
    const monthlyConsNet = Math.round(baseIncome * 0.9 - baseExpense * 1.1);
    const monthlyOptNet = Math.round(baseIncome * 1.15 - baseExpense * 0.95);

    const points: ForecastPoint[] = [
      {
        label: `Now (${formatIDR(summary.closingBalance, { compact: true })})`,
        historical: summary.closingBalance,
        baseline: summary.closingBalance,
        optimistic: summary.closingBalance,
        conservative: summary.closingBalance,
        isProjected: false,
      },
    ];

    for (let i = 1; i <= horizon; i++) {
      points.push({
        label: `+${i}M (Est)`,
        historical: null,
        baseline: summary.closingBalance + monthlyBaseNet * i,
        optimistic: summary.closingBalance + monthlyOptNet * i,
        conservative: summary.closingBalance + monthlyConsNet * i,
        isProjected: true,
      });
    }

    return {
      adjIncome,
      adjExpense,
      monthlyBaseNet,
      conservativeEnd: summary.closingBalance + monthlyConsNet * horizon,
      baselineEnd: summary.closingBalance + monthlyBaseNet * horizon,
      optimisticEnd: summary.closingBalance + monthlyOptNet * horizon,
      points,
    };
  }, [summary, incomeAdj, expenseAdj, horizon]);

  if (error) return <ErrorPanel message={error} />;
  if (!summary || !scenario) return <LoadingPanel label="Loading scenario planner..." />;

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">Financial Forecasting &amp; Scenario Planner (Preview)</h1>
          <p className="vl-subtitle">
            Interactive illustrative estimates derived from your current SQLite balance and monthly cash flow pace.
          </p>
        </div>
        <StatusBadge tone="lavender">~ Estimates Only (Not Guaranteed)</StatusBadge>
      </div>

      {/* 3 Scenario KPI Cards matching FigCraft 10-03-financial-forecasting */}
      <section className="vl-grid-3" aria-label="Projected end balances">
        <div className="vl-card vl-card-border-orange">
          <div className="vl-label-upper" style={{ color: "var(--semantic-expense-text)" }}>
            Conservative ({horizon}M Est.)
          </div>
          <div className="vl-kpi-value tabular-nums">{formatIDR(scenario.conservativeEnd)}</div>
          <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
            Income -10% | Expenses +10%
          </div>
        </div>

        <div className="vl-card-hero-blue" style={{ padding: "18px 20px" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#DCEBFF", letterSpacing: "0.05em" }}>
            BASELINE SCENARIO ({horizon}M EST.)
          </div>
          <div className="vl-kpi-value tabular-nums" style={{ color: "#FFFFFF" }}>
            {formatIDR(scenario.baselineEnd)}
          </div>
          <div style={{ fontSize: 12.5, color: "#BDF478", fontWeight: 700 }}>
            Pace: {formatIDR(scenario.monthlyBaseNet, { signed: true, compact: true })}/mo net cash flow
          </div>
        </div>

        <div className="vl-card vl-card-border-green">
          <div className="vl-label-upper" style={{ color: "var(--semantic-income-text)" }}>
            Optimistic ({horizon}M Est.)
          </div>
          <div className="vl-kpi-value tabular-nums" style={{ color: "var(--semantic-income-text)" }}>
            {formatIDR(scenario.optimisticEnd)}
          </div>
          <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
            Income +15% | Expenses -5%
          </div>
        </div>
      </section>

      <section className="vl-grid-main">
        <div className="vl-card">
          <h2 style={{ margin: "0 0 6px", fontSize: 17, fontWeight: 800 }}>
            {horizon}-Month Projected Balance &amp; Uncertainty Band
          </h2>
          <p style={{ margin: "0 0 16px", fontSize: 12.5, color: "var(--text-secondary)" }}>
            Dashed lines represent illustrative estimates only; actual cash balances depend on recorded future entries.
          </p>
          <BalanceForecastChart data={scenario.points} height={275} />
        </div>

        <div className="vl-card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Interactive Scenario Sliders</h2>

          <div className="vl-field">
            <label htmlFor="slider-inc" className="vl-label">
              Expected Income Adjustment: {incomeAdj >= 0 ? "+" : ""}
              {incomeAdj}% ({formatIDR(scenario.adjIncome, { compact: true })}/mo)
            </label>
            <input
              id="slider-inc"
              type="range"
              min={-30}
              max={40}
              step={5}
              value={incomeAdj}
              onChange={(e) => setIncomeAdj(Number.parseInt(e.target.value, 10))}
            />
          </div>

          <div className="vl-field">
            <label htmlFor="slider-exp" className="vl-label">
              Expected Expense Adjustment: {expenseAdj >= 0 ? "+" : ""}
              {expenseAdj}% ({formatIDR(scenario.adjExpense, { compact: true })}/mo)
            </label>
            <input
              id="slider-exp"
              type="range"
              min={-30}
              max={30}
              step={5}
              value={expenseAdj}
              onChange={(e) => setExpenseAdj(Number.parseInt(e.target.value, 10))}
            />
          </div>

          <div>
            <div className="vl-label" style={{ marginBottom: 8 }}>
              Forecast Horizon
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {([3, 6, 12] as const).map((h) => (
                <TactileButton
                  key={h}
                  variant={horizon === h ? "blue" : "outline"}
                  size="sm"
                  onClick={() => setHorizon(h)}
                >
                  {h}M
                </TactileButton>
              ))}
            </div>
          </div>

          <TactileButton
            variant="orange"
            onClick={() =>
              pushToast(
                "Scenario Estimate Updated",
                `${horizon}-month baseline estimate: ${formatIDR(scenario.baselineEnd)}.`,
                "info"
              )
            }
          >
            Apply Scenario Estimate
          </TactileButton>
        </div>
      </section>
    </div>
  );
}
