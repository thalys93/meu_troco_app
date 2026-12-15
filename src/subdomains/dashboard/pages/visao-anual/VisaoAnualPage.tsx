import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CalendarRange, FileText } from "lucide-react";
import { Shimmer } from "@shimmer-from-structure/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Transaction } from "@/types/entities/Transaction";
import { useUserTransactions } from "@/utils/services/api/transation";
import { useDashboardStats } from "@/hooks/use-dashboard";
import { useCategories } from "@/hooks/use-categories";
import PrivateLayout from "../../layout/PrivateLayout";
import {
  persistDashboardSelectedMonth,
  persistTransactionListFilters,
  useDashboardPreferences,
} from "../../context/dashboard-preferences";
import {
  getFinancialMonthKeyForDate,
  normalizeLocalDateString,
} from "../../utils/month-range";
import {
  annualSpendingTotal,
  buildAnnualBuckets,
  findAnnualPeakMonth,
  getAnnualRange,
  isAnnualRealized,
  isAnnualSkipped,
  isCalendarYearRange,
  normalizeAnnualGroupKey,
  summarizeAnnual,
  type AnnualGrouping,
  type AnnualMode,
} from "./annual-utils";
import {
  capitalizeAnnualLabel,
  formatAnnualDayMonthWithYear,
  formatAnnualMonthShort,
} from "./annual-format";
import AnnualToolbar from "./components/AnnualToolbar";
import AnnualSummaryCards from "./components/AnnualSummaryCards";
import AnnualSpendingChart from "./components/AnnualSpendingChart";
import AnnualItemRanking from "./components/AnnualItemRanking";
import AnnualMatrixTable from "./components/AnnualMatrixTable";
import AnnualCellDrilldown, {
  type AnnualDrilldownSelection,
} from "./components/AnnualCellDrilldown";

const GROUPING_STORAGE_KEY = "annual-view-grouping";
const MODE_STORAGE_KEY = "annual-view-mode";

const readStoredGrouping = (): AnnualGrouping => {
  if (typeof window === "undefined") return "category";
  const stored = window.localStorage.getItem(GROUPING_STORAGE_KEY);
  if (stored === "description" || stored === "type") return stored;
  return "category";
};

const readStoredMode = (): AnnualMode => {
  if (typeof window === "undefined") return "realized";
  return window.localStorage.getItem(MODE_STORAGE_KEY) === "forecast"
    ? "forecast"
    : "realized";
};

function VisaoAnualPageBody() {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const navigate = useNavigate();

  const { data: transactions = [], isLoading } = useUserTransactions();
  const { formatCurrency } = useDashboardStats();
  const { getCategoryLabel, categoryLookup } = useCategories();
  const {
    selectedMonth,
    setSelectedMonth,
    financialPeriod,
    layoutMode,
  } = useDashboardPreferences();

  const [year, setYear] = useState(() => {
    const parsed = Number(selectedMonth.slice(0, 4));
    return Number.isFinite(parsed) && parsed > 1900
      ? parsed
      : new Date().getFullYear();
  });
  const [grouping, setGrouping] = useState<AnnualGrouping>(readStoredGrouping);
  const [mode, setMode] = useState<AnnualMode>(readStoredMode);
  const [selection, setSelection] =
    useState<AnnualDrilldownSelection | null>(null);

  const currentFinancialYear = Number(
    getFinancialMonthKeyForDate(new Date(), financialPeriod).slice(0, 4)
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(GROUPING_STORAGE_KEY, grouping);
    } catch {
      /* ignore quota / private mode */
    }
  }, [grouping]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, mode);
    } catch {
      /* ignore quota / private mode */
    }
  }, [mode]);

  const buckets = useMemo(
    () => buildAnnualBuckets(year, financialPeriod),
    [financialPeriod, year]
  );

  const resolveGroupKey = useCallback(
    (transaction: Transaction) => {
      if (grouping === "type") return transaction.type;
      if (grouping === "description") {
        return normalizeAnnualGroupKey(transaction.description);
      }
      return categoryLookup.get(transaction.category)?.id ?? transaction.category;
    },
    [categoryLookup, grouping]
  );

  const summary = useMemo(
    () => summarizeAnnual(transactions, buckets, { resolveGroupKey }),
    [buckets, resolveGroupKey, transactions]
  );

  const resolveCategoryLabel = useCallback(
    (categoryRef: string) => {
      const isUnresolvedId =
        /^[A-Za-z0-9]{20}$/.test(categoryRef) &&
        !categoryLookup.has(categoryRef);
      if (isUnresolvedId) return t("annualView.unknownCategory");
      return getCategoryLabel(categoryRef);
    },
    [categoryLookup, getCategoryLabel, t]
  );

  const getItemLabel = useCallback(
    (key: string) => {
      if (grouping === "category") return resolveCategoryLabel(key);
      if (grouping === "type") return t(`annualView.types.${key}`, key);
      return capitalizeAnnualLabel(key);
    },
    [grouping, resolveCategoryLabel, t]
  );

  const spendingTotal = annualSpendingTotal(summary.totals, mode);
  const activeMonths = summary.totals.activeMonths || 1;
  const averageMonthly = spendingTotal / activeMonths;
  const peakMonth = findAnnualPeakMonth(summary.months, mode);

  const hasAnyData = summary.months.some(
    (month) => month.spendingForecast > 0 || month.income > 0
  );

  const periodLabel = useMemo(() => {
    if (isCalendarYearRange(buckets)) return null;
    const range = getAnnualRange(buckets);
    return t("annualView.periodHint", {
      start: formatAnnualDayMonthWithYear(range.startDate, language),
      end: formatAnnualDayMonthWithYear(range.endDate, language),
    });
  }, [buckets, language, t]);

  const changeYear = (nextYear: number) => {
    setYear(nextYear);
    setSelection(null);
  };

  const handleCellClick = (itemKey: string, monthIndex: number) => {
    setSelection({
      itemKey,
      itemLabel: getItemLabel(itemKey),
      monthIndex,
    });
  };

  const selectedBucket = selection
    ? summary.buckets[selection.monthIndex] ?? null
    : null;

  const drilldownTransactions = useMemo(() => {
    if (!selection) return [];
    const bucket = summary.buckets[selection.monthIndex];
    if (!bucket) return [];

    return transactions
      .filter((transaction) => {
        if (transaction.type === "receita") return false;
        if (isAnnualSkipped(transaction)) return false;
        if (mode === "realized" && !isAnnualRealized(transaction)) return false;

        const date = normalizeLocalDateString(transaction.date);
        if (!date || date < bucket.startDate || date > bucket.endDate) {
          return false;
        }

        return resolveGroupKey(transaction).trim() === selection.itemKey;
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [mode, resolveGroupKey, selection, summary.buckets, transactions]);

  const handleOpenMonth = (monthKey: string) => {
    persistDashboardSelectedMonth(monthKey);
    setSelectedMonth(monthKey);
    setSelection(null);
    navigate("/dashboard");
  };

  const canOpenTransactions = grouping === "category" || grouping === "type";

  const handleOpenTransactions = (scope: "month" | "year") => {
    if (!selection || !canOpenTransactions) return;

    const range =
      scope === "month" && selectedBucket
        ? {
            startDate: selectedBucket.startDate,
            endDate: selectedBucket.endDate,
          }
        : getAnnualRange(buckets);

    if (scope === "month" && selectedBucket) {
      persistDashboardSelectedMonth(selectedBucket.monthKey);
    }

    persistTransactionListFilters({
      card: "Todos",
      categories:
        grouping === "category"
          ? [selection.itemKey === "—" ? "" : selection.itemKey]
          : ["Todos"],
      types: grouping === "type" ? [selection.itemKey] : ["despesa", "conta"],
      minValue: "",
      maxValue: "",
      startDate: range.startDate,
      endDate: range.endDate,
      dateRangeLockedToMonth: scope === "month",
      tableSortColumn: "date",
      tableSortOrder: "desc",
    });

    setSelection(null);
    navigate("/dashboard/transactions");
  };

  return (
    <div
      className={cn(
        "container mx-auto mt-8 mb-24 space-y-6 px-4 md:mt-12 md:mb-12 md:px-6",
        layoutMode === "notion" ? "max-w-screen-2xl" : "max-w-6xl"
      )}
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {t("annualView.eyebrow", { year })}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            {t("annualView.title")}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            {t("annualView.subtitle")}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="w-fit rounded-full"
          onClick={() => navigate("/dashboard/relatorios")}
        >
          <FileText className="mr-2 h-4 w-4" />
          {t("annualView.openReports")}
        </Button>
      </div>

      <AnnualToolbar
        year={year}
        isCurrentYear={year === currentFinancialYear}
        grouping={grouping}
        mode={mode}
        periodLabel={periodLabel}
        onPreviousYear={() => changeYear(year - 1)}
        onNextYear={() => changeYear(year + 1)}
        onCurrentYear={() => changeYear(currentFinancialYear)}
        onGroupingChange={(nextGrouping) => {
          setGrouping(nextGrouping);
          setSelection(null);
        }}
        onModeChange={(nextMode) => {
          setMode(nextMode);
          setSelection(null);
        }}
      />

      <Shimmer loading={isLoading}>
        {!hasAnyData ? (
          <Card className="glass-card">
            <CardContent className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <div className="rounded-2xl bg-primary/10 p-3 text-primary">
                <CalendarRange className="h-8 w-8" />
              </div>
              <h2 className="text-lg font-semibold">
                {t("annualView.empty.title", { year })}
              </h2>
              <p className="max-w-md text-sm text-muted-foreground">
                {t("annualView.empty.description")}
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                <Button size="sm" asChild>
                  <Link to="/dashboard/expenses">
                    {t("dashboard.actions.expense")}
                  </Link>
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <Link to="/dashboard/contas">
                    {t("dashboard.actions.bill")}
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            <AnnualSummaryCards
              totals={summary.totals}
              mode={mode}
              averageMonthly={averageMonthly}
              peakMonthLabel={
                peakMonth
                  ? formatAnnualMonthShort(peakMonth.bucket.monthKey, language)
                  : null
              }
              formatCurrency={formatCurrency}
            />

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <AnnualSpendingChart
                months={summary.months}
                mode={mode}
                language={language}
                onSelectMonth={handleOpenMonth}
              />
              <AnnualItemRanking
                items={summary.items}
                mode={mode}
                language={language}
                getItemLabel={getItemLabel}
              />
            </div>

            <AnnualMatrixTable
              summary={summary}
              mode={mode}
              language={language}
              getItemLabel={getItemLabel}
              onCellClick={handleCellClick}
            />
          </>
        )}
      </Shimmer>

      <AnnualCellDrilldown
        open={Boolean(selection)}
        onOpenChange={(open) => {
          if (!open) setSelection(null);
        }}
        selection={selection}
        bucket={selectedBucket}
        transactions={drilldownTransactions}
        language={language}
        getCategoryLabel={resolveCategoryLabel}
        onOpenMonth={handleOpenMonth}
        canOpenTransactions={canOpenTransactions}
        onOpenTransactions={handleOpenTransactions}
      />
    </div>
  );
}

export default function VisaoAnualPage() {
  return (
    <PrivateLayout>
      <VisaoAnualPageBody />
    </PrivateLayout>
  );
}
