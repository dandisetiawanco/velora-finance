"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { CheckCircle2, Plus, Target } from "lucide-react";
import { useVelora } from "@/features/VeloraContext";
import { TactileButton } from "@/components/ui/TactileButton";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { ErrorPanel, LoadingPanel } from "@/components/ui/ResilientStates";
import { formatFullDate, formatIDR, parseRupiahInput } from "@/lib/money";
import type { AccountRecord, SavingsGoalRecord } from "@/types/finance";

interface GoalsPayload {
  goals: SavingsGoalRecord[];
  accounts: AccountRecord[];
  totalSaved: number;
  totalTarget: number;
  monthlyPace: number;
}

export function GoalsPage() {
  const { workspaceId, dataVersion, bumpDataVersion, pushToast } = useVelora();
  const [data, setData] = useState<GoalsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newTarget, setNewTarget] = useState("");
  const [newPace, setNewPace] = useState("1.500.000");
  const [newDate, setNewDate] = useState("2027-09-30");
  const [newColor, setNewColor] = useState("#0866FF");

  const [contribGoal, setContribGoal] = useState<SavingsGoalRecord | null>(null);
  const [contribType, setContribType] = useState<"contribution" | "withdrawal">("contribution");
  const [contribAmount, setContribAmount] = useState("1.000.000");
  const [contribAccountId, setContribAccountId] = useState("");
  const [contribNotes, setContribNotes] = useState("");
  const [celebrationGoal, setCelebrationGoal] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadGoals = () => {
    setError(null);
    fetch(`/api/goals?workspaceId=${workspaceId}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed to load savings goals");
        return r.json();
      })
      .then((res: GoalsPayload) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load goals");
        setLoading(false);
      });
  };

  useEffect(() => {
    loadGoals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, dataVersion]);

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmount = parseRupiahInput(newTarget);
    if (targetAmount <= 0) {
      pushToast("Invalid target", "Enter a positive Rupiah target amount.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          name: newName.trim(),
          targetAmount,
          monthlyPace: parseRupiahInput(newPace),
          targetDate: newDate,
          color: newColor,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Could not create goal");
      setCreateOpen(false);
      setNewName("");
      setNewTarget("");
      bumpDataVersion();
      pushToast(`Savings goal "${newName.trim()}" created`, `Target: ${formatIDR(targetAmount)}`, "success");
    } catch (err) {
      pushToast("Failed to create goal", err instanceof Error ? err.message : "Error", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal) return;
    const amount = parseRupiahInput(contribAmount);
    if (amount <= 0) {
      pushToast("Invalid amount", "Enter a positive Rupiah amount.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/goals/${contribGoal.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          accountId: contribAccountId || null,
          type: contribType,
          amount,
          date: "2026-11-30",
          notes: contribNotes,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Contribution failed");

      const targetName = contribGoal.name;
      setContribGoal(null);
      bumpDataVersion();
      if (payload.completed) {
        setCelebrationGoal(targetName);
      }
      pushToast(
        contribType === "contribution"
          ? `Added ${formatIDR(amount)} to ${targetName}`
          : `Withdrew ${formatIDR(amount)} from ${targetName}`,
        "Recorded as a savings allocation (never counted as an expense).",
        "success"
      );
    } catch (err) {
      pushToast("Action failed", err instanceof Error ? err.message : "Error", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveCompleted = async (g: SavingsGoalRecord) => {
    const res = await fetch(`/api/goals/${g.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId, status: "archived" }),
    });
    if (res.ok) {
      bumpDataVersion();
      pushToast(`Archived "${g.name}"`, "Completed goal marked purchased and archived.", "success");
    }
  };

  if (loading && !data) return <LoadingPanel label="Loading savings goals..." />;
  if (error || !data) return <ErrorPanel message={error ?? "Failed to load goals"} onRetry={loadGoals} />;

  const visibleGoals = data.goals.filter((g) => g.status !== "archived");
  const overallPct =
    data.totalTarget > 0 ? Math.round((data.totalSaved * 1000) / data.totalTarget) / 10 : 0;

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">
            Savings Goals | {visibleGoals.length} Active Targets ({formatIDR(data.totalSaved)} Total Saved)
          </h1>
          <p className="vl-subtitle">
            Dedicated savings reserves. Contributions update progress without being miscounted as expenses.
          </p>
        </div>
        <TactileButton
          variant="orange"
          onClick={() => setCreateOpen(true)}
          leftIcon={<Plus size={16} strokeWidth={2.8} />}
        >
          Add Goal
        </TactileButton>
      </div>

      {/* Elegant Completion Celebration Banner (no childish confetti) */}
      {celebrationGoal && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="vl-card-lime"
          style={{
            marginBottom: 18,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <CheckCircle2 size={24} aria-hidden="true" color="#101828" />
            <div>
              <strong style={{ fontSize: 15 }}>Goal Reached: {celebrationGoal} (100% Funded)</strong>
              <div style={{ fontSize: 13, color: "#182230" }}>
                Your target balance is fully funded. Ready to allocate purchase or archive.
              </div>
            </div>
          </div>
          <TactileButton variant="midnight" size="xs" onClick={() => setCelebrationGoal(null)}>
            Dismiss
          </TactileButton>
        </motion.div>
      )}

      {/* Savings Goal Cards matching FigCraft 06-04-savings-goals */}
      <section className="vl-grid-3" aria-label="Savings goals">
        {visibleGoals.map((g, idx) => {
          const isCompleted = g.status === "completed";
          return (
            <motion.div
              key={g.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.04 }}
              className={isCompleted ? "vl-card-lime" : "vl-card"}
              style={{
                borderColor: !isCompleted && idx === 0 ? "var(--brand-meta-blue)" : undefined,
                borderWidth: !isCompleted && idx === 0 ? 1.5 : undefined,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 14,
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                  {isCompleted ? (
                    <span
                      style={{
                        backgroundColor: "#101828",
                        color: "#BDF478",
                        padding: "4px 10px",
                        borderRadius: 8,
                        fontSize: 11,
                        fontWeight: 800,
                        letterSpacing: "0.04em",
                      }}
                    >
                      GOAL COMPLETED 100%
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 11,
                        backgroundColor: g.color,
                        opacity: 0.22,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        position: "relative",
                      }}
                    >
                      <Target size={18} color={g.color} style={{ position: "absolute", opacity: 1 }} />
                    </span>
                  )}

                  {!isCompleted && (
                    <span
                      className="tabular-nums"
                      style={{
                        fontSize: 17,
                        fontWeight: 800,
                        color: g.progressPercent >= 60 ? "var(--semantic-income-text)" : "var(--brand-meta-blue)",
                      }}
                    >
                      {g.progressPercent.toFixed(0)}%
                    </span>
                  )}
                </div>

                <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 800 }}>{g.name}</h2>
                <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em" }}>
                  {formatIDR(g.currentAmount)}
                </div>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: 12.5,
                    marginTop: 3,
                    color: isCompleted ? "#182230" : "var(--text-secondary)",
                  }}
                >
                  {isCompleted
                    ? `Target ${formatIDR(g.targetAmount)} reached ${g.completedAt ? `on ${formatFullDate(g.completedAt)}` : ""}`
                    : `of ${formatIDR(g.targetAmount)} | ${formatIDR(g.remainingAmount)} left`}
                </div>
              </div>

              <div>
                <div
                  className="vl-progress-track"
                  style={{
                    backgroundColor: isCompleted ? "rgba(16, 24, 40, 0.2)" : undefined,
                    marginBottom: 10,
                  }}
                >
                  <div
                    className="vl-progress-fill"
                    style={{
                      width: `${Math.min(100, g.progressPercent)}%`,
                      backgroundColor: isCompleted ? "#101828" : g.color,
                    }}
                  />
                </div>

                <div
                  style={{
                    fontSize: 12.5,
                    color: isCompleted ? "#182230" : "var(--text-muted)",
                    marginBottom: 12,
                  }}
                >
                  {isCompleted
                    ? "Ready to allocate purchase or archive this goal."
                    : `${formatIDR(g.monthlyPace, { compact: true })}/mo | Target ${formatFullDate(g.targetDate)}`}
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {isCompleted ? (
                    <TactileButton
                      variant="midnight"
                      size="sm"
                      onClick={() => handleArchiveCompleted(g)}
                    >
                      Mark Purchased &amp; Archive
                    </TactileButton>
                  ) : (
                    <>
                      <TactileButton
                        variant="lime"
                        size="xs"
                        onClick={() => {
                          setContribGoal(g);
                          setContribType("contribution");
                          setContribAmount("1.000.000");
                          setContribAccountId("");
                          setContribNotes("");
                        }}
                      >
                        + Add Contribution
                      </TactileButton>
                      <TactileButton
                        variant="outline"
                        size="xs"
                        onClick={() => {
                          setContribGoal(g);
                          setContribType("withdrawal");
                          setContribAmount("500.000");
                          setContribAccountId("");
                          setContribNotes("");
                        }}
                      >
                        Withdraw
                      </TactileButton>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </section>

      {/* Dark Midnight Combined Savings Trajectory Footer matching FigCraft 06-04 */}
      <section className="vl-card-hero-midnight">
        <h2 style={{ margin: "0 0 6px", fontSize: 17, fontWeight: 800 }}>
          Combined Savings Trajectory (Reconciled Targets)
        </h2>
        <p className="tabular-nums" style={{ margin: "0 0 4px", fontSize: 14, color: "#DCEBFF" }}>
          Total Allocated Across {visibleGoals.length} Goals: <strong>{formatIDR(data.totalSaved)}</strong> /{" "}
          {formatIDR(data.totalTarget)} ({overallPct.toFixed(1)}% funded overall).
        </p>
        <p style={{ margin: 0, fontSize: 13, color: "#A4B4CC" }}>
          Combined monthly contribution pace: {formatIDR(data.monthlyPace)}/month across active targets.
        </p>
      </section>

      {/* Add Goal Modal */}
      <ModalDialog
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Savings Goal"
        subtitle="Create a dedicated target reserve in your workspace."
      >
        <form onSubmit={handleCreateGoal} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="vl-field">
            <label htmlFor="goal-name" className="vl-label">
              Goal Name
            </label>
            <input
              id="goal-name"
              className="vl-input"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Studio Camera Upgrade"
              required
            />
          </div>

          <div className="vl-field">
            <label htmlFor="goal-target" className="vl-label">
              Target Amount (IDR)
            </label>
            <div className="vl-currency-group">
              <span className="vl-currency-prefix">Rp</span>
              <input
                id="goal-target"
                type="text"
                inputMode="numeric"
                className="vl-currency-input"
                value={newTarget}
                onChange={(e) => {
                  const n = parseRupiahInput(e.target.value);
                  setNewTarget(n > 0 ? n.toLocaleString("id-ID") : "");
                }}
                placeholder="15.000.000"
                required
              />
              <span className="vl-currency-suffix">IDR</span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="vl-field">
              <label htmlFor="goal-pace" className="vl-label">
                Monthly Pace (IDR)
              </label>
              <input
                id="goal-pace"
                className="vl-input"
                value={newPace}
                onChange={(e) => {
                  const n = parseRupiahInput(e.target.value);
                  setNewPace(n > 0 ? n.toLocaleString("id-ID") : "");
                }}
              />
            </div>
            <div className="vl-field">
              <label htmlFor="goal-date" className="vl-label">
                Target Date
              </label>
              <input
                id="goal-date"
                type="date"
                className="vl-input"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="vl-field">
            <label htmlFor="goal-color" className="vl-label">
              Accent Color
            </label>
            <select
              id="goal-color"
              className="vl-select"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value)}
            >
              <option value="#0866FF">Meta Blue</option>
              <option value="#24B47E">Mint Emerald</option>
              <option value="#FFD447">Sun Yellow</option>
              <option value="#C9BCFF">Soft Lavender</option>
              <option value="#FF7139">Vivid Orange</option>
            </select>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <TactileButton variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </TactileButton>
            <TactileButton type="submit" variant="orange" isLoading={saving}>
              Create Goal
            </TactileButton>
          </div>
        </form>
      </ModalDialog>

      {/* Contribution / Withdrawal Modal */}
      <ModalDialog
        isOpen={Boolean(contribGoal)}
        onClose={() => setContribGoal(null)}
        title={
          contribGoal
            ? `${contribType === "contribution" ? "Add Contribution" : "Record Withdrawal"}: ${contribGoal.name}`
            : "Update Goal"
        }
        subtitle="Contributions are tracked as savings allocations and never counted as expenses."
      >
        <form onSubmit={handleContribution} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="vl-field">
            <label htmlFor="contrib-amt" className="vl-label">
              Amount (IDR)
            </label>
            <div className="vl-currency-group">
              <span className="vl-currency-prefix">Rp</span>
              <input
                id="contrib-amt"
                type="text"
                inputMode="numeric"
                className="vl-currency-input"
                value={contribAmount}
                onChange={(e) => {
                  const n = parseRupiahInput(e.target.value);
                  setContribAmount(n > 0 ? n.toLocaleString("id-ID") : "");
                }}
                required
              />
              <span className="vl-currency-suffix">IDR</span>
            </div>
          </div>

          <div className="vl-field">
            <label htmlFor="contrib-acc" className="vl-label">
              Optional Source / Destination Account
            </label>
            <select
              id="contrib-acc"
              className="vl-select"
              value={contribAccountId}
              onChange={(e) => setContribAccountId(e.target.value)}
            >
              <option value="">Track goal allocation only (no account balance change)</option>
              {data.accounts
                .filter((a) => a.type !== "credit_card")
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatIDR(a.balance)})
                  </option>
                ))}
            </select>
          </div>

          <div className="vl-field">
            <label htmlFor="contrib-note" className="vl-label">
              Notes
            </label>
            <input
              id="contrib-note"
              className="vl-input"
              value={contribNotes}
              onChange={(e) => setContribNotes(e.target.value)}
              placeholder="e.g., Monthly savings deposit"
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <TactileButton variant="outline" onClick={() => setContribGoal(null)}>
              Cancel
            </TactileButton>
            <TactileButton
              type="submit"
              variant={contribType === "contribution" ? "lime" : "orange"}
              isLoading={saving}
            >
              {contribType === "contribution" ? "Confirm Contribution" : "Confirm Withdrawal"}
            </TactileButton>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
