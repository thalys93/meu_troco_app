import { parseMonthKey } from "../../utils/month-range";

export const resolveAnnualCurrencyCode = (language: string): string => {
  if (language === "pt-BR") return "BRL";
  if (language === "es") return "EUR";
  return "USD";
};

export const resolveAnnualCurrencySymbol = (language: string): string => {
  if (language === "pt-BR") return "R$";
  if (language === "es") return "€";
  return "$";
};

export const formatAnnualCurrency = (
  value: number,
  language: string,
  options?: { compact?: boolean }
): string =>
  new Intl.NumberFormat(language, {
    style: "currency",
    currency: resolveAnnualCurrencyCode(language),
    notation: options?.compact ? "compact" : "standard",
    minimumFractionDigits: options?.compact ? 0 : 2,
    maximumFractionDigits: options?.compact ? 1 : 2,
  }).format(value);

/** Número compacto sem símbolo, para caber nas células da matriz. */
export const formatAnnualCompactNumber = (
  value: number,
  language: string
): string =>
  new Intl.NumberFormat(language, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);

export const formatAnnualMonthShort = (
  monthKey: string,
  language: string
): string =>
  new Intl.DateTimeFormat(language, { month: "short" })
    .format(parseMonthKey(monthKey))
    .replace(/\.$/, "");

export const formatAnnualMonthLong = (
  monthKey: string,
  language: string
): string =>
  new Intl.DateTimeFormat(language, { month: "long", year: "numeric" }).format(
    parseMonthKey(monthKey)
  );

export const formatAnnualDayMonth = (
  ymd: string,
  language: string
): string => {
  const [yearText, monthText, dayText] = ymd.split("-");
  const year = Number(yearText);
  const month = Number(monthText) - 1;
  const day = Number(dayText);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return ymd;
  }
  return new Intl.DateTimeFormat(language, {
    day: "2-digit",
    month: "short",
  }).format(new Date(year, month, day));
};

export const formatAnnualDayMonthWithYear = (
  ymd: string,
  language: string
): string => {
  const [yearText, monthText, dayText] = ymd.split("-");
  const year = Number(yearText);
  const month = Number(monthText) - 1;
  const day = Number(dayText);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return ymd;
  }
  return new Intl.DateTimeFormat(language, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(year, month, day));
};

export const capitalizeAnnualLabel = (value: string): string =>
  value.length === 0 ? value : `${value.charAt(0).toLocaleUpperCase()}${value.slice(1)}`;
