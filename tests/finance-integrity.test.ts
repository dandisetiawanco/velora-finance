import { describe, it, expect, beforeEach } from "vitest";
import { createInMemoryDb } from "@/db/client";
import { seedAllWorkspaces } from "@/db/seed-data";
import {
  calculateInvoiceTotals,
  calculateNetCashFlow,
  calculateSavingsRatePercent,
  calculateUtilizationPercent,
  formatIDR,
} from "@/lib/money";
import {
  createBudget,
  createInvoice,
  createTransaction,
  createTransfer,
  deleteTransaction,
  getAccounts,
  getBudgetsWithSpending,
  getDashboardSummary,
  listInvoicesWithItems,
  listSavingsGoals,
  listTransactions,
  recordSavingsContribution,
  updateTransaction,
} from "@/services/finance-service";
import { RuleBasedIntelligenceProvider } from "@/services/intelligence-service";

describe("VELORA Financial Calculation & Integrity Suite", () => {
  let ctx: ReturnType<typeof createInMemoryDb>;

  beforeEach(() => {
    ctx = createInMemoryDb();
    seedAllWorkspaces(ctx.db, ctx.sqlite);
  });

  it("reconciles seeded flagship personal dashboard totals exactly to FigCraft spec", () => {
    const summary = getDashboardSummary("personal", "2026-11", 6, ctx.db);
    expect(summary.totalBalance).toBe(48_650_000);
    expect(summary.openingBalance).toBe(38_450_000);
    expect(summary.closingBalance).toBe(48_650_000);
    expect(summary.totalIncome).toBe(18_450_000);
    expect(summary.totalExpenses).toBe(8_250_000);
    expect(summary.netCashFlow).toBe(10_200_000);
    expect(summary.savingsRate).toBe(55.3);
    expect(summary.totalBudgetAllocated).toBe(10_000_000);
    expect(summary.budgetUtilizationPercent).toBe(82.5);
    expect(summary.activeAccountCount).toBe(5);
    expect(formatIDR(summary.totalBalance)).toBe("Rp 48.650.000");
  });

  it("updates balances, expenses, net cash flow, and budget utilization atomically when adding, editing, and deleting a transaction", () => {
    const before = getDashboardSummary("personal", "2026-11", 6, ctx.db);
    const created = createTransaction(
      {
        workspaceId: "personal",
        accountId: "acc-p-wallet",
        categoryId: "cat-p-food",
        type: "expense",
        amount: 250_000,
        description: "Client Coffee Meeting",
        date: "2026-11-30",
        paymentMethod: "QRIS",
      },
      ctx.db,
      ctx.sqlite
    );

    const afterAdd = getDashboardSummary("personal", "2026-11", 6, ctx.db);
    expect(afterAdd.totalExpenses).toBe(before.totalExpenses + 250_000);
    expect(afterAdd.netCashFlow).toBe(before.netCashFlow - 250_000);
    expect(afterAdd.totalBalance).toBe(before.totalBalance - 250_000);

    const foodBudgetAfterAdd = getBudgetsWithSpending("personal", "2026-11", ctx.db).find(
      (b) => b.categoryId === "cat-p-food"
    );
    expect(foodBudgetAfterAdd?.spent).toBe(2_100_000);
    expect(foodBudgetAfterAdd?.utilizationPercent).toBe(105);
    expect(foodBudgetAfterAdd?.state).toBe("exceeded");

    // Edit transaction amount from 250k to 100k
    updateTransaction(created.id, "personal", { amount: 100_000 }, ctx.db, ctx.sqlite);
    const afterEdit = getDashboardSummary("personal", "2026-11", 6, ctx.db);
    expect(afterEdit.totalExpenses).toBe(before.totalExpenses + 100_000);
    expect(afterEdit.totalBalance).toBe(before.totalBalance - 100_000);

    // Delete transaction and verify exact restoration
    deleteTransaction(created.id, "personal", ctx.db, ctx.sqlite);
    const afterDelete = getDashboardSummary("personal", "2026-11", 6, ctx.db);
    expect(afterDelete.totalExpenses).toBe(before.totalExpenses);
    expect(afterDelete.totalBalance).toBe(before.totalBalance);
    expect(afterDelete.netCashFlow).toBe(before.netCashFlow);
  });

  it("executes account transfers atomically without inflating income or expenses", () => {
    const beforeSummary = getDashboardSummary("personal", "2026-11", 6, ctx.db);
    const beforeAccounts = getAccounts("personal", false, ctx.db);
    const mainBefore = beforeAccounts.find((a) => a.id === "acc-p-main")!.balance;
    const walletBefore = beforeAccounts.find((a) => a.id === "acc-p-wallet")!.balance;

    createTransfer(
      {
        workspaceId: "personal",
        fromAccountId: "acc-p-main",
        toAccountId: "acc-p-wallet",
        amount: 1_500_000,
        date: "2026-11-30",
        notes: "Monthly QRIS refill",
      },
      ctx.db,
      ctx.sqlite
    );

    const afterAccounts = getAccounts("personal", false, ctx.db);
    expect(afterAccounts.find((a) => a.id === "acc-p-main")!.balance).toBe(mainBefore - 1_500_000);
    expect(afterAccounts.find((a) => a.id === "acc-p-wallet")!.balance).toBe(
      walletBefore + 1_500_000
    );

    const afterSummary = getDashboardSummary("personal", "2026-11", 6, ctx.db);
    expect(afterSummary.totalBalance).toBe(beforeSummary.totalBalance);
    expect(afterSummary.totalIncome).toBe(beforeSummary.totalIncome);
    expect(afterSummary.totalExpenses).toBe(beforeSummary.totalExpenses);

    // Prevent invalid self-transfer and overdraft
    expect(() =>
      createTransfer(
        {
          workspaceId: "personal",
          fromAccountId: "acc-p-main",
          toAccountId: "acc-p-main",
          amount: 100_000,
          date: "2026-11-30",
        },
        ctx.db,
        ctx.sqlite
      )
    ).toThrow();

    expect(() =>
      createTransfer(
        {
          workspaceId: "personal",
          fromAccountId: "acc-p-petty",
          toAccountId: "acc-p-main",
          amount: 99_000_000,
          date: "2026-11-30",
        },
        ctx.db,
        ctx.sqlite
      )
    ).toThrow(/Insufficient balance/);
  });

  it("tracks savings goal contributions and withdrawals without counting contributions as expenses", () => {
    const beforeSummary = getDashboardSummary("personal", "2026-11", 6, ctx.db);
    const res = recordSavingsContribution(
      "goal-p-emergency",
      {
        workspaceId: "personal",
        accountId: "acc-p-main",
        type: "contribution",
        amount: 2_000_000,
        date: "2026-11-30",
        notes: "November top-up",
      },
      ctx.db,
      ctx.sqlite
    );

    expect(res.currentAmount).toBe(38_000_000);
    expect(res.completed).toBe(false);

    const afterSummary = getDashboardSummary("personal", "2026-11", 6, ctx.db);
    expect(afterSummary.totalExpenses).toBe(beforeSummary.totalExpenses);

    // Complete goal with remaining 12M
    const resComplete = recordSavingsContribution(
      "goal-p-emergency",
      {
        workspaceId: "personal",
        accountId: null,
        type: "contribution",
        amount: 12_000_000,
        date: "2026-11-30",
      },
      ctx.db,
      ctx.sqlite
    );
    expect(resComplete.completed).toBe(true);
    const goal = listSavingsGoals("personal", ctx.db).find((g) => g.id === "goal-p-emergency");
    expect(goal?.status).toBe("completed");
    expect(goal?.progressPercent).toBe(100);
  });

  it("calculates exact integer invoice totals (subtotal, discount, taxable base, PPN VAT, grand total)", () => {
    const totals = calculateInvoiceTotals(
      [
        { quantity: 1, unitPrice: 12_000_000 },
        { quantity: 2, unitPrice: 2_800_000 },
      ],
      5,
      11
    );

    expect(totals.subtotal).toBe(17_600_000);
    expect(totals.discountAmount).toBe(880_000);
    expect(totals.taxableBase).toBe(16_720_000);
    expect(totals.taxAmount).toBe(1_839_200);
    expect(totals.totalAmount).toBe(18_559_200);

    const created = createInvoice(
      {
        workspaceId: "business",
        clientId: "cli-nusantara",
        invoiceNumber: "INV-2026-099",
        projectTitle: "Architecture Review",
        issueDate: "2026-11-30",
        dueDate: "2026-12-14",
        discountPercent: 5,
        taxPercent: 11,
        items: [
          { description: "Design System Audit", quantity: 1, unitPrice: 12_000_000 },
          { description: "Handoff Workshop", quantity: 2, unitPrice: 2_800_000 },
        ],
      },
      ctx.db,
      ctx.sqlite
    );
    expect(created.totals.totalAmount).toBe(18_559_200);
    const fetched = listInvoicesWithItems("business", ctx.db).find((i) => i.id === created.id);
    expect(fetched?.totalAmount).toBe(18_559_200);
  });

  it("strictly isolates personal, business, and showcase workspaces", () => {
    const personalSummary = getDashboardSummary("personal", "2026-11", 6, ctx.db);
    const businessSummary = getDashboardSummary("business", "2026-11", 6, ctx.db);
    const showcaseSummary = getDashboardSummary("showcase-personal", "2026-11", 6, ctx.db);

    expect(businessSummary.totalIncome).toBe(142_800_000);
    expect(businessSummary.totalExpenses).toBe(58_400_000);
    expect(businessSummary.netCashFlow).toBe(84_400_000);
    expect(businessSummary.businessMetrics?.paidInvoicesTotal).toBe(108_300_000);
    expect(businessSummary.businessMetrics?.openArTotal).toBe(34_500_000);

    // Adding a transaction in showcase-personal never affects personal workspace
    createTransaction(
      {
        workspaceId: "showcase-personal",
        accountId: "showcase-acc-p-wallet",
        categoryId: "showcase-cat-p-food",
        type: "expense",
        amount: 500_000,
        description: "Showcase Demo Coffee",
        date: "2026-11-30",
      },
      ctx.db,
      ctx.sqlite
    );

    const personalAfter = getDashboardSummary("personal", "2026-11", 6, ctx.db);
    const showcaseAfter = getDashboardSummary("showcase-personal", "2026-11", 6, ctx.db);
    expect(personalAfter.totalExpenses).toBe(personalSummary.totalExpenses);
    expect(showcaseAfter.totalExpenses).toBe(showcaseSummary.totalExpenses + 500_000);

    // Cross-workspace account usage must be rejected
    expect(() =>
      createTransaction(
        {
          workspaceId: "personal",
          accountId: "acc-b-main",
          categoryId: "cat-p-food",
          type: "expense",
          amount: 100_000,
          description: "Cross workspace attempt",
          date: "2026-11-30",
        },
        ctx.db,
        ctx.sqlite
      )
    ).toThrow(/Account not found/);

    // Personal transactions never leak business records
    const personalTxs = listTransactions("personal", { pageSize: 100 }, ctx.db);
    expect(personalTxs.items.every((t) => t.workspaceId === "personal")).toBe(true);
  });

  it("computes budget utilization and rule-based intelligence insights accurately", async () => {
    expect(calculateNetCashFlow(18_450_000, 8_250_000)).toBe(10_200_000);
    expect(calculateSavingsRatePercent(18_450_000, 8_250_000)).toBe(55.3);
    expect(calculateUtilizationPercent(1_850_000, 2_000_000)).toBe(92.5);

    createBudget(
      {
        workspaceId: "personal",
        categoryId: "cat-p-food",
        period: "2026-11",
        amount: 2_500_000,
      },
      ctx.db
    );
    const updatedFood = getBudgetsWithSpending("personal", "2026-11", ctx.db).find(
      (b) => b.categoryId === "cat-p-food"
    );
    expect(updatedFood?.utilizationPercent).toBe(74);
    expect(updatedFood?.state).toBe("normal");

    const intel = new RuleBasedIntelligenceProvider(ctx.db);
    const resp = await intel.answerQuery({
      workspaceId: "personal",
      query: "Where did most of my money go this month?",
      period: "2026-11",
      permissions: {
        personalTransactions: true,
        monthlyBudgets: true,
        savingsGoals: true,
        businessWorkspace: false,
      },
    });
    expect(resp.providerMode).toBe("rule-based-preview");
    expect(resp.findings[0]?.label).toBe("Housing & Rent");
    expect(resp.findings[0]?.amount).toBe(2_800_000);

    const blockedBiz = await intel.answerQuery({
      workspaceId: "personal",
      query: "Summarize my business cash flow",
      period: "2026-11",
      permissions: {
        personalTransactions: true,
        monthlyBudgets: true,
        savingsGoals: true,
        businessWorkspace: false,
      },
    });
    expect(blockedBiz.permissionBlocked).toBe(true);
  });
});
