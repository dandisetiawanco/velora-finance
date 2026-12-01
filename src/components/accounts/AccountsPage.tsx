"use client";

import React, { useEffect, useState } from "react";
import { Archive, ArrowLeftRight, Plus } from "lucide-react";
import { useVelora } from "@/features/VeloraContext";
import { TactileButton } from "@/components/ui/TactileButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { ErrorPanel, LoadingPanel } from "@/components/ui/ResilientStates";
import { formatFullDate, formatIDR, parseRupiahInput } from "@/lib/money";
import type { AccountRecord, TransactionWithMeta, TransferWithMeta } from "@/types/finance";

interface AccountsPayload {
  accounts: AccountRecord[];
  transfers: TransferWithMeta[];
  totalLiquidity: number;
}

const ACCOUNT_TYPE_LABELS: Record<AccountRecord["type"], string> = {
  bank: "BANK ACCOUNT | MANUAL LEDGER",
  savings: "SAVINGS ACCOUNT | MANUAL LEDGER",
  digital_wallet: "DIGITAL WALLET | MANUAL LEDGER",
  cash: "CASH WALLET | MANUAL LEDGER",
  business: "BUSINESS ACCOUNT | MANUAL LEDGER",
  credit_card: "CREDIT CARD | MANUAL STATEMENT TRACKER",
};

export function AccountsPage() {
  const { workspaceId, workspaceType, dataVersion, bumpDataVersion, openAddTransaction, pushToast } =
    useVelora();
  const [data, setData] = useState<AccountsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<AccountRecord["type"]>("bank");
  const [newRef, setNewRef] = useState("");
  const [newSubtitle, setNewSubtitle] = useState("Manual Ledger | IDR");
  const [newBalance, setNewBalance] = useState("");
  const [saving, setSaving] = useState(false);

  const [selectedAccount, setSelectedAccount] = useState<AccountRecord | null>(null);
  const [accountTxs, setAccountTxs] = useState<TransactionWithMeta[]>([]);

  const loadAccounts = () => {
    setError(null);
    fetch(`/api/accounts?workspaceId=${workspaceId}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed to load accounts");
        return r.json();
      })
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load accounts");
        setLoading(false);
      });
  };

  useEffect(() => {
    loadAccounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, dataVersion]);

  useEffect(() => {
    if (!selectedAccount) return;
    fetch(`/api/transactions?workspaceId=${workspaceId}&accountId=${selectedAccount.id}&period=all&pageSize=12`)
      .then((r) => r.json())
      .then((res) => setAccountTxs(res.items ?? []))
      .catch(() => setAccountTxs([]));
  }, [selectedAccount, workspaceId, dataVersion]);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          name: newName.trim(),
          type: newType,
          refCode: newRef.trim(),
          subtitle: newSubtitle.trim(),
          openingBalance: parseRupiahInput(newBalance),
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Could not create account");
      setAddModalOpen(false);
      setNewName("");
      setNewRef("");
      setNewBalance("");
      bumpDataVersion();
      pushToast(`Account "${newName.trim()}" added`, "Manual ledger initialized.", "success");
    } catch (err) {
      pushToast("Account creation failed", err instanceof Error ? err.message : "Error", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (acc: AccountRecord) => {
    const res = await fetch(`/api/accounts/${acc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId, isArchived: true }),
    });
    if (res.ok) {
      setSelectedAccount(null);
      bumpDataVersion();
      pushToast(`Archived "${acc.name}"`, "Account hidden from active totals.", "warning");
    }
  };

  if (loading && !data) return <LoadingPanel label="Loading manual accounts and wallets..." />;
  if (error || !data) return <ErrorPanel message={error ?? "Failed to load accounts"} onRetry={loadAccounts} />;

  const activeTotalCount = data.accounts.filter((a) => a.includeInTotal && !a.isArchived).length;

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">
            Accounts &amp; Wallets | {workspaceType === "business" ? "Business Studio" : "Personal Workspace"}
          </h1>
          <p className="vl-subtitle">
            Manually tracked ledgers with fictional reference identifiers. No external bank credentials are linked.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <TactileButton
            variant="outline"
            onClick={() => openAddTransaction({ tab: "transfer" })}
            leftIcon={<ArrowLeftRight size={16} />}
          >
            Transfer Between Accounts
          </TactileButton>
          <TactileButton
            variant="orange"
            onClick={() => setAddModalOpen(true)}
            leftIcon={<Plus size={16} strokeWidth={2.8} />}
          >
            Add Account
          </TactileButton>
        </div>
      </div>

      {/* Meta Blue Total Liquidity Hero Banner (matching FigCraft 04-04) */}
      <section className="vl-card-hero-blue" style={{ marginBottom: 18 }}>
        <div
          style={{
            position: "relative",
            zIndex: 1,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              letterSpacing: "0.06em",
              color: "#DCEBFF",
              textTransform: "uppercase",
            }}
          >
            TOTAL TRACKED NET LIQUIDITY ({activeTotalCount} ACTIVE MANUAL LEDGERS)
          </span>
          <StatusBadge tone="lime">100% Manual Tracking | No Live Bank Link</StatusBadge>
        </div>

        <div className="vl-hero-balance" style={{ position: "relative", zIndex: 1 }}>
          <AnimatedCounter value={data.totalLiquidity} />
        </div>
        <p style={{ position: "relative", zIndex: 1, margin: 0, fontSize: 13, color: "#DCEBFF" }}>
          All balances below are manually recorded ledgers. Transfers move funds atomically without inflating income or expenses.
        </p>
      </section>

      {/* Account Cards Grid */}
      <section className="vl-grid-3" aria-label="Active financial accounts">
        {data.accounts.map((acc, idx) => {
          const isCard = acc.type === "credit_card";
          return (
            <div
              key={acc.id}
              className={isCard ? "vl-card-hero-midnight" : "vl-card"}
              style={{
                borderColor: idx === 0 && !isCard ? "var(--brand-meta-blue)" : undefined,
                borderWidth: idx === 0 && !isCard ? 1.5 : 1,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 16,
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 10.5,
                    fontWeight: 800,
                    letterSpacing: "0.05em",
                    color: isCard
                      ? "#9BCBFF"
                      : acc.type === "savings"
                      ? "var(--semantic-income-text)"
                      : acc.type === "digital_wallet"
                      ? "#FF7139"
                      : "var(--brand-meta-blue)",
                  }}
                >
                  {ACCOUNT_TYPE_LABELS[acc.type]}
                </div>
                <h2 style={{ margin: "6px 0 3px", fontSize: 17.5, fontWeight: 800 }}>
                  {acc.name}
                </h2>
                <div
                  style={{
                    fontSize: 12.5,
                    color: isCard ? "#A4B4CC" : "var(--text-muted)",
                  }}
                >
                  Fictional Ref: {acc.refCode} | {acc.subtitle}
                </div>
              </div>

              <div
                className="tabular-nums"
                style={{
                  fontSize: 27,
                  fontWeight: 800,
                  letterSpacing: "-0.025em",
                  color: isCard ? "#BDF478" : "var(--text-primary)",
                }}
              >
                {isCard ? `${formatIDR(acc.balance)} Due` : formatIDR(acc.balance)}
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  fontSize: 12.5,
                  color: isCard ? "#A4B4CC" : "var(--text-secondary)",
                }}
              >
                <span>
                  {isCard && acc.creditLimit
                    ? `Limit ${formatIDR(acc.creditLimit)}`
                    : acc.lastEntryText}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedAccount(acc)}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    color: isCard ? "#BDF478" : "var(--brand-meta-blue)",
                    fontWeight: 700,
                    fontSize: 12.5,
                    fontFamily: "inherit",
                  }}
                >
                  View Detail
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Recent Transfers Section */}
      {data.transfers.length > 0 && (
        <section className="vl-card" style={{ marginBottom: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 16.5, fontWeight: 800 }}>
            Recent Internal Transfers (Excluded from Income &amp; Expenses)
          </h2>
          <div className="vl-table-wrap">
            <table className="vl-table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">From Account</th>
                  <th scope="col">To Account</th>
                  <th scope="col">Notes</th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.transfers.map((trf) => (
                  <tr key={trf.id}>
                    <td>{formatFullDate(trf.date)}</td>
                    <td style={{ fontWeight: 700 }}>{trf.fromAccountName}</td>
                    <td style={{ fontWeight: 700 }}>{trf.toAccountName}</td>
                    <td style={{ color: "var(--text-secondary)" }}>{trf.notes || "Transfer"}</td>
                    <td className="tabular-nums" style={{ textAlign: "right", fontWeight: 800 }}>
                      {formatIDR(trf.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Transparency Notice matching FigCraft 04-04 */}
      <div
        className="vl-card"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div style={{ maxWidth: 680 }}>
          <h2 style={{ margin: "0 0 6px", fontSize: 15.5, fontWeight: 800 }}>
            Manual Accounts vs Connected Institutions (Transparency Notice)
          </h2>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-secondary)" }}>
            VELORA operates as a local manual ledger powered by SQLite. Open-banking institutional sync is not connected in this release and no real bank credentials are collected.
          </p>
        </div>
        <TactileButton
          variant="yellow"
          size="sm"
          onClick={() =>
            pushToast(
              "CSV / OFX Import (Preview)",
              "Manual ledger CSV import is scheduled for a future release. Use + Add Transaction today.",
              "info"
            )
          }
        >
          Import CSV Statement (Preview)
        </TactileButton>
      </div>

      {/* Add Account Modal */}
      <ModalDialog
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Manual Account"
        subtitle="Create a new manually tracked bank, wallet, savings, cash, or business ledger."
      >
        <form onSubmit={handleCreateAccount} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="vl-field">
            <label htmlFor="acc-name" className="vl-label">
              Account Name
            </label>
            <input
              id="acc-name"
              className="vl-input"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Bank Mandiri Savings (Fictional)"
              required
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="vl-field">
              <label htmlFor="acc-type" className="vl-label">
                Account Type
              </label>
              <select
                id="acc-type"
                className="vl-select"
                value={newType}
                onChange={(e) => setNewType(e.target.value as AccountRecord["type"])}
              >
                <option value="bank">Bank Account</option>
                <option value="digital_wallet">Digital Wallet</option>
                <option value="savings">Savings Account</option>
                <option value="cash">Cash</option>
                <option value="business">Business Account</option>
              </select>
            </div>
            <div className="vl-field">
              <label htmlFor="acc-ref" className="vl-label">
                Fictional Reference ID
              </label>
              <input
                id="acc-ref"
                className="vl-input"
                value={newRef}
                onChange={(e) => setNewRef(e.target.value)}
                placeholder="#VL-4020"
              />
            </div>
          </div>

          <div className="vl-field">
            <label htmlFor="acc-bal" className="vl-label">
              Opening Balance (IDR)
            </label>
            <div className="vl-currency-group">
              <span className="vl-currency-prefix">Rp</span>
              <input
                id="acc-bal"
                type="text"
                inputMode="numeric"
                className="vl-currency-input"
                value={newBalance}
                onChange={(e) => {
                  const n = parseRupiahInput(e.target.value);
                  setNewBalance(n > 0 ? n.toLocaleString("id-ID") : "");
                }}
                placeholder="5.000.000"
                required
              />
              <span className="vl-currency-suffix">IDR</span>
            </div>
          </div>

          <div className="vl-field">
            <label htmlFor="acc-sub" className="vl-label">
              Description / Role
            </label>
            <input
              id="acc-sub"
              className="vl-input"
              value={newSubtitle}
              onChange={(e) => setNewSubtitle(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
            <TactileButton variant="outline" onClick={() => setAddModalOpen(false)}>
              Cancel
            </TactileButton>
            <TactileButton type="submit" variant="orange" isLoading={saving}>
              Save Account
            </TactileButton>
          </div>
        </form>
      </ModalDialog>

      {/* Account Detail Drawer */}
      <ModalDialog
        isOpen={Boolean(selectedAccount)}
        onClose={() => setSelectedAccount(null)}
        title={selectedAccount?.name ?? "Account Detail"}
        subtitle={
          selectedAccount
            ? `${selectedAccount.refCode} | ${selectedAccount.subtitle}`
            : undefined
        }
        variant="drawer"
      >
        {selectedAccount && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="vl-card" style={{ background: "var(--surface-subtle)" }}>
              <div className="vl-label-upper">Current Tracked Balance</div>
              <div className="vl-kpi-value tabular-nums">{formatIDR(selectedAccount.balance)}</div>
              <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                Opening seed balance: {formatIDR(selectedAccount.openingBalance)}
              </div>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <TactileButton
                variant="outline"
                size="sm"
                leftIcon={<ArrowLeftRight size={15} />}
                onClick={() => {
                  setSelectedAccount(null);
                  openAddTransaction({ tab: "transfer" });
                }}
              >
                Transfer
              </TactileButton>
              <TactileButton
                variant="danger"
                size="sm"
                leftIcon={<Archive size={15} />}
                onClick={() => handleArchive(selectedAccount)}
              >
                Archive Account
              </TactileButton>
            </div>

            <div>
              <div className="vl-label-upper" style={{ marginBottom: 10 }}>
                Account Transaction History ({accountTxs.length})
              </div>
              {accountTxs.length === 0 ? (
                <p style={{ fontSize: 13.5, color: "var(--text-muted)" }}>
                  No recorded transactions on this account yet.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {accountTxs.map((tx) => (
                    <div
                      key={tx.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 12px",
                        borderRadius: 11,
                        border: "1px solid var(--border-default)",
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 700 }}>{tx.description}</div>
                        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          {tx.categoryName} | {formatFullDate(tx.date)}
                        </div>
                      </div>
                      <span
                        className="tabular-nums"
                        style={{
                          fontWeight: 800,
                          fontSize: 13.5,
                          color:
                            tx.type === "income"
                              ? "var(--semantic-income-text)"
                              : "var(--semantic-expense-text)",
                        }}
                      >
                        {formatIDR(tx.type === "income" ? tx.amount : -tx.amount, { signed: true })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
