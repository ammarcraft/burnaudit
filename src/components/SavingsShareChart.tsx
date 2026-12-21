"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from "recharts";
import { formatMoney, type CurrencyCode } from "@/lib/currency";
import {
  formatSharePctLabel,
  type SavingsShareDatum,
} from "@/lib/reportPresentation";

interface SavingsShareChartProps {
  data: SavingsShareDatum[];
  currency: CurrencyCode;
}

const MOBILE_TICKS = [0, 50, 100];
const DESKTOP_TICKS = [0, 25, 50, 75, 100];

function subscribeSmBreakpoint(onStoreChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia("(min-width: 640px)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getIsDesktopSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return true;
  }
  return window.matchMedia("(min-width: 640px)").matches;
}

function renderBarShape(props: BarShapeProps) {
  const x = Number(props.x ?? 0);
  const y = Number(props.y ?? 0);
  const width = Math.max(0, Number(props.width ?? 0));
  const height = Math.max(0, Number(props.height ?? 0));
  const payload = props.payload as
    | { savingsUsd?: number; fill?: string }
    | undefined;

  if (width <= 0 || height <= 0 || (payload?.savingsUsd ?? 0) <= 0) {
    return <g />;
  }

  const r = Math.min(3, width / 2, height / 2);
  const fill =
    props.fill && props.fill !== "transparent"
      ? props.fill
      : payload?.fill ?? "#34D399";

  return (
    <path
      d={`M${x},${y} H${x + width - r} Q${x + width},${y} ${x + width},${y + r} V${y + height - r} Q${x + width},${y + height} ${x + width - r},${y + height} H${x} Z`}
      fill={fill}
    />
  );
}

export default function SavingsShareChart({
  data,
  currency,
}: SavingsShareChartProps) {
  const isDesktop = useSyncExternalStore(
    subscribeSmBreakpoint,
    getIsDesktopSnapshot,
    () => true
  );

  const rows = data.map((entry) => {
    const pctText = formatSharePctLabel(entry);
    const amountText = formatMoney(entry.savingsUsd, currency);
    return {
      ...entry,
      pctText,
      readout: `${pctText} · ${amountText}`,
      isZero: entry.savingsUsd <= 0,
    };
  });

  const maxReadoutChars = Math.max(...rows.map((r) => r.readout.length), 8);
  const rightMargin = Math.max(100, Math.ceil(maxReadoutChars * 7.4) + 20);

  return (
    <div className="h-48 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          layout="vertical"
          margin={{ top: 4, right: rightMargin, left: 0, bottom: 0 }}
        >
          <XAxis
            type="number"
            domain={[0, 100]}
            ticks={isDesktop ? DESKTOP_TICKS : MOBILE_TICKS}
            interval={0}
            height={26}
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={{ stroke: "rgba(255,255,255,0.07)" }}
            tickFormatter={(val: number) => `${val}%`}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={94}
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
            formatter={(_value, _name, item) => {
              const payload = item?.payload as
                | (SavingsShareDatum & { pctText?: string })
                | undefined;
              const pctLabel =
                payload?.pctText ??
                (payload ? formatSharePctLabel(payload) : "0%");
              const amt = payload?.savingsUsd ?? 0;
              return [`${formatMoney(amt, currency)}/mo (${pctLabel})`, "Savings"];
            }}
          />
          <Bar
            dataKey="sharePct"
            barSize={14}
            isAnimationActive={false}
            shape={renderBarShape}
            background={(props: BarShapeProps) => {
              const trackX = Number(props.x ?? 0);
              const trackY = Number(props.y ?? 0);
              const trackW = Math.max(0, Number(props.width ?? 0));
              const trackH = Math.max(0, Number(props.height ?? 0));
              const rowIndex = props.originalDataIndex ?? props.index;
              const row = rows[rowIndex];

              return (
                <g>
                  <rect
                    x={trackX}
                    y={trackY}
                    width={trackW}
                    height={trackH}
                    rx={3}
                    fill="rgba(255,255,255,0.05)"
                  />
                  {row && (
                    <text
                      x={trackX + trackW + rightMargin - 2}
                      y={trackY + trackH / 2}
                      textAnchor="end"
                      dominantBaseline="central"
                      fill={row.isZero ? "#71717a" : "#e4e4e7"}
                      fontSize={11}
                      fontFamily="var(--font-geist-mono), ui-monospace, monospace"
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {row.readout}
                    </text>
                  )}
                </g>
              );
            }}
          >
            {rows.map((entry) => (
              <Cell
                key={entry.lever}
                fill={entry.savingsUsd > 0 ? entry.fill : "transparent"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
