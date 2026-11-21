"use client";

import * as React from "react";
import * as RechartsPrimitive from "recharts";
import { cn } from "@/lib/utils";

export type ChartConfig = {
  [key: string]: {
    label?: React.ReactNode;
    color?: string;
  };
};

interface ChartContextProps {
  config: ChartConfig;
}

const ChartContext = React.createContext<ChartContextProps | null>(null);

export function useChart() {
  const context = React.useContext(ChartContext);
  if (!context) {
    throw new Error("useChart must be used within a <ChartContainer />");
  }
  return context;
}

export const ChartContainer = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<"div"> & {
    config: ChartConfig;
    children: React.ComponentProps<
      typeof RechartsPrimitive.ResponsiveContainer
    >["children"];
  }
>(({ id, className, children, config, style, ...props }, ref) => {
  const uniqueId = React.useId();
  const chartId = `chart-${id || uniqueId.replace(/:/g, "")}`;

  const cssVars = React.useMemo(() => {
    const vars: Record<string, string> = {};
    for (const [key, item] of Object.entries(config)) {
      if (item.color) {
        vars[`--color-${key}`] = item.color;
      }
    }
    return vars;
  }, [config]);

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-chart={chartId}
        ref={ref}
        style={{ ...cssVars, ...style } as React.CSSProperties}
        className={cn(
          "flex w-full justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-slate-500 dark:[&_.recharts-cartesian-axis-tick_text]:fill-slate-400 [&_.recharts-cartesian-grid_line]:stroke-slate-300 dark:[&_.recharts-cartesian-grid_line]:stroke-slate-700 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-slate-400 dark:[&_.recharts-curve.recharts-tooltip-cursor]:stroke-slate-600 [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-slate-100/70 dark:[&_.recharts-rectangle.recharts-tooltip-cursor]:fill-slate-800/50 [&_.recharts-surface]:outline-none",
          className
        )}
        {...props}
      >
        <RechartsPrimitive.ResponsiveContainer width="100%" height="100%">
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
});
ChartContainer.displayName = "ChartContainer";

export const ChartTooltip = RechartsPrimitive.Tooltip;

export interface ChartTooltipItem {
  name?: string;
  dataKey?: string | number;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
}

interface ChartTooltipContentProps {
  active?: boolean;
  payload?: ChartTooltipItem[];
  label?: string | number;
  className?: string;
  labelFormatter?: (label: string | number, payload?: ChartTooltipItem[]) => React.ReactNode;
  valueFormatter?: (value: number | string, item: ChartTooltipItem) => React.ReactNode;
  hideLabel?: boolean;
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  className,
  labelFormatter,
  valueFormatter,
  hideLabel = false,
}: ChartTooltipContentProps) {
  const { config } = useChart();

  if (!active || !payload?.length) {
    return null;
  }

  const formattedLabel = labelFormatter ? labelFormatter(label ?? "", payload) : label;

  return (
    <div
      className={cn(
        "min-w-[150px] rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm px-3 py-2.5 text-xs shadow-lg",
        className
      )}
    >
      {!hideLabel && formattedLabel !== undefined && formattedLabel !== "" && (
        <div className="mb-1.5 font-bold text-[#2D3436] dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-1">
          {formattedLabel}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((item, idx) => {
          const key = String(item.dataKey ?? item.name ?? idx);
          const conf = config[key];
          const dotColor = item.color || conf?.color || "#5B8267";
          const displayName = conf?.label || item.name || key;
          const displayVal = valueFormatter
            ? valueFormatter(item.value ?? "", item)
            : item.value;

          return (
            <div key={`${key}-${idx}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span
                  className="inline-block h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: dotColor }}
                />
                <span>{displayName}</span>
              </span>
              <span className="font-bold tabular-nums text-[#2D3436] dark:text-white">
                {displayVal}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
