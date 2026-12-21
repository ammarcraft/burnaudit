"use client";

import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney, type CurrencyCode } from "@/lib/currency";
import type { SavingsShareDatum } from "@/lib/reportPresentation";

interface SavingsShareChartProps {
  data: SavingsShareDatum[];
  currency: CurrencyCode;
}

export default function SavingsShareChart({
  data,
  currency,
}: SavingsShareChartProps) {
  return (
    <div className="h-44 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 2, right: 14, left: 4, bottom: 2 }}
        >
          <XAxis
            type="number"
            domain={[0, 100]}
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={{ stroke: "rgba(255,255,255,0.07)" }}
            tickFormatter={(val: number) => `${val}%`}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={106}
            stroke="#a1a1aa"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
            contentStyle={{
              backgroundColor: "#181B20",
              borderColor: "rgba(255,255,255,0.12)",
              borderRadius: "0.375rem",
              color: "#f4f4f5",
              fontSize: "12px",
            }}
            formatter={(value, _name, item) => {
              const payload = item?.payload as SavingsShareDatum | undefined;
              const pct = Number(value ?? 0);
              const amt = payload?.savingsUsd ?? 0;
              return [`${formatMoney(amt, currency)}/mo (${pct}%)`, "Savings"];
            }}
          />
          <Bar
            dataKey="sharePct"
            minPointSize={6}
            barSize={14}
            radius={[0, 3, 3, 0]}
          >
            {data.map((entry) => (
              <Cell
                key={entry.lever}
                fill={
                  entry.savingsUsd > 0 ? entry.fill : "rgba(255,255,255,0.06)"
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
