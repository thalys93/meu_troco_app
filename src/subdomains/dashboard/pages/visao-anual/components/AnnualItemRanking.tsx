import React from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatAnnualCurrency } from "../annual-format";
import type { AnnualItemRow, AnnualMode } from "../annual-utils";

const MAX_RANKED_ITEMS = 8;

type AnnualItemRankingProps = {
  items: AnnualItemRow[];
  mode: AnnualMode;
  language: string;
  getItemLabel: (key: string) => string;
};

type RankingRow = {
  key: string;
  label: string;
  value: number;
  count: number;
  isOthers?: boolean;
};

export default function AnnualItemRanking({
  items,
  mode,
  language,
  getItemLabel,
}: AnnualItemRankingProps) {
  const { t } = useTranslation();

  const rows = React.useMemo<RankingRow[]>(() => {
    const ranked = items
      .map((item) => ({
        key: item.key,
        label: getItemLabel(item.key),
        value: mode === "realized" ? item.realized : item.forecast,
        count: item.count,
      }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);

    if (ranked.length <= MAX_RANKED_ITEMS) return ranked;

    const top = ranked.slice(0, MAX_RANKED_ITEMS);
    const rest = ranked.slice(MAX_RANKED_ITEMS);
    return [
      ...top,
      {
        key: "__others__",
        label: t("annualView.ranking.others"),
        value: rest.reduce((acc, item) => acc + item.value, 0),
        count: rest.reduce((acc, item) => acc + item.count, 0),
        isOthers: true,
      },
    ];
  }, [getItemLabel, items, mode, t]);

  const total = rows.reduce((acc, row) => acc + row.value, 0);
  const maxValue = rows[0]?.value ?? 0;

  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-base md:text-lg">
          {t("annualView.ranking.title")}
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          {rows.length > 0
            ? t("annualView.ranking.subtitle", {
                value: formatAnnualCurrency(total, language),
              })
            : t("annualView.ranking.empty")}
        </p>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
            {t("annualView.ranking.empty")}
          </div>
        ) : (
          <div className="space-y-3">
            {rows.map((row) => {
              const share = total > 0 ? (row.value / total) * 100 : 0;
              const width = maxValue > 0 ? (row.value / maxValue) * 100 : 0;

              return (
                <div key={row.key} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-xs">
                    <span
                      className="truncate font-medium text-foreground"
                      title={row.label}
                    >
                      {row.label}
                    </span>
                    <span className="shrink-0 font-mono font-semibold tabular-nums text-foreground">
                      {formatAnnualCurrency(row.value, language, {
                        compact: true,
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted/60">
                      <div
                        className={
                          row.isOthers
                            ? "h-full rounded-full bg-muted-foreground/40"
                            : "h-full rounded-full bg-primary/70"
                        }
                        style={{ width: `${Math.max(width, 2)}%` }}
                      />
                    </div>
                    <span className="w-10 shrink-0 text-right text-[10px] tabular-nums text-muted-foreground">
                      {share.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
