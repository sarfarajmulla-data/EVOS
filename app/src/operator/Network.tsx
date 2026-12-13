// Operator home: every station, its chargers, and the power the model expects next.
import { ArrowRight, TrendingDown, TrendingUp, TriangleAlert } from "lucide-react"
import { PageHeader } from "../app/Shell"
import { Link } from "../lib/router"
import { fetchNetwork, type Inference } from "../services/ml"
import { Badge, ButtonLink, Panel, Spinner, Tween, cx } from "../components/ui"
import { useClock, useLive, useRegister, type OwnStation } from "./data"
import { ModelStamp, Offline, ReplayBar, clockTime, kw } from "./shared"

const peakOf = (i: Inference) => i.predictions.reduce((a, b) => (b.power_kw > a.power_kw ? b : a))

function Spark({ inference }: { inference: Inference }) {
  const past = inference.history.slice(-12).map((p) => p.power_kw)
  const values = [...past, ...inference.predictions.map((p) => p.power_kw)]
  const top = Math.max(1, ...values)
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${30 - (v / top) * 28}`)
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden className="h-10 w-full">
      <polyline points={pts.slice(0, past.length).join(" ")} fill="none" stroke="var(--color-deep)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      <polyline points={pts.slice(past.length - 1).join(" ")} fill="none" stroke="var(--color-cyan)" strokeWidth="2.5" strokeDasharray="5 3" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function StationCard({ station, inference, loading }: { station: OwnStation; inference?: Inference; loading: boolean }) {
  const faulty = station.chargers.filter((c) => c.status === "faulty" || c.status === "offline").length
  const working = station.chargers.length - faulty
  const peak = inference && peakOf(inference)
  const rising = inference && peak && peak.power_kw > inference.current_kw
  return (
    <Link
      to={`/app/mystations/${station.id}`}
      className="lift-card group flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 shadow-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-ink">{station.name}</h3>
          <p className="text-xs text-muted">
            {inference?.station.type ?? station.city ?? (station.feed ? "Research data feed" : "No data feed")}
          </p>
        </div>
        {faulty ? (
          <Badge tone="err" icon={<TriangleAlert size={12} aria-hidden />}>{faulty} down</Badge>
        ) : (
          <Badge tone="ok">{working} chargers ok</Badge>
        )}
      </div>
      {inference && peak ? (
        <>
          <Spark inference={inference} />
          <div className="flex items-end justify-between gap-2">
            <div>
              <div className="tnum text-2xl font-semibold text-ink">
                <Tween value={kw(peak.power_kw)} /> <span className="text-sm font-medium text-muted">kW</span>
              </div>
              <div className="text-xs text-muted">peak expected at {clockTime(peak.interval_start)}</div>
            </div>
            <span className={cx("inline-flex items-center gap-1 text-xs font-medium", rising ? "text-warn-ink" : "text-teal")}>
              {rising ? <TrendingUp size={14} aria-hidden /> : <TrendingDown size={14} aria-hidden />}
              {rising ? "rising" : "easing"}
            </span>
          </div>
        </>
      ) : (
        <p className="flex-1 text-sm text-muted">
          {!station.feed
            ? "No forecast: this station has no charging data yet."
            : loading
              ? "Running the model"
              : "Forecast not available right now."}
        </p>
      )}
    </Link>
  )
}

export default function Network() {
  const { at } = useClock()
  const register = useRegister()
  const net = useLive(() => fetchNetwork(at), at)
  const stations = register.stations ?? []
  const feeds = new Map((net.data?.stations ?? []).map((s) => [s.station_id, s]))
  const linked = stations.filter((s) => s.feed && feeds.has(s.feed))
  const chargers = stations.flatMap((s) => s.chargers)
  const down = chargers.filter((c) => c.status === "faulty" || c.status === "offline")

  // Sum only the stations the operator has linked to a feed; never fill in the rest.
  const linkedFeeds = linked.map((s) => feeds.get(s.feed!)!)
  const totals = (net.data?.total ?? []).map((t, i) => ({
    ...t,
    power_kw: linkedFeeds.reduce((sum, f) => sum + f.predictions[i].power_kw, 0),
  }))
  const current = linkedFeeds.reduce((sum, f) => sum + f.current_kw, 0)
  const peak = totals.length ? totals.reduce((a, b) => (b.power_kw > a.power_kw ? b : a)) : null

  return (
    <>
      <PageHeader
        source="Research data replay · your register"
        title="Network"
        sub="Your stations, their chargers, and how much power they will need in the next hour."
        right={<ModelStamp version={net.data?.model_version} ms={net.data?.inference_ms} running={net.loading} />}
      />
      <ReplayBar />
      {register.error && <Offline error={new Error(register.error)} retry={register.retry} />}
      {net.error && <Offline error={net.error} retry={net.retry} />}

      {peak && (
        <section className="hero-panel relative mb-5 overflow-hidden rounded-2xl bg-deep p-6 text-white md:p-8">
          <p className="text-sm text-white/70">Power required in the next hour, {linked.length} of {stations.length} stations</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="tnum text-5xl font-semibold tracking-tight md:text-6xl">
                <Tween value={kw(peak.power_kw)} />
              </span>
              <span className="ml-2 text-xl text-white/60">kW peak at {clockTime(peak.interval_start)}</span>
              <p className="mt-2 text-sm text-white/70">Drawing {kw(current)} kW now</p>
            </div>
            <ol className="flex items-end gap-3" aria-label="Forecast for each quarter hour">
              {totals.map((t) => (
                <li key={t.horizon_minutes} className="text-center">
                  <div className="flex h-24 w-12 items-end rounded-lg bg-white/6">
                    <div className="bar w-full rounded-lg bg-cyan" style={{ height: `${Math.max(4, (t.power_kw / Math.max(1, peak.power_kw)) * 100)}%` }} />
                  </div>
                  <div className="tnum mt-1 text-xs font-medium">{kw(t.power_kw)}</div>
                  <div className="text-[11px] text-white/60">+{t.horizon_minutes}m</div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Stations", stations.length],
          ["Chargers", chargers.length],
          ["Chargers down", down.length],
          ["Vehicles plugged in", net.data ? linkedFeeds.reduce((n, f) => n + f.vehicles_connected, 0) : "…"],
        ].map(([label, value]) => (
          <Panel key={label}>
            <div className="text-xs font-medium text-muted">{label}</div>
            <div className="tnum mt-1 text-3xl font-semibold text-ink"><Tween value={value} /></div>
          </Panel>
        ))}
      </div>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Stations</h2>
        <ButtonLink to="/app/mystations" variant="secondary" size="sm">
          Manage stations <ArrowRight size={14} aria-hidden />
        </ButtonLink>
      </div>
      {!register.stations && !register.error ? (
        <Spinner label="Loading your stations" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stations.map((s) => (
            <StationCard key={s.id} loading={net.loading} station={s} inference={s.feed ? feeds.get(s.feed) : undefined} />
          ))}
        </div>
      )}
    </>
  )
}
