import React from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  formatAnnualCompactNumber,
  formatAnnualCurrency,
  formatAnnualMonthLong,
  formatAnnualMonthShort,
  resolveAnnualCurrencySymbol,
} from "../annual-format";
import {
  annualCellValue,
  type AnnualItemRow,
  type AnnualMode,
  type AnnualSummary,
} from "../annual-utils";

type AnnualMatrixTableProps = {
  summary: AnnualSummary;
  mode: AnnualMode;
  language: string;
  getItemLabel: (key: string) => string;
  onCellClick: (itemKey: string, monthIndex: number) => void;
};

type MatrixRow = {
  key: string;
  label: string;
  item: AnnualItemRow;
  total: number;
};

export default function AnnualMatrixTable({
  summary,
  mode,
  language,
  getItemLabel,
  onCellClick,
}: AnnualMatrixTableProps) {
  const { t } = useTranslation();

  const rows = React.useMemo<MatrixRow[]>(() => {
    return summary.items
      .map((item) => ({
        key: item.key,
        label: getItemLabel(item.key),
        item,
        total: mode === "realized" ? item.realized : item.forecast,
      }))
      .filter((row) => row.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [getItemLabel, mode, summary.items]);

  const monthTotals = React.useMemo(
    () =>
      summary.months.map((month) =>
        mode === "realized" ? month.spendingRealized : month.spendingForecast
      ),
    [mode, summary.months]
  );

  const grandTotal = monthTotals.reduce((acc, value) => acc + value, 0);
  const maxCell = React.useMemo(() => {
    let max = 0;
    for (const row of rows) {
      for (const cell of row.item.cells) {
        max = Math.max(max, annualCellValue(cell, mode));
      }
    }
    return max;
  }, [mode, rows]);

  const currencySymbol = resolveAnnualCurrencySymbol(language);

  const monthRowsFor = React.useCallback(
    (monthIndex: number) =>
      rows
        .map((row) => ({
          key: row.key,
          label: row.label,
          value: annualCellValue(row.item.cells[monthIndex], mode),
        }))
        .filter((row) => row.value > 0)
        .sort((a, b) => b.value - a.value),
    [mode, rows]
  );

  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base md:text-lg">
              {t("annualView.matrix.title")}
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {t("annualView.matrix.subtitle")}
            </p>
            <p className="mt-1 hidden text-[10px] text-muted-foreground md:block xl:hidden">
              {t("annualView.matrix.scrollHint")}
            </p>
          </div>
          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            {currencySymbol} · {t("annualView.matrix.heatLegend")}
          </p>
        </div>
      </CardHeader>

      <CardContent className="p-0 md:p-6 md:pt-0">
        {rows.length === 0 ? (
          <div className="flex h-40 items-center justify-center px-6 text-sm text-muted-foreground">
            {t("annualView.matrix.empty")}
          </div>
        ) : (
          <>
            {/* Desktop / tablet: matriz completa */}
            <div className="hidden overflow-x-auto px-2 md:block">
              <table className="w-full min-w-[760px] border-separate border-spacing-0 text-xs">
                <thead>
                  <tr>
                    <th className="sticky left-0 z-10 border-b border-border/50 bg-background px-2 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("annualView.matrix.item")}
                    </th>
                    {summary.buckets.map((bucket) => (
                      <th
                        key={bucket.monthKey}
                        className="border-b border-border/50 px-1 py-2 text-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"
                      >
                        {formatAnnualMonthShort(bucket.monthKey, language)}
                      </th>
                    ))}
                    <th className="border-b border-border/50 px-2 py-2 text-right text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("annualView.matrix.total")}
                    </th>
                    <th className="border-b border-border/50 px-2 py-2 text-right text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("annualView.matrix.share")}
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {rows.map((row) => {
                    const share =
                      grandTotal > 0 ? (row.total / grandTotal) * 100 : 0;

                    return (
                      <tr key={row.key} className="group">
                        <th
                          scope="row"
                          className="sticky left-0 z-10 max-w-[190px] border-b border-border/30 bg-background px-2 py-1.5 text-left font-medium text-foreground"
                        >
                          <span className="block truncate" title={row.label}>
                            {row.label}
                          </span>
                          <span className="block text-[10px] font-normal text-muted-foreground">
                            {t("annualView.matrix.entries", {
                              count: row.item.count,
                            })}
                          </span>
                        </th>

                        {row.item.cells.map((cell, monthIndex) => {
                          const value = annualCellValue(cell, mode);
                          const alpha =
                            maxCell > 0
                              ? 0.08 + (value / maxCell) * 0.3
                              : 0.08;

                          return (
                            <td
                              key={`${row.key}-${monthIndex}`}
                              className="border-b border-border/30 p-0.5 text-center"
                            >
                              <button
                                type="button"
                                disabled={value <= 0}
                                onClick={() => onCellClick(row.key, monthIndex)}
                                title={`${row.label} · ${formatAnnualMonthLong(
                                  summary.buckets[monthIndex].monthKey,
                                  language
                                )} · ${formatAnnualCurrency(value, language)}`}
                                aria-label={`${row.label} · ${formatAnnualMonthLong(
                                  summary.buckets[monthIndex].monthKey,
                                  language
                                )} · ${formatAnnualCurrency(value, language)}`}
                                className={cn(
                                  "mx-auto flex h-9 w-full min-w-[52px] items-center justify-center rounded-md text-[11px] font-medium tabular-nums transition-all",
                                  value > 0
                                    ? "text-foreground hover:ring-2 hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                    : "cursor-default text-muted-foreground/30"
                                )}
                                style={
                                  value > 0
                                    ? {
                                        backgroundColor: `hsl(var(--primary) / ${alpha.toFixed(
                                          2
                                        )})`,
                                      }
                                    : undefined
                                }
                              >
                                {value > 0
                                  ? formatAnnualCompactNumber(value, language)
                                  : "—"}
                              </button>
                            </td>
                          );
                        })}

                        <td className="border-b border-border/30 px-2 py-1.5 text-right font-mono text-xs font-semibold tabular-nums text-foreground">
                          {formatAnnualCompactNumber(row.total, language)}
                        </td>
                        <td className="border-b border-border/30 px-2 py-1.5 text-right font-mono text-[11px] tabular-nums text-muted-foreground">
                          {share.toFixed(0)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>

                <tfoot>
                  <tr>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 bg-background px-2 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      {t("annualView.matrix.totalOfYear")}
                    </th>
                    {monthTotals.map((value, monthIndex) => (
                      <td
                        key={`total-${monthIndex}`}
                        className="px-1 py-2 text-center font-mono text-[11px] font-semibold tabular-nums text-foreground"
                      >
                        {value > 0
                          ? formatAnnualCompactNumber(value, language)
                          : "—"}
                      </td>
                    ))}
                    <td className="px-2 py-2 text-right font-mono text-xs font-bold tabular-nums text-foreground">
                      {formatAnnualCompactNumber(grandTotal, language)}
                    </td>
                    <td className="px-2 py-2 text-right font-mono text-[11px] tabular-nums text-muted-foreground">
                      100%
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Mobile: um acordeão por mês */}
            <div className="space-y-2 px-4 pb-4 md:hidden">
              {summary.months.map((month, monthIndex) => {
                const monthRows = monthRowsFor(monthIndex);
                const monthTotal = monthTotals[monthIndex];

                return (
                  <details
                    key={month.bucket.monthKey}
                    className="group rounded-2xl border border-border/50 bg-background/40"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 text-sm">
                      <span className="font-medium capitalize">
                        {formatAnnualMonthLong(
                          month.bucket.monthKey,
                          language
                        )}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                        {formatAnnualCurrency(monthTotal, language, {
                          compact: true,
                        })}
                      </span>
                    </summary>

                    <div className="border-t border-border/40 px-3 py-1.5">
                      {monthRows.length === 0 ? (
                        <p className="py-2 text-xs text-muted-foreground">
                          {t("annualView.matrix.emptyMonth")}
                        </p>
                      ) : (
                        <ul className="divide-y divide-border/30">
                          {monthRows.map((row) => (
                            <li key={`${month.bucket.monthKey}-${row.key}`}>
                              <button
                                type="button"
                                onClick={() =>
                                  onCellClick(row.key, monthIndex)
                                }
                                className="flex w-full items-center justify-between gap-3 py-2 text-left"
                              >
                                <span className="truncate text-sm">
                                  {row.label}
                                </span>
                                <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                                  {formatAnnualCurrency(row.value, language, {
                                    compact: true,
                                  })}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
