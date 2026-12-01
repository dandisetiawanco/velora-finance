export type WorkspaceId = "personal" | "business" | "showcase-personal" | "showcase-business";
export type WorkspaceType = "personal" | "business";
export type ThemeMode = "light" | "dark" | "system";

export interface AiPermissions {
  personalTransactions: boolean;
  monthlyBudgets: boolean;
  savingsGoals: boolean;
  businessWorkspace: boolean;
}

export interface AccountRecord {
  id: string;
  workspaceId: string;
  name: string;
  type: "cash" | "bank" | "digital_wallet" | "savings" | "business" | "credit_card";
  refCode: string;
  subtitle: string;
  openingBalance: number;
  balance: number;
  creditLimit: number | null;
  includeInTotal: boolean;
  isArchived: boolean;
  color: string;
  lastEntryText?: string;
}

export interface CategoryRecord {
  id: string;
  workspaceId: string;
  name: string;
  type: "income" | "expense";
  color: string;
  icon: string;
  sortOrder: number;
}

export interface TransactionWithMeta {
  id: string;
  workspaceId: string;
  accountId: string;
  accountName: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  type: "income" | "expense";
  amount: number;
  description: string;
  merchant: string;
  paymentMethod: string;
  status: "cleared" | "pending" | "recurring";
  date: string;
  notes: string;
  isRecurring: boolean;
}

export interface TransferWithMeta {
  id: string;
  workspaceId: string;
  fromAccountId: string;
  fromAccountName: string;
  toAccountId: string;
  toAccountName: string;
  amount: number;
  date: string;
  notes: string;
}

export interface BudgetWithUsage {
  id: string;
  workspaceId: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  period: string;
  amount: number;
  spent: number;
  remaining: number;
  utilizationPercent: number;
  alertThreshold: number;
  rollover: boolean;
  notes: string;
  state: "normal" | "near_limit" | "exceeded" | "fixed";
}

export interface SavingsGoalRecord {
  id: string;
  workspaceId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  remainingAmount: number;
  progressPercent: number;
  monthlyPace: number;
  targetDate: string;
  color: string;
  icon: string;
  status: "active" | "completed" | "archived";
  completedAt: string | null;
}

export interface InvoiceItemRecord {
  id: string;
  invoiceId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  sortOrder: number;
}

export interface InvoiceWithClient {
  id: string;
  workspaceId: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
  clientAddress: string;
  clientCity: string;
  invoiceNumber: string;
  projectTitle: string;
  issueDate: string;
  dueDate: string;
  paidDate: string | null;
  status: "draft" | "pending" | "paid" | "overdue";
  discountPercent: number;
  taxPercent: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  notes: string;
  items: InvoiceItemRecord[];
}

export interface ClientWithTotals {
  id: string;
  workspaceId: string;
  name: string;
  contactEmail: string;
  address: string;
  city: string;
  retainerType: string;
  status: "active" | "inactive";
  totalBilled: number;
  openAr: number;
  revenueSharePercent: number;
  invoiceCount: number;
}

export interface MonthlyCashFlowPoint {
  period: string;
  label: string;
  income: number;
  expenses: number;
  net: number;
  closingBalance: number;
  isActive: boolean;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  categoryName: string;
  color: string;
  amount: number;
  percent: number;
}

export interface DashboardSummary {
  workspace: {
    id: string;
    name: string;
    type: WorkspaceType;
    currency: string;
    isShowcase: boolean;
  };
  period: string;
  totalBalance: number;
  openingBalance: number;
  closingBalance: number;
  activeAccountCount: number;
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  savingsRate: number;
  incomeSourceCount: number;
  totalBudgetAllocated: number;
  budgetUtilizationPercent: number;
  incomeDeltaPercent: number;
  expenseDeltaPercent: number;
  netDeltaAmount: number;
  periodTransactionCount: number;
  monthlySeries: MonthlyCashFlowPoint[];
  spendingBreakdown: CategoryBreakdownItem[];
  incomeBreakdown: CategoryBreakdownItem[];
  recentTransactions: TransactionWithMeta[];
  financialHealth: {
    score: number;
    savingsProgress: number;
    budgetDiscipline: number;
    emergencyFund: number;
    spendConsistency: number;
  };
  highlightInsight: {
    headline: string;
    body: string;
  };
  businessMetrics?: {
    paidInvoicesTotal: number;
    openArTotal: number;
    overdueTotal: number;
    overdueCount: number;
    openInvoiceCount: number;
    profitMarginPercent: number;
    upcomingApTotal: number;
    clientContributions: ClientWithTotals[];
    recentInvoices: InvoiceWithClient[];
  };
}
