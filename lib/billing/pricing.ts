/**
 * The plans an organiser can buy, and what each costs a year.
 *
 * The one place prices live: change the numbers here and the pricing page,
 * the request form and every new invoice use them. Invoices already issued
 * keep the amount and currency they were issued with.
 *
 * Each plan covers one conference for a year. Pro has no fixed price: it is
 * arranged on a call, and an administrator sets the conference up.
 */

export type Plan = {
  id: "starter" | "essentials" | "advanced" | "pro";
  name: string;
  /** The most submissions the plan allows; null for a custom number. */
  maxPapers: number | null;
  /**
   * In hundredths of the currency, per year, like every stored amount (the
   * franc has no coins, so this is always a whole number of francs times 100).
   * Null when the price is arranged on a call.
   */
  priceMinor: number | null;
};

/** Rwandan francs (owner, Dec 2026; naira before that). */
export const CURRENCY = "RWF";

export const PLANS: Plan[] = [
  { id: "starter", name: "Starter", maxPapers: 15, priceMinor: 0 },
  { id: "essentials", name: "Essentials", maxPapers: 50, priceMinor: 150_000_00 },
  { id: "advanced", name: "Advanced", maxPapers: 150, priceMinor: 350_000_00 },
  { id: "pro", name: "Pro", maxPapers: null, priceMinor: null },
];

export type RequestablePlan = Plan & { maxPapers: number; priceMinor: number };

/** The plans an organiser can request themselves, with a price and a limit. */
export const REQUESTABLE_PLANS = PLANS.filter(
  (plan): plan is RequestablePlan => plan.priceMinor !== null && plan.maxPapers !== null,
);

export function planById(id: string): Plan | undefined {
  return PLANS.find((plan) => plan.id === id);
}

export function requestablePlan(id: string): RequestablePlan | undefined {
  return REQUESTABLE_PLANS.find((plan) => plan.id === id);
}

/** "Up to 50 submissions", "More than 150 submissions". */
export function planLimitLabel(plan: Plan): string {
  if (plan.maxPapers !== null) return `Up to ${plan.maxPapers.toLocaleString("en")} submissions`;
  const largest = Math.max(...REQUESTABLE_PLANS.map((other) => other.maxPapers));
  return `More than ${largest.toLocaleString("en")} submissions`;
}

/** "150,000", "0": the figure alone, for the pricing page, which shows CURRENCY above it. */
export function planAmount(plan: Plan): string {
  return plan.priceMinor === null ? "" : (plan.priceMinor / 100).toLocaleString("en");
}

/** "RWF 150,000", "RWF 0", "Custom". For display; invoices use formatMoney. */
export function planPriceLabel(plan: Plan): string {
  if (plan.priceMinor === null) return "Custom";
  return `${CURRENCY} ${(plan.priceMinor / 100).toLocaleString("en")}`;
}

/** Invoices are due this many days after they are issued. */
export const INVOICE_DUE_DAYS = 14;
