import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  displayName: text("display_name").notNull(),
  email: text("email").notNull().unique(),
  initials: text("initials").notNull(),
  roleLabel: text("role_label").notNull(),
  isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull(),
});

export const workspaces = sqliteTable("workspaces", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: text("type", { enum: ["personal", "business"] }).notNull(),
  currency: text("currency").notNull().default("IDR"),
  isShowcase: integer("is_showcase", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
});

export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: text("type", {
    enum: ["cash", "bank", "digital_wallet", "savings", "business", "credit_card"],
  }).notNull(),
  refCode: text("ref_code").notNull().default(""),
  subtitle: text("subtitle").notNull().default(""),
  openingBalance: integer("opening_balance").notNull().default(0),
  balance: integer("balance").notNull().default(0),
  creditLimit: integer("credit_limit"),
  includeInTotal: integer("include_in_total", { mode: "boolean" }).notNull().default(true),
  isArchived: integer("is_archived", { mode: "boolean" }).notNull().default(false),
  color: text("color").notNull().default("#0866FF"),
  createdAt: text("created_at").notNull(),
});

export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: text("type", { enum: ["income", "expense"] }).notNull(),
  color: text("color").notNull(),
  icon: text("icon").notNull().default("tag"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const transactions = sqliteTable("transactions", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  accountId: text("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "restrict" }),
  categoryId: text("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "restrict" }),
  type: text("type", { enum: ["income", "expense"] }).notNull(),
  amount: integer("amount").notNull(),
  description: text("description").notNull(),
  merchant: text("merchant").notNull().default(""),
  paymentMethod: text("payment_method").notNull().default("Transfer"),
  status: text("status", { enum: ["cleared", "pending", "recurring"] })
    .notNull()
    .default("cleared"),
  date: text("date").notNull(),
  notes: text("notes").notNull().default(""),
  isRecurring: integer("is_recurring", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
});

export const transfers = sqliteTable("transfers", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  fromAccountId: text("from_account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "restrict" }),
  toAccountId: text("to_account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "restrict" }),
  amount: integer("amount").notNull(),
  date: text("date").notNull(),
  notes: text("notes").notNull().default(""),
  createdAt: text("created_at").notNull(),
});

export const budgets = sqliteTable("budgets", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  categoryId: text("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "cascade" }),
  period: text("period").notNull(),
  amount: integer("amount").notNull(),
  alertThreshold: integer("alert_threshold").notNull().default(85),
  rollover: integer("rollover", { mode: "boolean" }).notNull().default(false),
  notes: text("notes").notNull().default(""),
  createdAt: text("created_at").notNull(),
});

export const savingsGoals = sqliteTable("savings_goals", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  targetAmount: integer("target_amount").notNull(),
  currentAmount: integer("current_amount").notNull().default(0),
  monthlyPace: integer("monthly_pace").notNull().default(0),
  targetDate: text("target_date").notNull(),
  color: text("color").notNull().default("#0866FF"),
  icon: text("icon").notNull().default("target"),
  status: text("status", { enum: ["active", "completed", "archived"] })
    .notNull()
    .default("active"),
  completedAt: text("completed_at"),
  createdAt: text("created_at").notNull(),
});

export const savingsContributions = sqliteTable("savings_contributions", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  goalId: text("goal_id")
    .notNull()
    .references(() => savingsGoals.id, { onDelete: "cascade" }),
  accountId: text("account_id").references(() => accounts.id, { onDelete: "set null" }),
  type: text("type", { enum: ["contribution", "withdrawal"] }).notNull().default("contribution"),
  amount: integer("amount").notNull(),
  date: text("date").notNull(),
  notes: text("notes").notNull().default(""),
  createdAt: text("created_at").notNull(),
});

export const clients = sqliteTable("clients", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  contactEmail: text("contact_email").notNull(),
  address: text("address").notNull().default(""),
  city: text("city").notNull().default("Jakarta"),
  retainerType: text("retainer_type").notNull().default("Retainer"),
  status: text("status", { enum: ["active", "inactive"] }).notNull().default("active"),
  createdAt: text("created_at").notNull(),
});

export const invoices = sqliteTable("invoices", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  clientId: text("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "restrict" }),
  invoiceNumber: text("invoice_number").notNull(),
  projectTitle: text("project_title").notNull(),
  issueDate: text("issue_date").notNull(),
  dueDate: text("due_date").notNull(),
  paidDate: text("paid_date"),
  status: text("status", { enum: ["draft", "pending", "paid", "overdue"] })
    .notNull()
    .default("draft"),
  discountPercent: integer("discount_percent").notNull().default(0),
  taxPercent: integer("tax_percent").notNull().default(11),
  subtotal: integer("subtotal").notNull(),
  discountAmount: integer("discount_amount").notNull().default(0),
  taxAmount: integer("tax_amount").notNull().default(0),
  totalAmount: integer("total_amount").notNull(),
  notes: text("notes").notNull().default(""),
  createdAt: text("created_at").notNull(),
});

export const invoiceItems = sqliteTable("invoice_items", {
  id: text("id").primaryKey(),
  invoiceId: text("invoice_id")
    .notNull()
    .references(() => invoices.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: integer("unit_price").notNull(),
  amount: integer("amount").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const recurringBills = sqliteTable("recurring_bills", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  category: text("category").notNull(),
  amount: integer("amount").notNull(),
  dueDay: integer("due_day").notNull(),
  nextDueDate: text("next_due_date").notNull(),
  status: text("status", { enum: ["upcoming", "paid", "reminder"] })
    .notNull()
    .default("upcoming"),
  notes: text("notes").notNull().default(""),
});

export const debts = sqliteTable("debts", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  originalPrincipal: integer("original_principal").notNull(),
  remainingPrincipal: integer("remaining_principal").notNull(),
  aprBps: integer("apr_bps").notNull().default(0),
  monthlyPayment: integer("monthly_payment").notNull(),
  dueDay: integer("due_day").notNull(),
  installmentsPaid: integer("installments_paid").notNull().default(0),
  installmentsTotal: integer("installments_total").notNull().default(12),
  color: text("color").notNull().default("#0866FF"),
});

export const userPreferences = sqliteTable("user_preferences", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  theme: text("theme", { enum: ["light", "dark", "system"] }).notNull().default("light"),
  sidebarCollapsed: integer("sidebar_collapsed", { mode: "boolean" }).notNull().default(false),
  activeWorkspaceId: text("active_workspace_id").notNull().default("personal"),
  currency: text("currency").notNull().default("IDR"),
  dateFormat: text("date_format").notNull().default("DD MMM YYYY"),
  aiPermissionsJson: text("ai_permissions_json")
    .notNull()
    .default(
      '{"personalTransactions":true,"monthlyBudgets":true,"savingsGoals":true,"businessWorkspace":false}'
    ),
  updatedAt: text("updated_at").notNull(),
});
