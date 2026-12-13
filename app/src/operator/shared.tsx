import { useEffect, useId } from "react"
import { BrainCircuit, ChevronLeft, ChevronRight, Pause, Play, ServerOff } from "lucide-react"
import { Button, Panel, cx, inputCls } from "../components/ui"
import {
  CLOCK_MAX,
  CLOCK_MIN,
  setMoment,
  setPlaying,
  stepMoment,
  useClock,
} from "./data"

export const kw = (v: number) =>
  v >= 100 ? Math.round(v).toLocaleString("en-IN") : v.toFixed(1)

export const clockTime = (iso: string) => iso.slice(11, 16)

export const dayLabel = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })

/** The moment the research data is replayed at. Play steps forward 15 minutes. */
export function ReplayBar() {
  const { at, playing } = useClock()
  const id = useId()
  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => stepMoment(15), 3000)
    return () => clearInterval(timer)
  }, [playing])
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white p-2 pl-4 shadow-card">
      <label htmlFor={id} className="mr-auto text-sm text-muted">
        <span className="font-medium text-ink">Replay time</span> · 2024 research data, not live
      </label>
      <div className="flex max-w-full items-center gap-1">
      <Button variant="ghost" size="sm" aria-label="15 minutes earlier" onClick={() => stepMoment(-15)}>
        <ChevronLeft size={16} aria-hidden />
      </Button>
      <input
        id={id}
        type="datetime-local"
        step={900}
        min={CLOCK_MIN}
        max={CLOCK_MAX}
        value={at}
        onChange={(e) => setMoment(e.target.value)}
        className={cx(inputCls, "h-9! w-auto! min-w-0")}
      />
      <Button variant="ghost" size="sm" aria-label="15 minutes later" onClick={() => stepMoment(15)}>
        <ChevronRight size={16} aria-hidden />
      </Button>
      </div>
      <Button size="sm" variant={playing ? "dark" : "primary"} onClick={() => setPlaying(!playing)}>
        {playing ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}
        {playing ? "Pause" : "Play"}
      </Button>
    </div>
  )
}

/** Proof on screen that the model ran for what is shown. */
export function ModelStamp({
  version,
  ms,
  running,
  dark,
}: {
  version?: string
  ms?: number
  running: boolean
  dark?: boolean
}) {
  return (
    <span
      role="status"
      className={cx(
        "inline-flex flex-wrap items-center gap-2 rounded-2xl border px-3 py-1 text-xs",
        dark ? "border-white/15 text-white/80" : "border-line bg-white text-muted",
      )}
    >
      <BrainCircuit size={14} aria-hidden className={cx("text-cyan", running && "animate-pulse")} />
      {running || !version
        ? "Model running"
        : `Our Random Forest ${version} · ran in ${Math.round(ms ?? 0)} ms`}
    </span>
  )
}

export function Offline({ error, retry }: { error: Error & { code?: string }; retry: () => void }) {
  return (
    <Panel>
      <div className="flex flex-wrap items-center gap-4">
        <ServerOff size={22} aria-hidden className="text-warn" />
        <div className="min-w-48 flex-1">
          <p className="font-medium text-ink">Forecasts are unavailable</p>
          <p className="text-sm text-muted">
            {error.code === "data_unavailable"
              ? "The research data is not downloaded. Run python scripts/get_data.py in the ml folder."
              : error.code === "ML_UNAVAILABLE"
                ? "The forecasting service is off. Run python scripts/start_api.py in the ml folder."
                : error.message}
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={retry}>
          Try again
        </Button>
      </div>
    </Panel>
  )
}
