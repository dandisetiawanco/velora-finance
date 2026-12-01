"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Moon, Plus, Sun } from "lucide-react";
import { useVelora } from "@/features/VeloraContext";
import { VeloraLogo } from "@/components/ui/VeloraLogo";
import { TactileButton } from "@/components/ui/TactileButton";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { CashFlowBarChart } from "@/components/charts/CashFlowBarChart";
import { formatIDR } from "@/lib/money";
import type { BudgetWithUsage, DashboardSummary, SavingsGoalRecord } from "@/types/finance";

/**
 * Dedicated 9:16 Vertical Presentation layout (reference 1080x1920)
 * faithfully inspired by FigCraft board-12-vertical-promotional-showcase-1080x1920.png.
 * Displays real working VELORA components backed by the isolated showcase SQLite dataset.
 */
export default function VerticalShowcasePage() {
  const { setShowcaseMode, dataVersion, openAddTransaction, resolvedTheme, toggleLightDark } =
    useVelora();
  const [section, setSection] = useState<"overview" | "budgets" | "goals">("overview");
  const [data, setData] = useState<{
    summary: DashboardSummary;
    budgets: BudgetWithUsage[];
    goals: SavingsGoalRecord[];
  } | null>(null);

  useEffect(() => {
    setShowcaseMode(true);
    return () => setShowcaseMode(false);
  }, [setShowcaseMode]);

  useEffect(() => {
    fetch("/api/dashboard?workspaceId=showcase-personal&period=2026-11&months=4")
      .then((r) => r.json())
      .then((res) => setData(res))
      .catch(() => {});
  }, [dataVersion]);

  const isDark = resolvedTheme === "dark";

  return (
    <div
      style={{
        minHeight: "100dvh",
        backgroundColor: "#060B16",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "18px 16px 32px",
        gap: 14,
      }}
    >
      {/* External Recording Toolbar (outside the 9:16 frame) */}
      <div
        className="no-print"
        style={{
          width: "min(450px, 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          color: "#E2EAF8",
          fontSize: 13,
        }}
      >
        <Link href="/showcase" className="vl-btn vl-btn-outline vl-btn-xs">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Desktop Showcase</span>
        </Link>
        <span style={{ fontWeight: 700, color: "#9BCBFF" }}>9:16 Reel Stage (1080x1920 ref)</span>
        <TactileButton
          variant="outline"
          size="xs"
          onClick={toggleLightDark}
          leftIcon={isDark ? <Sun size={13} /> : <Moon size={13} />}
        >
          {isDark ? "Light" : "Dark"}
        </TactileButton>
      </div>

      {/* 9:16 Promotional Canvas matching FigCraft Board 12 */}
      <div
        style={{
          position: "relative",
          width: "min(450px, 100%)",
          aspectRatio: "9 / 16",
          borderRadius: 32,
          overflow: "hidden",
          backgroundColor: isDark ? "#080E1C" : "#0866FF",
          color: "#FFFFFF",
          boxShadow: "0 30px 80px rgba(0, 0, 0, 0.55)",
          border: "2px solid rgba(255, 255, 255, 0.14)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "36px 26px 32px",
        }}
      >
        {/* Decorative FigCraft background geometry */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            width: 240,
            height: 240,
            borderRadius: "50%",
            backgroundColor: isDark ? "#172B4D" : "#0047C7",
            top: -50,
            right: -60,
            opacity: 0.72,
            pointerEvents: "none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            width: 190,
            height: 190,
            borderRadius: "50%",
            backgroundColor: "#FF7139",
            bottom: -55,
            left: -55,
            opacity: 0.92,
            pointerEvents: "none",
          }}
        />

        {/* Top Safe Area Brand Header */}
        <div style={{ position: "relative", zIndex: 1 }}>
          <div
            style={{
              fontSize: 10.5,
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: "#BDF478",
              marginBottom: 10,
            }}
          >
            FINANCIAL INTELLIGENCE PLATFORM
          </div>
          <VeloraLogo variant="on-blue" size={34} />
          <h1
            style={{
              margin: "16px 0 6px",
              fontSize: 36,
              fontWeight: 800,
              letterSpacing: "-0.03em",
              lineHeight: 1.04,
            }}
          >
            Your money,
            <br />
            in focus.
          </h1>
          <p style={{ margin: 0, fontSize: 14, color: "#DCEBFF" }}>
            Make every rupiah count.
          </p>
        </div>

        {/* Center Live Interactive Application Card (Safe Zone away from TikTok right/bottom UI) */}
        <div
          style={{
            position: "relative",
            zIndex: 1,
            backgroundColor: isDark ? "#111B2C" : "#FFFFFF",
            color: isDark ? "#F5F8FF" : "#101828",
            borderRadius: 22,
            border: "2px solid #101828",
            padding: "18px 18px 16px",
            boxShadow: "0 18px 40px rgba(8, 14, 28, 0.3)",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          {/* Mini Switcher Tabs */}
          <div style={{ display: "flex", gap: 6 }}>
            {(["overview", "budgets", "goals"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setSection(tab)}
                style={{
                  padding: "5px 10px",
                  borderRadius: 8,
                  fontSize: 11.5,
                  fontWeight: 700,
                  textTransform: "capitalize",
                  fontFamily: "inherit",
                  border: section === tab ? "1.5px solid #0866FF" : "1px solid var(--border-default)",
                  backgroundColor:
                    section === tab
                      ? isDark
                        ? "#172B4D"
                        : "#DCEBFF"
                      : "transparent",
                  color: section === tab ? (isDark ? "#9BCBFF" : "#0047C7") : "var(--text-muted)",
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          {data && section === "overview" && (
            <>
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)" }}>
                  TOTAL BALANCE (LIVE SQLITE IDR)
                </div>
                <div className="tabular-nums" style={{ fontSize: 28, fontWeight: 800, margin: "4px 0 8px" }}>
                  <AnimatedCounter value={data.summary.totalBalance} />
                </div>
                <span className="vl-badge vl-badge-lime" style={{ fontSize: 11 }}>
                  Savings Rate {data.summary.savingsRate.toFixed(1)}% | Net{" "}
                  {formatIDR(data.summary.netCashFlow, { signed: true })}
                </span>
              </div>
              <CashFlowBarChart data={data.summary.monthlySeries} height={155} />
            </>
          )}

          {data && section === "budgets" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
              <div style={{ fontSize: 12, fontWeight: 800 }}>Monthly Budgets (Nov 2026)</div>
              {data.budgets.slice(0, 4).map((b) => (
                <div key={b.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                    <strong>{b.categoryName}</strong>
                    <span className="tabular-nums">{b.utilizationPercent.toFixed(0)}%</span>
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
          )}

          {data && section === "goals" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
              <div style={{ fontSize: 12, fontWeight: 800 }}>Savings Goals Progress</div>
              {data.goals.slice(0, 4).map((g) => (
                <div key={g.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                    <strong>{g.name}</strong>
                    <span className="tabular-nums">{g.progressPercent.toFixed(0)}%</span>
                  </div>
                  <div className="vl-progress-track">
                    <div
                      className="vl-progress-fill"
                      style={{ width: `${Math.min(100, g.progressPercent)}%`, backgroundColor: g.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tactile Orange Action Button & Studio Credit */}
        <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
          <TactileButton
            variant="orange"
            onClick={() => openAddTransaction({ tab: "expense" })}
            leftIcon={<Plus size={17} strokeWidth={2.8} />}
            style={{ width: "100%", minHeight: 50, fontSize: 15 }}
          >
            Add Transaction | Tactile Orange UI
          </TactileButton>

          <div style={{ fontSize: 12, lineHeight: 1.45 }}>
            <div style={{ fontWeight: 800 }}>Engineered by NGOPREK DIGITAL</div>
            <div style={{ color: "#DCEBFF" }}>Connect. Collaborate. Create. | ngoprekdigital.site</div>
          </div>
        </div>
      </div>
    </div>
  );
}
