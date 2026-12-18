export type CurrencyCode = "USD" | "INR" | "EUR" | "GBP";

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  rateFromUsd: number;
  locale: string;
  label: string;
}

export const FX_RATES_CHECKED_AT = "2026-12-18" as const;
export const CURRENCY_STORAGE_KEY = "burnaudit.currency" as const;

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: {
    code: "USD",
    symbol: "$",
    rateFromUsd: 1,
    locale: "en-US",
    label: "USD ($)",
  },
  INR: {
    code: "INR",
    symbol: "₹",
    rateFromUsd: 92.33,
    locale: "en-IN",
    label: "INR (₹)",
  },
  EUR: {
    code: "EUR",
    symbol: "€",
    rateFromUsd: 0.9342,
    locale: "en-IE",
    label: "EUR (€)",
  },
  GBP: {
    code: "GBP",
    symbol: "£",
    rateFromUsd: 0.7814,
    locale: "en-GB",
    label: "GBP (£)",
  },
};

export const CURRENCY_CODES: readonly CurrencyCode[] = [
  "USD",
  "INR",
  "EUR",
  "GBP",
];

export const FX_DISCLOSURE =
  "Indicative FX (checked 2026-12-18): $1 = ₹92.33 · €0.9342 · £0.7814. Provider billing is in USD." as const;

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return (
    value === "USD" || value === "INR" || value === "EUR" || value === "GBP"
  );
}

export function convertFromUsd(
  usdAmount: number,
  currency: CurrencyCode
): number {
  return usdAmount * CURRENCIES[currency].rateFromUsd;
}

export interface FormatMoneyOptions {
  isUnitPrice?: boolean;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}

export function formatMoney(
  usdAmount: number,
  currency: CurrencyCode,
  options: FormatMoneyOptions = {}
): string {
  const cfg = CURRENCIES[currency];
  const converted = convertFromUsd(usdAmount, currency);
  const abs = Math.abs(converted);

  let minDecimals: number;
  let maxDecimals: number;

  if (
    options.minimumFractionDigits !== undefined ||
    options.maximumFractionDigits !== undefined
  ) {
    minDecimals = options.minimumFractionDigits ?? 0;
    maxDecimals = Math.max(minDecimals, options.maximumFractionDigits ?? 2);
  } else if (abs === 0) {
    minDecimals = 0;
    maxDecimals = 0;
  } else if (options.isUnitPrice) {
    if (abs < 0.01) {
      minDecimals = 3;
      maxDecimals = 4;
    } else if (abs < 1) {
      minDecimals = 2;
      maxDecimals = 4;
    } else {
      minDecimals = 2;
      maxDecimals = 2;
    }
  } else if (abs < 0.01) {
    minDecimals = 3;
    maxDecimals = 4;
  } else if (abs >= 100) {
    minDecimals = 0;
    maxDecimals = 0;
  } else {
    minDecimals = 2;
    maxDecimals = 2;
  }

  return new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency: cfg.code,
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: maxDecimals,
  }).format(converted);
}

function formatShortNumber(value: number, maxDecimals: number = 1): string {
  const fixed = value.toFixed(maxDecimals);
  return fixed.replace(/\.0+$/, "").replace(/(\.\d*[1-9])0+$/, "$1");
}

export function formatCompactMoney(
  usdAmount: number,
  currency: CurrencyCode
): string {
  const cfg = CURRENCIES[currency];
  const converted = convertFromUsd(usdAmount, currency);
  const sign = converted < 0 ? "-" : "";
  const abs = Math.abs(converted);

  if (currency === "INR") {
    if (abs >= 10_000_000) {
      return `${sign}${cfg.symbol}${formatShortNumber(abs / 10_000_000)}Cr`;
    }
    if (abs >= 100_000) {
      return `${sign}${cfg.symbol}${formatShortNumber(abs / 100_000)}L`;
    }
    if (abs >= 1_000) {
      return `${sign}${cfg.symbol}${formatShortNumber(abs / 1_000)}k`;
    }
    return `${sign}${cfg.symbol}${Math.round(abs)}`;
  }

  if (abs >= 1_000_000) {
    return `${sign}${cfg.symbol}${formatShortNumber(abs / 1_000_000)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${cfg.symbol}${formatShortNumber(abs / 1_000)}k`;
  }
  if (abs > 0 && abs < 10) {
    return `${sign}${cfg.symbol}${formatShortNumber(abs, 2)}`;
  }
  return `${sign}${cfg.symbol}${Math.round(abs)}`;
}
