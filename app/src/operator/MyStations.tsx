// The operator's station and charger records: add, edit, remove.
import { useState, type FormEvent } from "react"
import { Plus, Trash2 } from "lucide-react"
import { PageHeader } from "../app/Shell"
import { navigate, Link } from "../lib/router"
import { fetchInference } from "../services/ml"
import { Badge, Button, Panel, Spinner, cx, inputCls } from "../components/ui"
import { STATUS_LABEL, useClock, useLive, useRegister, type ChargerStatus, type OwnStation } from "./data"
import ForecastChart from "./ForecastChart"
import { ModelStamp, Offline, ReplayBar } from "./shared"

const FEEDS = [
  ["A1", "Taxi station, 80 kW DC"],
  ["A2", "Taxi station, 60 kW DC"],
  ["A3", "Bus depot, 120 kW DC"],
  ["A4", "Bus depot, 150 kW DC"],
  ["A5", "Residential, 7 kW AC"],
  ["A6", "Residential, 7 kW AC"],
  ["A9", "Heavy truck, 300 kW DC"],
  ["A10", "Heavy truck, 120 kW DC"],
]
const TONE = { available: "ok", in_use: "info", faulty: "err", offline: "warn" } as const

const nextId = (prefix: string, taken: string[]) => {
  let n = taken.length + 1
  while (taken.includes(`${prefix}${n}`)) n += 1
  return `${prefix}${n}`
}

function Forecast({ feed }: { feed: string }) {
  const { at } = useClock()
  const run = useLive(() => fetchInference(feed, at), `${feed}|${at}`)
  return (
    <>
      <ReplayBar />
      {run.error && <Offline error={run.error} retry={run.retry} />}
      {run.data && (
        <Panel
          title="Load and next-hour forecast"
          sub={run.data.dataset}
          right={<ModelStamp version={run.data.model_version} ms={run.data.inference_ms} running={run.loading} />}
        >
          <ForecastChart history={run.data.history} predictions={run.data.predictions} showActual label={`Load and forecast for ${feed}`} />
        </Panel>
      )}
      {!run.data && !run.error && <Spinner label="Running the model" />}
    </>
  )
}

function Detail({ station, save, remove }: { station: OwnStation; save: (s: OwnStation) => Promise<void>; remove: (id: string) => Promise<void> }) {
  const [message, setMessage] = useState("")
  const [confirming, setConfirming] = useState(false)
  // shortcut: each edit saves the whole station; two very quick edits can overwrite each other.
  const update = (next: OwnStation) =>
    save(next).then(
      () => setMessage("Saved"),
      (error: Error) => setMessage(error.message),
    )
  const field = (key: "name" | "city" | "state", label: string) => (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <input
        key={`${station.id}-${key}`}
        className={inputCls}
        defaultValue={station[key] ?? ""}
        maxLength={80}
        onBlur={(e) => e.target.value !== (station[key] ?? "") && update({ ...station, [key]: e.target.value })}
      />
    </label>
  )
  const setCharger = (id: string, patch: Partial<OwnStation["chargers"][number]>) =>
    update({ ...station, chargers: station.chargers.map((c) => (c.id === id ? { ...c, ...patch } : c)) })

  return (
    <div className="swap space-y-5">
      <Panel title={station.name} sub={station.source ?? "Added by you"} right={<span role="status" className="text-xs text-muted">{message}</span>}>
        <div className="grid gap-3 sm:grid-cols-2">
          {field("name", "Name")}
          {field("city", "City")}
          {field("state", "State")}
          <label className="flex flex-col gap-1 text-sm font-medium">
            Charging data feed
            <select className={inputCls} value={station.feed ?? ""} onChange={(e) => update({ ...station, feed: e.target.value || null })}>
              <option value="">None yet, so no forecast</option>
              {FEEDS.map(([id, label]) => (
                <option key={id} value={`mpev:${id}`}>
                  Research feed {id}: {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {confirming ? (
            <>
              <Button variant="dark" size="sm" onClick={() => remove(station.id).then(() => navigate("/app/mystations"))}>
                Yes, remove {station.name}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>Keep it</Button>
            </>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>
              <Trash2 size={14} aria-hidden /> Remove station
            </Button>
          )}
        </div>
      </Panel>

      <Panel
        title={`Chargers (${station.chargers.length})`}
        sub="Change a status as soon as a charger goes down or comes back."
        right={
          <Button
            size="sm"
            onClick={() =>
              update({
                ...station,
                chargers: [...station.chargers, { id: nextId(`${station.id}-C`, station.chargers.map((c) => c.id)), connector: "CCS2", kw: 60, status: "available" }],
              })
            }
          >
            <Plus size={14} aria-hidden /> Add charger
          </Button>
        }
      >
        {station.chargers.length === 0 && <p className="text-sm text-muted">No chargers recorded yet.</p>}
        <ul className="max-h-[28rem] divide-y divide-line overflow-y-auto">
          {station.chargers.map((c) => (
            <li key={c.id} className="row-in grid grid-cols-2 items-center gap-2 py-3 sm:grid-cols-[1fr_1.3fr_6rem_8rem_auto_auto]">
              <span className="tnum font-medium">{c.id}</span>
              <input aria-label={`${c.id} connector`} className={inputCls} defaultValue={c.connector ?? ""} maxLength={60} onBlur={(e) => e.target.value !== (c.connector ?? "") && setCharger(c.id, { connector: e.target.value })} />
              <input aria-label={`${c.id} power in kW`} className={inputCls} type="number" min={1} max={5000} defaultValue={c.kw ?? ""} onBlur={(e) => Number(e.target.value) !== (c.kw ?? 0) && setCharger(c.id, { kw: e.target.value === "" ? null : Number(e.target.value) })} />
              <select aria-label={`${c.id} status`} className={inputCls} value={c.status} onChange={(e) => setCharger(c.id, { status: e.target.value as ChargerStatus })}>
                {Object.entries(STATUS_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <Badge tone={TONE[c.status]}>{STATUS_LABEL[c.status]}</Badge>
              <Button variant="ghost" size="sm" aria-label={`Remove ${c.id}`} onClick={() => update({ ...station, chargers: station.chargers.filter((x) => x.id !== c.id) })}>
                <Trash2 size={14} aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      </Panel>

      {station.feed ? (
        <Forecast feed={station.feed} />
      ) : (
        <Panel title="Why there is no forecast">
          <p className="text-sm text-muted">
            The model needs seven days of 15-minute charging readings from a station, and has only been tested on the research feeds above. Link a feed to see it work.
          </p>
        </Panel>
      )}
    </div>
  )
}

export default function MyStations({ id }: { id?: string }) {
  const { stations, error, save, remove, retry } = useRegister()
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState("")
  const selected = stations?.find((s) => s.id === id) ?? stations?.[0]

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get("name") ?? "").trim()
    if (!name) return setMessage("Give the station a name")
    const station: OwnStation = { id: nextId("ST-", (stations ?? []).map((s) => s.id)), name, city: null, state: null, feed: null, source: null, chargers: [] }
    save(station).then(
      () => {
        setAdding(false)
        setMessage("")
        navigate(`/app/mystations/${station.id}`)
      },
      (e: Error) => setMessage(e.message),
    )
  }

  return (
    <>
      <PageHeader
        source="Your register"
        title="Stations and chargers"
        sub="Keep a record of every station you run and the state of each charger."
        right={
          <Button size="sm" onClick={() => setAdding(!adding)}>
            <Plus size={14} aria-hidden /> Add station
          </Button>
        }
      />
      {error && <Offline error={new Error(error)} retry={retry} />}
      {adding && (
        <Panel className="swap mb-5" title="New station">
          <form onSubmit={add} className="flex flex-wrap gap-2">
            <input name="name" autoFocus maxLength={80} aria-label="Station name" placeholder="Station name" className={cx(inputCls, "max-w-xs!")} />
            <Button type="submit" size="sm">Save station</Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setAdding(false)}>Cancel</Button>
          </form>
          <p role="status" className="mt-2 text-xs text-err">{message}</p>
        </Panel>
      )}
      {!stations && !error && <Spinner label="Loading your stations" />}
      {stations && (
        <div className="grid items-start gap-5 lg:grid-cols-[17rem_1fr]">
          <nav aria-label="Your stations" className="flex gap-2 overflow-x-auto lg:flex-col">
            {stations.map((s) => {
              const down = s.chargers.filter((c) => c.status === "faulty" || c.status === "offline").length
              return (
                <Link
                  key={s.id}
                  to={`/app/mystations/${s.id}`}
                  aria-current={s.id === selected?.id ? "page" : undefined}
                  className={cx("shrink-0 rounded-xl border px-4 py-3 text-sm", s.id === selected?.id ? "border-cyan bg-white shadow-card" : "border-line bg-white/60 hover:bg-white")}
                >
                  <span className="block font-medium text-ink">{s.name}</span>
                  <span className={cx("text-xs", down ? "text-err" : "text-muted")}>
                    {s.chargers.length} chargers{down ? `, ${down} down` : ""}
                  </span>
                </Link>
              )
            })}
          </nav>
          {selected ? (
            <Detail key={selected.id} station={selected} save={save} remove={remove} />
          ) : (
            <Panel title="No stations yet">
              <p className="text-sm text-muted">Add your first station to start the record.</p>
            </Panel>
          )}
        </div>
      )}
    </>
  )
}
