"use client";

import { Area, AreaChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { minorUnitsToRupees } from "@/server/domain/money";
import type { CorpusAtYear } from "@/server/domain/retirement";

const chartConfig: ChartConfig = {
  corpus: { label: "Projected Corpus", color: "var(--color-primary)" },
};

function formatCompactInr(rupees: number): string {
  if (Math.abs(rupees) >= 10000000) return `₹${(rupees / 10000000).toFixed(1)}Cr`;
  if (Math.abs(rupees) >= 100000) return `₹${(rupees / 100000).toFixed(1)}L`;
  if (Math.abs(rupees) >= 1000) return `₹${(rupees / 1000).toFixed(0)}K`;
  return `₹${rupees.toFixed(0)}`;
}

export function RetirementProjectionChart({
  corpusByYear,
  fireNumber,
}: {
  corpusByYear: CorpusAtYear[];
  fireNumber: number;
}) {
  const data = corpusByYear.map((point) => ({
    year: point.year,
    corpus: minorUnitsToRupees(point.corpus),
  }));
  const fireNumberRupees = minorUnitsToRupees(fireNumber);

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
      <AreaChart data={data} margin={{ left: 8, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="corpusFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="year"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={(value: number) => `Yr ${value}`}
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
            <ChartTooltipContent
              labelFormatter={(value) => `Year ${value}`}
              formatter={(value) => formatCompactInr(value as number)}
            />
          }
        />
        <ReferenceLine
          y={fireNumberRupees}
          ifOverflow="extendDomain"
          stroke="var(--color-success)"
          strokeDasharray="4 4"
          label={{ value: "FIRE number", position: "insideTopLeft", fill: "var(--color-success)", fontSize: 11 }}
        />
        <Area
          dataKey="corpus"
          type="monotone"
          fill="url(#corpusFill)"
          stroke="var(--color-primary)"
          strokeWidth={2}
        />
      </AreaChart>
    </ChartContainer>
  );
}
