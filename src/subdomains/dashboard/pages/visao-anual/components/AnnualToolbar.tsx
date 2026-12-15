import type { ReactNode } from "react";
import { CalendarRange, ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import type { AnnualGrouping, AnnualMode } from "../annual-utils";

type AnnualToolbarProps = {
  year: number;
  isCurrentYear: boolean;
  grouping: AnnualGrouping;
  mode: AnnualMode;
  periodLabel: string | null;
  onPreviousYear: () => void;
  onNextYear: () => void;
  onCurrentYear: () => void;
  onGroupingChange: (grouping: AnnualGrouping) => void;
  onModeChange: (mode: AnnualMode) => void;
};

const ToggleControl = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="space-y-1">
    <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
      {label}
    </p>
    {children}
  </div>
);

export default function AnnualToolbar({
  year,
  isCurrentYear,
  grouping,
  mode,
  periodLabel,
  onPreviousYear,
  onNextYear,
  onCurrentYear,
  onGroupingChange,
  onModeChange,
}: AnnualToolbarProps) {
  const { t } = useTranslation();

  const toggleGroupClassName =
    "rounded-xl border border-border/50 bg-background/60 p-1";
  const toggleItemClassName =
    "rounded-lg px-2.5 py-1 text-xs font-medium text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground";

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-4 rounded-3xl border border-border/40 bg-card/30 p-4 md:flex-row md:items-end md:justify-between">
        <div className="flex items-end gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-full"
            onClick={onPreviousYear}
            aria-label={t("annualView.previousYear")}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <div className="min-w-16 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {t("annualView.yearLabel")}
            </p>
            <p className="text-2xl font-bold leading-none tabular-nums">
              {year}
            </p>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-full"
            onClick={onNextYear}
            aria-label={t("annualView.nextYear")}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>

          {!isCurrentYear && (
            <Button
              variant="outline"
              size="sm"
              className="ml-1 h-8 rounded-full text-xs"
              onClick={onCurrentYear}
            >
              <CalendarRange className="mr-1.5 h-3.5 w-3.5" />
              {t("annualView.currentYear")}
            </Button>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <ToggleControl label={t("annualView.grouping.label")}>
            <ToggleGroup
              type="single"
              value={grouping}
              onValueChange={(value) => {
                if (value) onGroupingChange(value as AnnualGrouping);
              }}
              className={toggleGroupClassName}
              aria-label={t("annualView.grouping.label")}
            >
              <ToggleGroupItem
                value="category"
                className={toggleItemClassName}
              >
                {t("annualView.grouping.category")}
              </ToggleGroupItem>
              <ToggleGroupItem
                value="description"
                className={toggleItemClassName}
              >
                {t("annualView.grouping.description")}
              </ToggleGroupItem>
              <ToggleGroupItem value="type" className={toggleItemClassName}>
                {t("annualView.grouping.type")}
              </ToggleGroupItem>
            </ToggleGroup>
          </ToggleControl>

          <ToggleControl label={t("annualView.mode.label")}>
            <ToggleGroup
              type="single"
              value={mode}
              onValueChange={(value) => {
                if (value) onModeChange(value as AnnualMode);
              }}
              className={toggleGroupClassName}
              aria-label={t("annualView.mode.label")}
            >
              <ToggleGroupItem
                value="realized"
                className={toggleItemClassName}
              >
                {t("annualView.mode.realized")}
              </ToggleGroupItem>
              <ToggleGroupItem
                value="forecast"
                className={toggleItemClassName}
              >
                {t("annualView.mode.forecast")}
              </ToggleGroupItem>
            </ToggleGroup>
          </ToggleControl>
        </div>
      </div>

      <p
        className={cn(
          "px-1 text-xs text-muted-foreground",
          !periodLabel && "hidden"
        )}
      >
        {periodLabel}
      </p>
    </div>
  );
}
