"use client";

import { Cell, Pie, PieChart } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatInr } from "@/server/domain/money";
import type { CategoryBreakdownItem } from "@/server/domain/cash-flow";

const PALETTE = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

export function ExpenseBreakdownChart({
  breakdown,
}: {
  breakdown: CategoryBreakdownItem[];
}) {
  if (breakdown.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        No expenses logged this month yet.
      </div>
    );
  }

  const data = breakdown.map((item, index) => ({
    label: item.categoryName,
    value: item.total,
    fill: PALETTE[index % PALETTE.length],
  }));

  const chartConfig: ChartConfig = Object.fromEntries(
    data.map((item, index) => [item.label, { label: item.label, color: PALETTE[index % PALETTE.length] }]),
  ) as ChartConfig;

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
      <PieChart>
        <ChartTooltip
          content={
            <ChartTooltipContent nameKey="label" formatter={(value) => formatInr(value as number)} />
          }
        />
        <Pie data={data} dataKey="value" nameKey="label" innerRadius={56} strokeWidth={2}>
          {data.map((entry, index) => (
            <Cell key={`${entry.label}-${index}`} fill={entry.fill} />
          ))}
        </Pie>
      </PieChart>
    </ChartContainer>
  );
}
