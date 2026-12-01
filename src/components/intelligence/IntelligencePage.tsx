"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Lock, Send } from "lucide-react";
import { useVelora } from "@/features/VeloraContext";
import { TactileButton } from "@/components/ui/TactileButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatIDR } from "@/lib/money";
import type { IntelligenceResponse } from "@/services/ai-provider";

const SUGGESTED_QUESTIONS = [
  "Where did most of my money go this month?",
  "How much did I save compared to last month?",
  "Which subscriptions are increasing my expenses?",
  "Can I reach my savings goal by December?",
  "Summarize my business cash flow (Ngoprek Digital Studio).",
];

export function IntelligencePage() {
  const { workspaceId, period, aiPermissions, setAiPermissions } = useVelora();
  const [query, setQuery] = useState("");
  const [statusStep, setStatusStep] = useState<"idle" | "reading" | "completed" | "error">("idle");
  const [response, setResponse] = useState<IntelligenceResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runQuery = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    setError(null);
    setStatusStep("reading");

    try {
      const res = await fetch("/api/intelligence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          query: trimmed,
          period,
          permissions: aiPermissions,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Query failed");
      setResponse(data);
      setStatusStep("completed");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not analyze ledger");
      setStatusStep("error");
    }
  };

  // Run initial deterministic summary on mount so the screen immediately demonstrates real data
  useEffect(() => {
    runQuery("Where did most of my money go this month?");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, period]);

  const togglePerm = (key: keyof typeof aiPermissions) => {
    setAiPermissions({
      ...aiPermissions,
      [key]: !aiPermissions[key],
    });
  };

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">Velora Intelligence | Rule-Based Insights Preview</h1>
          <p className="vl-subtitle">
            Deterministic observations calculated directly from your local SQLite ledger. No external AI API key or local LLM required.
          </p>
        </div>
        <StatusBadge tone="lavender">
          Scope: {aiPermissions.businessWorkspace ? "Personal + Business Ledger" : "Personal Ledger Only"}
        </StatusBadge>
      </div>

      <div className="vl-grid-main" style={{ alignItems: "start" }}>
        {/* Left Main Workspace matching FigCraft 11-01 & 11-02 */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div className="vl-card">
            <h2 style={{ margin: "0 0 6px", fontSize: 24, fontWeight: 800, letterSpacing: "-0.025em" }}>
              Understand your money better.
            </h2>
            <p style={{ margin: "0 0 16px", fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
              Ask structured questions about your recorded spending, savings pace, recurring bills, or studio cash flow. All answers are clearly labeled deterministic rule-based insights, never live AI or investment advice.
            </p>

            <div className="vl-label-upper" style={{ color: "var(--brand-meta-blue)", marginBottom: 10 }}>
              Suggested Financial Questions (Click to Analyze)
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: 10,
                marginBottom: 16,
              }}
            >
              {SUGGESTED_QUESTIONS.map((q, idx) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => runQuery(q)}
                  style={{
                    textAlign: "left",
                    padding: "12px 14px",
                    borderRadius: 12,
                    fontFamily: "inherit",
                    fontSize: 13.5,
                    fontWeight: 700,
                    backgroundColor:
                      query === q ? "var(--surface-nav-active)" : "var(--surface-subtle)",
                    border:
                      query === q || idx === 0
                        ? "1.5px solid var(--brand-meta-blue)"
                        : "1px solid var(--border-default)",
                    color: "var(--text-primary)",
                  }}
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runQuery(query);
              }}
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                padding: "6px 6px 6px 14px",
                borderRadius: 14,
                border: "2px solid var(--brand-meta-blue)",
                backgroundColor: "var(--surface-card)",
              }}
            >
              <label htmlFor="intel-input" className="visually-hidden">
                Ask Velora Intelligence a financial question
              </label>
              <input
                id="intel-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask about your spending, budgets, bills, savings goals, or studio cash flow..."
                style={{
                  flex: 1,
                  minHeight: 40,
                  border: "none",
                  background: "transparent",
                  color: "var(--text-primary)",
                  fontSize: 14,
                  fontFamily: "inherit",
                  outline: "none",
                }}
              />
              <TactileButton
                type="submit"
                variant="orange"
                size="sm"
                isLoading={statusStep === "reading"}
                loadingLabel="Analyzing..."
                rightIcon={<Send size={14} />}
              >
                Ask Velora
              </TactileButton>
            </form>
          </div>

          {/* Active Rule-Based Analysis Output matching FigCraft 11-02-ai-conversation */}
          {error && (
            <div className="vl-card vl-card-border-red" role="alert">
              <strong style={{ color: "var(--semantic-expense-text)" }}>{error}</strong>
            </div>
          )}

          {response && (
            <div className="vl-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <div
                  style={{
                    backgroundColor: "#0866FF",
                    color: "#FFFFFF",
                    padding: "11px 18px",
                    borderRadius: 16,
                    fontSize: 14,
                    fontWeight: 700,
                    maxWidth: "85%",
                  }}
                >
                  {response.query}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: "0.05em",
                    color: "var(--brand-meta-blue)",
                    textTransform: "uppercase",
                  }}
                >
                  VELORA INTELLIGENCE | {response.scopeLabel} ({response.entriesInspected} RECORDS)
                </span>
                <StatusBadge tone={response.permissionBlocked ? "yellow" : "lavender"}>
                  {response.badgeLabel}
                </StatusBadge>
              </div>

              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.55, fontWeight: 600 }}>
                {response.summary}
              </p>

              {response.findings.length > 0 && (
                <div
                  style={{
                    padding: 16,
                    borderRadius: 14,
                    backgroundColor: "var(--surface-subtle)",
                    border: "1px solid var(--border-default)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  {response.findings.map((f) => (
                    <div
                      key={f.rank}
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        gap: 8,
                        fontSize: 13.5,
                      }}
                    >
                      <span>
                        <strong>
                          {f.rank}. {f.label}
                        </strong>{" "}
                        <span className="tabular-nums" style={{ fontWeight: 700, marginLeft: 8 }}>
                          {formatIDR(f.amount)}
                          {f.sharePercent !== undefined ? ` (${f.sharePercent.toFixed(1)}%)` : ""}
                        </span>
                      </span>
                      <span style={{ color: "var(--text-secondary)", fontSize: 12.5 }}>{f.detail}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Expressive Fresh Lime Actionable Observation Box matching FigCraft 11-02 */}
              <div className="vl-card-lime" style={{ boxShadow: "none", padding: "16px 18px" }}>
                <div style={{ fontWeight: 800, fontSize: 13.5, marginBottom: 4, color: "#101828" }}>
                  Actionable Observation (Rule-Based Preview):
                </div>
                <div style={{ fontSize: 13.5, lineHeight: 1.5, color: "#182230" }}>
                  {response.actionableObservation}
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                <TactileButton
                  variant="outline"
                  size="sm"
                  onClick={() => runQuery("How much did I save compared to last month?")}
                  rightIcon={<ArrowRight size={14} />}
                >
                  Compare vs Prior Month
                </TactileButton>
                {response.suggestedActionHref && (
                  <Link href={response.suggestedActionHref} className="vl-btn vl-btn-yellow vl-btn-sm">
                    <span>{response.suggestedActionLabel ?? "Inspect Ledger"}</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                )}
              </div>

              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{response.disclaimer}</div>
            </div>
          )}
        </div>

        {/* Right Panel: User-Controlled Data Permissions matching FigCraft 11-01 */}
        <aside className="vl-card" aria-label="User-controlled data permissions">
          <h2 style={{ margin: "0 0 6px", fontSize: 17, fontWeight: 800 }}>
            User-Controlled Data Permissions
          </h2>
          <p style={{ margin: "0 0 18px", fontSize: 13, color: "var(--text-secondary)" }}>
            Choose exactly which workspace ledgers the local rule-based engine is allowed to inspect.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {(
              [
                { key: "personalTransactions", label: "Personal Transactions" },
                { key: "monthlyBudgets", label: "Monthly Budgets" },
                { key: "savingsGoals", label: "Savings Goals & Bills" },
                { key: "businessWorkspace", label: "Business Workspace (Studio)" },
              ] as const
            ).map((item) => {
              const on = aiPermissions[item.key];
              return (
                <div
                  key={item.key}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    padding: "10px 12px",
                    borderRadius: 11,
                    border: "1px solid var(--border-default)",
                    backgroundColor: "var(--surface-subtle)",
                  }}
                >
                  <span style={{ fontSize: 13.5, fontWeight: 700 }}>{item.label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    onClick={() => togglePerm(item.key)}
                    className={`vl-badge ${on ? "vl-badge-mint" : "vl-badge-neutral"}`}
                    style={{ border: "1px solid var(--border-strong)", minHeight: 30 }}
                  >
                    {on ? "ON" : "OFF"}
                  </button>
                </div>
              );
            })}

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 12px",
                borderRadius: 11,
                border: "1px solid var(--border-default)",
                backgroundColor: "var(--surface-subtle)",
              }}
            >
              <span style={{ fontSize: 13.5, fontWeight: 700 }}>Model Training Opt-Out</span>
              <span className="vl-badge vl-badge-neutral">
                <Lock size={11} aria-hidden="true" />
                LOCKED
              </span>
            </div>
          </div>

          <div
            style={{
              marginTop: 18,
              padding: 14,
              borderRadius: 12,
              backgroundColor: "var(--surface-subtle)",
              border: "1px solid var(--border-default)",
              fontSize: 12.5,
              lineHeight: 1.5,
              color: "var(--text-secondary)",
            }}
          >
            <strong>Transparency:</strong> Velora Intelligence runs locally via a deterministic rule-based provider (`RuleBasedIntelligenceProvider`). It does not transmit data to external LLMs, execute trades, or offer regulated investment advice.
          </div>
        </aside>
      </div>
    </div>
  );
}
