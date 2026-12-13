// The model, run on demand: pick a station and a moment, see what it predicts.
import { useState } from "react"
import { PageHeader } from "../app/Shell"
import { fetchEvaluation, fetchInference, type HorizonKey } from "../services/ml"
import { Panel, Segmented, Spinner, Toggle, Tween, cx } from "../components/ui"
import { useClock, useLive, useRegister } from "./data"
import ForecastChart from "./ForecastChart"
import ModelResults from "./ModelResults"
import { ModelStamp, Offline, ReplayBar, clockTime, kw } from "./shared"

const FEEDS = ["A1", "A2", "A3", "A4", "A5", "A6", "A9", "A10"]

export default function LiveForecast() {
  const { at } = useClock()
  const { stations } = useRegister()
  const [feed, setFeed] = useState("A2")
  const [actual, setActual] = useState(true)
  const run = useLive(() => fetchInference(`mpev:${feed}`, at), `${feed}|${at}`)
  const evaluation = useLive(fetchEvaluation, "evaluation")
  const d = run.data
  const errors = evaluation.data?.test.random_forest.stations[`mpev:${feed}`]?.horizons
  const peak = d?.predictions.reduce((a, b) => (b.power_kw > a.power_kw ? b : a))
  const name = stations?.find((s) => s.feed === `mpev:${feed}`)?.name

  return (
    <>
      <PageHeader
        source="Our model, run on replayed research data"
        title="Load forecast"
        sub="Choose a station and a time. The model runs right then and predicts the next four quarter hours."
        right={<ModelStamp version={d?.model_version} ms={d?.inference_ms} running={run.loading} />}
      />
      <ReplayBar />
      <div className="mb-5">
        <Segmented label="Station" value={feed} onChange={setFeed} options={FEEDS.map((f) => ({ v: f, label: f }))} />
        <p className="mt-2 text-sm text-muted">
          Research station {feed}
          {name && <>, linked to your “{name}”</>}
          {d?.station.type && <>. {d.station.type}, {d.station.charger_kw} kW {d.station.current} chargers</>}
        </p>
      </div>

      {run.error && <Offline error={run.error} retry={run.retry} />}
      {!d && !run.error && <Spinner label="Running the model" />}

      {d && peak && (
        <div className={cx("space-y-5 transition-opacity duration-300", run.loading && "opacity-60")}>
          <p className="text-xl font-semibold tracking-tight text-ink md:text-2xl">
            Expect up to <span className="text-teal">{kw(peak.power_kw)} kW</span> by {clockTime(peak.interval_start)}, {peak.power_kw > d.current_kw ? "up" : "down"} from {kw(d.current_kw)} kW now.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {d.predictions.map((p, i) => (
              <Panel key={p.horizon_minutes} className="rise" >
                <div className="text-xs font-medium text-muted">In {p.horizon_minutes} minutes · {clockTime(p.interval_start)}</div>
                <div className="tnum mt-1 text-3xl font-semibold text-ink" style={{ animationDelay: `${i * 60}ms` }}>
                  <Tween value={kw(p.power_kw)} /> <span className="text-sm font-medium text-muted">kW</span>
                </div>
                <div className="tnum mt-2 text-xs text-muted">
                  Actually happened: {kw(p.actual_kw)} kW
                  {errors && <><br />Typical miss: {kw(errors[`${p.horizon_minutes}_min` as HorizonKey].mae_kw)} kW</>}
                </div>
              </Panel>
            ))}
          </div>
          <Panel title="Last 24 hours and next hour" sub={d.dataset} right={<Toggle id="actual" label="Show what happened" checked={actual} onChange={setActual} />}>
            <ForecastChart history={d.history} predictions={d.predictions} showActual={actual} label={`Load and forecast for station ${feed}`} />
          </Panel>
        </div>
      )}

      {evaluation.data && <ModelResults evaluation={evaluation.data} className="mt-5" />}
    </>
  )
}
