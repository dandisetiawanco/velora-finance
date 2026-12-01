import { getDb } from "@/db/client";
import { formatIDR } from "@/lib/money";
import type { AiPermissions } from "@/types/finance";
import type { IntelligenceProvider, IntelligenceResponse } from "./ai-provider";
import {
  getBudgetsWithSpending,
  getDashboardSummary,
  listBills,
  listSavingsGoals,
  type DbInstance,
} from "./finance-service";

export class RuleBasedIntelligenceProvider implements IntelligenceProvider {
  readonly id = "velora-rule-based-v1";
  readonly displayName = "Velora Intelligence Preview (Rule-Based)";

  constructor(private readonly db: DbInstance = getDb()) {}

  async answerQuery(params: {
    workspaceId: string;
    query: string;
    period: string;
    permissions: AiPermissions;
  }): Promise<IntelligenceResponse> {
    const q = params.query.trim();
    const lower = q.toLowerCase();
    const isShowcase = params.workspaceId.startsWith("showcase-");
    const businessWs = isShowcase ? "showcase-business" : "business";
    const personalWs = isShowcase ? "showcase-personal" : "personal";

    const asksBusiness =
      lower.includes("business") ||
      lower.includes("studio") ||
      lower.includes("invoice") ||
      lower.includes("client") ||
      lower.includes("ngoprek");

    if (asksBusiness && !params.permissions.businessWorkspace) {
      return {
        providerMode: "rule-based-preview",
        badgeLabel: "Permission Required",
        query: q,
        scopeLabel: "Business Workspace Locked",
        entriesInspected: 0,
        summary:
          "Business Workspace inspection is currently turned OFF in your User-Controlled Data Permissions panel.",
        findings: [],
        actionableObservation:
          "Enable Business Workspace (Studio) in the right-hand permissions panel to allow rule-based cash flow and invoice summaries.",
        disclaimer:
          "Rule-based Intelligence Preview computed locally from your SQLite ledger. Not live AI or regulated financial advice.",
        permissionBlocked: true,
      };
    }

    if (asksBusiness) {
      const biz = getDashboardSummary(businessWs, params.period, 6, this.db);
      const bm = biz.businessMetrics;
      const topClient = bm?.clientContributions[0];
      return {
        providerMode: "rule-based-preview",
        badgeLabel: "Rule-Based Intelligence Preview",
        query: q,
        scopeLabel: "Ngoprek Digital Studio Ledger",
        entriesInspected: biz.periodTransactionCount,
        summary: `In ${params.period}, Ngoprek Digital Studio recorded ${formatIDR(biz.totalIncome)} in revenue against ${formatIDR(biz.totalExpenses)} in operating expenses, yielding ${formatIDR(biz.netCashFlow)} net operating profit (${bm?.profitMarginPercent ?? 0}% margin).`,
        findings: [
          {
            rank: 1,
            label: "Paid Invoices vs Open AR",
            amount: bm?.openArTotal ?? 0,
            detail: `${formatIDR(bm?.paidInvoicesTotal ?? 0)} paid | ${formatIDR(bm?.openArTotal ?? 0)} open across ${bm?.openInvoiceCount ?? 0} invoices`,
          },
          {
            rank: 2,
            label: "Largest Client Contribution",
            amount: topClient?.totalBilled ?? 0,
            sharePercent: topClient?.revenueSharePercent,
            detail: `${topClient?.name ?? "PT Nusantara Retail"} accounts for ${topClient?.revenueSharePercent ?? 0}% of billed revenue`,
          },
          {
            rank: 3,
            label: "Overdue Receivables",
            amount: bm?.overdueTotal ?? 0,
            detail: `${bm?.overdueCount ?? 0} overdue invoice(s) requiring follow-up`,
          },
        ],
        actionableObservation:
          (bm?.overdueCount ?? 0) > 0
            ? `Prioritize collecting ${formatIDR(bm?.overdueTotal ?? 0)} in overdue invoices to lift studio operating liquidity without dipping into runway reserves.`
            : "All studio invoices are current. Consider routing surplus net profit into the 6-Month Studio Runway goal.",
        suggestedActionLabel: "Open Business Invoices",
        suggestedActionHref: "/invoices",
        disclaimer:
          "Rule-based Intelligence Preview computed directly from local SQLite business records. Not live AI or audited accounting advice.",
      };
    }

    const summary = getDashboardSummary(personalWs, params.period, 6, this.db);
    const budgets = getBudgetsWithSpending(personalWs, params.period, this.db);
    const goals = listSavingsGoals(personalWs, this.db);
    const bills = listBills(personalWs, this.db);

    if (lower.includes("subscription") || lower.includes("recurring") || lower.includes("bill")) {
      const monthlyTotal = bills.reduce((acc, b) => acc + b.amount, 0);
      const upcoming = bills.filter((b) => b.status !== "paid");
      return {
        providerMode: "rule-based-preview",
        badgeLabel: "Rule-Based Intelligence Preview",
        query: q,
        scopeLabel: "Personal Recurring Ledger",
        entriesInspected: bills.length,
        summary: `You track ${bills.length} manual recurring bills and subscriptions totaling ${formatIDR(monthlyTotal)}/month (${formatIDR(monthlyTotal * 12)}/year).`,
        findings: bills.slice(0, 4).map((b, idx) => ({
          rank: idx + 1,
          label: b.name,
          amount: b.amount,
          detail: `${b.category} | Due ${b.nextDueDate} (${b.status})`,
        })),
        actionableObservation: `${upcoming.length} bills remain due soon. Reviewing overlapping software seats could trim recurring expenses cleanly before next month.`,
        suggestedActionLabel: "Review Bills & Subscriptions",
        suggestedActionHref: "/bills",
        disclaimer:
          "Rule-based Intelligence Preview computed from local SQLite records. Not live AI or automated bank monitoring.",
      };
    }

    if (lower.includes("goal") || lower.includes("emergency") || lower.includes("december")) {
      const activeGoals = goals.filter((g) => g.status === "active");
      const totalSaved = goals.reduce((acc, g) => acc + g.currentAmount, 0);
      const totalTarget = goals.reduce((acc, g) => acc + g.targetAmount, 0);
      const completed = goals.filter((g) => g.status === "completed");
      return {
        providerMode: "rule-based-preview",
        badgeLabel: "Rule-Based Intelligence Preview",
        query: q,
        scopeLabel: "Personal Savings Goals",
        entriesInspected: goals.length,
        summary: `Across ${goals.length} savings goals, you have allocated ${formatIDR(totalSaved)} of ${formatIDR(totalTarget)} (${Math.round((totalSaved * 1000) / Math.max(1, totalTarget)) / 10}% funded). ${completed.length} goal(s) already reached 100%.`,
        findings: activeGoals.slice(0, 3).map((g, idx) => ({
          rank: idx + 1,
          label: g.name,
          amount: g.remainingAmount,
          sharePercent: g.progressPercent,
          detail: `${formatIDR(g.currentAmount)} / ${formatIDR(g.targetAmount)} (${g.progressPercent}%) | Remaining ${formatIDR(g.remainingAmount)}`,
        })),
        actionableObservation: `At your current net monthly surplus of ${formatIDR(summary.netCashFlow)}, directing Rp 3.500.000/mo toward Emergency Fund reaches 100% in roughly ${Math.max(1, Math.ceil((activeGoals[0]?.remainingAmount ?? 14000000) / 3500000))} months.`,
        suggestedActionLabel: "Open Savings Goals",
        suggestedActionHref: "/goals",
        disclaimer:
          "Rule-based Intelligence Preview computed from local SQLite goals and ledger totals. Not regulated financial advice.",
      };
    }

    if (lower.includes("save") || lower.includes("last month") || lower.includes("october")) {
      const deltaSign = summary.netDeltaAmount >= 0 ? "+" : "-";
      return {
        providerMode: "rule-based-preview",
        badgeLabel: "Rule-Based Intelligence Preview",
        query: q,
        scopeLabel: "Personal Cash Flow Comparison",
        entriesInspected: summary.periodTransactionCount,
        summary: `Your ${params.period} net savings reached ${formatIDR(summary.netCashFlow)} (${summary.savingsRate.toFixed(1)}% savings rate), which is ${deltaSign}${formatIDR(Math.abs(summary.netDeltaAmount))} compared to the prior month.`,
        findings: [
          {
            rank: 1,
            label: "Monthly Income",
            amount: summary.totalIncome,
            detail: `${summary.incomeDeltaPercent >= 0 ? "+" : ""}${summary.incomeDeltaPercent}% vs prior month`,
          },
          {
            rank: 2,
            label: "Monthly Expenses",
            amount: summary.totalExpenses,
            detail: `${summary.expenseDeltaPercent >= 0 ? "+" : ""}${summary.expenseDeltaPercent}% vs prior month (${summary.budgetUtilizationPercent}% of budget)`,
          },
          {
            rank: 3,
            label: "Net Cash Flow Added",
            amount: summary.netCashFlow,
            sharePercent: summary.savingsRate,
            detail: `Balance grew from ${formatIDR(summary.openingBalance)} to ${formatIDR(summary.closingBalance)}`,
          },
        ],
        actionableObservation: `Keeping expenses under ${formatIDR(summary.totalBudgetAllocated)} keeps your monthly savings rate above 50%.`,
        suggestedActionLabel: "Inspect Cash Flow Bridge",
        suggestedActionHref: "/cash-flow",
        disclaimer:
          "Rule-based Intelligence Preview computed directly from SQLite transactions. Not live AI or personalized investment advice.",
      };
    }

    // Default: Spending breakdown & budget diagnosis ("Where did most of my money go this month?")
    const top3 = summary.spendingBreakdown.slice(0, 3);
    const top3Percent = Math.round(top3.reduce((s, c) => s + c.percent, 0) * 10) / 10;
    const overBudget = budgets.find((b) => b.state === "exceeded");
    const nearBudget = budgets.find((b) => b.state === "near_limit");

    const observation = overBudget
      ? `${overBudget.categoryName} exceeded its ${formatIDR(overBudget.amount)} cap by ${formatIDR(Math.abs(overBudget.remaining))} (${overBudget.utilizationPercent}%). Raising next month's cap or spreading annual tool renewals prevents repeat alerts.`
      : nearBudget
      ? `${nearBudget.categoryName} is near limit at ${nearBudget.utilizationPercent}% with ${formatIDR(nearBudget.remaining)} remaining.`
      : `All ${budgets.length} monthly budgets remain within limits at ${summary.budgetUtilizationPercent}% total utilization.`;

    return {
      providerMode: "rule-based-preview",
      badgeLabel: "Rule-Based Intelligence Preview",
      query: q || "Where did most of my money go this month?",
      scopeLabel: `Personal Ledger (${summary.periodTransactionCount} entries)`,
      entriesInspected: summary.periodTransactionCount,
      summary: `In ${params.period}, your recorded expenses totaled ${formatIDR(summary.totalExpenses)} against ${formatIDR(summary.totalIncome)} in income, leaving a net cash flow of ${formatIDR(summary.netCashFlow)} (${summary.savingsRate.toFixed(1)}% savings rate). ${top3Percent}% of spending concentrated in your top three categories:`,
      findings: top3.map((cat, idx) => {
        const bdg = budgets.find((b) => b.categoryId === cat.categoryId);
        const statusNote = bdg
          ? bdg.state === "exceeded"
            ? `${bdg.utilizationPercent}% of ${formatIDR(bdg.amount)} budget (Over by ${formatIDR(Math.abs(bdg.remaining))})`
            : bdg.state === "near_limit"
            ? `${bdg.utilizationPercent}% of ${formatIDR(bdg.amount)} budget (Near Limit)`
            : `${bdg.utilizationPercent}% of ${formatIDR(bdg.amount)} budget`
          : "No monthly cap assigned";
        return {
          rank: idx + 1,
          label: cat.categoryName,
          amount: cat.amount,
          sharePercent: cat.percent,
          detail: statusNote,
        };
      }),
      actionableObservation: observation,
      suggestedActionLabel: "Adjust Monthly Budgets",
      suggestedActionHref: "/budgets",
      disclaimer:
        "Rule-based Intelligence Preview generated from live SQLite ledger calculations. Not live AI or regulated financial advice.",
    };
  }
}

export function getIntelligenceProvider(db: DbInstance = getDb()): IntelligenceProvider {
  return new RuleBasedIntelligenceProvider(db);
}
