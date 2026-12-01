"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Smartphone,
  X,
} from "lucide-react";
import { useVelora } from "@/features/VeloraContext";
import { VeloraLogo } from "@/components/ui/VeloraLogo";
import { TactileButton } from "@/components/ui/TactileButton";
import { OverviewDashboard } from "@/components/dashboard/OverviewDashboard";
import { CashFlowPage } from "@/components/dashboard/CashFlowPage";
import { BudgetsPage } from "@/components/budgets/BudgetsPage";
import { GoalsPage } from "@/components/goals/GoalsPage";
import { BusinessDashboardPage } from "@/components/dashboard/BusinessDashboardPage";
import { IntelligencePage } from "@/components/intelligence/IntelligencePage";

interface StageDef {
  id: string;
  startSec: number;
  endSec: number;
  label: string;
  caption: string;
}

const STAGES: StageDef[] = [
  { id: "brand", startSec: 0, endSec: 4, label: "01. Brand Reveal", caption: "Your money, in focus." },
  { id: "overview", startSec: 4, endSec: 9, label: "02. Flagship Overview", caption: "Live SQLite balance, cash flow & spending breakdown" },
  { id: "add-tx", startSec: 9, endSec: 15, label: "03. Live Expense Entry", caption: "Signature orange button saves real entry & updates totals" },
  { id: "cash-flow", startSec: 15, endSec: 20, label: "04. Cash Flow Bridge", caption: "Opening + Inflow - Outflow = Closing reconciliation" },
  { id: "budgets-goals", startSec: 20, endSec: 25, label: "05. Budgets & Goals", caption: "Real-time category caps and savings milestones" },
  { id: "business", startSec: 25, endSec: 30, label: "06. Business Studio", caption: "Separated Ngoprek Digital Studio revenue & invoices" },
  { id: "intelligence", startSec: 30, endSec: 35, label: "07. Velora Intelligence", caption: "Rule-based insights with user-controlled permissions" },
  { id: "dark-mode", startSec: 35, endSec: 40, label: "08. Deep Space Dark", caption: "High-contrast navy surfaces & vivid orange actions" },
  { id: "finale", startSec: 40, endSec: 45, label: "09. Final Reveal", caption: "VELORA Financial Intelligence | NGOPREK DIGITAL" },
];

const TOTAL_DURATION = 45;

export function ShowcaseController() {
  const router = useRouter();
  const {
    setShowcaseMode,
    setWorkspaceType,
    setTheme,
    bumpDataVersion,
    pushToast,
  } = useVelora();

  const [status, setStatus] = useState<"idle" | "playing" | "paused" | "finished">("idle");
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [demoTxLogged, setDemoTxLogged] = useState(false);
  const [activeManualStage, setActiveManualStage] = useState<string>("overview");
  const txFiredRef = useRef(false);

  // Isolate showcase mode cleanly while mounted on /showcase
  useEffect(() => {
    setShowcaseMode(true);
    return () => {
      setShowcaseMode(false);
      setWorkspaceType("personal");
    };
  }, [setShowcaseMode, setWorkspaceType]);

  const currentStage =
    status === "idle"
      ? STAGES.find((s) => s.id === activeManualStage) ?? STAGES[1]!
      : STAGES.find((s) => elapsedSec >= s.startSec && elapsedSec < s.endSec) ?? STAGES[STAGES.length - 1]!;

  // Trigger real side-effects cleanly as sequence progresses
  useEffect(() => {
    if (status !== "playing") return;

    if (currentStage.id === "brand" || currentStage.id === "overview") {
      setTheme("light");
      setWorkspaceType("personal");
    } else if (currentStage.id === "add-tx" && !txFiredRef.current) {
      txFiredRef.current = true;
      fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: "showcase-personal",
          accountId: "showcase-acc-p-wallet",
          categoryId: "showcase-cat-p-food",
          type: "expense",
          amount: 185000,
          description: "Kopi Kenangan Studio Showcase",
          paymentMethod: "QRIS",
          date: "2026-11-30",
          notes: "Logged automatically in isolated showcase workspace",
        }),
      })
        .then((r) => {
          if (r.ok) {
            setDemoTxLogged(true);
            bumpDataVersion();
          }
        })
        .catch(() => {});
    } else if (currentStage.id === "business") {
      setWorkspaceType("business");
    } else if (currentStage.id === "intelligence") {
      setWorkspaceType("personal");
    } else if (currentStage.id === "dark-mode") {
      setWorkspaceType("personal");
      setTheme("dark");
    } else if (currentStage.id === "finale") {
      setTheme("light");
    }
  }, [currentStage.id, status, setTheme, setWorkspaceType, bumpDataVersion]);

  // 250ms tick timer while playing
  useEffect(() => {
    if (status !== "playing") return;
    const interval = setInterval(() => {
      setElapsedSec((prev) => {
        const next = Math.min(TOTAL_DURATION, prev + 0.25);
        if (next >= TOTAL_DURATION) {
          setStatus("finished");
        }
        return next;
      });
    }, 250);
    return () => clearInterval(interval);
  }, [status]);

  const resetShowcaseData = useCallback(async () => {
    txFiredRef.current = false;
    setDemoTxLogged(false);
    await fetch("/api/showcase/reset", { method: "POST" }).catch(() => {});
    bumpDataVersion();
  }, [bumpDataVersion]);

  const handleStart = async () => {
    await resetShowcaseData();
    setTheme("light");
    setWorkspaceType("personal");
    setElapsedSec(0);
    setStatus("playing");
  };

  const handleRestart = async () => {
    await handleStart();
  };

  const handleExit = async () => {
    setStatus("idle");
    setShowcaseMode(false);
    setTheme("light");
    setWorkspaceType("personal");
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    }
    router.push("/");
  };

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen().catch(() => {
        pushToast("Fullscreen blocked", "Use browser fullscreen shortcut if restricted.", "info");
      });
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Developer-Controlled Showcase Bar (Clean & Easy to Hide or Pause) */}
      <div
        className="vl-card"
        style={{
          padding: "14px 18px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <strong style={{ fontSize: 15 }}>VELORA Promotional Showcase Mode</strong>
            <span className="vl-badge vl-badge-lime">Isolated SQLite Dataset</span>
            <span className="tabular-nums" style={{ fontSize: 13, fontWeight: 700, color: "var(--brand-meta-blue)" }}>
              {Math.floor(elapsedSec)}s / {TOTAL_DURATION}s | {currentStage.label}
            </span>
          </div>
          <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 3 }}>
            {currentStage.caption}
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          {status === "idle" || status === "finished" ? (
            <TactileButton
              variant="orange"
              size="sm"
              leftIcon={<Play size={15} />}
              onClick={handleStart}
            >
              Start Showcase (45s)
            </TactileButton>
          ) : status === "playing" ? (
            <TactileButton
              variant="yellow"
              size="sm"
              leftIcon={<Pause size={15} />}
              onClick={() => setStatus("paused")}
            >
              Pause
            </TactileButton>
          ) : (
            <TactileButton
              variant="lime"
              size="sm"
              leftIcon={<Play size={15} />}
              onClick={() => setStatus("playing")}
            >
              Resume
            </TactileButton>
          )}

          <TactileButton
            variant="outline"
            size="sm"
            leftIcon={<RotateCcw size={14} />}
            onClick={handleRestart}
          >
            Restart
          </TactileButton>

          <TactileButton
            variant="outline"
            size="sm"
            leftIcon={isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            onClick={toggleFullscreen}
          >
            {isFullscreen ? "Windowed" : "Fullscreen"}
          </TactileButton>

          <Link href="/showcase/vertical" className="vl-btn vl-btn-blue vl-btn-sm">
            <Smartphone size={14} aria-hidden="true" />
            <span>9:16 Vertical</span>
          </Link>

          <TactileButton
            variant="ghost"
            size="sm"
            leftIcon={<X size={14} />}
            onClick={handleExit}
          >
            Exit
          </TactileButton>
        </div>
      </div>

      {/* Stage Timeline Selector & Progress Bar */}
      <div className="vl-card" style={{ padding: "12px 16px" }}>
        <div className="vl-progress-track" style={{ marginBottom: 10 }}>
          <div
            className="vl-progress-fill"
            style={{
              width: `${(elapsedSec / TOTAL_DURATION) * 100}%`,
              backgroundColor: "#FF7139",
            }}
          />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {STAGES.map((st) => {
            const active = currentStage.id === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setStatus("idle");
                  setActiveManualStage(st.id);
                  setElapsedSec(st.startSec);
                  if (st.id === "dark-mode") setTheme("dark");
                  else setTheme("light");
                  if (st.id === "business") setWorkspaceType("business");
                  else setWorkspaceType("personal");
                }}
                style={{
                  padding: "5px 10px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  fontFamily: "inherit",
                  border: active
                    ? "1.5px solid var(--brand-meta-blue)"
                    : "1px solid var(--border-default)",
                  backgroundColor: active ? "var(--surface-nav-active)" : "var(--surface-subtle)",
                  color: active ? "var(--brand-meta-blue)" : "var(--text-secondary)",
                }}
              >
                {st.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Presentation Stage rendering REAL VELORA components */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStage.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3 }}
        >
          {currentStage.id === "brand" && (
            <div
              style={{
                minHeight: 540,
                borderRadius: 24,
                backgroundColor: "#0866FF",
                color: "#FFFFFF",
                padding: 48,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                gap: 18,
              }}
            >
              <VeloraLogo variant="on-blue" size={64} />
              <h2
                style={{
                  margin: "12px 0 0",
                  fontSize: "clamp(36px, 5vw, 56px)",
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                }}
              >
                Your money, in focus.
              </h2>
              <p style={{ margin: 0, fontSize: 19, color: "#DCEBFF" }}>
                Financial Intelligence. Make every rupiah count.
              </p>
            </div>
          )}

          {(currentStage.id === "overview" || currentStage.id === "dark-mode") && (
            <OverviewDashboard />
          )}

          {currentStage.id === "add-tx" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="vl-card-lime" style={{ padding: "14px 18px" }}>
                <strong>
                  Live Showcase Action:{" "}
                  {demoTxLogged
                    ? "Recorded -Rp 185.000 (Kopi Kenangan Studio Showcase) into isolated SQLite dataset. Watch dashboard totals below reconcile immediately."
                    : "Click Start Showcase (or click + Add Transaction) to log a live expense and watch totals recalculate."}
                </strong>
              </div>
              <OverviewDashboard />
            </div>
          )}

          {currentStage.id === "cash-flow" && <CashFlowPage />}

          {currentStage.id === "budgets-goals" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              <BudgetsPage />
              <GoalsPage />
            </div>
          )}

          {currentStage.id === "business" && <BusinessDashboardPage />}

          {currentStage.id === "intelligence" && <IntelligencePage />}

          {currentStage.id === "finale" && (
            <div
              style={{
                minHeight: 540,
                borderRadius: 24,
                background: "linear-gradient(135deg, #101828 0%, #0866FF 100%)",
                color: "#FFFFFF",
                padding: 48,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                gap: 16,
              }}
            >
              <VeloraLogo variant="on-blue" size={58} />
              <h2
                style={{
                  margin: "8px 0 0",
                  fontSize: "clamp(34px, 4.5vw, 52px)",
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                }}
              >
                VELORA
              </h2>
              <div style={{ fontSize: 20, fontWeight: 700, color: "#BDF478" }}>
                Financial Intelligence. Make every rupiah count.
              </div>
              <div
                style={{
                  marginTop: 18,
                  padding: "14px 24px",
                  borderRadius: 14,
                  backgroundColor: "#FFD447",
                  color: "#101828",
                  border: "2px solid #101828",
                  boxShadow: "4px 4px 0 #101828",
                  fontWeight: 800,
                }}
              >
                Engineered by NGOPREK DIGITAL | Connect. Collaborate. Create.
              </div>
              <div style={{ fontSize: 13.5, color: "#DCEBFF" }}>
                https://www.ngoprekdigital.site/
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
