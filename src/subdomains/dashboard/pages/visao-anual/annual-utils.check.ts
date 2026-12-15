import assert from "node:assert/strict";
import type { Transaction } from "@/types/entities/Transaction";
import {
  annualCellValue,
  annualNetTotal,
  annualSpendingTotal,
  buildAnnualBuckets,
  findAnnualPeakMonth,
  getAnnualRange,
  isCalendarYearRange,
  normalizeAnnualGroupKey,
  resolveAnnualBucketIndex,
  summarizeAnnual,
} from "./annual-utils";

const buckets = buildAnnualBuckets(2026);
assert.equal(buckets.length, 12);
assert.equal(buckets[0].monthKey, "2026-01");
assert.equal(buckets[0].startDate, "2026-01-01");
assert.equal(buckets[11].endDate, "2026-12-31");
assert.equal(isCalendarYearRange(buckets), true);

const customBuckets = buildAnnualBuckets(2026, {
  periodStartDay: 26,
  periodEndDay: 25,
});
assert.equal(customBuckets[0].startDate, "2025-12-26");
assert.equal(customBuckets[0].endDate, "2026-01-25");
assert.equal(customBuckets[11].startDate, "2026-11-26");
assert.equal(customBuckets[11].endDate, "2026-12-25");
assert.equal(isCalendarYearRange(customBuckets), false);
assert.deepEqual(getAnnualRange(customBuckets), {
  startDate: "2025-12-26",
  endDate: "2026-12-25",
});

assert.equal(resolveAnnualBucketIndex("2026-02-15", buckets), 1);
assert.equal(resolveAnnualBucketIndex("2025-12-31", buckets), -1);
assert.equal(resolveAnnualBucketIndex("2026-12-20", customBuckets), 11);

assert.equal(normalizeAnnualGroupKey("  Mercado   do Bairro "), "mercado do bairro");
assert.equal(normalizeAnnualGroupKey(undefined), "");

const makeTransaction = (
  transaction: Partial<Transaction> & Pick<Transaction, "type" | "value" | "date">
): Transaction => ({
  description: "",
  category: "",
  walletId: "wallet-1",
  ...transaction,
});

const transactions: Transaction[] = [
  makeTransaction({
    type: "despesa",
    value: 100,
    date: "2026-01-05",
    category: "Alimentação",
    description: "Mercado",
    paid: true,
  }),
  makeTransaction({
    type: "conta",
    value: 50,
    date: "2026-01-20",
    category: "Luz",
    description: "Luz",
    paid: false,
  }),
  makeTransaction({
    type: "receita",
    value: 1000,
    date: "2026-01-10",
    category: "Salário",
    description: "Salário",
  }),
  makeTransaction({
    type: "despesa",
    value: 30,
    date: "2026-02-03",
    category: "Alimentação",
    description: "mercado",
    paid: false,
  }),
  makeTransaction({
    type: "despesa",
    value: 999,
    date: "2026-02-04",
    category: "Alimentação",
    description: "Mercado",
    paid: false,
    skipped: true,
  }),
  makeTransaction({
    type: "despesa",
    value: 77,
    date: "2025-12-31",
    category: "Alimentação",
    description: "Mercado",
    paid: true,
  }),
  makeTransaction({
    type: "conta",
    value: 200,
    date: "2026-03-01",
    category: "Luz",
    description: "Luz",
    paid: true,
  }),
  makeTransaction({
    type: "receita",
    value: 500,
    date: "2026-02-10",
    category: "Freelancer",
    description: "Freelance",
  }),
];

const summary = summarizeAnnual(transactions, buckets, {
  resolveGroupKey: (transaction) =>
    normalizeAnnualGroupKey(transaction.description),
});

assert.equal(summary.totals.income, 1500);
assert.equal(summary.totals.incomeCount, 2);
assert.equal(summary.totals.expenseRealized, 100);
assert.equal(summary.totals.expensePending, 30);
assert.equal(summary.totals.billRealized, 200);
assert.equal(summary.totals.billPending, 50);
assert.equal(summary.totals.spendingRealized, 300);
assert.equal(summary.totals.spendingPending, 80);
assert.equal(summary.totals.spendingForecast, 380);
assert.equal(summary.totals.netRealized, 1200);
assert.equal(summary.totals.netForecast, 1120);
assert.equal(summary.totals.activeMonths, 3);
assert.equal(summary.totals.transactionCount, 6);
assert.equal(annualSpendingTotal(summary.totals, "realized"), 300);
assert.equal(annualSpendingTotal(summary.totals, "forecast"), 380);
assert.equal(annualNetTotal(summary.totals, "forecast"), 1120);

assert.equal(summary.months[0].spendingRealized, 100);
assert.equal(summary.months[0].spendingPending, 50);
assert.equal(summary.months[0].spendingForecast, 150);
assert.equal(summary.months[1].spendingForecast, 30);
assert.equal(summary.months[2].spendingForecast, 200);

const mercado = summary.items.find((item) => item.key === "mercado");
const luz = summary.items.find((item) => item.key === "luz");
assert.ok(mercado);
assert.ok(luz);
assert.equal(mercado.count, 2);
assert.equal(mercado.realized, 100);
assert.equal(mercado.pending, 30);
assert.equal(mercado.forecast, 130);
assert.equal(mercado.cells[0].realized, 100);
assert.equal(mercado.cells[1].pending, 30);
assert.equal(luz.realized, 200);
assert.equal(luz.pending, 50);
assert.equal(annualCellValue(luz.cells[2], "realized"), 200);
assert.equal(annualCellValue(luz.cells[0], "forecast"), 50);

const peak = findAnnualPeakMonth(summary.months, "forecast");
assert.equal(peak?.bucket.monthKey, "2026-03");
assert.equal(findAnnualPeakMonth(summary.months, "realized")?.bucket.monthKey, "2026-03");

const customSummary = summarizeAnnual(
  [
    makeTransaction({
      type: "despesa",
      value: 40,
      date: "2025-12-27",
      category: "Alimentação",
      description: "Mercado",
      paid: true,
    }),
  ],
  customBuckets,
  { resolveGroupKey: (transaction) => transaction.category }
);
assert.equal(customSummary.totals.spendingRealized, 40);
assert.equal(customSummary.months[0].spendingRealized, 40);

console.log("annual-utils.check.ts: ok");
