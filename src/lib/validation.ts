import { z } from "zod";

export const workspaceIdSchema = z.enum([
  "personal",
  "business",
  "showcase-personal",
  "showcase-business",
]);

export const transactionCreateSchema = z.object({
  workspaceId: workspaceIdSchema.default("personal"),
  accountId: z.string().min(1, "Select an account"),
  categoryId: z.string().min(1, "Select a category"),
  type: z.enum(["income", "expense"]),
  amount: z.number().int("Amount must be a whole IDR integer").positive("Amount must be greater than Rp 0"),
  description: z.string().trim().min(2, "Enter a description (at least 2 characters)").max(160),
  merchant: z.string().trim().max(120).optional().default(""),
  paymentMethod: z.enum(["Transfer", "QRIS", "Card", "Cash", "Virtual Account"]).default("Transfer"),
  status: z.enum(["cleared", "pending", "recurring"]).default("cleared"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format"),
  notes: z.string().max(400).optional().default(""),
  isRecurring: z.boolean().optional().default(false),
});

export const transactionUpdateSchema = transactionCreateSchema.partial().extend({
  id: z.string().min(1),
});

export const accountCreateSchema = z.object({
  workspaceId: workspaceIdSchema.default("personal"),
  name: z.string().trim().min(2, "Account name is required").max(80),
  type: z.enum(["cash", "bank", "digital_wallet", "savings", "business", "credit_card"]),
  refCode: z.string().trim().max(40).optional().default(""),
  subtitle: z.string().trim().max(120).optional().default("Manual ledger"),
  openingBalance: z.number().int("Opening balance must be a whole IDR integer").min(0, "Opening balance cannot be negative"),
  creditLimit: z.number().int().min(0).nullable().optional(),
  includeInTotal: z.boolean().optional().default(true),
  color: z.string().max(24).optional().default("#0866FF"),
});

export const accountUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  subtitle: z.string().trim().max(120).optional(),
  refCode: z.string().trim().max(40).optional(),
  isArchived: z.boolean().optional(),
  includeInTotal: z.boolean().optional(),
});

export const transferCreateSchema = z
  .object({
    workspaceId: workspaceIdSchema.default("personal"),
    fromAccountId: z.string().min(1, "Select source account"),
    toAccountId: z.string().min(1, "Select destination account"),
    amount: z.number().int().positive("Transfer amount must be greater than Rp 0"),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    notes: z.string().max(240).optional().default(""),
  })
  .refine((data) => data.fromAccountId !== data.toAccountId, {
    message: "Source and destination accounts must be different",
    path: ["toAccountId"],
  });

export const budgetCreateSchema = z.object({
  workspaceId: workspaceIdSchema.default("personal"),
  categoryId: z.string().min(1, "Select a spending category"),
  period: z.string().regex(/^\d{4}-\d{2}$/, "Period must use YYYY-MM format"),
  amount: z.number().int().min(10000, "Enter an amount greater than Rp 10.000 to create a budget"),
  alertThreshold: z.number().int().min(50).max(100).default(85),
  rollover: z.boolean().optional().default(false),
  notes: z.string().max(200).optional().default(""),
});

export const budgetUpdateSchema = z.object({
  amount: z.number().int().min(10000).optional(),
  alertThreshold: z.number().int().min(50).max(100).optional(),
  rollover: z.boolean().optional(),
  notes: z.string().max(200).optional(),
});

export const goalCreateSchema = z.object({
  workspaceId: workspaceIdSchema.default("personal"),
  name: z.string().trim().min(2, "Goal name is required").max(80),
  targetAmount: z.number().int().positive("Target amount must be greater than Rp 0"),
  currentAmount: z.number().int().min(0).optional().default(0),
  monthlyPace: z.number().int().min(0).optional().default(1000000),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  color: z.string().max(24).optional().default("#0866FF"),
  icon: z.string().max(32).optional().default("target"),
});

export const goalUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  targetAmount: z.number().int().positive().optional(),
  monthlyPace: z.number().int().min(0).optional(),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  status: z.enum(["active", "completed", "archived"]).optional(),
});

export const goalContributionSchema = z.object({
  workspaceId: workspaceIdSchema.default("personal"),
  accountId: z.string().min(1).nullable().optional(),
  type: z.enum(["contribution", "withdrawal"]).default("contribution"),
  amount: z.number().int().positive("Contribution amount must be greater than Rp 0"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(200).optional().default(""),
});

export const invoiceItemSchema = z.object({
  description: z.string().trim().min(2, "Item description is required").max(160),
  quantity: z.number().int().positive("Quantity must be at least 1"),
  unitPrice: z.number().int().min(0, "Unit price cannot be negative"),
});

export const invoiceCreateSchema = z.object({
  workspaceId: workspaceIdSchema.default("business"),
  clientId: z.string().min(1, "Select a client"),
  invoiceNumber: z.string().trim().min(3).max(40),
  projectTitle: z.string().trim().min(2).max(120),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["draft", "pending", "paid", "overdue"]).default("draft"),
  discountPercent: z.number().int().min(0).max(100).default(0),
  taxPercent: z.number().int().min(0).max(100).default(11),
  notes: z.string().max(400).optional().default(""),
  items: z.array(invoiceItemSchema).min(1, "Add at least one line item"),
});

export const invoiceStatusUpdateSchema = z.object({
  status: z.enum(["draft", "pending", "paid", "overdue"]),
  paidDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export const preferencesUpdateSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).optional(),
  sidebarCollapsed: z.boolean().optional(),
  activeWorkspaceId: workspaceIdSchema.optional(),
  currency: z.enum(["IDR", "USD", "SGD", "EUR"]).optional(),
  dateFormat: z.string().max(32).optional(),
  aiPermissions: z
    .object({
      personalTransactions: z.boolean(),
      monthlyBudgets: z.boolean(),
      savingsGoals: z.boolean(),
      businessWorkspace: z.boolean(),
    })
    .optional(),
});
