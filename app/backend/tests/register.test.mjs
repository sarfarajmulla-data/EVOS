import assert from "node:assert/strict"
import { mkdtemp, rm } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import test from "node:test"

import { cleanStation, deleteStation, readRegister, saveStation } from "../connectors/register.mjs"

const station = { id: "X-1", name: "Test", chargers: [{ id: "c1", kw: "60", status: "available" }] }

test("records are validated", () => {
  assert.equal(cleanStation(station).chargers[0].kw, 60)
  for (const bad of [
    { ...station, id: "../x" },
    { ...station, name: "" },
    { ...station, feed: "mpev:A7" },
    { ...station, chargers: [{ id: "c1", status: "broken" }] },
    { ...station, chargers: [station.chargers[0], station.chargers[0]] },
  ])
    assert.throws(() => cleanStation(bad), { code: "INVALID" })
})

test("saves survive a reload and parallel writes", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "evos-"))
  process.env.EVOS_REGISTER_PATH = path.join(dir, "register.json")
  const before = (await readRegister()).stations.length
  await Promise.all([saveStation(station), saveStation({ ...station, id: "X-2" })])
  assert.equal((await readRegister()).stations.length, before + 2)
  await assert.rejects(saveStation({ ...station, id: "X-3", feed: "mpev:A1" }), { code: "INVALID" })
  await deleteStation("X-1")
  assert.equal((await readRegister()).stations.length, before + 1)
  await rm(dir, { recursive: true })
  delete process.env.EVOS_REGISTER_PATH
})
