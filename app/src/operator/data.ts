// Shared state for the operator pages: the station register and the replay clock.
import { useCallback, useEffect, useState, useSyncExternalStore } from "react"

export type ChargerStatus = "available" | "in_use" | "faulty" | "offline"

export interface Charger {
  id: string
  connector: string | null
  kw: number | null
  status: ChargerStatus
}

export interface OwnStation {
  id: string
  name: string
  city: string | null
  state: string | null
  feed: string | null
  source: string | null
  chargers: Charger[]
}

export const STATUS_LABEL: Record<ChargerStatus, string> = {
  available: "Available",
  in_use: "In use",
  faulty: "Faulty",
  offline: "Offline",
}

const API = `${(import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? ""}/api/v1/register`

async function call(path: string, init?: RequestInit): Promise<OwnStation[]> {
  const response = await fetch(`${API}${path}`, init)
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw new Error("The EVOS backend is not reachable")
  const body = await response.json()
  if (!response.ok) throw new Error(body?.error?.message ?? "Could not save")
  return body.stations
}

let stations: OwnStation[] | null = null
let failure: string | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

async function load() {
  try {
    stations = await call("")
    failure = null
  } catch (error) {
    failure = (error as Error).message
  }
  emit()
}

export function useRegister() {
  const list = useSyncExternalStore(subscribe, () => stations)
  const error = useSyncExternalStore(subscribe, () => failure)
  useEffect(() => {
    if (!stations) void load()
  }, [])
  const save = useCallback(async (station: OwnStation) => {
    stations = await call(`/${station.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(station),
    })
    emit()
  }, [])
  const remove = useCallback(async (id: string) => {
    stations = await call(`/${id}`, { method: "DELETE" })
    emit()
  }, [])
  return { stations: list, error, save, remove, retry: load }
}

// ---- Replay clock: the research data is from 2024, so "now" is a chosen moment in it.
export const CLOCK_MIN = "2024-11-08T00:00"
export const CLOCK_MAX = "2024-12-31T22:45"
let clock = { at: "2024-12-18T08:00", playing: false }
const clockListeners = new Set<() => void>()

function setClock(next: Partial<typeof clock>) {
  clock = { ...clock, ...next }
  clockListeners.forEach((l) => l())
}

/** Local wall-clock arithmetic; the research data carries no time zone. */
export function addMinutes(at: string, minutes: number) {
  const d = new Date(`${at}Z`)
  d.setUTCMinutes(d.getUTCMinutes() + minutes)
  return d.toISOString().slice(0, 16)
}

export function setMoment(at: string) {
  if (!at) return
  setClock({ at: at < CLOCK_MIN ? CLOCK_MIN : at > CLOCK_MAX ? CLOCK_MAX : at })
}

export const stepMoment = (minutes: number) => setMoment(addMinutes(clock.at, minutes))
export const setPlaying = (playing: boolean) => setClock({ playing })

export function useClock() {
  return useSyncExternalStore(
    (l) => {
      clockListeners.add(l)
      return () => clockListeners.delete(l)
    },
    () => clock,
  )
}

/** Fetches when `key` changes and keeps the previous result on screen meanwhile. */
export function useLive<T>(fetcher: () => Promise<T>, key: string) {
  const [state, setState] = useState<{ data?: T; error?: Error & { code?: string } }>({})
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let current = true
    setLoading(true)
    fetcher().then(
      (data) => current && (setState({ data }), setLoading(false)),
      (error) => current && (setState({ error }), setLoading(false)),
    )
    return () => {
      current = false
    }
    // fetcher is recreated every render; key identifies the request.
  }, [key, attempt])
  return { ...state, loading, retry: () => setAttempt((n) => n + 1) }
}
