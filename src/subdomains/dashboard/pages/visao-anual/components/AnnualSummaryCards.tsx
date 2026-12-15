import {
  CalendarRange,
  Receipt,
  Scale,
  TrendingDown,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  annualNetTotal,
  annualSpendingTotal,
  type AnnualMode,
  type AnnualTotals,
} from "../annual-utils";

type AnnualSummaryCardsProps = {
  totals: AnnualTotals;
  mode: AnnualMode;
  averageMonthly: number;
  peakMonthLabel: string | null;
  formatCurrency: (value: number) => string;
};

type SummaryCard = {
  key: string;
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone: string;
  valueClassName?: string;
};

const CARD_TONES = {
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  red: "bg-red-500/10 text-red-600 dark:text-red-400",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  primary: "bg-primary/10 text-primary",
  sky: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
} as const;

export default function AnnualSummaryCards({
  totals,
  mode,
  averageMonthly,
  peakMonthLabel,
  formatCurrency,
}: AnnualSummaryCardsProps) {
  const { t } = useTranslation();

  const spending = annualSpendingTotal(totals, mode);
  const net = annualNetTotal(totals, mode);

  const cards: SummaryCard[] = [
    {
      key: "income",
      label: t("annualView.kpis.income"),
      value: formatCurrency(totals.income),
      hint: t("annualView.kpis.entries", { count: totals.incomeCount }),
      icon: TrendingUp,
      tone: CARD_TONES.emerald,
    },
    {
      key: "expense",
      label: t("annualView.kpis.expense"),
      value: formatCurrency(
        mode === "realized" ? totals.expenseRealized : totals.expenseForecast
      ),
      hint: t("annualView.kpis.entries", { count: totals.expenseCount }),
      icon: TrendingDown,
      tone: CARD_TONES.red,
    },
    {
      key: "bill",
      label: t("annualView.kpis.bills"),
      value: formatCurrency(
        mode === "realized" ? totals.billRealized : totals.billForecast
      ),
      hint: t("annualView.kpis.entries", { count: totals.billCount }),
      icon: Receipt,
      tone: CARD_TONES.amber,
    },
    {
      key: "spending",
      label: t("annualView.kpis.spending"),
      value: formatCurrency(spending),
      hint:
        mode === "realized"
          ? t("annualView.kpis.pendingValue", {
              value: formatCurrency(totals.spendingPending),
            })
          : t("annualView.kpis.forecastHint"),
      icon: Wallet,
      tone: CARD_TONES.primary,
    },
    {
      key: "result",
      label: t("annualView.kpis.result"),
      value: formatCurrency(net),
      hint: t("annualView.kpis.resultHint"),
      icon: Scale,
      tone: net >= 0 ? CARD_TONES.sky : CARD_TONES.red,
      valueClassName: net >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400",
    },
    {
      key: "average",
      label: t("annualView.kpis.average"),
      value: formatCurrency(averageMonthly),
      hint: peakMonthLabel
        ? t("annualView.kpis.peakValue", { month: peakMonthLabel })
        : t("annualView.kpis.noSpending"),
      icon: CalendarRange,
      tone: CARD_TONES.violet,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">
      {cards.map((card) => (
        <Card key={card.key} className="glass-card h-full">
          <CardContent className="flex h-full items-start justify-between gap-3 p-4 md:p-5">
            <div className="min-w-0 space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground md:text-xs md:tracking-[0.12em]">
                {card.label}
              </p>
              <p
                className={cn(
                  "truncate text-lg font-bold tabular-nums md:text-2xl",
                  card.valueClassName
                )}
                title={card.value}
              >
                {card.value}
              </p>
              {card.hint && (
                <p className="line-clamp-2 text-[11px] text-muted-foreground md:text-xs">
                  {card.hint}
                </p>
              )}
            </div>
            <span
              className={cn("shrink-0 rounded-2xl p-2", card.tone)}
            >
              <card.icon className="h-4 w-4 md:h-5 md:w-5" />
            </span>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
