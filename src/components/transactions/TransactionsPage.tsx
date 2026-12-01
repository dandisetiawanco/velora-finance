"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Copy, Download, Edit3, Plus, Search, Trash2 } from "lucide-react";
import { useVelora } from "@/features/VeloraContext";
import { TactileButton } from "@/components/ui/TactileButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "@/components/ui/ResilientStates";
import { AddTransactionModal } from "./AddTransactionModal";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { formatFullDate, formatIDR } from "@/lib/money";
import type { AccountRecord, CategoryRecord, TransactionWithMeta } from "@/types/finance";

interface TxResponse {
  items: TransactionWithMeta[];
  total: number;
  totalInflow: number;
  totalOutflow: number;
  netCashFlow: number;
  page: number;
  pageSize: number;
  totalPages: number;
  accounts: AccountRecord[];
  categories: CategoryRecord[];
}

const columnHelper = createColumnHelper<TransactionWithMeta>();

export function TransactionsPage() {
  const {
    workspaceId,
    workspaceType,
    period,
    dataVersion,
    bumpDataVersion,
    openAddTransaction,
    pushToast,
  } = useVelora();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">("all");
  const [categoryId, setCategoryId] = useState("all");
  const [accountId, setAccountId] = useState("all");
  const [periodFilter, setPeriodFilter] = useState<string>(period);
  const [sortBy, setSortBy] = useState<"date_desc" | "date_asc" | "amount_desc" | "amount_asc">(
    "date_desc"
  );
  const [page, setPage] = useState(1);

  const [data, setData] = useState<TxResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTx, setActiveTx] = useState<TransactionWithMeta | null>(null);
  const [editingTx, setEditingTx] = useState<TransactionWithMeta | null>(null);

  useEffect(() => {
    setPeriodFilter(period);
  }, [period]);

  const fetchTransactions = useCallback(() => {
    setError(null);
    const params = new URLSearchParams({
      workspaceId,
      type: typeFilter,
      categoryId,
      accountId,
      period: periodFilter,
      sortBy,
      page: String(page),
      pageSize: "10",
    });
    if (search.trim()) params.set("search", search.trim());

    fetch(`/api/transactions?${params.toString()}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed to load transactions");
        return r.json();
      })
      .then((res: TxResponse) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load transactions");
        setLoading(false);
      });
  }, [workspaceId, typeFilter, categoryId, accountId, periodFilter, sortBy, page, search]);

  useEffect(() => {
    const t = setTimeout(fetchTransactions, 80);
    return () => clearTimeout(t);
  }, [fetchTransactions, dataVersion]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDelete = async (tx: TransactionWithMeta) => {
    const res = await fetch(`/api/transactions/${tx.id}?workspaceId=${workspaceId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setActiveTx(null);
      setSelectedIds((prev) => prev.filter((id) => id !== tx.id));
      bumpDataVersion();
      pushToast(
        `Deleted "${tx.description}"`,
        `${formatIDR(tx.amount)} reversed on ${tx.accountName}.`,
        "warning"
      );
    } else {
      pushToast("Delete failed", "Could not remove the transaction.", "error");
    }
  };

  const handleBulkDelete = async () => {
    for (const id of selectedIds) {
      await fetch(`/api/transactions/${id}?workspaceId=${workspaceId}`, { method: "DELETE" });
    }
    const count = selectedIds.length;
    setSelectedIds([]);
    bumpDataVersion();
    pushToast(
      `Deleted ${count} transaction${count === 1 ? "" : "s"}`,
      "Account balances and monthly budgets recalculated.",
      "warning"
    );
  };

  const handleDuplicate = async (tx: TransactionWithMeta) => {
    const res = await fetch(`/api/transactions/${tx.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId }),
    });
    if (res.ok) {
      setActiveTx(null);
      bumpDataVersion();
      pushToast(`Duplicated "${tx.description}"`, "New entry saved to SQLite ledger.", "success");
    }
  };

  const exportCsvUrl = `/api/transactions/export?workspaceId=${workspaceId}&period=${periodFilter}&type=${typeFilter}&categoryId=${categoryId}&accountId=${accountId}&search=${encodeURIComponent(
    search
  )}`;

  const columns = useMemo(
    () => [
      columnHelper.display({
        id: "select",
        header: () => (
          <input
            type="checkbox"
            aria-label="Select all transactions on page"
            checked={
              Boolean(data?.items.length) &&
              data!.items.every((item) => selectedIds.includes(item.id))
            }
            onChange={(e) => {
              if (!data) return;
              if (e.target.checked) {
                setSelectedIds(data.items.map((i) => i.id));
              } else {
                setSelectedIds([]);
              }
            }}
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            aria-label={`Select ${row.original.description}`}
            checked={selectedIds.includes(row.original.id)}
            onChange={() => toggleSelect(row.original.id)}
            onClick={(e) => e.stopPropagation()}
          />
        ),
      }),
      columnHelper.accessor("description", {
        header: "Merchant & Note",
        cell: (info) => (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              aria-hidden="true"
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                backgroundColor: info.row.original.categoryColor,
                flexShrink: 0,
              }}
            />
            <div>
              <button
                type="button"
                onClick={() => setActiveTx(info.row.original)}
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  fontFamily: "inherit",
                  fontSize: 13.5,
                  fontWeight: 700,
                  color: "var(--text-primary)",
                  textAlign: "left",
                }}
              >
                {info.getValue()}
              </button>
              {info.row.original.notes && (
                <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 2 }}>
                  {info.row.original.notes}
                </div>
              )}
            </div>
          </div>
        ),
      }),
      columnHelper.accessor("categoryName", {
        header: "Category",
        cell: (info) => <span style={{ fontWeight: 600, color: "var(--text-secondary)" }}>{info.getValue()}</span>,
      }),
      columnHelper.accessor("accountName", {
        header: "Account",
        cell: (info) => (
          <span style={{ color: "var(--text-secondary)" }}>
            {info.getValue().replace(" Checking", "")}
          </span>
        ),
      }),
      columnHelper.accessor("date", {
        header: "Date",
        cell: (info) => (
          <span style={{ whiteSpace: "nowrap", color: "var(--text-muted)" }}>
            {formatFullDate(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor("paymentMethod", {
        header: "Method",
        cell: (info) => <span style={{ color: "var(--text-muted)" }}>{info.getValue()}</span>,
      }),
      columnHelper.accessor("amount", {
        header: () => <div style={{ textAlign: "right" }}>Amount</div>,
        cell: (info) => {
          const tx = info.row.original;
          return (
            <div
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
            </div>
          );
        },
      }),
      columnHelper.accessor("status", {
        header: () => <div style={{ textAlign: "right" }}>Status</div>,
        cell: (info) => {
          const tx = info.row.original;
          return (
            <div style={{ textAlign: "right" }}>
              {tx.type === "income" ? (
                <StatusBadge tone="mint">+ Cleared</StatusBadge>
              ) : tx.status === "recurring" ? (
                <StatusBadge tone="blue">Recurring</StatusBadge>
              ) : (
                <StatusBadge tone="neutral">Cleared</StatusBadge>
              )}
            </div>
          );
        },
      }),
    ],
    [data, selectedIds]
  );

  const table = useReactTable({
    data: data?.items ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  if (loading && !data) {
    return <LoadingPanel label="Loading reconciled transactions ledger..." />;
  }

  if (error || !data) {
    return <ErrorPanel message={error ?? "Failed to fetch ledger"} onRetry={fetchTransactions} />;
  }

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">
            Transactions | {workspaceType === "business" ? "Business Studio" : "Personal Workspace"}
          </h1>
          <p className="vl-subtitle">
            Reconciled SQLite ledger. Adding, editing, or deleting entries updates accounts and budgets atomically.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <a href={exportCsvUrl} download className="vl-btn vl-btn-outline">
            <Download size={16} aria-hidden="true" />
            <span>Export CSV</span>
          </a>
          <TactileButton
            variant="orange"
            onClick={() => openAddTransaction({ tab: "expense" })}
            leftIcon={<Plus size={16} strokeWidth={2.8} />}
          >
            Add Transaction
          </TactileButton>
        </div>
      </div>

      {/* Top 4 KPI Summary Cards matching FigCraft 04-01-transactions */}
      <section className="vl-kpi-grid-4" aria-label="Filtered ledger totals">
        <div className="vl-card">
          <div className="vl-label-upper">Entries ({periodFilter === "all" ? "All Time" : periodFilter})</div>
          <div className="vl-kpi-value tabular-nums">{data.total} Transactions</div>
        </div>
        <div className="vl-card">
          <div className="vl-label-upper">Total Inflow</div>
          <div className="vl-kpi-value" style={{ color: "var(--semantic-income-text)" }}>
            <AnimatedCounter value={data.totalInflow} signed />
          </div>
        </div>
        <div className="vl-card">
          <div className="vl-label-upper">Total Outflow</div>
          <div className="vl-kpi-value" style={{ color: "var(--semantic-expense-text)" }}>
            <AnimatedCounter value={-data.totalOutflow} />
          </div>
        </div>
        <div className="vl-card-hero-blue" style={{ padding: "18px 20px" }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              color: "#DCEBFF",
            }}
          >
            Net Cash Flow
          </div>
          <div className="vl-kpi-value" style={{ color: "#FFFFFF" }}>
            <AnimatedCounter value={data.netCashFlow} signed />
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div
        className="vl-card"
        style={{
          padding: 14,
          marginBottom: 14,
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          alignItems: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flex: "1 1 230px",
            minHeight: 42,
            padding: "0 12px",
            borderRadius: 11,
            border: "1.5px solid var(--border-default)",
            backgroundColor: "var(--surface-subtle)",
          }}
        >
          <Search size={16} aria-hidden="true" color="var(--text-muted)" />
          <label htmlFor="tx-search" className="visually-hidden">
            Search transactions
          </label>
          <input
            id="tx-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search merchant, note, or Rp amount..."
            style={{
              flex: 1,
              border: "none",
              background: "transparent",
              color: "var(--text-primary)",
              fontSize: 13.5,
              fontFamily: "inherit",
              outline: "none",
            }}
          />
        </div>

        <label htmlFor="tx-filter-type" className="visually-hidden">
          Filter by transaction type
        </label>
        <select
          id="tx-filter-type"
          className="vl-period-select"
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value as "all" | "income" | "expense");
            setPage(1);
          }}
        >
          <option value="all">All Types ({data.total})</option>
          <option value="income">Income Only</option>
          <option value="expense">Expenses Only</option>
        </select>

        <label htmlFor="tx-filter-cat" className="visually-hidden">
          Filter by category
        </label>
        <select
          id="tx-filter-cat"
          className="vl-period-select"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">Category: All</option>
          {data.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <label htmlFor="tx-filter-acc" className="visually-hidden">
          Filter by account
        </label>
        <select
          id="tx-filter-acc"
          className="vl-period-select"
          value={accountId}
          onChange={(e) => {
            setAccountId(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">Account: All</option>
          {data.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>

        <label htmlFor="tx-filter-period" className="visually-hidden">
          Filter by period
        </label>
        <select
          id="tx-filter-period"
          className="vl-period-select"
          value={periodFilter}
          onChange={(e) => {
            setPeriodFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="2026-11">Nov 2026</option>
          <option value="2026-10">Oct 2026</option>
          <option value="2026-09">Sep 2026</option>
          <option value="2026-08">Aug 2026</option>
          <option value="2026-07">Jul 2026</option>
          <option value="2026-06">Jun 2026</option>
          <option value="all">All 6 Months</option>
        </select>

        <label htmlFor="tx-sort" className="visually-hidden">
          Sort transactions
        </label>
        <select
          id="tx-sort"
          className="vl-period-select"
          value={sortBy}
          onChange={(e) =>
            setSortBy(e.target.value as "date_desc" | "date_asc" | "amount_desc" | "amount_asc")
          }
        >
          <option value="date_desc">Sort: Newest</option>
          <option value="date_asc">Sort: Oldest</option>
          <option value="amount_desc">Sort: Highest Amount</option>
          <option value="amount_asc">Sort: Lowest Amount</option>
        </select>
      </div>

      {/* Expressive Sun Yellow Bulk Actions Banner (matching FigCraft 04-01-transactions) */}
      {selectedIds.length > 0 && (
        <div
          className="vl-card-yellow"
          style={{
            padding: "12px 18px",
            marginBottom: 14,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <strong style={{ fontSize: 13.5 }}>
              {selectedIds.length} transaction{selectedIds.length === 1 ? "" : "s"} selected
            </strong>
            <TactileButton
              variant="danger"
              size="xs"
              onClick={handleBulkDelete}
              leftIcon={<Trash2 size={13} />}
            >
              Delete Selected
            </TactileButton>
          </div>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            style={{
              background: "none",
              border: "none",
              color: "#0047C7",
              fontWeight: 800,
              fontSize: 13,
              fontFamily: "inherit",
            }}
          >
            Clear selection
          </button>
        </div>
      )}

      {/* Main Transactions Table */}
      {data.items.length === 0 ? (
        <EmptyPanel
          title="No matching transactions"
          description="Your active search or filters returned zero entries. Clear filters or log a new transaction."
          actionLabel="+ Add Transaction"
          onAction={() => openAddTransaction({ tab: "expense" })}
        />
      ) : (
        <div className="vl-card" style={{ padding: "12px 18px 16px" }}>
          <div className="vl-table-wrap">
            <table className="vl-table">
              <caption className="visually-hidden">
                Transactions ledger with search, filtering, and sorting
              </caption>
              <thead>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((header) => (
                      <th key={header.id} scope="col">
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              marginTop: 14,
              paddingTop: 12,
              borderTop: "1px solid var(--border-default)",
              fontSize: 13,
              color: "var(--text-secondary)",
            }}
          >
            <span>
              Showing {(data.page - 1) * data.pageSize + 1} -{" "}
              {Math.min(data.page * data.pageSize, data.total)} of {data.total} transactions | Sum reconciles with Overview ledger
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <TactileButton
                variant="outline"
                size="xs"
                disabled={data.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </TactileButton>
              <span className="tabular-nums" style={{ padding: "0 8px", fontWeight: 700 }}>
                Page {data.page} / {data.totalPages}
              </span>
              <TactileButton
                variant="outline"
                size="xs"
                disabled={data.page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              >
                Next
              </TactileButton>
            </div>
          </div>
        </div>
      )}

      {/* Right-Side Transaction Detail Drawer (FigCraft 04-03) */}
      <ModalDialog
        isOpen={Boolean(activeTx)}
        onClose={() => setActiveTx(null)}
        title="Transaction Detail"
        subtitle={activeTx ? `Entry ID: ${activeTx.id}` : undefined}
        variant="drawer"
      >
        {activeTx && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div
              className="vl-card"
              style={{
                backgroundColor: "var(--surface-subtle)",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <StatusBadge tone={activeTx.type === "income" ? "mint" : "orange"}>
                {activeTx.type === "income" ? "+ Income" : "- Expense"}
              </StatusBadge>
              <div
                className="tabular-nums"
                style={{
                  fontSize: 30,
                  fontWeight: 800,
                  marginTop: 6,
                  color:
                    activeTx.type === "income"
                      ? "var(--semantic-income-text)"
                      : "var(--semantic-expense-text)",
                }}
              >
                {formatIDR(activeTx.type === "income" ? activeTx.amount : -activeTx.amount, {
                  signed: true,
                })}
              </div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{activeTx.description}</div>
            </div>

            <dl
              style={{
                display: "grid",
                gridTemplateColumns: "120px 1fr",
                rowGap: 12,
                columnGap: 10,
                margin: 0,
                fontSize: 13.5,
              }}
            >
              <dt style={{ color: "var(--text-muted)", fontWeight: 600 }}>Category</dt>
              <dd style={{ margin: 0, fontWeight: 700 }}>{activeTx.categoryName}</dd>

              <dt style={{ color: "var(--text-muted)", fontWeight: 600 }}>Account</dt>
              <dd style={{ margin: 0, fontWeight: 700 }}>{activeTx.accountName}</dd>

              <dt style={{ color: "var(--text-muted)", fontWeight: 600 }}>Date</dt>
              <dd style={{ margin: 0 }}>{formatFullDate(activeTx.date)}</dd>

              <dt style={{ color: "var(--text-muted)", fontWeight: 600 }}>Method</dt>
              <dd style={{ margin: 0 }}>{activeTx.paymentMethod}</dd>

              <dt style={{ color: "var(--text-muted)", fontWeight: 600 }}>Status</dt>
              <dd style={{ margin: 0, textTransform: "capitalize" }}>{activeTx.status}</dd>

              <dt style={{ color: "var(--text-muted)", fontWeight: 600 }}>Notes</dt>
              <dd style={{ margin: 0, color: "var(--text-secondary)" }}>
                {activeTx.notes || "No notes attached."}
              </dd>
            </dl>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 10 }}>
              <TactileButton
                variant="blue"
                size="sm"
                leftIcon={<Edit3 size={15} />}
                onClick={() => {
                  const target = activeTx;
                  setActiveTx(null);
                  setEditingTx(target);
                }}
              >
                Edit Entry
              </TactileButton>
              <TactileButton
                variant="outline"
                size="sm"
                leftIcon={<Copy size={15} />}
                onClick={() => handleDuplicate(activeTx)}
              >
                Duplicate
              </TactileButton>
              <TactileButton
                variant="danger"
                size="sm"
                leftIcon={<Trash2 size={15} />}
                onClick={() => handleDelete(activeTx)}
              >
                Delete
              </TactileButton>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Edit Modal */}
      <AddTransactionModal
        editTx={editingTx}
        isOpenOverride={Boolean(editingTx)}
        onCloseOverride={() => setEditingTx(null)}
      />
    </div>
  );
}
