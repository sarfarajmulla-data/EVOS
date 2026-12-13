// The driver's own area: separate from the company panel, with only what a driver needs.
import { lazy, Suspense, useState } from "react"
import { CheckCircle2, MapPin, PlugZap, Search, TriangleAlert } from "lucide-react"
import { Link } from "../lib/router"
import { useStore } from "../lib/store"
import Logo from "../components/Logo"
import { Badge, Empty, Field, Metric, Panel, Spinner, cx, inputCls } from "../components/ui"
import { fmtT, inr, NOW, tariffAt } from "../lib/sim"
import { useDepotSites } from "../operator/depot"
import { useRegister } from "../operator/data"

const PublicStations = lazy(() => import("../app/stations"))

const TABS = [
  ["", "My charge"],
  ["find", "Find a charger"],
  ["public", "India stations"],
] as const

function MyCharge() {
  const { sim, a } = useStore()
  const depot = useDepotSites()
  const [id, setId] = useState(sim.vehicles[0]?.id ?? "")
  const vehicle = sim.vehicles.find((v) => v.id === id) ?? sim.vehicles[0]
  if (!vehicle) return <Empty title="No vehicle yet">Ask your station operator to add your vehicle.</Empty>

  const session = vehicle.session
  const charging = !!session && session.start <= NOW && session.end > NOW
  // Ready only when the projected charge meets the target and charging ends before departure.
  const ready = vehicle.projectedSoC >= vehicle.requiredSoC && !session?.late && vehicle.readiness !== "At risk"
  const station = depot.nameOf(vehicle)
  const headline = charging
    ? `Charging now at ${station}`
    : session
      ? `Plug in at ${station} from ${fmtT(session.start)}`
      : ready
        ? "No charge needed before you leave"
        : "No charging booked"

  return (
    <div className="space-y-5">
      <Field id="driver-vehicle" label="Your vehicle (sample)">
        <select id="driver-vehicle" className={inputCls} value={vehicle.id} onChange={(e) => setId(e.target.value)}>
          {sim.vehicles.map((v) => (
            <option key={v.id} value={v.id}>{v.id}, {v.cls}</option>
          ))}
        </select>
      </Field>
      <Panel key={vehicle.id} className="rise">
        <p className="text-2xl font-semibold tracking-tight text-ink">{headline}</p>
        {session && <p className="mt-1 text-sm text-muted">Charger {session.chargerId}, {fmtT(session.start)} to {fmtT(session.end)}</p>}
        <p className={cx("mt-3 flex items-start gap-2 text-sm font-medium", ready ? "text-ok" : "text-err")}>
          {ready ? <CheckCircle2 size={16} aria-hidden className="mt-0.5 shrink-0" /> : <TriangleAlert size={16} aria-hidden className="mt-0.5 shrink-0" />}
          {ready
            ? `On track for ${vehicle.requiredSoC}% by ${fmtT(vehicle.departure)}`
            : `May not reach ${vehicle.requiredSoC}% by ${fmtT(vehicle.departure)}. Tell your station operator.`}
        </p>
        <p className="tnum mt-6 text-6xl font-semibold tracking-tight text-ink">{vehicle.soc}%</p>
        <div className="relative mt-3 h-4 rounded-full bg-soft ring-1 ring-line ring-inset" role="img" aria-label={`Battery ${vehicle.soc}% now, expected ${vehicle.projectedSoC}%, needed ${vehicle.requiredSoC}%`}>
          <div className="grow absolute inset-y-0 left-0 rounded-full bg-cyan/30" style={{ width: `${vehicle.projectedSoC}%` }} />
          <div className="grow absolute inset-y-0 left-0 rounded-full bg-cyan" style={{ width: `${vehicle.soc}%` }} />
          <div className="absolute -top-1.5 -bottom-1.5 w-0.5 rounded-full bg-ink" style={{ left: `calc(${vehicle.requiredSoC}% - 1px)` }} />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-5 border-t border-line pt-5 sm:grid-cols-4">
          <Metric label="You leave at" value={fmtT(vehicle.departure)} />
          <Metric label="Expected charge" value={`${vehicle.projectedSoC}%`} tone={ready ? "ok" : "err"} />
          <Metric label="Still to add" value={vehicle.energyRequiredKWh.toFixed(1)} unit="kWh" />
          <Metric label="Price now" value={inr(tariffAt(NOW, a))} unit="/kWh" />
        </div>
      </Panel>
      <p className="text-xs text-muted">Sample data: the vehicle, battery and times are simulated.</p>
    </div>
  )
}

function FindCharger() {
  const { stations, error } = useRegister()
  const [query, setQuery] = useState("")
  if (error) return <Empty title="Stations are unavailable">{error}</Empty>
  if (!stations) return <Spinner label="Loading stations" />
  const found = stations.filter((s) => `${s.name} ${s.city ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <div className="space-y-3">
      <label className="relative block">
        <span className="sr-only">Search stations</span>
        <Search size={16} aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
        <input className={cx(inputCls, "pl-9")} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by station or city" />
      </label>
      {found.length === 0 && <Empty title="No station matches">Try another name.</Empty>}
      {found.map((s) => {
        const free = s.chargers.filter((c) => c.status === "available").length
        const plugs = [...new Set(s.chargers.map((c) => [c.connector, c.kw && `${c.kw} kW`].filter(Boolean).join(" ")))].filter(Boolean)
        return (
          <Panel key={s.id} className="row-in">
            <div className="flex flex-wrap items-center gap-3">
              <span aria-hidden className="grid h-10 w-10 place-items-center rounded-xl bg-info-soft text-info-ink"><MapPin size={18} /></span>
              <div className="min-w-40 flex-1">
                <p className="font-semibold text-ink">{s.name}</p>
                <p className="flex items-center gap-1 text-xs text-muted"><PlugZap size={12} aria-hidden />{plugs.join(", ") || "No charger details"}</p>
              </div>
              <Badge tone={free ? "ok" : "warn"}>{free} of {s.chargers.length} available</Badge>
            </div>
          </Panel>
        )
      })}
      <p className="text-xs text-muted">Availability is what the station operator last recorded, not a live reading.</p>
    </div>
  )
}

export default function DriverApp({ path }: { path: string }) {
  const tab = path.split("/")[2] ?? ""
  return (
    <div className="min-h-screen bg-soft">
      <header className="vt-topbar sticky top-0 z-30 bg-deep text-white">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link to="/driver" aria-label="EVOS driver home" className="flex items-center gap-3">
            <Logo dark />
            <span className="rounded-full bg-cyan px-2 py-0.5 text-xs font-semibold text-deep">Driver</span>
          </Link>
          <Link to="/" className="grid h-11 place-items-center px-2 text-sm text-white/70 hover:text-white">Exit</Link>
        </div>
        <nav aria-label="Driver" className="mx-auto flex max-w-3xl gap-1 px-4">
          {TABS.map(([slug, label]) => (
            <Link key={slug} to={slug ? `/driver/${slug}` : "/driver"} aria-current={tab === slug ? "page" : undefined} className={cx("border-b-2 px-3 pt-1 pb-2.5 text-sm transition-colors", tab === slug ? "border-cyan text-white" : "border-transparent text-white/60 hover:text-white")}>
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <main key={tab} className={cx("route-enter mx-auto px-4 py-6", tab === "public" ? "max-w-6xl" : "max-w-3xl")}>
        {tab === "find" ? (
          <FindCharger />
        ) : tab === "public" ? (
          <Suspense fallback={<Spinner label="Loading stations" />}>
            <PublicStations />
          </Suspense>
        ) : (
          <MyCharge />
        )}
      </main>
    </div>
  )
}
