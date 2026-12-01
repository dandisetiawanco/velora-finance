"use client";

import React, { useEffect, useState } from "react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { TactileButton } from "@/components/ui/TactileButton";
import { useVelora } from "@/features/VeloraContext";
import { formatIDR, parseRupiahInput } from "@/lib/money";
import type { AccountRecord, CategoryRecord, TransactionWithMeta } from "@/types/finance";

interface AddTransactionModalProps {
  editTx?: TransactionWithMeta | null;
  isOpenOverride?: boolean;
  onCloseOverride?: () => void;
}

export function AddTransactionModal({
  editTx = null,
  isOpenOverride,
  onCloseOverride,
}: AddTransactionModalProps) {
  const {
    workspaceId,
    addTxModalOpen,
    addTxPreset,
    closeAddTransaction,
    bumpDataVersion,
    pushToast,
  } = useVelora();

  const isOpen = isOpenOverride !== undefined ? isOpenOverride : addTxModalOpen;
  const handleClose = onCloseOverride ?? closeAddTransaction;

  const [tab, setTab] = useState<"expense" | "income" | "transfer">("expense");
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);

  const [amountDisplay, setAmountDisplay] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [toAccountId, setToAccountId] = useState("");
  const [date, setDate] = useState("2026-11-30");
  const [paymentMethod, setPaymentMethod] = useState("QRIS");
  const [notes, setNotes] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setSavedSuccess(false);

    fetch(`/api/transactions?workspaceId=${workspaceId}&pageSize=1`)
      .then((r) => r.json())
      .then((data) => {
        const accs: AccountRecord[] = (data.accounts ?? []).filter(
          (a: AccountRecord) => !a.isArchived && a.type !== "credit_card"
        );
        const cats: CategoryRecord[] = data.categories ?? [];
        setAccounts(accs);
        setCategories(cats);

        if (editTx) {
          setTab(editTx.type);
          setAmountDisplay(editTx.amount.toLocaleString("id-ID"));
          setDescription(editTx.description);
          setCategoryId(editTx.categoryId);
          setAccountId(editTx.accountId);
          setDate(editTx.date);
          setPaymentMethod(editTx.paymentMethod);
          setNotes(editTx.notes);
          setIsRecurring(editTx.isRecurring);
        } else {
          const nextTab = addTxPreset.tab ?? "expense";
          setTab(nextTab);
          setAmountDisplay(
            addTxPreset.amount ? addTxPreset.amount.toLocaleString("id-ID") : ""
          );
          setDescription(addTxPreset.description ?? "");
          setDate("2026-11-30");
          setPaymentMethod(nextTab === "income" ? "Transfer" : "QRIS");
          setNotes("");
          setIsRecurring(false);

          const defaultAcc = accs[0]?.id ?? "";
          setAccountId(defaultAcc);
          setToAccountId(accs[1]?.id ?? accs[0]?.id ?? "");

          const matchingCats = cats.filter(
            (c) => c.type === (nextTab === "income" ? "income" : "expense")
          );
          const presetCat = addTxPreset.categoryName
            ? matchingCats.find((c) =>
                c.name.toLowerCase().includes(addTxPreset.categoryName!.toLowerCase())
              )
            : matchingCats[0];
          setCategoryId(presetCat?.id ?? matchingCats[0]?.id ?? "");
        }
      })
      .catch(() => setErrorMsg("Could not load accounts and categories for this workspace."));
  }, [isOpen, workspaceId, editTx, addTxPreset]);

  // Keep category synced when switching between Expense and Income tabs
  useEffect(() => {
    if (tab === "transfer" || categories.length === 0) return;
    const validForTab = categories.filter((c) => c.type === tab);
    if (!validForTab.some((c) => c.id === categoryId)) {
      setCategoryId(validForTab[0]?.id ?? "");
    }
  }, [tab, categories, categoryId]);

  const handleAmountChange = (raw: string) => {
    const parsed = parseRupiahInput(raw);
    setAmountDisplay(parsed > 0 ? parsed.toLocaleString("id-ID") : "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const amount = parseRupiahInput(amountDisplay);

    if (amount <= 0) {
      setErrorMsg("Enter a valid positive Rupiah amount.");
      return;
    }

    setSubmitting(true);
    try {
      if (tab === "transfer") {
        if (!accountId || !toAccountId || accountId === toAccountId) {
          setErrorMsg("Select two different accounts for an internal transfer.");
          setSubmitting(false);
          return;
        }
        const res = await fetch("/api/transfers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workspaceId,
            fromAccountId: accountId,
            toAccountId,
            amount,
            date,
            notes: notes || description || "Internal account transfer",
          }),
        });
        const payload = await res.json();
        if (!res.ok) throw new Error(payload.error || "Transfer failed");

        setSavedSuccess(true);
        bumpDataVersion();
        pushToast(
          `Transfer recorded (${formatIDR(amount)})`,
          "Both account balances updated atomically. Excluded from income/expenses.",
          "success"
        );
      } else {
        if (!description.trim() || description.trim().length < 2) {
          setErrorMsg("Enter a merchant or description (at least 2 characters).");
          setSubmitting(false);
          return;
        }
        const endpoint = editTx ? `/api/transactions/${editTx.id}` : "/api/transactions";
        const method = editTx ? "PATCH" : "POST";
        const res = await fetch(endpoint, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workspaceId,
            accountId,
            categoryId,
            type: tab,
            amount,
            description: description.trim(),
            merchant: description.trim(),
            paymentMethod,
            status: isRecurring ? "recurring" : "cleared",
            date,
            notes,
            isRecurring,
          }),
        });
        const payload = await res.json();
        if (!res.ok) throw new Error(payload.error || "Could not save transaction");

        setSavedSuccess(true);
        bumpDataVersion();
        pushToast(
          editTx
            ? `Transaction updated (${formatIDR(amount)})`
            : `Transaction recorded (${formatIDR(amount)})`,
          `${description.trim()} reconciled across balances, charts, and budgets.`,
          "success"
        );
      }

      setTimeout(() => {
        setSubmitting(false);
        handleClose();
      }, 480);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save entry");
      setSubmitting(false);
    }
  };

  const filteredCategories = categories.filter(
    (c) => c.type === (tab === "income" ? "income" : "expense")
  );

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={handleClose}
      title={editTx ? "Edit Transaction" : "Add Transaction"}
      subtitle={
        tab === "transfer"
          ? "Moves funds atomically between accounts without counting as income or expense."
          : "Persists directly to SQLite and updates all balances, budgets, and charts."
      }
    >
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Type Segmented Tabs matching FigCraft 04-02-add-transaction-modal */}
        {!editTx && (
          <div
            role="tablist"
            aria-label="Transaction type"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 6,
              padding: 4,
              borderRadius: 13,
              backgroundColor: "var(--surface-muted)",
              border: "1px solid var(--border-default)",
            }}
          >
            {(["expense", "income", "transfer"] as const).map((t) => {
              const active = tab === t;
              return (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t)}
                  style={{
                    minHeight: 40,
                    borderRadius: 10,
                    border: active ? "1.5px solid #101828" : "1.5px solid transparent",
                    backgroundColor: active
                      ? t === "expense"
                        ? "#FF7139"
                        : t === "income"
                        ? "#BDF478"
                        : "#0866FF"
                      : "transparent",
                    color: active
                      ? t === "transfer"
                        ? "#FFFFFF"
                        : "#101828"
                      : "var(--text-secondary)",
                    fontFamily: "inherit",
                    fontSize: 13.5,
                    fontWeight: 700,
                    textTransform: "capitalize",
                  }}
                >
                  {t}
                </button>
              );
            })}
          </div>
        )}

        {/* Amount & Currency (IDR) */}
        <div className="vl-field">
          <label htmlFor="tx-amount" className="vl-label">
            Amount &amp; Currency (IDR)
          </label>
          <div className="vl-currency-group">
            <span className="vl-currency-prefix">Rp</span>
            <input
              id="tx-amount"
              type="text"
              inputMode="numeric"
              autoFocus
              value={amountDisplay}
              onChange={(e) => handleAmountChange(e.target.value)}
              placeholder="185.000"
              className="vl-currency-input"
              required
            />
            <span className="vl-currency-suffix">IDR</span>
          </div>
        </div>

        {/* Description / Merchant */}
        <div className="vl-field">
          <label htmlFor="tx-desc" className="vl-label">
            {tab === "transfer" ? "Transfer Note" : "Merchant / Description"}
          </label>
          <input
            id="tx-desc"
            type="text"
            className="vl-input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              tab === "transfer"
                ? "e.g., Monthly KaryaPay Wallet refill"
                : tab === "income"
                ? "e.g., UI Audit Consulting Milestone"
                : "e.g., Kopi Kenangan & Studio Lunch"
            }
            required={tab !== "transfer"}
          />
        </div>

        {/* Category + Account (or From + To Account for transfer) */}
        {tab === "transfer" ? (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="vl-field">
              <label htmlFor="tx-from-acc" className="vl-label">
                From Account
              </label>
              <select
                id="tx-from-acc"
                className="vl-select"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatIDR(a.balance)})
                  </option>
                ))}
              </select>
            </div>
            <div className="vl-field">
              <label htmlFor="tx-to-acc" className="vl-label">
                To Account
              </label>
              <select
                id="tx-to-acc"
                className="vl-select"
                value={toAccountId}
                onChange={(e) => setToAccountId(e.target.value)}
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatIDR(a.balance)})
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="vl-field">
              <label htmlFor="tx-cat" className="vl-label">
                Category
              </label>
              <select
                id="tx-cat"
                className="vl-select"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="vl-field">
              <label htmlFor="tx-acc" className="vl-label">
                Account
              </label>
              <select
                id="tx-acc"
                className="vl-select"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Date & Payment Method */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div className="vl-field">
            <label htmlFor="tx-date" className="vl-label">
              Transaction Date
            </label>
            <input
              id="tx-date"
              type="date"
              className="vl-input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          {tab !== "transfer" && (
            <div className="vl-field">
              <label htmlFor="tx-method" className="vl-label">
                Payment Method
              </label>
              <select
                id="tx-method"
                className="vl-select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="QRIS">QRIS / Instant Pay</option>
                <option value="Transfer">Bank Transfer</option>
                <option value="Card">Debit / Card</option>
                <option value="Cash">Cash (IDR)</option>
                <option value="Virtual Account">Virtual Account</option>
              </select>
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="vl-field">
          <label htmlFor="tx-notes" className="vl-label">
            Notes
          </label>
          <textarea
            id="tx-notes"
            className="vl-textarea"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional context or reference note..."
          />
        </div>

        {tab !== "transfer" && (
          <label
            htmlFor="tx-recurring"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 14px",
              borderRadius: 12,
              backgroundColor: "var(--surface-subtle)",
              border: "1px solid var(--border-default)",
              fontSize: 13.5,
              fontWeight: 600,
            }}
          >
            <span>Repeat as recurring transaction (Monthly reminder)</span>
            <input
              id="tx-recurring"
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              style={{ width: 18, height: 18 }}
            />
          </label>
        )}

        {errorMsg && (
          <div className="vl-error-text" role="alert">
            {errorMsg}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
          <TactileButton variant="outline" onClick={handleClose}>
            Cancel
          </TactileButton>
          <TactileButton
            type="submit"
            variant="orange"
            isLoading={submitting && !savedSuccess}
            isSuccess={savedSuccess}
            loadingLabel="Saving..."
            successLabel="Saved"
          >
            {tab === "transfer"
              ? "Execute Transfer"
              : editTx
              ? "Update Transaction"
              : "Save Transaction"}
          </TactileButton>
        </div>
      </form>
    </ModalDialog>
  );
}
