// The operator's own register of charging stations and chargers, kept in a JSON file.
// shortcut: single-operator file store with no authentication. Use a database and
// sign-in before more than one company, or the public internet, can reach it.

import { mkdir, readFile, rename, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { sampleStations } from "./register-sample.mjs"

export const CHARGER_STATUS = ["available", "in_use", "faulty", "offline"]
export const FEEDS = ["A1", "A2", "A3", "A4", "A5", "A6", "A9", "A10"].map((id) => `mpev:${id}`)
const ID = /^[A-Za-z0-9_-]{1,40}$/

const file = () =>
  process.env.EVOS_REGISTER_PATH ||
  path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "register.json")

const invalid = (message) => Object.assign(new Error(message), { code: "INVALID" })

function text(value, name, max = 80, required = false) {
  if (value == null || value === "") {
    if (required) throw invalid(`${name} is required`)
    return null
  }
  if (typeof value !== "string" || value.length > max) throw invalid(`${name} is too long`)
  return value.trim()
}

/** Returns a clean station record, or throws with a message safe to show. */
export function cleanStation(input) {
  if (!input || typeof input !== "object") throw invalid("A station is required")
  if (!ID.test(input.id ?? "")) throw invalid("Station id: letters, numbers, - and _ only")
  const feed = input.feed || null
  if (feed && !FEEDS.includes(feed)) throw invalid("Unknown data feed")
  const chargers = input.chargers ?? []
  if (!Array.isArray(chargers) || chargers.length > 200) throw invalid("Up to 200 chargers")
  const seen = new Set()
  return {
    id: input.id,
    name: text(input.name, "Name", 80, true),
    city: text(input.city, "City"),
    state: text(input.state, "State"),
    feed,
    source: text(input.source, "Source", 120),
    chargers: chargers.map((c) => {
      if (!ID.test(c?.id ?? "") || seen.has(c.id)) throw invalid("Charger ids must be unique")
      seen.add(c.id)
      const kw = c.kw == null || c.kw === "" ? null : Number(c.kw)
      if (kw !== null && !(kw > 0 && kw <= 5000)) throw invalid("Charger power must be 0-5000 kW")
      if (!CHARGER_STATUS.includes(c.status)) throw invalid("Unknown charger status")
      return { id: c.id, connector: text(c.connector, "Connector", 60), kw, status: c.status }
    }),
  }
}

export async function readRegister() {
  try {
    return JSON.parse(await readFile(file(), "utf8"))
  } catch (error) {
    if (error.code !== "ENOENT") throw error
    return { stations: sampleStations() }
  }
}

// Writes run one after another so two saves cannot overwrite each other.
let queue = Promise.resolve()

function change(apply) {
  const next = queue.then(async () => {
    const register = await readRegister()
    register.stations = apply(register.stations)
    await mkdir(path.dirname(file()), { recursive: true })
    await writeFile(`${file()}.tmp`, JSON.stringify(register, null, 2))
    await rename(`${file()}.tmp`, file())
    return register
  })
  queue = next.catch(() => {})
  return next
}

export function saveStation(input) {
  const station = cleanStation(input)
  return change((stations) => {
    const index = stations.findIndex((s) => s.id === station.id)
    const other = station.feed && stations.find((s) => s.feed === station.feed && s.id !== station.id)
    if (other) throw invalid(`That data feed is already linked to ${other.name}`)
    if (index < 0 && stations.length >= 500) throw invalid("The register holds 500 stations")
    return index < 0 ? [...stations, station] : stations.with(index, station)
  })
}

export const deleteStation = (id) =>
  change((stations) => stations.filter((s) => s.id !== id))
