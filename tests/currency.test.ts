import { describe, expect, it } from "vitest";
import {
  CURRENCIES,
  convertFromUsd,
  formatCompactMoney,
  formatMoney,
} from "@/lib/currency";

describe("currency display helpers", () => {
  it("converts USD to INR at exact static rate 92.33 and matches all 4 currency rates", () => {
    expect(CURRENCIES.USD.rateFromUsd).toBe(1);
    expect(CURRENCIES.INR.rateFromUsd).toBe(92.33);
    expect(CURRENCIES.EUR.rateFromUsd).toBe(0.9342);
    expect(CURRENCIES.GBP.rateFromUsd).toBe(0.7814);

    expect(convertFromUsd(100, "INR")).toBeCloseTo(9233, 6);
    expect(convertFromUsd(100, "EUR")).toBeCloseTo(93.42, 6);
    expect(convertFromUsd(100, "GBP")).toBeCloseTo(78.14, 6);
  });

  it("formats INR with Indian lakh/crore comma grouping via en-IN", () => {
    // 123456 INR -> ₹1,23,456
    const usdForLakh = 123_456 / 92.33;
    expect(formatMoney(usdForLakh, "INR")).toBe("₹1,23,456");

    // 12345678 INR -> ₹1,23,45,678
    const usdForCrore = 12_345_678 / 92.33;
    expect(formatMoney(usdForCrore, "INR")).toBe("₹1,23,45,678");

    // EUR uses en-IE comma separator with € prefix
    expect(formatMoney(1000 / 0.9342, "EUR")).toBe("€1,000");
    expect(formatMoney(1000 / 0.7814, "GBP")).toBe("£1,000");
  });

  it("formats compact chart ticks cleanly (₹1.2L / ₹45k for INR, $1.2k for USD)", () => {
    expect(formatCompactMoney(120_000 / 92.33, "INR")).toBe("₹1.2L");
    expect(formatCompactMoney(45_000 / 92.33, "INR")).toBe("₹45k");
    expect(formatCompactMoney(1200, "USD")).toBe("$1.2k");
    expect(formatCompactMoney(45000, "USD")).toBe("$45k");
    expect(formatCompactMoney(0, "USD")).toBe("$0");
  });

  it("never rounds tiny non-zero per-1M unit prices down to 0", () => {
    expect(formatMoney(0.003, "USD", { isUnitPrice: true })).toBe("$0.003");
    expect(formatMoney(0.0005, "USD", { isUnitPrice: true })).toBe("$0.0005");
    expect(formatMoney(0.0125, "USD", { isUnitPrice: true })).toBe("$0.0125");
    expect(formatMoney(0.003, "EUR", { isUnitPrice: true })).not.toBe("€0.00");
  });
});
