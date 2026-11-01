import { useState } from "react";
import { motion } from "framer-motion";
import { Table2, BarChart3 } from "lucide-react";
import { POST_TYPES, TYPE_KEYS } from "./postTypes";

// Single-series charts: one hue (indigo) encodes magnitude, so no categorical palette is needed.
const BAR = "#6366f1"; // indigo-500
const BAR_HOVER = "#4338ca"; // indigo-700

function ChartCard({ title, subtitle, table, children }) {
  const [showTable, setShowTable] = useState(false);
  return (
    <div className="rounded-2xl border border-white/60 bg-white/80 p-6 shadow-lg backdrop-blur-xl">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-gray-900">{title}</h3>
          {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
        </div>
        <button
          onClick={() => setShowTable((s) => !s)}
          className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          aria-label={showTable ? "Show chart" : "Show as table"}
          title={showTable ? "Show chart" : "Show as table"}
        >
          {showTable ? <BarChart3 className="h-4 w-4" /> : <Table2 className="h-4 w-4" />}
        </button>
      </div>
      {showTable ? table : children}
    </div>
  );
}

function DataTable({ head, rows }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wider text-gray-500">
          {head.map((h, i) => (
            <th key={h} className={`py-2 font-semibold ${i ? "text-right" : ""}`}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r[0]} className="border-b border-gray-50 last:border-0">
            {r.map((c, i) => (
              <td key={i} className={`py-2 ${i ? "text-right tabular-nums text-gray-800" : "text-gray-600"}`}>{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Posts published per day, last 14 days
export function ActivityChart({ activity = [] }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...activity.map((d) => d.count));
  const total = activity.reduce((n, d) => n + d.count, 0);
  const fmt = (iso, opts) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", opts);
  const H = 160;

  return (
    <ChartCard
      title="Publishing activity"
      subtitle={`${total} post${total === 1 ? "" : "s"} created in the last 14 days`}
      table={<DataTable head={["Date", "Posts"]} rows={activity.map((d) => [fmt(d.date, { day: "numeric", month: "short" }), d.count])} />}
    >
      <div className="relative">
        {/* recessive gridline at max */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2">
          <span className="text-[10px] tabular-nums text-gray-400">{max}</span>
          <div className="h-px flex-1 border-t border-dashed border-gray-200" />
        </div>
        <div className="flex items-end gap-[2px] pl-6" style={{ height: H }} onMouseLeave={() => setHover(null)}>
          {activity.map((d, i) => {
            const h = d.count ? Math.max(6, (d.count / max) * (H - 16)) : 2;
            return (
              // Full-height hit target, wider than the visible mark
              <div key={d.date} className="relative flex h-full flex-1 cursor-default items-end justify-center" onMouseEnter={() => setHover(i)}>
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: h }}
                  transition={{ delay: i * 0.03, type: "spring", damping: 18 }}
                  className="w-full max-w-[22px] rounded-t-[4px]"
                  style={{ background: hover === i ? BAR_HOVER : d.count ? BAR : "#e5e7eb" }}
                />
                {hover === i && (
                  <div className={`pointer-events-none absolute z-10 whitespace-nowrap rounded-lg bg-gray-900 px-3 py-1.5 text-xs text-white shadow-lg ${i < 3 ? "left-0" : i > activity.length - 4 ? "right-0" : ""}`} style={{ bottom: h + 8 }}>
                    <span className="font-semibold">{d.count}</span> post{d.count === 1 ? "" : "s"} · {fmt(d.date, { weekday: "short", day: "numeric", month: "short" })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-2 h-px bg-gray-200" />
        <div className="mt-1.5 flex justify-between pl-6 text-[10px] text-gray-400">
          <span>{activity[0] && fmt(activity[0].date, { day: "numeric", month: "short" })}</span>
          <span>Today</span>
        </div>
      </div>
    </ChartCard>
  );
}

// Posts per content type, with apply/open clicks in the tooltip
export function TypeBreakdown({ byType = {} }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...TYPE_KEYS.map((t) => byType[t]?.count || 0));

  return (
    <ChartCard
      title="Posts by type"
      subtitle="Hover a bar to see engagement"
      table={<DataTable head={["Type", "Posts", "Clicks"]} rows={TYPE_KEYS.map((t) => [POST_TYPES[t].plural, byType[t]?.count || 0, byType[t]?.clicks || 0])} />}
    >
      <div className="space-y-3">
        {TYPE_KEYS.map((t, i) => {
          const M = POST_TYPES[t];
          const row = byType[t] || { count: 0, clicks: 0 };
          return (
            <div key={t} className="relative flex items-center gap-3 py-0.5" onMouseEnter={() => setHover(t)} onMouseLeave={() => setHover(null)}>
              <div className="flex w-28 shrink-0 items-center gap-2 text-sm text-gray-600">
                <M.icon className="h-4 w-4 text-gray-400" /> {M.plural}
              </div>
              <div className="relative h-3 flex-1">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: row.count ? `${Math.max(2, (row.count / max) * 100)}%` : "2px" }}
                  transition={{ delay: 0.1 + i * 0.06, type: "spring", damping: 20 }}
                  className="h-full rounded-r-[4px]"
                  style={{ background: hover === t ? BAR_HOVER : row.count ? BAR : "#e5e7eb" }}
                />
              </div>
              <span className="w-8 text-right text-sm font-semibold tabular-nums text-gray-800">{row.count}</span>
              {hover === t && (
                <div className="pointer-events-none absolute -top-9 left-28 z-10 whitespace-nowrap rounded-lg bg-gray-900 px-3 py-1.5 text-xs text-white shadow-lg">
                  {row.count} {row.count === 1 ? M.label.toLowerCase() : M.plural.toLowerCase()} · <span className="font-semibold">{row.clicks}</span> clicks
                </div>
              )}
            </div>
          );
        })}
      </div>
    </ChartCard>
  );
}
