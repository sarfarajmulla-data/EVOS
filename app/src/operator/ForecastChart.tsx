import type { Inference } from "../services/ml"
import { clockTime, kw } from "./shared"

type Point = { interval_start: string; power_kw: number }

/** Recent load (solid), the model's next hour (dashed) and what then happened. */
export default function ForecastChart({
  history,
  predictions,
  showActual,
  label,
}: {
  history: Point[]
  predictions: Inference["predictions"]
  showActual: boolean
  label: string
}) {
  const W = 1000
  const H = 300
  const count = history.length + predictions.length
  const top =
    Math.max(1, ...history.map((p) => p.power_kw), ...predictions.map((p) => Math.max(p.power_kw, showActual ? p.actual_kw : 0))) * 1.12
  const x = (i: number) => (i / (count - 1)) * W
  const y = (v: number) => H - (v / top) * H
  const line = (values: number[], offset: number) =>
    values.map((v, i) => `${i ? "L" : "M"}${x(i + offset).toFixed(1)} ${y(v).toFixed(1)}`).join("")

  const last = history.length - 1
  const joined = (key: "power_kw" | "actual_kw") => line([history[last].power_kw, ...predictions.map((p) => p[key])], last)
  const past = line(history.map((p) => p.power_kw), 0)

  return (
    <figure className="m-0">
      <div className="relative h-64 sm:h-72">
        <svg key={history[0].interval_start + label} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label} className="chart-reveal absolute inset-0 h-full w-full overflow-visible">
          {[0.25, 0.5, 0.75, 1].map((f) => (
            <line key={f} x1="0" x2={W} y1={y(top * f)} y2={y(top * f)} stroke="var(--color-line)" vectorEffect="non-scaling-stroke" />
          ))}
          <path d={`${past}L${x(last)} ${H}L0 ${H}Z`} fill="var(--color-cyan)" opacity="0.1" />
          <rect x={x(last)} y="0" width={W - x(last)} height={H} fill="var(--color-teal)" opacity="0.06" />
          <path d={past} fill="none" stroke="var(--color-deep)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <path d={joined("power_kw")} fill="none" stroke="var(--color-cyan)" strokeWidth="3" strokeDasharray="7 5" vectorEffect="non-scaling-stroke" />
          {showActual && (
            <path d={joined("actual_kw")} fill="none" stroke="var(--color-warn)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          )}
          <line x1={x(last)} x2={x(last)} y1="0" y2={H} stroke="var(--color-muted)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="tnum absolute top-0 left-0 rounded bg-white/85 px-1 text-[11px] text-muted">{kw(top)} kW</span>
      </div>
      <div className="tnum mt-1 flex justify-between text-[11px] text-muted">
        <span>{clockTime(history[0].interval_start)}</span>
        <span>now {clockTime(history[last].interval_start)}, forecast to {clockTime(predictions[predictions.length - 1].interval_start)}</span>
      </div>
      <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-2"><i className="h-0.5 w-5 bg-deep" />Measured so far</span>
        <span className="flex items-center gap-2"><i className="w-5 border-t-[3px] border-dashed border-cyan" />Our model’s forecast</span>
        {showActual && <span className="flex items-center gap-2"><i className="h-0.5 w-5 bg-warn" />What actually happened</span>}
      </figcaption>
    </figure>
  )
}
