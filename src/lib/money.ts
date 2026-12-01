/**
 * Exact integer monetary arithmetic and Indonesian Rupiah (IDR) formatting.
 * All balances, amounts, subtotals, discounts, and taxes are computed using
 * safe integer Rupiah units to prevent IEEE-754 floating-point drift.
 */

export function assertSafeRupiah(amount: number, label = "amount"): number {
  if (!Number.isFinite(amount) || !Number.isInteger(amount)) {
    throw new Error(`Invalid integer IDR ${label}: ${amount}`);
  }
  if (!Number.isSafeInteger(amount)) {
    throw new Error(`Out-of-range IDR ${label}: ${amount}`);
  }
  return amount;
}

export function assertPositiveRupiah(amount: number, label = "amount"): number {
  const safe = assertSafeRupiah(amount, label);
  if (safe <= 0) {
    throw new Error(`${label} must be greater than zero`);
  }
  return safe;
}

export function sumRupiah(amounts: readonly number[]): number {
  let total = 0;
  for (const value of amounts) {
    total += assertSafeRupiah(value);
  }
  return assertSafeRupiah(total, "sum");
}

export function calculateNetCashFlow(income: number, expenses: number): number {
  return assertSafeRupiah(assertSafeRupiah(income, "income") - assertSafeRupiah(expenses, "expenses"), "net cash flow");
}

export function calculateSavingsRatePercent(income: number, expenses: number): number {
  assertSafeRupiah(income, "income");
  assertSafeRupiah(expenses, "expenses");
  if (income <= 0) return 0;
  const net = income - expenses;
  return Math.round((net * 1000) / income) / 10;
}

export function calculateUtilizationPercent(spent: number, budgetLimit: number): number {
  assertSafeRupiah(spent, "spent");
  assertSafeRupiah(budgetLimit, "budgetLimit");
  if (budgetLimit <= 0) return 0;
  return Math.round((spent * 1000) / budgetLimit) / 10;
}

export interface InvoiceLineInput {
  quantity: number;
  unitPrice: number;
}

export interface InvoiceTotals {
  lineAmounts: number[];
  subtotal: number;
  discountAmount: number;
  taxableBase: number;
  taxAmount: number;
  totalAmount: number;
}

export function calculateInvoiceTotals(
  items: readonly InvoiceLineInput[],
  discountPercent = 0,
  taxPercent = 0
): InvoiceTotals {
  if (discountPercent < 0 || discountPercent > 100 || !Number.isInteger(discountPercent)) {
    throw new Error("Discount percentage must be an integer between 0 and 100");
  }
  if (taxPercent < 0 || taxPercent > 100 || !Number.isInteger(taxPercent)) {
    throw new Error("Tax percentage must be an integer between 0 and 100");
  }

  const lineAmounts = items.map((item, idx) => {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error(`Line item ${idx + 1} quantity must be a positive integer`);
    }
    const unit = assertSafeRupiah(item.unitPrice, `line item ${idx + 1} unitPrice`);
    if (unit < 0) {
      throw new Error(`Line item ${idx + 1} unitPrice cannot be negative`);
    }
    return assertSafeRupiah(item.quantity * unit, `line item ${idx + 1} amount`);
  });

  const subtotal = sumRupiah(lineAmounts);
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const taxableBase = assertSafeRupiah(subtotal - discountAmount, "taxableBase");
  const taxAmount = Math.round((taxableBase * taxPercent) / 100);
  const totalAmount = assertSafeRupiah(taxableBase + taxAmount, "totalAmount");

  return {
    lineAmounts,
    subtotal,
    discountAmount,
    taxableBase,
    taxAmount,
    totalAmount,
  };
}

/**
 * Formats integer Rupiah using Indonesian dot thousand separators:
 * 48650000 -> "Rp 48.650.000"
 */
export function formatIDR(amount: number, options?: { signed?: boolean; compact?: boolean }): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? "-" : options?.signed && safe > 0 ? "+" : "";

  if (options?.compact) {
    if (abs >= 1_000_000_000) {
      const val = (abs / 1_000_000_000).toFixed(2).replace(/\.00$/, "");
      return `${sign}Rp ${val}B`;
    }
    if (abs >= 1_000_000) {
      const val = (abs / 1_000_000).toFixed(2).replace(/0$/, "").replace(/\.$/, "");
      return `${sign}Rp ${val}M`;
    }
    if (abs >= 1_000) {
      const val = Math.round(abs / 1_000);
      return `${sign}Rp ${val}k`;
    }
  }

  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}Rp ${formatted}`;
}

export function formatIDRShortComma(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(2).replace(".", ",");
    return `Rp ${val}M`;
  }
  return formatIDR(amount, { compact: true });
}

export function parseRupiahInput(raw: string | number): number {
  if (typeof raw === "number") return Math.round(raw);
  const cleaned = raw.replace(/[^\d]/g, "");
  if (!cleaned) return 0;
  const parsed = Number.parseInt(cleaned, 10);
  return Number.isSafeInteger(parsed) ? parsed : 0;
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthIdx = Number.parseInt(parts[1] ?? "1", 10) - 1;
  const day = Number.parseInt(parts[2] ?? "1", 10);
  return `${months[monthIdx] ?? "Jan"} ${String(day).padStart(2, "0")}`;
}

export function formatFullDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthIdx = Number.parseInt(parts[1] ?? "1", 10) - 1;
  const day = Number.parseInt(parts[2] ?? "1", 10);
  return `${months[monthIdx] ?? "Jan"} ${String(day).padStart(2, "0")}, ${parts[0]}`;
}
