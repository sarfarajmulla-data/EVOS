// Sample vehicle operations: places the simulator's chargers and vehicles at the
// operator's own stations, so every vehicle can be traced to a station and charger.
import { useSyncExternalStore } from "react"
import { CHARGERS, fmtT, NOW, type Session, type VehicleState } from "../lib/sim"
import { Link } from "../lib/router"
import { Badge, Panel, Segmented, Status, cx } from "../components/ui"
import { useRegister } from "./data"

// Which of the three sample sites each simulated charger stands at, in CHARGERS order.
const CHARGER_SITE = [0, 1, 0, 1, 2, 2]
const PREFERRED = ["ST-03", "ST-04", "ST-08"]
const FALLBACK = ["Central Bus Depot", "East Bus Depot", "Logistics Park"]

export interface Site {
  id: string
  name: string
}

export const chargerSite = (chargerId: string, sites: number) =>
  CHARGER_SITE[Math.max(0, CHARGERS.findIndex((c) => c.id === chargerId))] % sites

/** A charging vehicle is where its charger is; a parked one has a fixed home. */
export function vehicleSite(v: Pick<VehicleState, "id" | "dcOnly" | "session">, sites: number) {
  if (v.session) return chargerSite(v.session.chargerId, sites)
  // The third site has no DC charger, so DC-only vehicles are based at the first two.
  return (Number(v.id.match(/\d+/)?.[0] ?? 0) - 1 + sites * 100) % (v.dcOnly ? Math.min(2, sites) : sites)
}

let chosen = "all"
const listeners = new Set<() => void>()

export function useDepotSites() {
  const { stations } = useRegister()
  const picked = PREFERRED.map((id) => stations?.find((s) => s.id === id)).filter((s) => s !== undefined)
  // Use the operator's stations; fill from their list, then from the sample names.
  const own = [...picked, ...(stations ?? []).filter((s) => !picked.includes(s))].slice(0, 3)
  const sites: Site[] = own.length
    ? own.map((s) => ({ id: s.id, name: s.name }))
    : FALLBACK.map((name, i) => ({ id: PREFERRED[i], name }))

  const selected = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => chosen,
  )
  const index = sites.findIndex((s) => s.id === selected)
  return {
    sites,
    /** -1 means all stations. */
    index,
    select: (id: string) => {
      chosen = id
      listeners.forEach((l) => l())
    },
    nameOf: (v: Pick<VehicleState, "id" | "dcOnly" | "session">) => sites[vehicleSite(v, sites.length)].name,
    includes: (v: Pick<VehicleState, "id" | "dcOnly" | "session">) =>
      index < 0 || vehicleSite(v, sites.length) === index,
  }
}

export type Depot = ReturnType<typeof useDepotSites>

export function SitePicker({ depot }: { depot: Depot }) {
  return (
    <div className="mb-5">
      <Segmented
        label="Station"
        value={depot.index < 0 ? "all" : depot.sites[depot.index].id}
        onChange={depot.select}
        options={[{ v: "all", label: "All stations" }, ...depot.sites.map((s) => ({ v: s.id, label: s.name }))]}
      />
      <p className="mt-2 text-xs text-muted">
        Sample vehicle operations: simulated vehicles and chargers placed at your stations.
      </p>
    </div>
  )
}

/** Each station, each of its chargers, and the vehicle on it right now. */
export function ChargerBoard({ depot, vehicles, sessions }: { depot: Depot; vehicles: VehicleState[]; sessions: Session[] }) {
  const sites = depot.sites.map((s, i) => ({ ...s, i })).filter((s) => depot.index < 0 || s.i === depot.index)
  return (
    <div className={cx("mb-5 grid gap-4", sites.length > 1 && "lg:grid-cols-3")}>
      {sites.map((site) => {
        const here = vehicles.filter((v) => vehicleSite(v, depot.sites.length) === site.i)
        const ready = here.filter((v) => v.readiness === "Ready")
        return (
          <Panel
            key={site.id}
            className="rise"
            title={site.name}
            sub={`${ready.length} of ${here.length} vehicles ready${ready.length ? `: ${ready.map((v) => v.id).join(", ")}` : ""}`}
          >
            <ul className="space-y-2">
              {CHARGERS.filter((c) => chargerSite(c.id, depot.sites.length) === site.i).map((c) => {
                const mine = sessions.filter((s) => s.chargerId === c.id)
                const now = mine.find((s) => s.start <= NOW && s.end > NOW)
                const next = mine.filter((s) => s.start > NOW).sort((a, b) => a.start - b.start)[0]
                const vehicle = now && vehicles.find((v) => v.id === now.vehicleId)
                return (
                  <li key={c.id} className={cx("rounded-lg border px-3 py-2.5", now ? "border-cyan/40 bg-info-soft/50" : "border-line bg-soft/60")}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="tnum text-sm font-semibold">{c.id} <span className="text-xs font-normal text-muted">{c.connector}, {c.maxKW} kW</span></span>
                      {now ? <Status s="Charging" /> : <Badge>Free</Badge>}
                    </div>
                    <p className="tnum mt-1 text-xs text-muted">
                      {now && vehicle ? (
                        <>
                          <Link to={`/app/fleet/${vehicle.id}`} className="font-medium text-ink underline">{vehicle.id}</Link> connected, {vehicle.soc}% charged, until {fmtT(now.end)}
                        </>
                      ) : next ? (
                        `No vehicle now. ${next.vehicleId} at ${fmtT(next.start)}`
                      ) : (
                        "No vehicle now or booked"
                      )}
                    </p>
                  </li>
                )
              })}
              {!CHARGERS.some((c) => chargerSite(c.id, depot.sites.length) === site.i) && (
                <li className="text-sm text-muted">No simulated charger here.</li>
              )}
            </ul>
          </Panel>
        )
      })}
    </div>
  )
}
