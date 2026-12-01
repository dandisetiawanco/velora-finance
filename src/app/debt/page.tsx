"use client";

import React, { useEffect, useState } from "react";
import { useVelora } from "@/features/VeloraContext";
import { TactileButton } from "@/components/ui/TactileButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ErrorPanel, LoadingPanel } from "@/components/ui/ResilientStates";
import { formatIDR } from "@/lib/money";

interface DebtRow {
  id: string;
  name: string;
  originalPrincipal: number;
  remainingPrincipal: number;
  aprBps: number;
  monthlyPayment: number;
  dueDay: number;
  installmentsPaid: number;
  installmentsTotal: number;
  color: string;
}

export default function DebtPage() {
  const { workspaceId, dataVersion, bumpDataVersion, pushToast } = useVelora();
  const [data, setData] = useState<{
    debts: DebtRow[];
    totalRemaining: number;
    monthlyPlan: number;
    paidOffPercent: number;
  } | null>(null);
  const [strategy, setStrategy] = useState<"avalanche" | "snowball">("avalanche");
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    fetch(`/api/debts?workspaceId=${workspaceId}`)
      .then((r) => r.json())
      .then((res) => setData(res))
      .catch(() => setError("Could not load debt tracker"));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, dataVersion]);

  const handlePayInstallment = async (d: DebtRow) => {
    const res = await fetch("/api/debts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: d.id,
        workspaceId,
        amount: d.monthlyPayment,
      }),
    });
    if (res.ok) {
      bumpDataVersion();
      pushToast(
        `Recorded ${formatIDR(d.monthlyPayment)} payment`,
        `${d.name} remaining principal reduced cleanly.`,
        "success"
      );
    }
  };

  if (error) return <ErrorPanel message={error} onRetry={load} />;
  if (!data) return <LoadingPanel label="Loading repayment planner..." />;

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">Debt Management &amp; Repayment Planner</h1>
          <p className="vl-subtitle">
            Track manual installment balances and compare illustrative Snowball vs Avalanche payoff orders.
          </p>
        </div>
        <StatusBadge tone="lavender">Illustrative Strategy Comparison</StatusBadge>
      </div>

      <section className="vl-grid-3">
        <div className="vl-card-hero-midnight">
          <div style={{ fontSize: 11, fontWeight: 700, color: "#9BCBFF" }}>TOTAL OUTSTANDING PRINCIPAL</div>
          <div className="vl-kpi-value tabular-nums" style={{ color: "#FFFFFF" }}>
            {formatIDR(data.totalRemaining)}
          </div>
        </div>
        <div className="vl-card">
          <div className="vl-label-upper">Monthly Repayment Plan</div>
          <div className="vl-kpi-value tabular-nums">{formatIDR(data.monthlyPlan)} / mo</div>
        </div>
        <div className="vl-card vl-card-border-green">
          <div className="vl-label-upper" style={{ color: "var(--semantic-income-text)" }}>
            Overall Repayment Progress
          </div>
          <div className="vl-kpi-value tabular-nums" style={{ color: "var(--semantic-income-text)" }}>
            {data.paidOffPercent.toFixed(1)}% Paid Off
          </div>
        </div>
      </section>

      <section className="vl-card" style={{ marginBottom: 18 }}>
        <h2 style={{ margin: "0 0 16px", fontSize: 17, fontWeight: 800 }}>
          Tracked Obligations ({data.debts.length} Balances = {formatIDR(data.totalRemaining)})
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {data.debts.map((d, idx) => {
            const paidPct = Math.round(
              ((d.originalPrincipal - d.remainingPrincipal) * 100) / Math.max(1, d.originalPrincipal)
            );
            return (
              <div key={d.id}>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 8,
                  }}
                >
                  <div style={{ fontSize: 14, fontWeight: 700 }}>
                    {idx + 1}. {d.name}{" "}
                    <span style={{ color: "var(--text-secondary)", fontWeight: 600 }}>
                      | Remaining: {formatIDR(d.remainingPrincipal)} | {(d.aprBps / 100).toFixed(1)}% APR | Due Dec {d.dueDay}
                    </span>
                  </div>
                  <TactileButton
                    variant="lime"
                    size="xs"
                    disabled={d.remainingPrincipal <= 0}
                    onClick={() => handlePayInstallment(d)}
                  >
                    Record Payment ({formatIDR(d.monthlyPayment, { compact: true })})
                  </TactileButton>
                </div>
                <div className="vl-progress-track">
                  <div
                    className="vl-progress-fill"
                    style={{ width: `${paidPct}%`, backgroundColor: d.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="vl-grid-2">
        <button
          type="button"
          onClick={() => setStrategy("snowball")}
          className="vl-card"
          style={{
            textAlign: "left",
            fontFamily: "inherit",
            borderColor: strategy === "snowball" ? "var(--brand-meta-blue)" : undefined,
            borderWidth: strategy === "snowball" ? 2 : 1,
          }}
        >
          <h2 style={{ margin: "0 0 8px", fontSize: 16.5, fontWeight: 800 }}>
            Illustrative Strategy: Debt Snowball (Smallest Balance First)
          </h2>
          <p style={{ margin: "0 0 12px", fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
            Target order: Laptop (Rp 4.8M) -&gt; Camera (Rp 6.2M) -&gt; Education (Rp 7.4M). Fastest psychological momentum with first balance cleared in ~2 months.
          </p>
          <StatusBadge tone="yellow">Illustrative model only, not financial advice</StatusBadge>
        </button>

        <button
          type="button"
          onClick={() => setStrategy("avalanche")}
          className="vl-card"
          style={{
            textAlign: "left",
            fontFamily: "inherit",
            borderColor: strategy === "avalanche" ? "var(--brand-meta-blue)" : undefined,
            borderWidth: strategy === "avalanche" ? 2 : 1,
          }}
        >
          <h2 style={{ margin: "0 0 8px", fontSize: 16.5, fontWeight: 800 }}>
            Illustrative Strategy: Debt Avalanche (Highest APR First)
          </h2>
          <p style={{ margin: "0 0 12px", fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
            Target order: Education (9.2% APR) -&gt; Camera (8.5% APR) -&gt; Laptop (0% APR). Minimizes cumulative illustrative interest under static assumptions.
          </p>
          <StatusBadge tone="blue">
            {strategy === "avalanche" ? "Selected comparison | Static APR model" : "Click to compare"}
          </StatusBadge>
        </button>
      </section>
    </div>
  );
}
