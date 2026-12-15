import React from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import {
  formatAnnualCurrency,
  formatAnnualMonthLong,
  formatAnnualMonthShort,
} from "../annual-format";
import {
  type AnnualMode,
  type AnnualMonthSummary,
} from "../annual-utils";

const EXPENSE_BAR_COLOR = "#ef4444";
const BILL_BAR_COLOR = "#f59e0b";

type MonthChartRow = {
  monthKey: string;
  label: string;
  expense: number;
  bill: number;
  total: number;
  pending: number;
};

type AnnualSpendingChartProps = {
  months: AnnualMonthSummary[];
  mode: AnnualMode;
  language: string;
  onSelectMonth: (monthKey: string) => void;
};

type ChartClickState = {
  activePayload?: { payload?: MonthChartRow }[];
};

const readChartRow = (state: unknown): MonthChartRow | undefined => {
  const candidate = state as
    | { monthKey?: string; payload?: MonthChartRow }
    | undefined;
  if (candidate?.monthKey) return candidate as MonthChartRow;
  if (candidate?.payload?.monthKey) return candidate.payload;
  return (state as ChartClickState)?.activePayload?.[0]?.payload;
};

export default function AnnualSpendingChart({
  months,
  mode,
  language,
  onSelectMonth,
}: AnnualSpendingChartProps) {
  const { t } = useTranslation();

  const data = React.useMemo<MonthChartRow[]>(
    () =>
      months.map((month) => ({
        monthKey: month.bucket.monthKey,
        label: formatAnnualMonthShort(month.bucket.monthKey, language),
        expense:
          mode === "realized" ? month.expense.realized : month.expense.forecast,
        bill: mode === "realized" ? month.bill.realized : month.bill.forecast,
        total:
          mode === "realized"
            ? month.spendingRealized
            : month.spendingForecast,
        pending: month.spendingPending,
      })),
    [language, mode, months]
  );

  const annualTotal = React.useMemo(
    () =>
      months.reduce(
        (acc, month) =>
          acc +
          (mode === "realized"
            ? month.spendingRealized
            : month.spendingForecast),
        0
      ),
    [mode, months]
  );

  const hasData = data.some((row) => row.total > 0);

  const handleChartClick = (state: unknown) => {
    const row = readChartRow(state);
    if (row?.monthKey) onSelectMonth(row.monthKey);
  };

  const renderLegendChip = (label: string, color: string) => (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/30 px-2 py-1 text-xs">
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
        aria-hidden
      />
      <span className="text-foreground">{label}</span>
    </div>
  );

  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-base md:text-lg">
          {t("annualView.chart.title")}
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          {hasData
            ? t("annualView.chart.totalValue", {
                value: formatAnnualCurrency(annualTotal, language),
              })
            : t("annualView.chart.subtitle")}
        </p>
      </CardHeader>
      <CardContent>
        {!hasData ? (
          <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
            {t("annualView.chart.empty")}
          </div>
        ) : (
          <>
            <ChartContainer
              config={{
                expense: {
                  label: t("annualView.chart.expense"),
                  color: EXPENSE_BAR_COLOR,
                },
                bill: {
                  label: t("annualView.chart.bill"),
                  color: BILL_BAR_COLOR,
                },
              }}
              className="h-[260px] w-full"
            >
              <BarChart
                data={data}
                accessibilityLayer
                margin={{ left: 4, right: 4, top: 8 }}
              >
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={48}
                  tickFormatter={(value: number) =>
                    new Intl.NumberFormat(language, {
                      notation: "compact",
                      maximumFractionDigits: 1,
                    }).format(value)
                  }
                />
                <ChartTooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0]?.payload as MonthChartRow | undefined;
                    if (!row) return null;

                    return (
                      <div className="grid min-w-[10rem] gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
                        <div>
                          <p className="font-medium capitalize text-foreground">
                            {label}
                          </p>
                          <p className="font-mono font-semibold tabular-nums text-foreground">
                            {formatAnnualCurrency(row.total, language)}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {formatAnnualMonthLong(row.monthKey, language)}
                          </p>
                        </div>
                        <div className="grid gap-1 border-t border-border/50 pt-1">
                          {row.expense > 0 && (
                            <div className="flex items-center justify-between gap-3">
                              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{ backgroundColor: EXPENSE_BAR_COLOR }}
                                  aria-hidden
                                />
                                {t("annualView.chart.expense")}
                              </span>
                              <span className="font-mono font-medium tabular-nums text-foreground">
                                {formatAnnualCurrency(row.expense, language)}
                              </span>
                            </div>
                          )}
                          {row.bill > 0 && (
                            <div className="flex items-center justify-between gap-3">
                              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{ backgroundColor: BILL_BAR_COLOR }}
                                  aria-hidden
                                />
                                {t("annualView.chart.bill")}
                              </span>
                              <span className="font-mono font-medium tabular-nums text-foreground">
                                {formatAnnualCurrency(row.bill, language)}
                              </span>
                            </div>
                          )}
                        </div>
                        {row.pending > 0 && (
                          <p className="border-t border-border/50 pt-1 text-[10px] text-amber-700 dark:text-amber-300">
                            {t("annualView.kpis.pendingValue", {
                              value: formatAnnualCurrency(
                                row.pending,
                                language
                              ),
                            })}
                          </p>
                        )}
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="expense"
                  stackId="spending"
                  fill="var(--color-expense)"
                  maxBarSize={36}
                  className="cursor-pointer"
                  onClick={handleChartClick}
                />
                <Bar
                  dataKey="bill"
                  stackId="spending"
                  fill="var(--color-bill)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                  className="cursor-pointer"
                  onClick={handleChartClick}
                />
              </BarChart>
            </ChartContainer>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {renderLegendChip(
                  t("annualView.chart.expense"),
                  EXPENSE_BAR_COLOR
                )}
                {renderLegendChip(t("annualView.chart.bill"), BILL_BAR_COLOR)}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {t("annualView.chart.clickHint")}
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
