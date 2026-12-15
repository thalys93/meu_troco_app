import { ArrowRight, ListFilter, Receipt } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Transaction } from "@/types/entities/Transaction";
import {
  formatAnnualCurrency,
  formatAnnualDayMonth,
  formatAnnualMonthLong,
} from "../annual-format";
import type { AnnualBucket } from "../annual-utils";

export type AnnualDrilldownSelection = {
  itemKey: string;
  itemLabel: string;
  monthIndex: number;
};

type AnnualCellDrilldownProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selection: AnnualDrilldownSelection | null;
  bucket: AnnualBucket | null;
  transactions: Transaction[];
  language: string;
  getCategoryLabel: (categoryRef: string) => string;
  onOpenMonth: (monthKey: string) => void;
  canOpenTransactions: boolean;
  onOpenTransactions: (scope: "month" | "year") => void;
};

export default function AnnualCellDrilldown({
  open,
  onOpenChange,
  selection,
  bucket,
  transactions,
  language,
  getCategoryLabel,
  onOpenMonth,
  canOpenTransactions,
  onOpenTransactions,
}: AnnualCellDrilldownProps) {
  const { t } = useTranslation();

  const total = transactions.reduce((acc, transaction) => acc + transaction.value, 0);

  const monthLabel = bucket
    ? formatAnnualMonthLong(bucket.monthKey, language)
    : "";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
        overlayClassName="bg-black/40 backdrop-blur-[2px]"
      >
        <SheetHeader className="border-b border-border/50 px-5 py-4 pr-12">
          <SheetTitle className="text-base md:text-lg">
            {selection
              ? t("annualView.drilldown.title", {
                  item: selection.itemLabel,
                  month: monthLabel,
                })
              : t("annualView.drilldown.fallbackTitle")}
          </SheetTitle>
          <SheetDescription className="flex items-center justify-between gap-3 text-xs">
            <span>
              {t("annualView.drilldown.count", {
                count: transactions.length,
              })}
            </span>
            <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
              {formatAnnualCurrency(total, language)}
            </span>
          </SheetDescription>
          {canOpenTransactions && selection && (
            <button
              type="button"
              onClick={() => onOpenTransactions("year")}
              className="mx-auto w-fit text-left text-xs font-medium text-primary underline-offset-4 hover:underline sm:mx-0"
            >
              {t("annualView.drilldown.openTransactionsYear", {
                item: selection.itemLabel,
              })}
            </button>
          )}
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {transactions.length === 0 ? (
            <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
              <Receipt className="h-6 w-6" />
              <p>{t("annualView.drilldown.empty")}</p>
            </div>
          ) : (
            <ul className="divide-y divide-border/40">
              {transactions.map((transaction, index) => {
                const isIncome = transaction.type === "receita";
                const isPending =
                  !isIncome &&
                  transaction.paid !== true &&
                  transaction.skipped !== true;

                return (
                  <li
                    key={transaction.id ?? `${transaction.date}-${index}`}
                    className="flex items-start justify-between gap-3 py-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {transaction.description || "—"}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span>{formatAnnualDayMonth(transaction.date, language)}</span>
                        <span aria-hidden>·</span>
                        <span className="truncate">{getCategoryLabel(transaction.category)}</span>
                        <Badge
                          variant="outline"
                          className={
                            isIncome
                              ? "border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300"
                              : isPending
                                ? "border-amber-500/30 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-300"
                                : "border-border/60 bg-muted/40 text-[10px] text-muted-foreground"
                          }
                        >
                          {isIncome
                            ? t("annualView.drilldown.statusIncome")
                            : isPending
                              ? t("annualView.drilldown.statusPending")
                              : t("annualView.drilldown.statusPaid")}
                        </Badge>
                      </div>
                    </div>

                    <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-foreground">
                      {formatAnnualCurrency(transaction.value, language)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-border/50 px-5 py-4">
          {canOpenTransactions && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => onOpenTransactions("month")}
            >
              <ListFilter className="mr-2 h-4 w-4" />
              {t("annualView.drilldown.openTransactions")}
            </Button>
          )}
          <Button
            className="w-full"
            disabled={!bucket}
            onClick={() => bucket && onOpenMonth(bucket.monthKey)}
          >
            {t("annualView.drilldown.openMonth")}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
