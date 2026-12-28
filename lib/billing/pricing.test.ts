import { describe, expect, it } from "vitest";
import { formatMoney } from "@/lib/conferences/schema";
import {
  PLANS,
  REQUESTABLE_PLANS,
  planLimitLabel,
  planPriceLabel,
  requestablePlan,
} from "./pricing";

describe("plans", () => {
  it("are the published yearly prices, in hundredths of a franc", () => {
    expect(PLANS.map((plan) => [plan.id, plan.priceMinor, plan.maxPapers])).toEqual([
      ["starter", 0, 15],
      ["essentials", 15_000_000, 50],
      ["advanced", 35_000_000, 150],
      ["pro", null, null],
    ]);
  });

  it("can be requested by an organiser only when they have a price", () => {
    expect(REQUESTABLE_PLANS.map((plan) => plan.id)).toEqual(["starter", "essentials", "advanced"]);
    expect(requestablePlan("pro")).toBeUndefined();
    expect(requestablePlan("nonsense")).toBeUndefined();
    expect(requestablePlan("essentials")?.priceMinor).toBe(15_000_000);
  });

  it("describe their limits and prices", () => {
    expect(planLimitLabel(PLANS[0]!)).toBe("Up to 15 submissions");
    expect(planLimitLabel(PLANS[3]!)).toBe("More than 150 submissions");
    expect(planPriceLabel(PLANS[0]!)).toBe("RWF 0");
    expect(planPriceLabel(PLANS[2]!)).toBe("RWF 350,000");
    expect(planPriceLabel(PLANS[3]!)).toBe("Custom");
  });

  it("are invoiced in whole francs, while older currencies keep their decimals", () => {
    expect(formatMoney(15_000_000, "RWF")).toBe("RWF 150,000");
    expect(formatMoney(15_000_000, "NGN")).toBe("NGN 150,000.00");
  });
});
