"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, Plus, Search, Sparkles, SunMoon } from "lucide-react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { useVelora } from "@/features/VeloraContext";
import { formatIDR, formatShortDate } from "@/lib/money";
import type { TransactionWithMeta } from "@/types/finance";

interface SearchResults {
  transactions: TransactionWithMeta[];
  budgets: Array<{ id: string; categoryName: string; utilizationPercent: number }>;
  goals: Array<{ id: string; name: string; progressPercent: number }>;
  invoices: Array<{ id: string; invoiceNumber: string; clientName: string; totalAmount: number }>;
}

export function CommandPalette() {
  const router = useRouter();
  const {
    workspaceId,
    workspaceType,
    setWorkspaceType,
    commandOpen,
    setCommandOpen,
    openAddTransaction,
    toggleLightDark,
  } = useVelora();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);

  useEffect(() => {
    if (!commandOpen) return;
    const timer = setTimeout(() => {
      fetch(`/api/search?workspaceId=${workspaceId}&q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((data) => setResults(data))
        .catch(() => {});
    }, 120);
    return () => clearTimeout(timer);
  }, [commandOpen, query, workspaceId]);

  const go = (href: string) => {
    setCommandOpen(false);
    router.push(href);
  };

  return (
    <ModalDialog
      isOpen={commandOpen}
      onClose={() => setCommandOpen(false)}
      title="Global Search & Command Palette"
      subtitle="Jump to transactions, budgets, invoices, or run instant workspace actions."
      variant="wide"
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "0 14px",
            borderRadius: 12,
            border: "2px solid var(--brand-meta-blue)",
            backgroundColor: "var(--surface-card)",
          }}
        >
          <Search size={18} aria-hidden="true" color="var(--brand-meta-blue)" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search transactions, invoices, budgets, or goals"
            placeholder="Search Kopi Kenangan, INV-2026-041, Emergency Fund..."
            style={{
              flex: 1,
              minHeight: 46,
              border: "none",
              background: "transparent",
              color: "var(--text-primary)",
              fontSize: 15,
              fontFamily: "inherit",
              outline: "none",
            }}
          />
          <span className="vl-kbd">ESC</span>
        </div>

        {/* Transaction Matches */}
        <div>
          <div className="vl-label-upper" style={{ marginBottom: 8 }}>
            Transactions ({results?.transactions.length ?? 0} matches)
          </div>
          {results && results.transactions.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {results.transactions.slice(0, 4).map((tx, idx) => (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => go(`/transactions?highlight=${tx.id}`)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    width: "100%",
                    padding: "11px 14px",
                    borderRadius: 12,
                    textAlign: "left",
                    fontFamily: "inherit",
                    backgroundColor: idx === 0 ? "var(--surface-nav-active)" : "var(--surface-subtle)",
                    border:
                      idx === 0
                        ? "1.5px solid var(--brand-meta-blue)"
                        : "1px solid var(--border-default)",
                    color: "var(--text-primary)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      {tx.description} | {tx.categoryName}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                      {formatShortDate(tx.date)} | {tx.accountName} | {tx.paymentMethod}
                    </div>
                  </div>
                  <div
                    className="tabular-nums"
                    style={{
                      fontWeight: 800,
                      fontSize: 14,
                      color:
                        tx.type === "income"
                          ? "var(--semantic-income-text)"
                          : "var(--semantic-expense-text)",
                    }}
                  >
                    {formatIDR(tx.type === "income" ? tx.amount : -tx.amount, { signed: true })}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: "var(--text-muted)", padding: "8px 4px" }}>
              No transactions match &ldquo;{query}&rdquo;. Try another merchant or amount.
            </div>
          )}
        </div>

        {/* Quick Actions & Navigation */}
        <div>
          <div className="vl-label-upper" style={{ marginBottom: 8 }}>
            Quick Actions &amp; Navigation
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <button
              type="button"
              onClick={() => {
                setCommandOpen(false);
                openAddTransaction({ tab: "expense" });
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "11px 14px",
                borderRadius: 12,
                backgroundColor: "rgba(255, 113, 57, 0.12)",
                border: "1.5px solid #FF7139",
                color: "var(--text-primary)",
                fontWeight: 700,
                fontSize: 13.5,
                fontFamily: "inherit",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Plus size={16} aria-hidden="true" />
                Add New Transaction (Expense / Income / Transfer)
              </span>
              <span
                style={{
                  background: "#FF7139",
                  color: "#101828",
                  border: "1.5px solid #101828",
                  borderRadius: 6,
                  padding: "2px 7px",
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                N
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = workspaceType === "personal" ? "business" : "personal";
                setWorkspaceType(next);
                setCommandOpen(false);
                router.push(next === "business" ? "/business" : "/");
              }}
              className="vl-btn vl-btn-outline"
              style={{ justifyContent: "space-between", width: "100%", fontWeight: 600 }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Building2 size={16} aria-hidden="true" />
                Switch Workspace to{" "}
                {workspaceType === "personal"
                  ? "Business (Ngoprek Digital Studio)"
                  : "Personal Finance"}
              </span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => go("/intelligence?q=Where%20did%20most%20of%20my%20money%20go%20this%20month%3F")}
              className="vl-btn vl-btn-outline"
              style={{ justifyContent: "space-between", width: "100%", fontWeight: 600 }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Sparkles size={16} aria-hidden="true" />
                Ask Velora Intelligence: Where did my money go this month?
              </span>
              <span style={{ color: "var(--brand-meta-blue)", fontSize: 12, fontWeight: 700 }}>
                Preview
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                toggleLightDark();
                setCommandOpen(false);
              }}
              className="vl-btn vl-btn-outline"
              style={{ justifyContent: "space-between", width: "100%", fontWeight: 600 }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <SunMoon size={16} aria-hidden="true" />
                Toggle Light / Dark Appearance
              </span>
              <span className="vl-kbd">Theme</span>
            </button>
          </div>
        </div>

        {/* Recent Shortcuts */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            alignItems: "center",
            fontSize: 12,
            color: "var(--text-muted)",
            borderTop: "1px solid var(--border-default)",
            paddingTop: 12,
          }}
        >
          <span>Quick filters:</span>
          {["Apartemen Menteng", "Kopi Kenangan", "INV-2026-041", "Emergency Fund"].map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setQuery(chip)}
              style={{
                padding: "4px 9px",
                borderRadius: 8,
                border: "1px solid var(--border-default)",
                background: "var(--surface-subtle)",
                color: "var(--text-secondary)",
                fontSize: 12,
                fontFamily: "inherit",
              }}
            >
              {chip}
            </button>
          ))}
        </div>
      </div>
    </ModalDialog>
  );
}
