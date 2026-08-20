import type { DayStat } from "@/lib/repos/stats";

const W = 560;
const H = 190;
const PLOT_H = 140;
const TOP_PAD = 24;
const SLOT = W / 14;
const BAR_W = 26;
const RADIUS = 4;

/** Rounded-top bar anchored square to the baseline (per mark spec). */
function barPath(x: number, y: number, w: number, h: number): string {
  if (h <= 0) return "";
  const r = Math.min(RADIUS, h);
  return [
    `M ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    `L ${x + w - r} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + r}`,
    `L ${x + w} ${y + h}`,
    `L ${x} ${y + h}`,
    "Z",
  ].join(" ");
}

function shortDay(day: string): string {
  const [, m, d] = day.split("-");
  return `${d}/${m}`;
}

/** Daily page-views, last 14 days. Single series — the heading names it. */
export function TrendChart({ days }: { days: DayStat[] }) {
  const max = Math.max(...days.map((d) => d.views), 1);
  const maxIndex = days.findIndex((d) => d.views === max);
  const baseline = TOP_PAD + PLOT_H;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Daily page views, last 14 days"
      className="w-full"
    >
      {days.map((d, i) => {
        const h = Math.round((d.views / max) * PLOT_H);
        const x = i * SLOT + (SLOT - BAR_W) / 2;
        const y = baseline - h;
        const isToday = i === days.length - 1;
        const showLabel = d.views > 0 && (i === maxIndex || isToday);
        return (
          <g key={d.day}>
            <title>{`${d.day} — ${d.views} views · ${d.uniques} active devices`}</title>
            {/* full-height hit target so hover works on tiny bars */}
            <rect
              x={i * SLOT}
              y={TOP_PAD}
              width={SLOT}
              height={PLOT_H}
              fill="transparent"
            />
            <path d={barPath(x, y, BAR_W, h)} fill="var(--amber)" opacity={isToday ? 1 : 0.75} />
            {showLabel && (
              <text
                x={x + BAR_W / 2}
                y={y - 7}
                textAnchor="middle"
                fill="var(--cream)"
                fontSize="12"
                fontFamily="var(--font-receipt)"
              >
                {d.views}
              </text>
            )}
            {i % 2 === 1 && (
              <text
                x={i * SLOT + SLOT / 2}
                y={baseline + 18}
                textAnchor="middle"
                fill="var(--muted)"
                fontSize="10"
                fontFamily="var(--font-receipt)"
              >
                {shortDay(d.day)}
              </text>
            )}
          </g>
        );
      })}
      <line
        x1="0"
        y1={baseline}
        x2={W}
        y2={baseline}
        stroke="var(--line)"
        strokeWidth="1"
      />
    </svg>
  );
}
