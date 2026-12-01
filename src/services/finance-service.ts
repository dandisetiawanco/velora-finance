import crypto from "node:crypto";
import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { getDb, getSqlite } from "@/db/client";
import * as schema from "@/db/schema";
import { seedAllWorkspaces } from "@/db/seed-data";
import {
  assertPositiveRupiah,
  calculateInvoiceTotals,
  calculateNetCashFlow,
  calculateSavingsRatePercent,
  calculateUtilizationPercent,
  formatIDR,
  formatShortDate,
  sumRupiah,
} from "@/lib/money";
import type {
  AccountRecord,
  BudgetWithUsage,
  CategoryBreakdownItem,
  ClientWithTotals,
  DashboardSummary,
  InvoiceWithClient,
  MonthlyCashFlowPoint,
  SavingsGoalRecord,
  TransactionWithMeta,
  TransferWithMeta,
} from "@/types/finance";

export type DbInstance = ReturnType<typeof getDb>;
export type SqliteInstance = ReturnType<typeof getSqlite>;

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function ensureSeeded(db: DbInstance = getDb(), sqlite: SqliteInstance = getSqlite()) {
  const countRow = db
    .select({ count: sql<number>`count(*)` })
    .from(schema.workspaces)
    .get();
  if (!countRow || countRow.count === 0) {
    seedAllWorkspaces(db, sqlite);
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function getPreviousMonths(period: string, count: number): string[] {
  const [yStr, mStr] = period.split("-");
  let year = Number.parseInt(yStr ?? "2026", 10);
  let month = Number.parseInt(mStr ?? "11", 10);
  const periods: string[] = [];

  for (let i = 0; i < count; i++) {
    periods.unshift(`${year}-${String(month).padStart(2, "0")}`);
    month -= 1;
    if (month <= 0) {
      month = 12;
      year -= 1;
    }
  }
  return periods;
}

function formatPeriodLabel(period: string, includeYear = false): string {
  const [y, m] = period.split("-");
  const idx = Number.parseInt(m ?? "1", 10) - 1;
  const mon = MONTH_LABELS[idx] ?? "Jan";
  return includeYear ? `${mon} ${(y ?? "2026").slice(2)}` : mon;
}

function periodBounds(period: string): { start: string; end: string } {
  return {
    start: `${period}-01`,
    end: `${period}-31`,
  };
}

export function getAccounts(
  workspaceId: string,
  includeArchived = false,
  db: DbInstance = getDb()
): AccountRecord[] {
  const rows = db
    .select()
    .from(schema.accounts)
    .where(
      includeArchived
        ? eq(schema.accounts.workspaceId, workspaceId)
        : and(eq(schema.accounts.workspaceId, workspaceId), eq(schema.accounts.isArchived, false))
    )
    .all();

  const recentTxs = db
    .select()
    .from(schema.transactions)
    .where(eq(schema.transactions.workspaceId, workspaceId))
    .orderBy(desc(schema.transactions.date), desc(schema.transactions.createdAt))
    .all();

  const lastByAcc = new Map<string, string>();
  for (const tx of recentTxs) {
    if (!lastByAcc.has(tx.accountId)) {
      const signed = formatIDR(tx.type === "income" ? tx.amount : -tx.amount, { signed: true });
      lastByAcc.set(tx.accountId, `Last entry: ${signed} (${formatShortDate(tx.date)})`);
    }
  }

  return rows.map((r) => ({
    id: r.id,
    workspaceId: r.workspaceId,
    name: r.name,
    type: r.type,
    refCode: r.refCode,
    subtitle: r.subtitle,
    openingBalance: r.openingBalance,
    balance: r.balance,
    creditLimit: r.creditLimit,
    includeInTotal: r.includeInTotal,
    isArchived: r.isArchived,
    color: r.color,
    lastEntryText: lastByAcc.get(r.id) ?? "No entries recorded yet",
  }));
}

export function getCategories(workspaceId: string, db: DbInstance = getDb()) {
  return db
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.workspaceId, workspaceId))
    .orderBy(schema.categories.sortOrder)
    .all();
}

export interface TransactionFilter {
  search?: string;
  type?: "all" | "income" | "expense";
  categoryId?: string;
  accountId?: string;
  startDate?: string;
  endDate?: string;
  period?: string;
  sortBy?: "date_desc" | "date_asc" | "amount_desc" | "amount_asc";
  page?: number;
  pageSize?: number;
}

export function listTransactions(
  workspaceId: string,
  filter: TransactionFilter = {},
  db: DbInstance = getDb()
): {
  items: TransactionWithMeta[];
  total: number;
  totalInflow: number;
  totalOutflow: number;
  netCashFlow: number;
  page: number;
  pageSize: number;
  totalPages: number;
} {
  const conditions = [eq(schema.transactions.workspaceId, workspaceId)];

  if (filter.type && filter.type !== "all") {
    conditions.push(eq(schema.transactions.type, filter.type));
  }
  if (filter.categoryId && filter.categoryId !== "all") {
    conditions.push(eq(schema.transactions.categoryId, filter.categoryId));
  }
  if (filter.accountId && filter.accountId !== "all") {
    conditions.push(eq(schema.transactions.accountId, filter.accountId));
  }
  if (filter.period && filter.period !== "all") {
    const { start, end } = periodBounds(filter.period);
    conditions.push(gte(schema.transactions.date, start));
    conditions.push(lte(schema.transactions.date, end));
  }
  if (filter.startDate) {
    conditions.push(gte(schema.transactions.date, filter.startDate));
  }
  if (filter.endDate) {
    conditions.push(lte(schema.transactions.date, filter.endDate));
  }

  const accountsMap = new Map(
    db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.workspaceId, workspaceId))
      .all()
      .map((a) => [a.id, a])
  );
  const categoriesMap = new Map(
    db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.workspaceId, workspaceId))
      .all()
      .map((c) => [c.id, c])
  );

  let rows = db
    .select()
    .from(schema.transactions)
    .where(and(...conditions))
    .orderBy(desc(schema.transactions.date), desc(schema.transactions.createdAt))
    .all()
    .map((tx): TransactionWithMeta => {
      const acc = accountsMap.get(tx.accountId);
      const cat = categoriesMap.get(tx.categoryId);
      return {
        id: tx.id,
        workspaceId: tx.workspaceId,
        accountId: tx.accountId,
        accountName: acc?.name ?? "Unknown Account",
        categoryId: tx.categoryId,
        categoryName: cat?.name ?? "Uncategorized",
        categoryColor: cat?.color ?? "#0866FF",
        type: tx.type,
        amount: tx.amount,
        description: tx.description,
        merchant: tx.merchant,
        paymentMethod: tx.paymentMethod,
        status: tx.status,
        date: tx.date,
        notes: tx.notes,
        isRecurring: tx.isRecurring,
      };
    });

  if (filter.search && filter.search.trim()) {
    const q = filter.search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.description.toLowerCase().includes(q) ||
        r.merchant.toLowerCase().includes(q) ||
        r.categoryName.toLowerCase().includes(q) ||
        r.accountName.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q) ||
        String(r.amount).includes(q.replace(/[^\d]/g, "") || "__nomatch__")
    );
  }

  switch (filter.sortBy) {
    case "date_asc":
      rows.sort((a, b) => a.date.localeCompare(b.date));
      break;
    case "amount_desc":
      rows.sort((a, b) => b.amount - a.amount);
      break;
    case "amount_asc":
      rows.sort((a, b) => a.amount - b.amount);
      break;
    default:
      rows.sort((a, b) => b.date.localeCompare(a.date));
      break;
  }

  const totalInflow = sumRupiah(rows.filter((r) => r.type === "income").map((r) => r.amount));
  const totalOutflow = sumRupiah(rows.filter((r) => r.type === "expense").map((r) => r.amount));
  const netCashFlow = calculateNetCashFlow(totalInflow, totalOutflow);

  const pageSize = Math.max(1, Math.min(filter.pageSize ?? 10, 100));
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.max(1, Math.min(filter.page ?? 1, totalPages));
  const startIdx = (page - 1) * pageSize;

  return {
    items: rows.slice(startIdx, startIdx + pageSize),
    total,
    totalInflow,
    totalOutflow,
    netCashFlow,
    page,
    pageSize,
    totalPages,
  };
}

export function createTransaction(
  input: {
    workspaceId: string;
    accountId: string;
    categoryId: string;
    type: "income" | "expense";
    amount: number;
    description: string;
    merchant?: string;
    paymentMethod?: string;
    status?: "cleared" | "pending" | "recurring";
    date: string;
    notes?: string;
    isRecurring?: boolean;
  },
  db: DbInstance = getDb(),
  sqlite: SqliteInstance = getSqlite()
) {
  const safeAmount = assertPositiveRupiah(input.amount, "transaction amount");

  const run = sqlite.transaction(() => {
    const account = db
      .select()
      .from(schema.accounts)
      .where(
        and(
          eq(schema.accounts.id, input.accountId),
          eq(schema.accounts.workspaceId, input.workspaceId)
        )
      )
      .get();
    if (!account) {
      throw new Error("Account not found in active workspace");
    }
    if (account.isArchived) {
      throw new Error("Cannot record transactions on an archived account");
    }

    const category = db
      .select()
      .from(schema.categories)
      .where(
        and(
          eq(schema.categories.id, input.categoryId),
          eq(schema.categories.workspaceId, input.workspaceId)
        )
      )
      .get();
    if (!category) {
      throw new Error("Category not found in active workspace");
    }

    const id = makeId("tx");
    const createdAt = new Date().toISOString();
    const status = input.isRecurring ? "recurring" : input.status ?? "cleared";

    db.insert(schema.transactions)
      .values({
        id,
        workspaceId: input.workspaceId,
        accountId: input.accountId,
        categoryId: input.categoryId,
        type: input.type,
        amount: safeAmount,
        description: input.description.trim(),
        merchant: (input.merchant || input.description).trim(),
        paymentMethod: input.paymentMethod ?? "Transfer",
        status,
        date: input.date,
        notes: input.notes ?? "",
        isRecurring: Boolean(input.isRecurring),
        createdAt,
      })
      .run();

    const delta = input.type === "income" ? safeAmount : -safeAmount;
    db.update(schema.accounts)
      .set({ balance: account.balance + delta })
      .where(eq(schema.accounts.id, account.id))
      .run();

    return {
      id,
      workspaceId: input.workspaceId,
      accountId: account.id,
      newAccountBalance: account.balance + delta,
    };
  });

  return run();
}

export function updateTransaction(
  id: string,
  workspaceId: string,
  patch: Partial<{
    accountId: string;
    categoryId: string;
    type: "income" | "expense";
    amount: number;
    description: string;
    merchant: string;
    paymentMethod: string;
    status: "cleared" | "pending" | "recurring";
    date: string;
    notes: string;
    isRecurring: boolean;
  }>,
  db: DbInstance = getDb(),
  sqlite: SqliteInstance = getSqlite()
) {
  const run = sqlite.transaction(() => {
    const existing = db
      .select()
      .from(schema.transactions)
      .where(
        and(eq(schema.transactions.id, id), eq(schema.transactions.workspaceId, workspaceId))
      )
      .get();
    if (!existing) {
      throw new Error("Transaction not found in workspace");
    }

    const nextAccountId = patch.accountId ?? existing.accountId;
    const nextCategoryId = patch.categoryId ?? existing.categoryId;
    const nextType = patch.type ?? existing.type;
    const nextAmount =
      patch.amount !== undefined ? assertPositiveRupiah(patch.amount) : existing.amount;

    const oldAccount = db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.id, existing.accountId))
      .get();
    if (!oldAccount) throw new Error("Original account missing");

    const newAccount =
      nextAccountId === existing.accountId
        ? oldAccount
        : db
            .select()
            .from(schema.accounts)
            .where(
              and(
                eq(schema.accounts.id, nextAccountId),
                eq(schema.accounts.workspaceId, workspaceId)
              )
            )
            .get();
    if (!newAccount) throw new Error("Target account not found in workspace");

    const category = db
      .select()
      .from(schema.categories)
      .where(
        and(
          eq(schema.categories.id, nextCategoryId),
          eq(schema.categories.workspaceId, workspaceId)
        )
      )
      .get();
    if (!category) throw new Error("Category not found in workspace");

    // Reverse old transaction balance effect
    const reverseDelta = existing.type === "income" ? -existing.amount : existing.amount;
    const applyDelta = nextType === "income" ? nextAmount : -nextAmount;

    if (oldAccount.id === newAccount.id) {
      db.update(schema.accounts)
        .set({ balance: oldAccount.balance + reverseDelta + applyDelta })
        .where(eq(schema.accounts.id, oldAccount.id))
        .run();
    } else {
      db.update(schema.accounts)
        .set({ balance: oldAccount.balance + reverseDelta })
        .where(eq(schema.accounts.id, oldAccount.id))
        .run();
      db.update(schema.accounts)
        .set({ balance: newAccount.balance + applyDelta })
        .where(eq(schema.accounts.id, newAccount.id))
        .run();
    }

    db.update(schema.transactions)
      .set({
        accountId: nextAccountId,
        categoryId: nextCategoryId,
        type: nextType,
        amount: nextAmount,
        description: patch.description ?? existing.description,
        merchant: patch.merchant ?? existing.merchant,
        paymentMethod: patch.paymentMethod ?? existing.paymentMethod,
        status: patch.status ?? existing.status,
        date: patch.date ?? existing.date,
        notes: patch.notes ?? existing.notes,
        isRecurring: patch.isRecurring ?? existing.isRecurring,
      })
      .where(eq(schema.transactions.id, id))
      .run();

    return { id };
  });

  return run();
}

export function deleteTransaction(
  id: string,
  workspaceId: string,
  db: DbInstance = getDb(),
  sqlite: SqliteInstance = getSqlite()
) {
  const run = sqlite.transaction(() => {
    const existing = db
      .select()
      .from(schema.transactions)
      .where(
        and(eq(schema.transactions.id, id), eq(schema.transactions.workspaceId, workspaceId))
      )
      .get();
    if (!existing) {
      throw new Error("Transaction not found in workspace");
    }

    const account = db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.id, existing.accountId))
      .get();
    if (account) {
      const reverseDelta = existing.type === "income" ? -existing.amount : existing.amount;
      db.update(schema.accounts)
        .set({ balance: account.balance + reverseDelta })
        .where(eq(schema.accounts.id, account.id))
        .run();
    }

    db.delete(schema.transactions).where(eq(schema.transactions.id, id)).run();
    return { deletedId: id };
  });

  return run();
}

export function duplicateTransaction(
  id: string,
  workspaceId: string,
  db: DbInstance = getDb(),
  sqlite: SqliteInstance = getSqlite()
) {
  const existing = db
    .select()
    .from(schema.transactions)
    .where(and(eq(schema.transactions.id, id), eq(schema.transactions.workspaceId, workspaceId)))
    .get();
  if (!existing) {
    throw new Error("Transaction not found in workspace");
  }
  return createTransaction(
    {
      workspaceId,
      accountId: existing.accountId,
      categoryId: existing.categoryId,
      type: existing.type,
      amount: existing.amount,
      description: `${existing.description} (Copy)`,
      merchant: existing.merchant,
      paymentMethod: existing.paymentMethod,
      status: existing.status,
      date: existing.date,
      notes: existing.notes,
      isRecurring: existing.isRecurring,
    },
    db,
    sqlite
  );
}

export function createAccount(
  input: {
    workspaceId: string;
    name: string;
    type: "cash" | "bank" | "digital_wallet" | "savings" | "business" | "credit_card";
    refCode?: string;
    subtitle?: string;
    openingBalance: number;
    creditLimit?: number | null;
    includeInTotal?: boolean;
    color?: string;
  },
  db: DbInstance = getDb()
) {
  if (!Number.isInteger(input.openingBalance) || input.openingBalance < 0) {
    throw new Error("Opening balance must be a non-negative integer");
  }
  const id = makeId("acc");
  db.insert(schema.accounts)
    .values({
      id,
      workspaceId: input.workspaceId,
      name: input.name.trim(),
      type: input.type,
      refCode: input.refCode?.trim() || `#VL-${Math.floor(1000 + Math.random() * 8999)}`,
      subtitle: input.subtitle?.trim() || "Manual Ledger | IDR",
      openingBalance: input.openingBalance,
      balance: input.openingBalance,
      creditLimit: input.creditLimit ?? null,
      includeInTotal: input.includeInTotal ?? input.type !== "credit_card",
      isArchived: false,
      color: input.color ?? "#0866FF",
      createdAt: new Date().toISOString(),
    })
    .run();

  return { id };
}

export function updateAccount(
  id: string,
  workspaceId: string,
  patch: Partial<{
    name: string;
    subtitle: string;
    refCode: string;
    isArchived: boolean;
    includeInTotal: boolean;
  }>,
  db: DbInstance = getDb()
) {
  const existing = db
    .select()
    .from(schema.accounts)
    .where(and(eq(schema.accounts.id, id), eq(schema.accounts.workspaceId, workspaceId)))
    .get();
  if (!existing) throw new Error("Account not found in workspace");

  db.update(schema.accounts)
    .set({
      name: patch.name ?? existing.name,
      subtitle: patch.subtitle ?? existing.subtitle,
      refCode: patch.refCode ?? existing.refCode,
      isArchived: patch.isArchived ?? existing.isArchived,
      includeInTotal: patch.includeInTotal ?? existing.includeInTotal,
    })
    .where(eq(schema.accounts.id, id))
    .run();
  return { id };
}

export function createTransfer(
  input: {
    workspaceId: string;
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    date: string;
    notes?: string;
  },
  db: DbInstance = getDb(),
  sqlite: SqliteInstance = getSqlite()
) {
  const safeAmount = assertPositiveRupiah(input.amount, "transfer amount");
  if (input.fromAccountId === input.toAccountId) {
    throw new Error("Source and destination accounts must be different");
  }

  const run = sqlite.transaction(() => {
    const fromAcc = db
      .select()
      .from(schema.accounts)
      .where(
        and(
          eq(schema.accounts.id, input.fromAccountId),
          eq(schema.accounts.workspaceId, input.workspaceId)
        )
      )
      .get();
    const toAcc = db
      .select()
      .from(schema.accounts)
      .where(
        and(
          eq(schema.accounts.id, input.toAccountId),
          eq(schema.accounts.workspaceId, input.workspaceId)
        )
      )
      .get();

    if (!fromAcc || !toAcc) {
      throw new Error("Both source and destination accounts must belong to the active workspace");
    }
    if (fromAcc.isArchived || toAcc.isArchived) {
      throw new Error("Cannot transfer using an archived account");
    }
    if (fromAcc.balance < safeAmount) {
      throw new Error(
        `Insufficient balance in ${fromAcc.name} (${formatIDR(fromAcc.balance)} available)`
      );
    }

    const id = makeId("trf");
    db.insert(schema.transfers)
      .values({
        id,
        workspaceId: input.workspaceId,
        fromAccountId: fromAcc.id,
        toAccountId: toAcc.id,
        amount: safeAmount,
        date: input.date,
        notes: input.notes ?? "",
        createdAt: new Date().toISOString(),
      })
      .run();

    db.update(schema.accounts)
      .set({ balance: fromAcc.balance - safeAmount })
      .where(eq(schema.accounts.id, fromAcc.id))
      .run();

    db.update(schema.accounts)
      .set({ balance: toAcc.balance + safeAmount })
      .where(eq(schema.accounts.id, toAcc.id))
      .run();

    return {
      id,
      fromBalance: fromAcc.balance - safeAmount,
      toBalance: toAcc.balance + safeAmount,
    };
  });

  return run();
}

export function listTransfers(workspaceId: string, db: DbInstance = getDb()): TransferWithMeta[] {
  const accMap = new Map(
    db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.workspaceId, workspaceId))
      .all()
      .map((a) => [a.id, a.name])
  );
  return db
    .select()
    .from(schema.transfers)
    .where(eq(schema.transfers.workspaceId, workspaceId))
    .orderBy(desc(schema.transfers.date), desc(schema.transfers.createdAt))
    .all()
    .map((t) => ({
      id: t.id,
      workspaceId: t.workspaceId,
      fromAccountId: t.fromAccountId,
      fromAccountName: accMap.get(t.fromAccountId) ?? "Unknown",
      toAccountId: t.toAccountId,
      toAccountName: accMap.get(t.toAccountId) ?? "Unknown",
      amount: t.amount,
      date: t.date,
      notes: t.notes,
    }));
}

export function getBudgetsWithSpending(
  workspaceId: string,
  period = "2026-11",
  db: DbInstance = getDb()
): BudgetWithUsage[] {
  const budgetRows = db
    .select()
    .from(schema.budgets)
    .where(and(eq(schema.budgets.workspaceId, workspaceId), eq(schema.budgets.period, period)))
    .all();

  const categoriesMap = new Map(
    db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.workspaceId, workspaceId))
      .all()
      .map((c) => [c.id, c])
  );

  const { start, end } = periodBounds(period);
  const periodExpenses = db
    .select()
    .from(schema.transactions)
    .where(
      and(
        eq(schema.transactions.workspaceId, workspaceId),
        eq(schema.transactions.type, "expense"),
        gte(schema.transactions.date, start),
        lte(schema.transactions.date, end)
      )
    )
    .all();

  const spentByCategory = new Map<string, number>();
  for (const tx of periodExpenses) {
    spentByCategory.set(tx.categoryId, (spentByCategory.get(tx.categoryId) ?? 0) + tx.amount);
  }

  return budgetRows
    .map((b): BudgetWithUsage => {
      const cat = categoriesMap.get(b.categoryId);
      const spent = spentByCategory.get(b.categoryId) ?? 0;
      const remaining = b.amount - spent;
      const utilizationPercent = calculateUtilizationPercent(spent, b.amount);
      let state: BudgetWithUsage["state"] = "normal";
      if (utilizationPercent > 100) {
        state = "exceeded";
      } else if (utilizationPercent === 100 && b.alertThreshold >= 95) {
        state = "fixed";
      } else if (utilizationPercent >= b.alertThreshold) {
        state = "near_limit";
      }

      return {
        id: b.id,
        workspaceId: b.workspaceId,
        categoryId: b.categoryId,
        categoryName: cat?.name ?? "Category",
        categoryColor: cat?.color ?? "#0866FF",
        period: b.period,
        amount: b.amount,
        spent,
        remaining,
        utilizationPercent,
        alertThreshold: b.alertThreshold,
        rollover: b.rollover,
        notes: b.notes,
        state,
      };
    })
    .sort((a, b) => (categoriesMap.get(a.categoryId)?.sortOrder ?? 99) - (categoriesMap.get(b.categoryId)?.sortOrder ?? 99));
}

export function createBudget(
  input: {
    workspaceId: string;
    categoryId: string;
    period: string;
    amount: number;
    alertThreshold?: number;
    rollover?: boolean;
    notes?: string;
  },
  db: DbInstance = getDb()
) {
  const safeAmount = assertPositiveRupiah(input.amount, "budget amount");
  const cat = db
    .select()
    .from(schema.categories)
    .where(
      and(
        eq(schema.categories.id, input.categoryId),
        eq(schema.categories.workspaceId, input.workspaceId)
      )
    )
    .get();
  if (!cat) throw new Error("Category not found in workspace");

  const existing = db
    .select()
    .from(schema.budgets)
    .where(
      and(
        eq(schema.budgets.workspaceId, input.workspaceId),
        eq(schema.budgets.categoryId, input.categoryId),
        eq(schema.budgets.period, input.period)
      )
    )
    .get();

  if (existing) {
    db.update(schema.budgets)
      .set({
        amount: safeAmount,
        alertThreshold: input.alertThreshold ?? existing.alertThreshold,
        rollover: input.rollover ?? existing.rollover,
        notes: input.notes ?? existing.notes,
      })
      .where(eq(schema.budgets.id, existing.id))
      .run();
    return { id: existing.id, updated: true };
  }

  const id = makeId("bdg");
  db.insert(schema.budgets)
    .values({
      id,
      workspaceId: input.workspaceId,
      categoryId: input.categoryId,
      period: input.period,
      amount: safeAmount,
      alertThreshold: input.alertThreshold ?? 85,
      rollover: input.rollover ?? false,
      notes: input.notes ?? "",
      createdAt: new Date().toISOString(),
    })
    .run();
  return { id, updated: false };
}

export function updateBudget(
  id: string,
  workspaceId: string,
  patch: Partial<{ amount: number; alertThreshold: number; rollover: boolean; notes: string }>,
  db: DbInstance = getDb()
) {
  const existing = db
    .select()
    .from(schema.budgets)
    .where(and(eq(schema.budgets.id, id), eq(schema.budgets.workspaceId, workspaceId)))
    .get();
  if (!existing) throw new Error("Budget not found in workspace");

  db.update(schema.budgets)
    .set({
      amount: patch.amount !== undefined ? assertPositiveRupiah(patch.amount) : existing.amount,
      alertThreshold: patch.alertThreshold ?? existing.alertThreshold,
      rollover: patch.rollover ?? existing.rollover,
      notes: patch.notes ?? existing.notes,
    })
    .where(eq(schema.budgets.id, id))
    .run();
  return { id };
}

export function deleteBudget(id: string, workspaceId: string, db: DbInstance = getDb()) {
  const existing = db
    .select()
    .from(schema.budgets)
    .where(and(eq(schema.budgets.id, id), eq(schema.budgets.workspaceId, workspaceId)))
    .get();
  if (!existing) throw new Error("Budget not found in workspace");
  db.delete(schema.budgets).where(eq(schema.budgets.id, id)).run();
  return { deletedId: id };
}

export function listSavingsGoals(workspaceId: string, db: DbInstance = getDb()): SavingsGoalRecord[] {
  return db
    .select()
    .from(schema.savingsGoals)
    .where(eq(schema.savingsGoals.workspaceId, workspaceId))
    .all()
    .map((g) => {
      const remainingAmount = Math.max(0, g.targetAmount - g.currentAmount);
      const progressPercent = Math.min(
        100,
        Math.round((g.currentAmount * 1000) / Math.max(1, g.targetAmount)) / 10
      );
      return {
        id: g.id,
        workspaceId: g.workspaceId,
        name: g.name,
        targetAmount: g.targetAmount,
        currentAmount: g.currentAmount,
        remainingAmount,
        progressPercent,
        monthlyPace: g.monthlyPace,
        targetDate: g.targetDate,
        color: g.color,
        icon: g.icon,
        status: g.status,
        completedAt: g.completedAt,
      };
    });
}

export function createSavingsGoal(
  input: {
    workspaceId: string;
    name: string;
    targetAmount: number;
    currentAmount?: number;
    monthlyPace?: number;
    targetDate: string;
    color?: string;
    icon?: string;
  },
  db: DbInstance = getDb()
) {
  const safeTarget = assertPositiveRupiah(input.targetAmount, "targetAmount");
  const safeCurrent = input.currentAmount ?? 0;
  if (!Number.isInteger(safeCurrent) || safeCurrent < 0) {
    throw new Error("Current saved amount must be a non-negative integer");
  }

  const id = makeId("goal");
  const isCompleted = safeCurrent >= safeTarget;
  db.insert(schema.savingsGoals)
    .values({
      id,
      workspaceId: input.workspaceId,
      name: input.name.trim(),
      targetAmount: safeTarget,
      currentAmount: safeCurrent,
      monthlyPace: input.monthlyPace ?? 1000000,
      targetDate: input.targetDate,
      color: input.color ?? "#0866FF",
      icon: input.icon ?? "target",
      status: isCompleted ? "completed" : "active",
      completedAt: isCompleted ? new Date().toISOString().slice(0, 10) : null,
      createdAt: new Date().toISOString(),
    })
    .run();
  return { id };
}

export function updateSavingsGoal(
  id: string,
  workspaceId: string,
  patch: Partial<{
    name: string;
    targetAmount: number;
    monthlyPace: number;
    targetDate: string;
    status: "active" | "completed" | "archived";
  }>,
  db: DbInstance = getDb()
) {
  const existing = db
    .select()
    .from(schema.savingsGoals)
    .where(and(eq(schema.savingsGoals.id, id), eq(schema.savingsGoals.workspaceId, workspaceId)))
    .get();
  if (!existing) throw new Error("Savings goal not found in workspace");

  const nextTarget =
    patch.targetAmount !== undefined ? assertPositiveRupiah(patch.targetAmount) : existing.targetAmount;
  const nextStatus =
    patch.status ??
    (existing.currentAmount >= nextTarget ? "completed" : existing.status === "archived" ? "archived" : "active");

  db.update(schema.savingsGoals)
    .set({
      name: patch.name ?? existing.name,
      targetAmount: nextTarget,
      monthlyPace: patch.monthlyPace ?? existing.monthlyPace,
      targetDate: patch.targetDate ?? existing.targetDate,
      status: nextStatus,
      completedAt: nextStatus === "completed" ? existing.completedAt ?? new Date().toISOString().slice(0, 10) : null,
    })
    .where(eq(schema.savingsGoals.id, id))
    .run();
  return { id };
}

/**
 * Records a contribution or withdrawal against a savings goal atomically.
 * IMPORTANT: Savings contributions are equity/reserve allocations and are NEVER
 * inserted into `transactions` as expenses.
 */
export function recordSavingsContribution(
  goalId: string,
  input: {
    workspaceId: string;
    accountId?: string | null;
    type: "contribution" | "withdrawal";
    amount: number;
    date: string;
    notes?: string;
  },
  db: DbInstance = getDb(),
  sqlite: SqliteInstance = getSqlite()
) {
  const safeAmount = assertPositiveRupiah(input.amount, "contribution amount");

  const run = sqlite.transaction(() => {
    const goal = db
      .select()
      .from(schema.savingsGoals)
      .where(
        and(eq(schema.savingsGoals.id, goalId), eq(schema.savingsGoals.workspaceId, input.workspaceId))
      )
      .get();
    if (!goal) throw new Error("Savings goal not found in workspace");

    let nextCurrent = goal.currentAmount;
    if (input.type === "contribution") {
      nextCurrent += safeAmount;
    } else {
      if (goal.currentAmount < safeAmount) {
        throw new Error(
          `Cannot withdraw ${formatIDR(safeAmount)} from goal with ${formatIDR(goal.currentAmount)} saved`
        );
      }
      nextCurrent -= safeAmount;
    }

    if (input.accountId) {
      const account = db
        .select()
        .from(schema.accounts)
        .where(
          and(
            eq(schema.accounts.id, input.accountId),
            eq(schema.accounts.workspaceId, input.workspaceId)
          )
        )
        .get();
      if (!account) throw new Error("Selected account not found in workspace");
      if (input.type === "contribution" && account.balance < safeAmount) {
        throw new Error(`Insufficient balance in ${account.name}`);
      }
      const accDelta = input.type === "contribution" ? -safeAmount : safeAmount;
      db.update(schema.accounts)
        .set({ balance: account.balance + accDelta })
        .where(eq(schema.accounts.id, account.id))
        .run();
    }

    const contribId = makeId("sc");
    db.insert(schema.savingsContributions)
      .values({
        id: contribId,
        workspaceId: input.workspaceId,
        goalId,
        accountId: input.accountId ?? null,
        type: input.type,
        amount: safeAmount,
        date: input.date,
        notes: input.notes ?? "",
        createdAt: new Date().toISOString(),
      })
      .run();

    const becameCompleted = nextCurrent >= goal.targetAmount;
    db.update(schema.savingsGoals)
      .set({
        currentAmount: nextCurrent,
        status: becameCompleted ? "completed" : "active",
        completedAt: becameCompleted ? goal.completedAt ?? input.date : null,
      })
      .where(eq(schema.savingsGoals.id, goalId))
      .run();

    return {
      contributionId: contribId,
      currentAmount: nextCurrent,
      completed: becameCompleted,
    };
  });

  return run();
}

export function listInvoicesWithItems(
  workspaceId: string,
  db: DbInstance = getDb()
): InvoiceWithClient[] {
  const clientMap = new Map(
    db
      .select()
      .from(schema.clients)
      .where(eq(schema.clients.workspaceId, workspaceId))
      .all()
      .map((c) => [c.id, c])
  );

  const invoiceRows = db
    .select()
    .from(schema.invoices)
    .where(eq(schema.invoices.workspaceId, workspaceId))
    .orderBy(desc(schema.invoices.issueDate), desc(schema.invoices.invoiceNumber))
    .all();

  const allItems = db.select().from(schema.invoiceItems).all();
  const itemsByInv = new Map<string, typeof allItems>();
  for (const item of allItems) {
    const arr = itemsByInv.get(item.invoiceId) ?? [];
    arr.push(item);
    itemsByInv.set(item.invoiceId, arr);
  }

  return invoiceRows.map((inv) => {
    const cli = clientMap.get(inv.clientId);
    const items = (itemsByInv.get(inv.id) ?? []).sort((a, b) => a.sortOrder - b.sortOrder);
    return {
      id: inv.id,
      workspaceId: inv.workspaceId,
      clientId: inv.clientId,
      clientName: cli?.name ?? "Fictional Client",
      clientEmail: cli?.contactEmail ?? "",
      clientAddress: cli?.address ?? "",
      clientCity: cli?.city ?? "",
      invoiceNumber: inv.invoiceNumber,
      projectTitle: inv.projectTitle,
      issueDate: inv.issueDate,
      dueDate: inv.dueDate,
      paidDate: inv.paidDate,
      status: inv.status,
      discountPercent: inv.discountPercent,
      taxPercent: inv.taxPercent,
      subtotal: inv.subtotal,
      discountAmount: inv.discountAmount,
      taxAmount: inv.taxAmount,
      totalAmount: inv.totalAmount,
      notes: inv.notes,
      items,
    };
  });
}

export function createInvoice(
  input: {
    workspaceId: string;
    clientId: string;
    invoiceNumber: string;
    projectTitle: string;
    issueDate: string;
    dueDate: string;
    status?: "draft" | "pending" | "paid" | "overdue";
    discountPercent?: number;
    taxPercent?: number;
    notes?: string;
    items: Array<{ description: string; quantity: number; unitPrice: number }>;
  },
  db: DbInstance = getDb(),
  sqlite: SqliteInstance = getSqlite()
) {
  const discountPercent = input.discountPercent ?? 0;
  const taxPercent = input.taxPercent ?? 11;
  const totals = calculateInvoiceTotals(input.items, discountPercent, taxPercent);

  const run = sqlite.transaction(() => {
    const client = db
      .select()
      .from(schema.clients)
      .where(
        and(eq(schema.clients.id, input.clientId), eq(schema.clients.workspaceId, input.workspaceId))
      )
      .get();
    if (!client) throw new Error("Client not found in business workspace");

    const id = makeId("inv");
    const status = input.status ?? "draft";
    db.insert(schema.invoices)
      .values({
        id,
        workspaceId: input.workspaceId,
        clientId: input.clientId,
        invoiceNumber: input.invoiceNumber.trim(),
        projectTitle: input.projectTitle.trim(),
        issueDate: input.issueDate,
        dueDate: input.dueDate,
        paidDate: status === "paid" ? input.issueDate : null,
        status,
        discountPercent,
        taxPercent,
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
        notes: input.notes ?? "",
        createdAt: new Date().toISOString(),
      })
      .run();

    input.items.forEach((item, idx) => {
      db.insert(schema.invoiceItems)
        .values({
          id: `${id}-item-${idx + 1}`,
          invoiceId: id,
          description: item.description.trim(),
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          amount: totals.lineAmounts[idx] ?? 0,
          sortOrder: idx + 1,
        })
        .run();
    });

    return { id, totals };
  });

  return run();
}

export function updateInvoiceStatus(
  id: string,
  workspaceId: string,
  status: "draft" | "pending" | "paid" | "overdue",
  paidDate?: string | null,
  db: DbInstance = getDb()
) {
  const existing = db
    .select()
    .from(schema.invoices)
    .where(and(eq(schema.invoices.id, id), eq(schema.invoices.workspaceId, workspaceId)))
    .get();
  if (!existing) throw new Error("Invoice not found in workspace");

  db.update(schema.invoices)
    .set({
      status,
      paidDate: status === "paid" ? paidDate ?? new Date().toISOString().slice(0, 10) : null,
    })
    .where(eq(schema.invoices.id, id))
    .run();

  return { id, status };
}

export function listClientsWithTotals(
  workspaceId: string,
  db: DbInstance = getDb()
): ClientWithTotals[] {
  const clientRows = db
    .select()
    .from(schema.clients)
    .where(eq(schema.clients.workspaceId, workspaceId))
    .all();

  const invoiceRows = db
    .select()
    .from(schema.invoices)
    .where(eq(schema.invoices.workspaceId, workspaceId))
    .all()
    .filter((i) => i.status !== "draft");

  const grandTotal = sumRupiah(invoiceRows.map((i) => i.totalAmount));

  return clientRows
    .map((c) => {
      const cliInvs = invoiceRows.filter((i) => i.clientId === c.id);
      const totalBilled = sumRupiah(cliInvs.map((i) => i.totalAmount));
      const openAr = sumRupiah(
        cliInvs.filter((i) => i.status === "pending" || i.status === "overdue").map((i) => i.totalAmount)
      );
      const revenueSharePercent =
        grandTotal > 0 ? Math.round((totalBilled * 1000) / grandTotal) / 10 : 0;
      return {
        id: c.id,
        workspaceId: c.workspaceId,
        name: c.name,
        contactEmail: c.contactEmail,
        address: c.address,
        city: c.city,
        retainerType: c.retainerType,
        status: c.status,
        totalBilled,
        openAr,
        revenueSharePercent,
        invoiceCount: cliInvs.length,
      };
    })
    .sort((a, b) => b.totalBilled - a.totalBilled);
}

export function getDashboardSummary(
  workspaceId: string,
  period = "2026-11",
  rangeMonths = 6,
  db: DbInstance = getDb()
): DashboardSummary {
  const workspace = db
    .select()
    .from(schema.workspaces)
    .where(eq(schema.workspaces.id, workspaceId))
    .get();
  if (!workspace) {
    throw new Error(`Workspace "${workspaceId}" not found`);
  }

  const activeAccounts = db
    .select()
    .from(schema.accounts)
    .where(
      and(
        eq(schema.accounts.workspaceId, workspaceId),
        eq(schema.accounts.isArchived, false),
        eq(schema.accounts.includeInTotal, true)
      )
    )
    .all();

  const totalBalance = sumRupiah(activeAccounts.map((a) => a.balance));

  const allTxs = db
    .select()
    .from(schema.transactions)
    .where(eq(schema.transactions.workspaceId, workspaceId))
    .orderBy(desc(schema.transactions.date), desc(schema.transactions.createdAt))
    .all();

  const categoriesMap = new Map(
    db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.workspaceId, workspaceId))
      .all()
      .map((c) => [c.id, c])
  );
  const accountsMap = new Map(
    db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.workspaceId, workspaceId))
      .all()
      .map((a) => [a.id, a])
  );

  const periods = getPreviousMonths(period, rangeMonths);
  const prevPeriod = periods[periods.length - 2] ?? period;

  const txsForPeriod = (targetPeriod: string) =>
    allTxs.filter((t) => t.date.startsWith(`${targetPeriod}-`));

  const periodTxs = txsForPeriod(period);
  const prevTxs = txsForPeriod(prevPeriod);

  const totalIncome = sumRupiah(
    periodTxs.filter((t) => t.type === "income").map((t) => t.amount)
  );
  const totalExpenses = sumRupiah(
    periodTxs.filter((t) => t.type === "expense").map((t) => t.amount)
  );
  const netCashFlow = calculateNetCashFlow(totalIncome, totalExpenses);
  const savingsRate = calculateSavingsRatePercent(totalIncome, totalExpenses);

  const prevIncome = sumRupiah(prevTxs.filter((t) => t.type === "income").map((t) => t.amount));
  const prevExpenses = sumRupiah(
    prevTxs.filter((t) => t.type === "expense").map((t) => t.amount)
  );
  const prevNet = calculateNetCashFlow(prevIncome, prevExpenses);

  const incomeDeltaPercent =
    prevIncome > 0 ? Math.round(((totalIncome - prevIncome) * 1000) / prevIncome) / 10 : 0;
  const expenseDeltaPercent =
    prevExpenses > 0 ? Math.round(((totalExpenses - prevExpenses) * 1000) / prevExpenses) / 10 : 0;
  const netDeltaAmount = netCashFlow - prevNet;

  // Compute exact closing balance for each month working backward from current totalBalance
  const txsAfterPeriod = allTxs.filter((t) => t.date > `${period}-31`);
  const netAfterPeriod = sumRupiah(
    txsAfterPeriod.map((t) => (t.type === "income" ? t.amount : -t.amount))
  );
  const closingBalance = totalBalance - netAfterPeriod;
  const openingBalance = closingBalance - netCashFlow;

  // Walk backwards across requested months to derive reconciled closing balance per month
  let runningClose = closingBalance;
  const reversedSeries: MonthlyCashFlowPoint[] = [];
  for (let i = periods.length - 1; i >= 0; i--) {
    const p = periods[i]!;
    const pTxs = txsForPeriod(p);
    const inc = sumRupiah(pTxs.filter((t) => t.type === "income").map((t) => t.amount));
    const exp = sumRupiah(pTxs.filter((t) => t.type === "expense").map((t) => t.amount));
    const net = calculateNetCashFlow(inc, exp);
    reversedSeries.push({
      period: p,
      label: formatPeriodLabel(p, p === period),
      income: inc,
      expenses: exp,
      net,
      closingBalance: runningClose,
      isActive: p === period,
    });
    runningClose -= net;
  }
  const monthlySeries = reversedSeries.reverse();

  // Spending breakdown by category
  const expenseByCat = new Map<string, number>();
  const incomeByCat = new Map<string, number>();
  for (const tx of periodTxs) {
    if (tx.type === "expense") {
      expenseByCat.set(tx.categoryId, (expenseByCat.get(tx.categoryId) ?? 0) + tx.amount);
    } else {
      incomeByCat.set(tx.categoryId, (incomeByCat.get(tx.categoryId) ?? 0) + tx.amount);
    }
  }

  const spendingBreakdown: CategoryBreakdownItem[] = Array.from(expenseByCat.entries())
    .map(([categoryId, amount]) => {
      const cat = categoriesMap.get(categoryId);
      return {
        categoryId,
        categoryName: cat?.name ?? "Other",
        color: cat?.color ?? "#0866FF",
        amount,
        percent: totalExpenses > 0 ? Math.round((amount * 1000) / totalExpenses) / 10 : 0,
      };
    })
    .sort((a, b) => b.amount - a.amount);

  const incomeBreakdown: CategoryBreakdownItem[] = Array.from(incomeByCat.entries())
    .map(([categoryId, amount]) => {
      const cat = categoriesMap.get(categoryId);
      return {
        categoryId,
        categoryName: cat?.name ?? "Income",
        color: cat?.color ?? "#0866FF",
        amount,
        percent: totalIncome > 0 ? Math.round((amount * 1000) / totalIncome) / 10 : 0,
      };
    })
    .sort((a, b) => b.amount - a.amount);

  const budgets = getBudgetsWithSpending(workspaceId, period, db);
  const totalBudgetAllocated = sumRupiah(budgets.map((b) => b.amount));
  const budgetUtilizationPercent = calculateUtilizationPercent(totalExpenses, totalBudgetAllocated);

  const goals = listSavingsGoals(workspaceId, db);
  const emergencyGoal = goals.find((g) => g.name.toLowerCase().includes("emergency")) ?? goals[0];
  const emergencyFundScore = emergencyGoal ? Math.round(emergencyGoal.progressPercent) : 70;
  const savingsProgressScore = Math.min(100, Math.max(20, Math.round(savingsRate * 1.6)));
  const overBudgetCount = budgets.filter((b) => b.state === "exceeded").length;
  const budgetDisciplineScore =
    budgets.length > 0
      ? Math.max(40, Math.min(100, Math.round(100 - overBudgetCount * 12 - Math.max(0, budgetUtilizationPercent - 80) * 2)))
      : 82;
  const spendConsistencyScore = expenseDeltaPercent <= 0 ? 91 : Math.max(60, Math.round(90 - expenseDeltaPercent));
  const healthScore = Math.round(
    (savingsProgressScore + budgetDisciplineScore + emergencyFundScore + spendConsistencyScore) / 4
  );

  const recentTransactions: TransactionWithMeta[] = periodTxs.slice(0, 6).map((tx) => {
    const cat = categoriesMap.get(tx.categoryId);
    const acc = accountsMap.get(tx.accountId);
    return {
      id: tx.id,
      workspaceId: tx.workspaceId,
      accountId: tx.accountId,
      accountName: acc?.name ?? "Account",
      categoryId: tx.categoryId,
      categoryName: cat?.name ?? "Category",
      categoryColor: cat?.color ?? "#0866FF",
      type: tx.type,
      amount: tx.amount,
      description: tx.description,
      merchant: tx.merchant,
      paymentMethod: tx.paymentMethod,
      status: tx.status,
      date: tx.date,
      notes: tx.notes,
      isRecurring: tx.isRecurring,
    };
  });

  const topCat = spendingBreakdown[0];
  const highlightInsight =
    netCashFlow >= 0
      ? {
          headline: "You're saving smarter.",
          body: `Your ${savingsRate.toFixed(1)}% savings rate added ${formatIDR(netCashFlow)} this month. Top expense: ${topCat?.categoryName ?? "Housing"} (${formatIDR(topCat?.amount ?? 0)}).`,
        }
      : {
          headline: "Expenses exceeded income.",
          body: `Outflows exceeded inflows by ${formatIDR(Math.abs(netCashFlow))}. Review ${topCat?.categoryName ?? "top categories"} to restore positive net cash flow.`,
        };

  let businessMetrics: DashboardSummary["businessMetrics"];
  if (workspace.type === "business") {
    const invs = listInvoicesWithItems(workspaceId, db);
    const nonDraft = invs.filter((i) => i.status !== "draft");
    const paidInvoicesTotal = sumRupiah(
      nonDraft.filter((i) => i.status === "paid").map((i) => i.totalAmount)
    );
    const openInvs = nonDraft.filter((i) => i.status === "pending" || i.status === "overdue");
    const overdueInvs = nonDraft.filter((i) => i.status === "overdue");
    const openArTotal = sumRupiah(openInvs.map((i) => i.totalAmount));
    const overdueTotal = sumRupiah(overdueInvs.map((i) => i.totalAmount));
    const profitMarginPercent =
      totalIncome > 0 ? Math.round((netCashFlow * 1000) / totalIncome) / 10 : 0;

    businessMetrics = {
      paidInvoicesTotal,
      openArTotal,
      overdueTotal,
      overdueCount: overdueInvs.length,
      openInvoiceCount: openInvs.length,
      profitMarginPercent,
      upcomingApTotal: 12200000,
      clientContributions: listClientsWithTotals(workspaceId, db),
      recentInvoices: invs.slice(0, 6),
    };
  }

  return {
    workspace: {
      id: workspace.id,
      name: workspace.name,
      type: workspace.type,
      currency: workspace.currency,
      isShowcase: workspace.isShowcase,
    },
    period,
    totalBalance,
    openingBalance,
    closingBalance,
    activeAccountCount: activeAccounts.length,
    totalIncome,
    totalExpenses,
    netCashFlow,
    savingsRate,
    incomeSourceCount: incomeBreakdown.length,
    totalBudgetAllocated,
    budgetUtilizationPercent,
    incomeDeltaPercent,
    expenseDeltaPercent,
    netDeltaAmount,
    periodTransactionCount: periodTxs.length,
    monthlySeries,
    spendingBreakdown,
    incomeBreakdown,
    recentTransactions,
    financialHealth: {
      score: healthScore,
      savingsProgress: savingsProgressScore,
      budgetDiscipline: budgetDisciplineScore,
      emergencyFund: emergencyFundScore,
      spendConsistency: spendConsistencyScore,
    },
    highlightInsight,
    businessMetrics,
  };
}

export function listBills(workspaceId: string, db: DbInstance = getDb()) {
  return db
    .select()
    .from(schema.recurringBills)
    .where(eq(schema.recurringBills.workspaceId, workspaceId))
    .orderBy(schema.recurringBills.dueDay)
    .all();
}

export function toggleBillStatus(
  id: string,
  workspaceId: string,
  status: "upcoming" | "paid" | "reminder",
  db: DbInstance = getDb()
) {
  const existing = db
    .select()
    .from(schema.recurringBills)
    .where(and(eq(schema.recurringBills.id, id), eq(schema.recurringBills.workspaceId, workspaceId)))
    .get();
  if (!existing) throw new Error("Bill not found");
  db.update(schema.recurringBills).set({ status }).where(eq(schema.recurringBills.id, id)).run();
  return { id, status };
}

export function listDebts(workspaceId: string, db: DbInstance = getDb()) {
  return db
    .select()
    .from(schema.debts)
    .where(eq(schema.debts.workspaceId, workspaceId))
    .all();
}

export function recordDebtPayment(
  id: string,
  workspaceId: string,
  paymentAmount: number,
  db: DbInstance = getDb()
) {
  const safe = assertPositiveRupiah(paymentAmount, "debt payment");
  const existing = db
    .select()
    .from(schema.debts)
    .where(and(eq(schema.debts.id, id), eq(schema.debts.workspaceId, workspaceId)))
    .get();
  if (!existing) throw new Error("Debt obligation not found");

  const nextRemaining = Math.max(0, existing.remainingPrincipal - safe);
  const nextPaid = Math.min(existing.installmentsTotal, existing.installmentsPaid + 1);

  db.update(schema.debts)
    .set({
      remainingPrincipal: nextRemaining,
      installmentsPaid: nextPaid,
    })
    .where(eq(schema.debts.id, id))
    .run();

  return { id, remainingPrincipal: nextRemaining, installmentsPaid: nextPaid };
}

export function exportTransactionsCsv(
  workspaceId: string,
  filter: TransactionFilter = {},
  db: DbInstance = getDb()
): string {
  const { items } = listTransactions(workspaceId, { ...filter, page: 1, pageSize: 1000 }, db);
  const escapeCsv = (val: string) => {
    if (val.includes(",") || val.includes('"') || val.includes("\n")) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };
  const header = [
    "Date",
    "Type",
    "Description",
    "Merchant",
    "Category",
    "Account",
    "Payment Method",
    "Status",
    "Amount (IDR)",
    "Notes",
  ].join(",");

  const rows = items.map((t) =>
    [
      t.date,
      t.type,
      escapeCsv(t.description),
      escapeCsv(t.merchant),
      escapeCsv(t.categoryName),
      escapeCsv(t.accountName),
      escapeCsv(t.paymentMethod),
      t.status,
      String(t.type === "expense" ? -t.amount : t.amount),
      escapeCsv(t.notes),
    ].join(",")
  );

  return [header, ...rows].join("\n");
}

export function getGlobalSearchResults(
  workspaceId: string,
  query: string,
  db: DbInstance = getDb()
) {
  const q = query.trim().toLowerCase();
  const txList = listTransactions(workspaceId, { search: q, page: 1, pageSize: 6 }, db).items;
  const budgets = getBudgetsWithSpending(workspaceId, "2026-11", db).filter(
    (b) => !q || b.categoryName.toLowerCase().includes(q)
  );
  const goals = listSavingsGoals(workspaceId, db).filter(
    (g) => !q || g.name.toLowerCase().includes(q)
  );
  const invoices = listInvoicesWithItems(
    workspaceId.startsWith("showcase-") ? "showcase-business" : "business",
    db
  ).filter(
    (i) =>
      !q ||
      i.invoiceNumber.toLowerCase().includes(q) ||
      i.clientName.toLowerCase().includes(q) ||
      i.projectTitle.toLowerCase().includes(q)
  );

  return {
    transactions: txList,
    budgets: budgets.slice(0, 4),
    goals: goals.slice(0, 4),
    invoices: invoices.slice(0, 4),
  };
}

export function getPreferences(db: DbInstance = getDb()) {
  const row = db
    .select()
    .from(schema.userPreferences)
    .where(eq(schema.userPreferences.id, "pref-demo"))
    .get();
  if (!row) {
    return {
      theme: "light" as const,
      sidebarCollapsed: false,
      activeWorkspaceId: "personal" as const,
      currency: "IDR",
      dateFormat: "DD MMM YYYY",
      aiPermissions: {
        personalTransactions: true,
        monthlyBudgets: true,
        savingsGoals: true,
        businessWorkspace: false,
      },
    };
  }
  return {
    theme: row.theme,
    sidebarCollapsed: row.sidebarCollapsed,
    activeWorkspaceId: row.activeWorkspaceId,
    currency: row.currency,
    dateFormat: row.dateFormat,
    aiPermissions: JSON.parse(row.aiPermissionsJson),
  };
}

export function updatePreferences(
  patch: Partial<{
    theme: "light" | "dark" | "system";
    sidebarCollapsed: boolean;
    activeWorkspaceId: string;
    currency: string;
    dateFormat: string;
    aiPermissions: Record<string, boolean>;
  }>,
  db: DbInstance = getDb()
) {
  const current = getPreferences(db);
  const next = {
    theme: patch.theme ?? current.theme,
    sidebarCollapsed: patch.sidebarCollapsed ?? current.sidebarCollapsed,
    activeWorkspaceId: patch.activeWorkspaceId ?? current.activeWorkspaceId,
    currency: patch.currency ?? current.currency,
    dateFormat: patch.dateFormat ?? current.dateFormat,
    aiPermissionsJson: JSON.stringify(patch.aiPermissions ?? current.aiPermissions),
    updatedAt: new Date().toISOString(),
  };

  db.update(schema.userPreferences)
    .set(next)
    .where(eq(schema.userPreferences.id, "pref-demo"))
    .run();

  return getPreferences(db);
}
