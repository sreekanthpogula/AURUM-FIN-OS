"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { minorUnitsToRupees } from "@/server/domain/money";
import type { MonthlyCashFlow } from "@/server/domain/cash-flow";

const chartConfig: ChartConfig = {
  income: { label: "Income", color: "var(--color-success)" },
  expenses: { label: "Expenses", color: "var(--color-destructive)" },
};

function formatCompactInr(rupees: number): string {
  if (Math.abs(rupees) >= 100000) return `₹${(rupees / 100000).toFixed(1)}L`;
  if (Math.abs(rupees) >= 1000) return `₹${(rupees / 1000).toFixed(0)}K`;
  return `₹${rupees.toFixed(0)}`;
}

export function CashFlowChart({ history }: { history: MonthlyCashFlow[] }) {
  const data = history.map((point) => ({
    month: point.month,
    income: minorUnitsToRupees(point.income),
    expenses: minorUnitsToRupees(point.expenses),
  }));

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
      <BarChart data={data} margin={{ left: 8, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={(value: string) =>
            new Date(`${value}-01`).toLocaleDateString("en-IN", { month: "short" })
          }
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          width={56}
          tickFormatter={(value: number) => formatCompactInr(value)}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent formatter={(value) => formatCompactInr(value as number)} />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="income" fill="var(--color-income)" radius={4} />
        <Bar dataKey="expenses" fill="var(--color-expenses)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}
