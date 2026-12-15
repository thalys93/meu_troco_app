import type { Transaction } from "@/types/entities/Transaction";
import {
  getFinancialPeriodRange,
  normalizeLocalDateString,
  type FinancialPeriodPreference,
} from "../../utils/month-range";

export type AnnualMode = "realized" | "forecast";

export type AnnualGrouping = "category" | "description" | "type";

export type AnnualBucket = {
  /** Chave YYYY-MM do período financeiro. */
  monthKey: string;
  year: number;
  /** 0 = janeiro, 11 = dezembro. */
  monthIndex: number;
  startDate: string;
  endDate: string;
};

export type AnnualCell = {
  realized: number;
  pending: number;
  forecast: number;
  count: number;
};

export type AnnualItemRow = {
  key: string;
  cells: AnnualCell[];
  realized: number;
  pending: number;
  forecast: number;
  count: number;
};

export type AnnualMonthSummary = {
  bucket: AnnualBucket;
  income: number;
  incomeCount: number;
  expense: AnnualCell;
  bill: AnnualCell;
  spendingRealized: number;
  spendingPending: number;
  spendingForecast: number;
};

export type AnnualTotals = {
  income: number;
  incomeCount: number;
  expenseCount: number;
  billCount: number;
  expenseRealized: number;
  expensePending: number;
  expenseForecast: number;
  billRealized: number;
  billPending: number;
  billForecast: number;
  spendingRealized: number;
  spendingPending: number;
  spendingForecast: number;
  netRealized: number;
  netForecast: number;
  /** Quantidade de meses com alguma movimentação de gasto. */
  activeMonths: number;
  transactionCount: number;
};

export type AnnualSummary = {
  year: number;
  buckets: AnnualBucket[];
  months: AnnualMonthSummary[];
  items: AnnualItemRow[];
  totals: AnnualTotals;
};

export const emptyAnnualCell = (): AnnualCell => ({
  realized: 0,
  pending: 0,
  forecast: 0,
  count: 0,
});

const addToCell = (cell: AnnualCell, amount: number, realized: boolean) => {
  if (realized) {
    cell.realized += amount;
  } else {
    cell.pending += amount;
  }
  cell.forecast = cell.realized + cell.pending;
  cell.count += 1;
};

/**
 * Monta os 12 períodos financeiros de um ano.
 * Respeita períodos customizados (ex.: 26 → 25), que podem começar no ano anterior.
 */
export const buildAnnualBuckets = (
  year: number,
  period?: FinancialPeriodPreference
): AnnualBucket[] =>
  Array.from({ length: 12 }, (_, monthIndex) => {
    const monthKey = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
    const range = getFinancialPeriodRange(monthKey, period);
    return {
      monthKey,
      year,
      monthIndex,
      startDate: range.startDate,
      endDate: range.endDate,
    };
  });

/** Índice (0-11) do bucket que contém a data; -1 quando fora do ano financeiro. */
export const resolveAnnualBucketIndex = (
  date: string,
  buckets: AnnualBucket[]
): number => {
  const ymd = normalizeLocalDateString(date);
  if (!ymd) return -1;
  return buckets.findIndex(
    (bucket) => ymd >= bucket.startDate && ymd <= bucket.endDate
  );
};

/** Transações puladas nunca entram nos totais anuais. */
export const isAnnualSkipped = (transaction: Transaction): boolean =>
  (transaction.type === "conta" || transaction.type === "despesa") &&
  transaction.skipped === true;

/**
 * Receitas já são consideradas realizadas.
 * Contas e despesas só são realizadas quando marcadas como pagas.
 */
export const isAnnualRealized = (transaction: Transaction): boolean => {
  if (transaction.type === "receita") return true;
  return transaction.paid === true && transaction.skipped !== true;
};

export const normalizeAnnualGroupKey = (value: string | undefined): string =>
  (value ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase();

export type SummarizeAnnualOptions = {
  /** Chave de agrupamento de cada item (categoria, descrição, tipo...). */
  resolveGroupKey?: (transaction: Transaction) => string;
};

/**
 * Única passada sobre as transações: agrega por mês e por item.
 * Gastos realizados e pendentes são calculados juntos para permitir
 * alternar entre "realizado" e "previsto" sem recalcular tudo.
 */
export const summarizeAnnual = (
  transactions: Transaction[],
  buckets: AnnualBucket[],
  options: SummarizeAnnualOptions = {}
): AnnualSummary => {
  const months: AnnualMonthSummary[] = buckets.map((bucket) => ({
    bucket,
    income: 0,
    incomeCount: 0,
    expense: emptyAnnualCell(),
    bill: emptyAnnualCell(),
    spendingRealized: 0,
    spendingPending: 0,
    spendingForecast: 0,
  }));

  const itemMap = new Map<string, AnnualItemRow>();

  let transactionCount = 0;

  for (const transaction of transactions) {
    if (isAnnualSkipped(transaction)) continue;

    const bucketIndex = resolveAnnualBucketIndex(transaction.date, buckets);
    if (bucketIndex < 0) continue;

    const amount = Number.isFinite(transaction.value) ? transaction.value : 0;
    const month = months[bucketIndex];
    transactionCount += 1;

    if (transaction.type === "receita") {
      month.income += amount;
      month.incomeCount += 1;
      continue;
    }

    const realized = isAnnualRealized(transaction);
    const target = transaction.type === "conta" ? month.bill : month.expense;
    addToCell(target, amount, realized);

    // A chave vem pronta do resolver (inclusive normalizada quando for descrição).
    const key =
      String(options.resolveGroupKey?.(transaction) ?? transaction.category ?? "")
        .trim() || "—";

    let row = itemMap.get(key);
    if (!row) {
      row = {
        key,
        cells: Array.from({ length: buckets.length }, emptyAnnualCell),
        realized: 0,
        pending: 0,
        forecast: 0,
        count: 0,
      };
      itemMap.set(key, row);
    }

    if (row.cells[bucketIndex]) {
      addToCell(row.cells[bucketIndex], amount, realized);
    }
    if (realized) {
      row.realized += amount;
    } else {
      row.pending += amount;
    }
    row.forecast = row.realized + row.pending;
    row.count += 1;
  }

  months.forEach((month) => {
    month.spendingRealized = month.expense.realized + month.bill.realized;
    month.spendingPending = month.expense.pending + month.bill.pending;
    month.spendingForecast = month.expense.forecast + month.bill.forecast;
  });

  const totals = months.reduce<AnnualTotals>(
    (acc, month) => {
      acc.income += month.income;
      acc.incomeCount += month.incomeCount;
      acc.expenseCount += month.expense.count;
      acc.billCount += month.bill.count;
      acc.expenseRealized += month.expense.realized;
      acc.expensePending += month.expense.pending;
      acc.expenseForecast += month.expense.forecast;
      acc.billRealized += month.bill.realized;
      acc.billPending += month.bill.pending;
      acc.billForecast += month.bill.forecast;
      acc.spendingRealized += month.spendingRealized;
      acc.spendingPending += month.spendingPending;
      acc.spendingForecast += month.spendingForecast;
      if (month.spendingForecast > 0) acc.activeMonths += 1;
      return acc;
    },
    {
      income: 0,
      incomeCount: 0,
      expenseCount: 0,
      billCount: 0,
      expenseRealized: 0,
      expensePending: 0,
      expenseForecast: 0,
      billRealized: 0,
      billPending: 0,
      billForecast: 0,
      spendingRealized: 0,
      spendingPending: 0,
      spendingForecast: 0,
      netRealized: 0,
      netForecast: 0,
      activeMonths: 0,
      transactionCount: 0,
    }
  );

  totals.netRealized = totals.income - totals.spendingRealized;
  totals.netForecast = totals.income - totals.spendingForecast;
  totals.transactionCount = transactionCount;

  return {
    year: buckets[0]?.year ?? new Date().getFullYear(),
    buckets,
    months,
    items: Array.from(itemMap.values()),
    totals,
  };
};

export const annualCellValue = (
  cell: AnnualCell,
  mode: AnnualMode
): number => (mode === "realized" ? cell.realized : cell.forecast);

export const annualSpendingTotal = (
  totals: AnnualTotals,
  mode: AnnualMode
): number => (mode === "realized" ? totals.spendingRealized : totals.spendingForecast);

export const annualNetTotal = (
  totals: AnnualTotals,
  mode: AnnualMode
): number => (mode === "realized" ? totals.netRealized : totals.netForecast);

export const findAnnualPeakMonth = (
  months: AnnualMonthSummary[],
  mode: AnnualMode
): AnnualMonthSummary | null => {
  let peak: AnnualMonthSummary | null = null;
  let peakValue = 0;

  for (const month of months) {
    const value =
      mode === "realized" ? month.spendingRealized : month.spendingForecast;
    if (value > peakValue) {
      peak = month;
      peakValue = value;
    }
  }

  return peak;
};

/** Período total coberto pelo ano financeiro (primeiro início → último fim). */
export const getAnnualRange = (buckets: AnnualBucket[]) => {
  if (buckets.length === 0) {
    return { startDate: "", endDate: "" };
  }
  return {
    startDate: buckets[0].startDate,
    endDate: buckets[buckets.length - 1].endDate,
  };
};

/** Verdadeiro quando o ano financeiro bate com o ano civil. */
export const isCalendarYearRange = (buckets: AnnualBucket[]): boolean => {
  if (buckets.length === 0) return true;
  const { startDate, endDate } = getAnnualRange(buckets);
  return (
    startDate === `${buckets[0].year}-01-01` &&
    endDate === `${buckets[0].year}-12-31`
  );
};
