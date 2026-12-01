import { eq } from "drizzle-orm";
import { getDb, getSqlite } from "./client";
import * as schema from "./schema";
import { calculateInvoiceTotals } from "../lib/money";

const NOW_ISO = "2026-11-30T09:00:00.000Z";

interface SeedWorkspaceOptions {
  workspacePrefix: "" | "showcase-";
}

export function seedAllWorkspaces(db = getDb(), sqlite = getSqlite()) {
  const run = sqlite.transaction(() => {
    // Ensure demo user exists
    db.insert(schema.users)
      .values({
        id: "user-demo",
        displayName: "Dandi Setiawan",
        email: "demo@ngoprekdigital.example",
        initials: "DS",
        roleLabel: "NGOPREK DIGITAL",
        isDemo: true,
        createdAt: NOW_ISO,
      })
      .onConflictDoNothing()
      .run();

    db.insert(schema.userPreferences)
      .values({
        id: "pref-demo",
        userId: "user-demo",
        theme: "light",
        sidebarCollapsed: false,
        activeWorkspaceId: "personal",
        currency: "IDR",
        dateFormat: "DD MMM YYYY",
        aiPermissionsJson: JSON.stringify({
          personalTransactions: true,
          monthlyBudgets: true,
          savingsGoals: true,
          businessWorkspace: false,
        }),
        updatedAt: NOW_ISO,
      })
      .onConflictDoNothing()
      .run();

    seedPair(db, { workspacePrefix: "" });
    seedPair(db, { workspacePrefix: "showcase-" });
  });

  run();
}

export function resetWorkspaceGroup(
  group: "demo" | "showcase",
  db = getDb(),
  sqlite = getSqlite()
) {
  const prefix: "" | "showcase-" = group === "showcase" ? "showcase-" : "";
  const personalId = `${prefix}personal`;
  const businessId = `${prefix}business`;

  const run = sqlite.transaction(() => {
    for (const wsId of [personalId, businessId]) {
      db.delete(schema.transfers).where(eq(schema.transfers.workspaceId, wsId)).run();
      db.delete(schema.savingsContributions)
        .where(eq(schema.savingsContributions.workspaceId, wsId))
        .run();
      db.delete(schema.transactions).where(eq(schema.transactions.workspaceId, wsId)).run();
      db.delete(schema.budgets).where(eq(schema.budgets.workspaceId, wsId)).run();
      db.delete(schema.savingsGoals).where(eq(schema.savingsGoals.workspaceId, wsId)).run();
      db.delete(schema.invoices).where(eq(schema.invoices.workspaceId, wsId)).run();
      db.delete(schema.clients).where(eq(schema.clients.workspaceId, wsId)).run();
      db.delete(schema.recurringBills).where(eq(schema.recurringBills.workspaceId, wsId)).run();
      db.delete(schema.debts).where(eq(schema.debts.workspaceId, wsId)).run();
      db.delete(schema.accounts).where(eq(schema.accounts.workspaceId, wsId)).run();
      db.delete(schema.categories).where(eq(schema.categories.workspaceId, wsId)).run();
      db.delete(schema.workspaces).where(eq(schema.workspaces.id, wsId)).run();
    }

    db.insert(schema.users)
      .values({
        id: "user-demo",
        displayName: "Dandi Setiawan",
        email: "demo@ngoprekdigital.example",
        initials: "DS",
        roleLabel: "NGOPREK DIGITAL",
        isDemo: true,
        createdAt: NOW_ISO,
      })
      .onConflictDoNothing()
      .run();

    db.insert(schema.userPreferences)
      .values({
        id: "pref-demo",
        userId: "user-demo",
        theme: "light",
        sidebarCollapsed: false,
        activeWorkspaceId: "personal",
        currency: "IDR",
        dateFormat: "DD MMM YYYY",
        aiPermissionsJson: JSON.stringify({
          personalTransactions: true,
          monthlyBudgets: true,
          savingsGoals: true,
          businessWorkspace: false,
        }),
        updatedAt: NOW_ISO,
      })
      .onConflictDoNothing()
      .run();

    seedPair(db, { workspacePrefix: prefix });
  });

  run();
}

function seedPair(db: ReturnType<typeof getDb>, { workspacePrefix }: SeedWorkspaceOptions) {
  const isShowcase = workspacePrefix === "showcase-";
  const pWs = `${workspacePrefix}personal`;
  const bWs = `${workspacePrefix}business`;
  const id = (suffix: string) => `${workspacePrefix}${suffix}`;

  // Skip if workspace already seeded
  const existingPersonal = db
    .select()
    .from(schema.workspaces)
    .where(eq(schema.workspaces.id, pWs))
    .get();
  if (existingPersonal) {
    return;
  }

  db.insert(schema.workspaces)
    .values([
      {
        id: pWs,
        userId: "user-demo",
        name: "Personal Finance",
        type: "personal",
        currency: "IDR",
        isShowcase,
        createdAt: NOW_ISO,
      },
      {
        id: bWs,
        userId: "user-demo",
        name: "Ngoprek Digital Studio",
        type: "business",
        currency: "IDR",
        isShowcase,
        createdAt: NOW_ISO,
      },
    ])
    .run();

  // ================= PERSONAL WORKSPACE =================
  const personalCategories = [
    { id: id("cat-p-salary"), name: "Salary & Retainer", type: "income" as const, color: "#0866FF", icon: "briefcase", sortOrder: 1 },
    { id: id("cat-p-freelance"), name: "Freelance Consulting", type: "income" as const, color: "#24B47E", icon: "sparkles", sortOrder: 2 },
    { id: id("cat-p-digital"), name: "Digital Product", type: "income" as const, color: "#FFD447", icon: "package", sortOrder: 3 },
    { id: id("cat-p-housing"), name: "Housing & Rent", type: "expense" as const, color: "#0866FF", icon: "home", sortOrder: 10 },
    { id: id("cat-p-food"), name: "Food & Dining", type: "expense" as const, color: "#FF7139", icon: "utensils", sortOrder: 11 },
    { id: id("cat-p-biztools"), name: "Business Tools", type: "expense" as const, color: "#FFD447", icon: "cloud", sortOrder: 12 },
    { id: id("cat-p-transport"), name: "Transportation", type: "expense" as const, color: "#24B47E", icon: "train", sortOrder: 13 },
    { id: id("cat-p-shopping"), name: "Shopping", type: "expense" as const, color: "#BDF478", icon: "shopping-bag", sortOrder: 14 },
    { id: id("cat-p-subs"), name: "Subscriptions", type: "expense" as const, color: "#3478FF", icon: "repeat", sortOrder: 15 },
    { id: id("cat-p-ent"), name: "Entertainment", type: "expense" as const, color: "#C9BCFF", icon: "film", sortOrder: 16 },
    { id: id("cat-p-other"), name: "Emergency & Other", type: "expense" as const, color: "#A8EBCF", icon: "shield", sortOrder: 17 },
  ];

  db.insert(schema.categories)
    .values(personalCategories.map((c) => ({ ...c, workspaceId: pWs })))
    .run();

  // Personal transactions: Jun 2026 - Nov 2026
  // Nov 2026 exact reconciliation:
  // Income = 18.450.000 | Expenses = 8.250.000 | Net = +10.200.000 (55.3%)
  const personalTxSeeds = [
    // --- NOVEMBER 2026 (Income: 18,450,000) ---
    { id: id("tx-p-nov-01"), accountId: id("acc-p-main"), categoryId: id("cat-p-salary"), type: "income" as const, amount: 12500000, description: "PT Sinar Kreatif Retainer", merchant: "PT Sinar Kreatif", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-11-28", notes: "Monthly product design retainer settlement", isRecurring: true },
    { id: id("tx-p-nov-02"), accountId: id("acc-p-savings"), categoryId: id("cat-p-freelance"), type: "income" as const, amount: 4750000, description: "UI Audit Consulting (Karya Studio)", merchant: "Karya Studio", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-11-24", notes: "Design system audit and accessibility handoff", isRecurring: false },
    { id: id("tx-p-nov-03"), accountId: id("acc-p-main"), categoryId: id("cat-p-digital"), type: "income" as const, amount: 1200000, description: "Digital UI Kit Store Payout", merchant: "Velora Storefront", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-11-20", notes: "November creator kit payouts", isRecurring: false },

    // --- NOVEMBER 2026 (Expenses: 8,250,000 exact across 8 categories) ---
    // Housing: 2,800,000
    { id: id("tx-p-nov-04"), accountId: id("acc-p-main"), categoryId: id("cat-p-housing"), type: "expense" as const, amount: 2800000, description: "Apartemen Menteng Monthly Rent", merchant: "Apartemen Menteng", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-11-25", notes: "Fixed monthly apartment lease", isRecurring: true },
    // Food & Dining: 1,850,000
    { id: id("tx-p-nov-05"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-food"), type: "expense" as const, amount: 185000, description: "Kopi Kenangan & Studio Lunch", merchant: "Kopi Kenangan", paymentMethod: "QRIS", status: "cleared" as const, date: "2026-11-29", notes: "Team coffee and lunch during Q4 design review", isRecurring: false },
    { id: id("tx-p-nov-06"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-food"), type: "expense" as const, amount: 48000, description: "Kopi Kenangan Morning Brew", merchant: "Kopi Kenangan", paymentMethod: "QRIS", status: "cleared" as const, date: "2026-11-26", notes: "Morning iced americano and pastry", isRecurring: false },
    { id: id("tx-p-nov-07"), accountId: id("acc-p-cash"), categoryId: id("cat-p-food"), type: "expense" as const, amount: 480000, description: "Superindo Weekly Groceries", merchant: "Superindo", paymentMethod: "Cash", status: "cleared" as const, date: "2026-11-19", notes: "Fresh produce, rice, pantry staples", isRecurring: false },
    { id: id("tx-p-nov-08"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-food"), type: "expense" as const, amount: 520000, description: "Ranch Market Weekly Groceries", merchant: "Ranch Market", paymentMethod: "QRIS", status: "cleared" as const, date: "2026-11-14", notes: "Household groceries and coffee beans", isRecurring: false },
    { id: id("tx-p-nov-09"), accountId: id("acc-p-cash"), categoryId: id("cat-p-food"), type: "expense" as const, amount: 367000, description: "Warung Nusantara Team Lunch", merchant: "Warung Nusantara", paymentMethod: "Cash", status: "cleared" as const, date: "2026-11-08", notes: "Sprint retrospective lunch", isRecurring: false },
    { id: id("tx-p-nov-10"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-food"), type: "expense" as const, amount: 250000, description: "Senopati Artisanal Bakery", merchant: "Senopati Bakery", paymentMethod: "QRIS", status: "cleared" as const, date: "2026-11-03", notes: "Breakfast supplies and pastries", isRecurring: false },
    // Business Tools: 1,150,000
    { id: id("tx-p-nov-11"), accountId: id("acc-p-main"), categoryId: id("cat-p-biztools"), type: "expense" as const, amount: 615000, description: "Cloud Hosting & Design Suite Seat", merchant: "Cloud & Design Suite", paymentMethod: "Card", status: "recurring" as const, date: "2026-11-27", notes: "Annual seat renewal and cloud storage tier", isRecurring: true },
    { id: id("tx-p-nov-12"), accountId: id("acc-p-main"), categoryId: id("cat-p-biztools"), type: "expense" as const, amount: 345000, description: "Domain Renewal & Build Hosting", merchant: "Cloud Edge Host", paymentMethod: "Card", status: "recurring" as const, date: "2026-11-12", notes: "Annual domain and staging workspace", isRecurring: true },
    { id: id("tx-p-nov-13"), accountId: id("acc-p-petty"), categoryId: id("cat-p-biztools"), type: "expense" as const, amount: 190000, description: "Font License & Icon Library", merchant: "Type Foundry", paymentMethod: "Card", status: "cleared" as const, date: "2026-11-05", notes: "Commercial desktop license", isRecurring: false },
    // Transportation: 825,000
    { id: id("tx-p-nov-14"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-transport"), type: "expense" as const, amount: 325000, description: "MRT Jakarta & Commuter Pass", merchant: "MRT Jakarta", paymentMethod: "QRIS", status: "cleared" as const, date: "2026-11-22", notes: "Monthly commuter balance reload", isRecurring: false },
    { id: id("tx-p-nov-15"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-transport"), type: "expense" as const, amount: 290000, description: "Ride-Hailing Client Meetings", merchant: "GoRide & Car", paymentMethod: "QRIS", status: "cleared" as const, date: "2026-11-15", notes: "SCBD and Kemang client trips", isRecurring: false },
    { id: id("tx-p-nov-16"), accountId: id("acc-p-cash"), categoryId: id("cat-p-transport"), type: "expense" as const, amount: 210000, description: "Fuel & E-Toll Card Top-Up", merchant: "Pertamina & E-Toll", paymentMethod: "Cash", status: "cleared" as const, date: "2026-11-06", notes: "Weekend mobility refill", isRecurring: false },
    // Shopping: 660,000
    { id: id("tx-p-nov-17"), accountId: id("acc-p-main"), categoryId: id("cat-p-shopping"), type: "expense" as const, amount: 420000, description: "Ergonomic Desk Lamp & Stand", merchant: "Karya Living Store", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-11-18", notes: "Home studio desk lighting upgrade", isRecurring: false },
    { id: id("tx-p-nov-18"), accountId: id("acc-p-petty"), categoryId: id("cat-p-shopping"), type: "expense" as const, amount: 240000, description: "Dot Grid Notebooks & Pens", merchant: "Gramedia Menteng", paymentMethod: "Cash", status: "cleared" as const, date: "2026-11-09", notes: "Wireframing notebooks", isRecurring: false },
    // Subscriptions: 495,000 (4 recurring services)
    { id: id("tx-p-nov-19"), accountId: id("acc-p-main"), categoryId: id("cat-p-subs"), type: "expense" as const, amount: 150000, description: "Design Research Library Pass", merchant: "Design Index", paymentMethod: "Card", status: "recurring" as const, date: "2026-11-17", notes: "Monthly editorial archive", isRecurring: true },
    { id: id("tx-p-nov-20"), accountId: id("acc-p-main"), categoryId: id("cat-p-subs"), type: "expense" as const, amount: 145000, description: "Cloud Backup Vault (2TB)", merchant: "SafeVault Cloud", paymentMethod: "Card", status: "recurring" as const, date: "2026-11-13", notes: "Automated encrypted photo and work backup", isRecurring: true },
    { id: id("tx-p-nov-21"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-subs"), type: "expense" as const, amount: 125000, description: "Menteng Studio Gym Membership", merchant: "Menteng Fitness", paymentMethod: "QRIS", status: "recurring" as const, date: "2026-11-10", notes: "Monthly wellness subscription", isRecurring: true },
    { id: id("tx-p-nov-22"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-subs"), type: "expense" as const, amount: 75000, description: "Music Streaming Family Plan", merchant: "SoundStream", paymentMethod: "Card", status: "recurring" as const, date: "2026-11-07", notes: "Monthly streaming plan", isRecurring: true },
    // Entertainment: 305,000
    { id: id("tx-p-nov-23"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-ent"), type: "expense" as const, amount: 185000, description: "Cinema Tickets & Indie Bookshop", merchant: "CGV Grand Indonesia", paymentMethod: "QRIS", status: "cleared" as const, date: "2026-11-16", notes: "Weekend film and design monograph", isRecurring: false },
    { id: id("tx-p-nov-24"), accountId: id("acc-p-cash"), categoryId: id("cat-p-ent"), type: "expense" as const, amount: 120000, description: "Jakarta Product Design Meetup", merchant: "Design Guild ID", paymentMethod: "Cash", status: "cleared" as const, date: "2026-11-04", notes: "Community workshop pass", isRecurring: false },
    // Emergency & Other: 165,000
    { id: id("tx-p-nov-25"), accountId: id("acc-p-cash"), categoryId: id("cat-p-other"), type: "expense" as const, amount: 165000, description: "Pharmacy & Health Essentials", merchant: "Apotek Nusantara", paymentMethod: "Cash", status: "cleared" as const, date: "2026-11-11", notes: "Vitamins and first-aid replenishment", isRecurring: false },

    // --- HISTORICAL MONTHS (Jun - Oct 2026 for 6-month Cash Flow Analytics) ---
    // Oct 2026: In 17,020,000 | Out 8,610,000 | Net +8,410,000
    { id: id("tx-p-oct-01"), accountId: id("acc-p-main"), categoryId: id("cat-p-salary"), type: "income" as const, amount: 12500000, description: "PT Sinar Kreatif Retainer", merchant: "PT Sinar Kreatif", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-10-28", notes: "October retainer", isRecurring: true },
    { id: id("tx-p-oct-02"), accountId: id("acc-p-savings"), categoryId: id("cat-p-freelance"), type: "income" as const, amount: 3520000, description: "Landing Page Sprint Audit", merchant: "Karya Studio", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-10-18", notes: "Design sprint consulting", isRecurring: false },
    { id: id("tx-p-oct-03"), accountId: id("acc-p-main"), categoryId: id("cat-p-digital"), type: "income" as const, amount: 1000000, description: "Digital UI Kit Store Payout", merchant: "Velora Storefront", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-10-15", notes: "October kit sales", isRecurring: false },
    { id: id("tx-p-oct-04"), accountId: id("acc-p-main"), categoryId: id("cat-p-housing"), type: "expense" as const, amount: 2800000, description: "Apartemen Menteng Monthly Rent", merchant: "Apartemen Menteng", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-10-25", notes: "October lease", isRecurring: true },
    { id: id("tx-p-oct-05"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-food"), type: "expense" as const, amount: 2100000, description: "October Groceries & Dining", merchant: "Superindo & Cafes", paymentMethod: "QRIS", status: "cleared" as const, date: "2026-10-20", notes: "Monthly food total", isRecurring: false },
    { id: id("tx-p-oct-06"), accountId: id("acc-p-main"), categoryId: id("cat-p-biztools"), type: "expense" as const, amount: 980000, description: "Cloud & Design Tools Bundle", merchant: "Cloud Suite", paymentMethod: "Card", status: "recurring" as const, date: "2026-10-14", notes: "Monthly software seats", isRecurring: true },
    { id: id("tx-p-oct-07"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-transport"), type: "expense" as const, amount: 910000, description: "Commuter & Mobility Oct", merchant: "MRT & Ride-Hailing", paymentMethod: "QRIS", status: "cleared" as const, date: "2026-10-12", notes: "Monthly transport", isRecurring: false },
    { id: id("tx-p-oct-08"), accountId: id("acc-p-main"), categoryId: id("cat-p-shopping"), type: "expense" as const, amount: 890000, description: "Workspace Accessories", merchant: "Karya Living Store", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-10-09", notes: "Keyboard and monitor cable", isRecurring: false },
    { id: id("tx-p-oct-09"), accountId: id("acc-p-main"), categoryId: id("cat-p-subs"), type: "expense" as const, amount: 520000, description: "Monthly Recurring Plans", merchant: "Subscriptions", paymentMethod: "Card", status: "recurring" as const, date: "2026-10-06", notes: "Recurring services", isRecurring: true },
    { id: id("tx-p-oct-10"), accountId: id("acc-p-cash"), categoryId: id("cat-p-ent"), type: "expense" as const, amount: 410000, description: "Cinema & Design Books", merchant: "Gramedia", paymentMethod: "Cash", status: "cleared" as const, date: "2026-10-03", notes: "Weekend leisure", isRecurring: false },

    // Sep 2026: In 16,600,000 | Out 8,400,000 | Net +8,200,000
    { id: id("tx-p-sep-01"), accountId: id("acc-p-main"), categoryId: id("cat-p-salary"), type: "income" as const, amount: 12500000, description: "PT Sinar Kreatif Retainer", merchant: "PT Sinar Kreatif", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-09-28", notes: "September retainer", isRecurring: true },
    { id: id("tx-p-sep-02"), accountId: id("acc-p-savings"), categoryId: id("cat-p-freelance"), type: "income" as const, amount: 4100000, description: "Prototype Sprint Workshop", merchant: "Sinar Edu Tech", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-09-16", notes: "Workshop fee", isRecurring: false },
    { id: id("tx-p-sep-03"), accountId: id("acc-p-main"), categoryId: id("cat-p-housing"), type: "expense" as const, amount: 2800000, description: "Apartemen Menteng Monthly Rent", merchant: "Apartemen Menteng", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-09-25", notes: "September lease", isRecurring: true },
    { id: id("tx-p-sep-04"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-food"), type: "expense" as const, amount: 2250000, description: "September Food & Dining", merchant: "Superindo & Dining", paymentMethod: "QRIS", status: "cleared" as const, date: "2026-09-19", notes: "Groceries and meals", isRecurring: false },
    { id: id("tx-p-sep-05"), accountId: id("acc-p-main"), categoryId: id("cat-p-biztools"), type: "expense" as const, amount: 1850000, description: "Annual Tools & Software", merchant: "Design Tools", paymentMethod: "Card", status: "cleared" as const, date: "2026-09-11", notes: "Cloud and design tools", isRecurring: false },
    { id: id("tx-p-sep-06"), accountId: id("acc-p-cash"), categoryId: id("cat-p-transport"), type: "expense" as const, amount: 1500000, description: "Mobility & Intercity Train", merchant: "KAI & MRT", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-09-05", notes: "Bandung client visit", isRecurring: false },

    // Aug 2026: In 15,200,000 | Out 9,150,000 | Net +6,050,000
    { id: id("tx-p-aug-01"), accountId: id("acc-p-main"), categoryId: id("cat-p-salary"), type: "income" as const, amount: 12000000, description: "PT Sinar Kreatif Retainer", merchant: "PT Sinar Kreatif", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-08-28", notes: "August retainer", isRecurring: true },
    { id: id("tx-p-aug-02"), accountId: id("acc-p-savings"), categoryId: id("cat-p-freelance"), type: "income" as const, amount: 3200000, description: "Brand Token Audit", merchant: "Studio Rasa", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-08-14", notes: "Brand consulting", isRecurring: false },
    { id: id("tx-p-aug-03"), accountId: id("acc-p-main"), categoryId: id("cat-p-housing"), type: "expense" as const, amount: 2800000, description: "Apartemen Menteng Monthly Rent", merchant: "Apartemen Menteng", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-08-25", notes: "August lease", isRecurring: true },
    { id: id("tx-p-aug-04"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-food"), type: "expense" as const, amount: 2450000, description: "August Groceries & Dining", merchant: "Superindo", paymentMethod: "QRIS", status: "cleared" as const, date: "2026-08-18", notes: "Monthly food", isRecurring: false },
    { id: id("tx-p-aug-05"), accountId: id("acc-p-main"), categoryId: id("cat-p-shopping"), type: "expense" as const, amount: 2600000, description: "Studio Chair Replacement", merchant: "Ergo Furniture", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-08-10", notes: "Ergonomic upgrade", isRecurring: false },
    { id: id("tx-p-aug-06"), accountId: id("acc-p-main"), categoryId: id("cat-p-subs"), type: "expense" as const, amount: 1300000, description: "Utilities & Subscriptions", merchant: "Utilities", paymentMethod: "Transfer", status: "recurring" as const, date: "2026-08-05", notes: "Internet, electricity, cloud", isRecurring: true },

    // Jul 2026: In 15,800,000 | Out 8,700,000 | Net +7,100,000
    { id: id("tx-p-jul-01"), accountId: id("acc-p-main"), categoryId: id("cat-p-salary"), type: "income" as const, amount: 12000000, description: "PT Sinar Kreatif Retainer", merchant: "PT Sinar Kreatif", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-07-28", notes: "July retainer", isRecurring: true },
    { id: id("tx-p-jul-02"), accountId: id("acc-p-savings"), categoryId: id("cat-p-freelance"), type: "income" as const, amount: 3800000, description: "Mobile UX Flow Review", merchant: "Karya FinTech", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-07-17", notes: "Advisory fee", isRecurring: false },
    { id: id("tx-p-jul-03"), accountId: id("acc-p-main"), categoryId: id("cat-p-housing"), type: "expense" as const, amount: 2800000, description: "Apartemen Menteng Monthly Rent", merchant: "Apartemen Menteng", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-07-25", notes: "July lease", isRecurring: true },
    { id: id("tx-p-jul-04"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-food"), type: "expense" as const, amount: 2300000, description: "July Dining & Groceries", merchant: "Ranch Market", paymentMethod: "QRIS", status: "cleared" as const, date: "2026-07-16", notes: "Food total", isRecurring: false },
    { id: id("tx-p-jul-05"), accountId: id("acc-p-main"), categoryId: id("cat-p-biztools"), type: "expense" as const, amount: 2100000, description: "Tools, Cloud & Subscriptions", merchant: "Cloud Suite", paymentMethod: "Card", status: "cleared" as const, date: "2026-07-10", notes: "Quarterly software", isRecurring: false },
    { id: id("tx-p-jul-06"), accountId: id("acc-p-cash"), categoryId: id("cat-p-transport"), type: "expense" as const, amount: 1500000, description: "Transport & Weekend Trip", merchant: "MRT & Transport", paymentMethod: "Cash", status: "cleared" as const, date: "2026-07-04", notes: "Commuter and trip", isRecurring: false },

    // Jun 2026: In 14,300,000 | Out 7,950,000 | Net +6,350,000
    { id: id("tx-p-jun-01"), accountId: id("acc-p-main"), categoryId: id("cat-p-salary"), type: "income" as const, amount: 11500000, description: "PT Sinar Kreatif Retainer", merchant: "PT Sinar Kreatif", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-06-28", notes: "June retainer", isRecurring: true },
    { id: id("tx-p-jun-02"), accountId: id("acc-p-savings"), categoryId: id("cat-p-digital"), type: "income" as const, amount: 2800000, description: "Design System Kit Launch", merchant: "Velora Storefront", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-06-15", notes: "Initial kit payout", isRecurring: false },
    { id: id("tx-p-jun-03"), accountId: id("acc-p-main"), categoryId: id("cat-p-housing"), type: "expense" as const, amount: 2800000, description: "Apartemen Menteng Monthly Rent", merchant: "Apartemen Menteng", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-06-25", notes: "June lease", isRecurring: true },
    { id: id("tx-p-jun-04"), accountId: id("acc-p-wallet"), categoryId: id("cat-p-food"), type: "expense" as const, amount: 2150000, description: "June Groceries & Coffee", merchant: "Superindo", paymentMethod: "QRIS", status: "cleared" as const, date: "2026-06-17", notes: "Monthly food", isRecurring: false },
    { id: id("tx-p-jun-05"), accountId: id("acc-p-main"), categoryId: id("cat-p-biztools"), type: "expense" as const, amount: 1700000, description: "Software & Internet", merchant: "BizNet & Tools", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-06-10", notes: "Monthly infra", isRecurring: false },
    { id: id("tx-p-jun-06"), accountId: id("acc-p-cash"), categoryId: id("cat-p-other"), type: "expense" as const, amount: 1300000, description: "General Living & Transport", merchant: "Daily Misc", paymentMethod: "Cash", status: "cleared" as const, date: "2026-06-04", notes: "General expenses", isRecurring: false },
  ];

  // Compute exact openingBalance per personal account so that opening + net(tx) = target closing balance!
  const targetPersonalBalances: Record<string, number> = {
    [id("acc-p-main")]: 21400000,
    [id("acc-p-savings")]: 18500000,
    [id("acc-p-wallet")]: 4950000,
    [id("acc-p-cash")]: 2600000,
    [id("acc-p-petty")]: 1200000,
  };

  const personalNetByAcc: Record<string, number> = {};
  for (const tx of personalTxSeeds) {
    const delta = tx.type === "income" ? tx.amount : -tx.amount;
    personalNetByAcc[tx.accountId] = (personalNetByAcc[tx.accountId] ?? 0) + delta;
  }

  db.insert(schema.accounts)
    .values([
      {
        id: id("acc-p-main"),
        workspaceId: pWs,
        name: "Nusantara Main Checking",
        type: "bank",
        refCode: "#NS-4821",
        subtitle: "Manual Ledger | IDR",
        openingBalance: (targetPersonalBalances[id("acc-p-main")] ?? 0) - (personalNetByAcc[id("acc-p-main")] ?? 0),
        balance: targetPersonalBalances[id("acc-p-main")] ?? 0,
        includeInTotal: true,
        isArchived: false,
        color: "#0866FF",
        createdAt: NOW_ISO,
      },
      {
        id: id("acc-p-savings"),
        workspaceId: pWs,
        name: "Velora Reserve Savings",
        type: "savings",
        refCode: "#VR-9012",
        subtitle: "Emergency Pool | Manual Ledger",
        openingBalance: (targetPersonalBalances[id("acc-p-savings")] ?? 0) - (personalNetByAcc[id("acc-p-savings")] ?? 0),
        balance: targetPersonalBalances[id("acc-p-savings")] ?? 0,
        includeInTotal: true,
        isArchived: false,
        color: "#24B47E",
        createdAt: NOW_ISO,
      },
      {
        id: id("acc-p-wallet"),
        workspaceId: pWs,
        name: "KaryaPay Wallet",
        type: "digital_wallet",
        refCode: "#KP-3310",
        subtitle: "Daily QRIS | Manual Ledger",
        openingBalance: (targetPersonalBalances[id("acc-p-wallet")] ?? 0) - (personalNetByAcc[id("acc-p-wallet")] ?? 0),
        balance: targetPersonalBalances[id("acc-p-wallet")] ?? 0,
        includeInTotal: true,
        isArchived: false,
        color: "#FF7139",
        createdAt: NOW_ISO,
      },
      {
        id: id("acc-p-cash"),
        workspaceId: pWs,
        name: "Cash Wallet (IDR)",
        type: "cash",
        refCode: "#CW-0001",
        subtitle: "Physical bills & daily groceries",
        openingBalance: (targetPersonalBalances[id("acc-p-cash")] ?? 0) - (personalNetByAcc[id("acc-p-cash")] ?? 0),
        balance: targetPersonalBalances[id("acc-p-cash")] ?? 0,
        includeInTotal: true,
        isArchived: false,
        color: "#101828",
        createdAt: NOW_ISO,
      },
      {
        id: id("acc-p-petty"),
        workspaceId: pWs,
        name: "Studio Petty Cash",
        type: "business",
        refCode: "#SP-1020",
        subtitle: "Operations | Manual Ledger",
        openingBalance: (targetPersonalBalances[id("acc-p-petty")] ?? 0) - (personalNetByAcc[id("acc-p-petty")] ?? 0),
        balance: targetPersonalBalances[id("acc-p-petty")] ?? 0,
        includeInTotal: true,
        isArchived: false,
        color: "#3478FF",
        createdAt: NOW_ISO,
      },
      {
        id: id("acc-p-card"),
        workspaceId: pWs,
        name: "Studio Rewards Card (Fictional)",
        type: "credit_card",
        refCode: "**** 8410",
        subtitle: "Paid in full Nov 20 | Next cycle Dec 20",
        openingBalance: 0,
        balance: 0,
        creditLimit: 15000000,
        includeInTotal: false,
        isArchived: false,
        color: "#101828",
        createdAt: NOW_ISO,
      },
    ])
    .run();

  db.insert(schema.transactions)
    .values(personalTxSeeds.map((t) => ({ ...t, workspaceId: pWs, createdAt: NOW_ISO })))
    .run();

  // Personal Monthly Budgets (Nov 2026: Total Rp 10.000.000)
  db.insert(schema.budgets)
    .values([
      { id: id("bdg-p-housing"), workspaceId: pWs, categoryId: id("cat-p-housing"), period: "2026-11", amount: 2800000, alertThreshold: 95, rollover: false, notes: "Fixed monthly obligation", createdAt: NOW_ISO },
      { id: id("bdg-p-food"), workspaceId: pWs, categoryId: id("cat-p-food"), period: "2026-11", amount: 2000000, alertThreshold: 85, rollover: false, notes: "Alert set at 85%", createdAt: NOW_ISO },
      { id: id("bdg-p-biztools"), workspaceId: pWs, categoryId: id("cat-p-biztools"), period: "2026-11", amount: 1000000, alertThreshold: 85, rollover: false, notes: "Annual seat renewal pushed over cap", createdAt: NOW_ISO },
      { id: id("bdg-p-transport"), workspaceId: pWs, categoryId: id("cat-p-transport"), period: "2026-11", amount: 1100000, alertThreshold: 85, rollover: false, notes: "MRT, Commuter & Ride", createdAt: NOW_ISO },
      { id: id("bdg-p-shopping"), workspaceId: pWs, categoryId: id("cat-p-shopping"), period: "2026-11", amount: 1000000, alertThreshold: 85, rollover: true, notes: "Rollover enabled", createdAt: NOW_ISO },
      { id: id("bdg-p-subs"), workspaceId: pWs, categoryId: id("cat-p-subs"), period: "2026-11", amount: 600000, alertThreshold: 85, rollover: false, notes: "4 recurring services", createdAt: NOW_ISO },
      { id: id("bdg-p-ent"), workspaceId: pWs, categoryId: id("cat-p-ent"), period: "2026-11", amount: 600000, alertThreshold: 85, rollover: false, notes: "Cinema, books & events", createdAt: NOW_ISO },
      { id: id("bdg-p-other"), workspaceId: pWs, categoryId: id("cat-p-other"), period: "2026-11", amount: 900000, alertThreshold: 85, rollover: true, notes: "Emergency & other buffer", createdAt: NOW_ISO },
    ])
    .run();

  // Personal Savings Goals (6 active goals = Rp 154.100.000 / Rp 309.000.000)
  db.insert(schema.savingsGoals)
    .values([
      { id: id("goal-p-emergency"), workspaceId: pWs, name: "Emergency Fund", targetAmount: 50000000, currentAmount: 36000000, monthlyPace: 3500000, targetDate: "2027-03-31", color: "#0866FF", icon: "shield", status: "active", completedAt: null, createdAt: NOW_ISO },
      { id: id("goal-p-macbook"), workspaceId: pWs, name: "New MacBook Pro", targetAmount: 28000000, currentAmount: 28000000, monthlyPace: 3000000, targetDate: "2026-12-15", color: "#BDF478", icon: "laptop", status: "completed", completedAt: "2026-11-24", createdAt: NOW_ISO },
      { id: id("goal-p-japan"), workspaceId: pWs, name: "Japan Travel Fund", targetAmount: 25000000, currentAmount: 13500000, monthlyPace: 1500000, targetDate: "2027-10-01", color: "#FFD447", icon: "plane", status: "active", completedAt: null, createdAt: NOW_ISO },
      { id: id("goal-p-capital"), workspaceId: pWs, name: "Business Capital (Ngoprek)", targetAmount: 40000000, currentAmount: 22000000, monthlyPace: 3000000, targetDate: "2027-05-31", color: "#C9BCFF", icon: "building", status: "active", completedAt: null, createdAt: NOW_ISO },
      { id: id("goal-p-home"), workspaceId: pWs, name: "Home Deposit (DP Rumah)", targetAmount: 150000000, currentAmount: 45000000, monthlyPace: 5000000, targetDate: "2028-08-31", color: "#9BCBFF", icon: "home", status: "active", completedAt: null, createdAt: NOW_ISO },
      { id: id("goal-p-edu"), workspaceId: pWs, name: "Education & Mastery Fund", targetAmount: 16000000, currentAmount: 9600000, monthlyPace: 800000, targetDate: "2027-07-31", color: "#24B47E", icon: "graduation", status: "active", completedAt: null, createdAt: NOW_ISO },
    ])
    .run();

  // Recurring Bills & Subscriptions (6 items = Rp 1.645.000/mo)
  db.insert(schema.recurringBills)
    .values([
      { id: id("bill-p-01"), workspaceId: pWs, name: "BizNet Fiber Internet (150 Mbps)", category: "Utilities", amount: 450000, dueDay: 1, nextDueDate: "2026-12-01", status: "upcoming", notes: "Due tomorrow (manual reminder)" },
      { id: id("bill-p-02"), workspaceId: pWs, name: "Cloud Hosting & Object Storage", category: "Business Tools", amount: 320000, dueDay: 3, nextDueDate: "2026-12-03", status: "upcoming", notes: "Upcoming in 3 days" },
      { id: id("bill-p-03"), workspaceId: pWs, name: "PLN Residential Electricity", category: "Utilities", amount: 380000, dueDay: 5, nextDueDate: "2026-12-05", status: "reminder", notes: "Manual payment reminder set" },
      { id: id("bill-p-04"), workspaceId: pWs, name: "Creative Design Suite Seat", category: "Software", amount: 295000, dueDay: 7, nextDueDate: "2026-12-07", status: "upcoming", notes: "Upcoming in 7 days" },
      { id: id("bill-p-05"), workspaceId: pWs, name: "Menteng Studio Gym Membership", category: "Wellness", amount: 125000, dueDay: 14, nextDueDate: "2026-12-14", status: "paid", notes: "Paid for November" },
      { id: id("bill-p-06"), workspaceId: pWs, name: "Music Streaming Family Plan", category: "Entertainment", amount: 75000, dueDay: 18, nextDueDate: "2026-12-18", status: "paid", notes: "Paid for November" },
    ])
    .run();

  // Debts (3 items = Rp 18.400.000 remaining, Rp 2.450.000/mo)
  db.insert(schema.debts)
    .values([
      { id: id("debt-p-01"), workspaceId: pWs, name: "Laptop 0% Installment (6/12 paid)", originalPrincipal: 9600000, remainingPrincipal: 4800000, aprBps: 0, monthlyPayment: 800000, dueDay: 10, installmentsPaid: 6, installmentsTotal: 12, color: "#24B47E" },
      { id: id("debt-p-02"), workspaceId: pWs, name: "Studio Camera Financing", originalPrincipal: 14000000, remainingPrincipal: 6200000, aprBps: 850, monthlyPayment: 650000, dueDay: 15, installmentsPaid: 10, installmentsTotal: 18, color: "#0866FF" },
      { id: id("debt-p-03"), workspaceId: pWs, name: "Personal Education Loan", originalPrincipal: 16400000, remainingPrincipal: 7400000, aprBps: 920, monthlyPayment: 1000000, dueDay: 20, installmentsPaid: 9, installmentsTotal: 16, color: "#FF7139" },
    ])
    .run();

  // ================= BUSINESS WORKSPACE (Ngoprek Digital Studio) =================
  const businessCategories = [
    { id: id("cat-b-retainer"), name: "Client Retainers", type: "income" as const, color: "#0866FF", icon: "briefcase", sortOrder: 1 },
    { id: id("cat-b-sprint"), name: "Design & Dev Sprints", type: "income" as const, color: "#24B47E", icon: "code", sortOrder: 2 },
    { id: id("cat-b-payroll"), name: "Studio Team & Contractors", type: "expense" as const, color: "#0866FF", icon: "users", sortOrder: 10 },
    { id: id("cat-b-infra"), name: "Cloud Infra & Software Seats", type: "expense" as const, color: "#FF7139", icon: "cloud", sortOrder: 11 },
    { id: id("cat-b-office"), name: "Menteng Office & Utilities", type: "expense" as const, color: "#FFD447", icon: "building", sortOrder: 12 },
    { id: id("cat-b-travel"), name: "Client Workshops & Travel", type: "expense" as const, color: "#C9BCFF", icon: "map", sortOrder: 13 },
  ];

  db.insert(schema.categories)
    .values(businessCategories.map((c) => ({ ...c, workspaceId: bWs })))
    .run();

  const businessTxSeeds = [
    // Nov 2026 Business Revenue = 142,800,000 | OpEx = 58,400,000 | Profit = 84,400,000 (59.1%)
    { id: id("tx-b-nov-01"), accountId: id("acc-b-main"), categoryId: id("cat-b-retainer"), type: "income" as const, amount: 48000000, description: "PT Nusantara Retail Platform Retainer", merchant: "PT Nusantara Retail", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-11-26", notes: "Web platform sprints 3-4 billing", isRecurring: true },
    { id: id("tx-b-nov-02"), accountId: id("acc-b-main"), categoryId: id("cat-b-retainer"), type: "income" as const, amount: 36500000, description: "Karya FinTech Lab Design System", merchant: "Karya FinTech Lab", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-11-22", notes: "Q4 design system retainer", isRecurring: true },
    { id: id("tx-b-nov-03"), accountId: id("acc-b-main"), categoryId: id("cat-b-sprint"), type: "income" as const, amount: 30000000, description: "Sinar Edu Tech Mobile Discovery", merchant: "Sinar Edu Tech", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-11-22", notes: "INV-2026-038 settled", isRecurring: false },
    { id: id("tx-b-nov-04"), accountId: id("acc-b-reserve"), categoryId: id("cat-b-sprint"), type: "income" as const, amount: 28300000, description: "Studio Rasa Coffee Brand & POS", merchant: "Studio Rasa Coffee", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-11-18", notes: "Storefront and POS UI milestone", isRecurring: false },

    { id: id("tx-b-nov-05"), accountId: id("acc-b-main"), categoryId: id("cat-b-payroll"), type: "expense" as const, amount: 38000000, description: "Studio Team & Contractors Payroll", merchant: "Ngoprek Studio Team", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-11-25", notes: "4 core engineers & product designers", isRecurring: true },
    { id: id("tx-b-nov-06"), accountId: id("acc-b-main"), categoryId: id("cat-b-infra"), type: "expense" as const, amount: 9400000, description: "Cloud Infra & Software Seats", merchant: "AWS, Vercel & Design", paymentMethod: "Card", status: "recurring" as const, date: "2026-11-19", notes: "Production clusters and team tools", isRecurring: true },
    { id: id("tx-b-nov-07"), accountId: id("acc-b-main"), categoryId: id("cat-b-office"), type: "expense" as const, amount: 7200000, description: "Menteng Office Lease & Utilities", merchant: "Menteng Studio Space", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-11-10", notes: "Monthly studio rent and fiber", isRecurring: true },
    { id: id("tx-b-nov-08"), accountId: id("acc-b-petty"), categoryId: id("cat-b-travel"), type: "expense" as const, amount: 3800000, description: "Client Workshops & Onsite Travel", merchant: "Client Workshop", paymentMethod: "Card", status: "cleared" as const, date: "2026-11-08", notes: "Executive sprint facilitation", isRecurring: false },

    // Oct 2026 Business: Rev 125,000,000 | OpEx 53,200,000 (+14.2% Nov vs Oct!)
    { id: id("tx-b-oct-01"), accountId: id("acc-b-main"), categoryId: id("cat-b-retainer"), type: "income" as const, amount: 125000000, description: "October Agency Client Retainers", merchant: "Studio Clients", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-10-27", notes: "4 active retainers", isRecurring: true },
    { id: id("tx-b-oct-02"), accountId: id("acc-b-main"), categoryId: id("cat-b-payroll"), type: "expense" as const, amount: 53200000, description: "October Studio Operating Costs", merchant: "Payroll & Infra", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-10-25", notes: "Team, cloud, office", isRecurring: true },

    // Sep 2026 Business: Rev 112,000,000 | OpEx 49,500,000
    { id: id("tx-b-sep-01"), accountId: id("acc-b-main"), categoryId: id("cat-b-retainer"), type: "income" as const, amount: 112000000, description: "September Agency Billings", merchant: "Studio Clients", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-09-27", notes: "Retainer settlements", isRecurring: true },
    { id: id("tx-b-sep-02"), accountId: id("acc-b-main"), categoryId: id("cat-b-payroll"), type: "expense" as const, amount: 49500000, description: "September Studio Operating Costs", merchant: "Payroll & Infra", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-09-25", notes: "Team and studio overhead", isRecurring: true },

    // Aug 2026 Business: Rev 118,500,000 | OpEx 51,000,000
    { id: id("tx-b-aug-01"), accountId: id("acc-b-main"), categoryId: id("cat-b-retainer"), type: "income" as const, amount: 118500000, description: "August Agency Billings", merchant: "Studio Clients", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-08-27", notes: "Product build sprints", isRecurring: true },
    { id: id("tx-b-aug-02"), accountId: id("acc-b-main"), categoryId: id("cat-b-payroll"), type: "expense" as const, amount: 51000000, description: "August Studio Operating Costs", merchant: "Payroll & Infra", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-08-25", notes: "Payroll and infra", isRecurring: true },

    // Jul 2026 Business: Rev 104,000,000 | OpEx 46,800,000
    { id: id("tx-b-jul-01"), accountId: id("acc-b-main"), categoryId: id("cat-b-retainer"), type: "income" as const, amount: 104000000, description: "July Agency Billings", merchant: "Studio Clients", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-07-27", notes: "Q3 kickoff retainers", isRecurring: true },
    { id: id("tx-b-jul-02"), accountId: id("acc-b-main"), categoryId: id("cat-b-payroll"), type: "expense" as const, amount: 46800000, description: "July Studio Operating Costs", merchant: "Payroll & Infra", paymentMethod: "Transfer", status: "cleared" as const, date: "2026-07-25", notes: "Studio expenses", isRecurring: true },
  ];

  const targetBusinessBalances: Record<string, number> = {
    [id("acc-b-main")]: 96400000,
    [id("acc-b-reserve")]: 42000000,
    [id("acc-b-petty")]: 4400000,
  };
  const businessNetByAcc: Record<string, number> = {};
  for (const tx of businessTxSeeds) {
    const delta = tx.type === "income" ? tx.amount : -tx.amount;
    businessNetByAcc[tx.accountId] = (businessNetByAcc[tx.accountId] ?? 0) + delta;
  }

  db.insert(schema.accounts)
    .values([
      {
        id: id("acc-b-main"),
        workspaceId: bWs,
        name: "Bank Nusantara Studio Ledger",
        type: "business",
        refCode: "#NGP-8840",
        subtitle: "Agency Operating Account | Manual Ledger",
        openingBalance: (targetBusinessBalances[id("acc-b-main")] ?? 0) - (businessNetByAcc[id("acc-b-main")] ?? 0),
        balance: targetBusinessBalances[id("acc-b-main")] ?? 0,
        includeInTotal: true,
        isArchived: false,
        color: "#0866FF",
        createdAt: NOW_ISO,
      },
      {
        id: id("acc-b-reserve"),
        workspaceId: bWs,
        name: "Studio Runway Reserve",
        type: "savings",
        refCode: "#NGP-2210",
        subtitle: "Tax & Runway Buffer | Manual Ledger",
        openingBalance: (targetBusinessBalances[id("acc-b-reserve")] ?? 0) - (businessNetByAcc[id("acc-b-reserve")] ?? 0),
        balance: targetBusinessBalances[id("acc-b-reserve")] ?? 0,
        includeInTotal: true,
        isArchived: false,
        color: "#24B47E",
        createdAt: NOW_ISO,
      },
      {
        id: id("acc-b-petty"),
        workspaceId: bWs,
        name: "Studio Operations Petty Cash",
        type: "cash",
        refCode: "#NGP-1005",
        subtitle: "Onsite client supplies",
        openingBalance: (targetBusinessBalances[id("acc-b-petty")] ?? 0) - (businessNetByAcc[id("acc-b-petty")] ?? 0),
        balance: targetBusinessBalances[id("acc-b-petty")] ?? 0,
        includeInTotal: true,
        isArchived: false,
        color: "#FF7139",
        createdAt: NOW_ISO,
      },
    ])
    .run();

  db.insert(schema.transactions)
    .values(businessTxSeeds.map((t) => ({ ...t, workspaceId: bWs, createdAt: NOW_ISO })))
    .run();

  // Business Budgets
  db.insert(schema.budgets)
    .values([
      { id: id("bdg-b-payroll"), workspaceId: bWs, categoryId: id("cat-b-payroll"), period: "2026-11", amount: 40000000, alertThreshold: 90, rollover: false, notes: "Core team & contractors", createdAt: NOW_ISO },
      { id: id("bdg-b-infra"), workspaceId: bWs, categoryId: id("cat-b-infra"), period: "2026-11", amount: 10000000, alertThreshold: 85, rollover: false, notes: "Cloud & seat licenses", createdAt: NOW_ISO },
      { id: id("bdg-b-office"), workspaceId: bWs, categoryId: id("cat-b-office"), period: "2026-11", amount: 8000000, alertThreshold: 90, rollover: false, notes: "Menteng studio space", createdAt: NOW_ISO },
      { id: id("bdg-b-travel"), workspaceId: bWs, categoryId: id("cat-b-travel"), period: "2026-11", amount: 5000000, alertThreshold: 85, rollover: true, notes: "Client sessions", createdAt: NOW_ISO },
    ])
    .run();

  // Business Savings Goals
  db.insert(schema.savingsGoals)
    .values([
      { id: id("goal-b-runway"), workspaceId: bWs, name: "6-Month Studio Runway", targetAmount: 180000000, currentAmount: 126000000, monthlyPace: 15000000, targetDate: "2027-06-30", color: "#0866FF", icon: "shield", status: "active", completedAt: null, createdAt: NOW_ISO },
      { id: id("goal-b-equipment"), workspaceId: bWs, name: "Studio Hardware Upgrade", targetAmount: 65000000, currentAmount: 48000000, monthlyPace: 8500000, targetDate: "2027-02-28", color: "#BDF478", icon: "laptop", status: "active", completedAt: null, createdAt: NOW_ISO },
    ])
    .run();

  // Fictional Agency Clients
  db.insert(schema.clients)
    .values([
      { id: id("cli-nusantara"), workspaceId: bWs, name: "PT Nusantara Retail", contactEmail: "finance@nusantararetail.example", address: "Jl. Sudirman Kav. 48", city: "Jakarta Selatan", retainerType: "Enterprise Retainer", status: "active", createdAt: NOW_ISO },
      { id: id("cli-karya"), workspaceId: bWs, name: "Karya FinTech Lab", contactEmail: "ap@karyafintech.example", address: "SCBD Lot 12 Tower B", city: "Jakarta Selatan", retainerType: "Design System Retainer", status: "active", createdAt: NOW_ISO },
      { id: id("cli-sinar"), workspaceId: bWs, name: "Sinar Edu Tech", contactEmail: "billing@sinaredutech.example", address: "Jl. Kemang Raya No. 19", city: "Jakarta Selatan", retainerType: "Product Discovery", status: "active", createdAt: NOW_ISO },
      { id: id("cli-rasa"), workspaceId: bWs, name: "Studio Rasa Coffee", contactEmail: "ops@studiorasa.example", address: "Jl. Senopati No. 88", city: "Jakarta Selatan", retainerType: "Brand & POS Retainer", status: "active", createdAt: NOW_ISO },
    ])
    .run();

  // Business Invoices (Exact reconciliation: Paid Rp 108.3M + Open AR Rp 34.5M = Rp 142.8M, plus Draft INV-2026-042)
  const invoiceSpecs = [
    {
      id: id("inv-042"),
      clientId: id("cli-nusantara"),
      invoiceNumber: "INV-2026-042",
      projectTitle: "Design System Architecture & Handoff",
      issueDate: "2026-11-30",
      dueDate: "2026-12-14",
      paidDate: null,
      status: "draft" as const,
      discountPercent: 5,
      taxPercent: 11,
      notes: "Manual transfer instructions: Bank Nusantara Studio Ledger #NGP-8840 (Fictional sample account).",
      items: [
        { description: "Design System Architecture & Token Audit", quantity: 1, unitPrice: 12000000 },
        { description: "Responsive Prototype & Handoff Workshop", quantity: 2, unitPrice: 2800000 },
      ],
    },
    {
      id: id("inv-041"),
      clientId: id("cli-nusantara"),
      invoiceNumber: "INV-2026-041",
      projectTitle: "Web Platform Sprint 4",
      issueDate: "2026-11-21",
      dueDate: "2026-12-05",
      paidDate: null,
      status: "pending" as const,
      discountPercent: 0,
      taxPercent: 0,
      notes: "Net 14 milestone invoice",
      items: [
        { description: "Frontend Architecture & Checkout Flow", quantity: 1, unitPrice: 11500000 },
        { description: "QA Performance Verification", quantity: 1, unitPrice: 5000000 },
      ],
    },
    {
      id: id("inv-040"),
      clientId: id("cli-rasa"),
      invoiceNumber: "INV-2026-040",
      projectTitle: "Brand & POS UI System",
      issueDate: "2026-11-09",
      dueDate: "2026-11-23",
      paidDate: null,
      status: "overdue" as const,
      discountPercent: 0,
      taxPercent: 0,
      notes: "Reminder sent for overdue settlement",
      items: [
        { description: "POS Tablet Interface & Ordering Kiosk", quantity: 1, unitPrice: 10000000 },
      ],
    },
    {
      id: id("inv-039"),
      clientId: id("cli-karya"),
      invoiceNumber: "INV-2026-039",
      projectTitle: "Design System Retainer",
      issueDate: "2026-11-26",
      dueDate: "2026-12-10",
      paidDate: null,
      status: "pending" as const,
      discountPercent: 0,
      taxPercent: 0,
      notes: "Monthly component library governance",
      items: [
        { description: "Token Documentation & Review Hours", quantity: 1, unitPrice: 8000000 },
      ],
    },
    {
      id: id("inv-038"),
      clientId: id("cli-sinar"),
      invoiceNumber: "INV-2026-038",
      projectTitle: "Mobile App Discovery",
      issueDate: "2026-11-08",
      dueDate: "2026-11-22",
      paidDate: "2026-11-22",
      status: "paid" as const,
      discountPercent: 0,
      taxPercent: 0,
      notes: "Settled via Bank Nusantara transfer",
      items: [
        { description: "User Interviews & Learning Journey Map", quantity: 1, unitPrice: 14000000 },
        { description: "Interactive Mobile Prototype (32 Screens)", quantity: 1, unitPrice: 16000000 },
      ],
    },
    {
      id: id("inv-037"),
      clientId: id("cli-nusantara"),
      invoiceNumber: "INV-2026-037",
      projectTitle: "Sprint 3 Milestone",
      issueDate: "2026-11-01",
      dueDate: "2026-11-15",
      paidDate: "2026-11-14",
      status: "paid" as const,
      discountPercent: 0,
      taxPercent: 0,
      notes: "Paid 1 day ahead of due date",
      items: [
        { description: "Inventory Dashboard & Search Modules", quantity: 1, unitPrice: 31500000 },
      ],
    },
    {
      id: id("inv-036"),
      clientId: id("cli-karya"),
      invoiceNumber: "INV-2026-036",
      projectTitle: "Q4 Core Engineering Retainer",
      issueDate: "2026-11-01",
      dueDate: "2026-11-10",
      paidDate: "2026-11-08",
      status: "paid" as const,
      discountPercent: 0,
      taxPercent: 0,
      notes: "Settled cleanly",
      items: [
        { description: "Frontend Platform Retainer (November)", quantity: 1, unitPrice: 28500000 },
      ],
    },
    {
      id: id("inv-035"),
      clientId: id("cli-rasa"),
      invoiceNumber: "INV-2026-035",
      projectTitle: "Storefront Digital Refresh",
      issueDate: "2026-10-24",
      dueDate: "2026-11-07",
      paidDate: "2026-11-05",
      status: "paid" as const,
      discountPercent: 0,
      taxPercent: 0,
      notes: "Settled via transfer",
      items: [
        { description: "Web Ordering Experience & Menu CMS", quantity: 1, unitPrice: 18300000 },
      ],
    },
  ];

  for (const spec of invoiceSpecs) {
    const totals = calculateInvoiceTotals(spec.items, spec.discountPercent, spec.taxPercent);
    db.insert(schema.invoices)
      .values({
        id: spec.id,
        workspaceId: bWs,
        clientId: spec.clientId,
        invoiceNumber: spec.invoiceNumber,
        projectTitle: spec.projectTitle,
        issueDate: spec.issueDate,
        dueDate: spec.dueDate,
        paidDate: spec.paidDate,
        status: spec.status,
        discountPercent: spec.discountPercent,
        taxPercent: spec.taxPercent,
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
        notes: spec.notes,
        createdAt: NOW_ISO,
      })
      .run();

    spec.items.forEach((item, index) => {
      db.insert(schema.invoiceItems)
        .values({
          id: `${spec.id}-item-${index + 1}`,
          invoiceId: spec.id,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          amount: totals.lineAmounts[index] ?? 0,
          sortOrder: index + 1,
        })
        .run();
    });
  }
}
