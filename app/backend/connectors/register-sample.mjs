// Sample register shown until the operator saves their own. Each station is linked
// to one MP-EVData research feed, so its load is real research data. Charger power
// is the publisher's figure; the charger count is the most sessions open at once in
// that station's November-December 2024 data. Names and ids are samples.

const SITES = [
  ["ST-01", "Taxi Hub North", "A1", 80, "DC", 38],
  ["ST-02", "Taxi Hub South", "A2", 60, "DC", 81],
  ["ST-03", "Central Bus Depot", "A3", 120, "DC", 58],
  ["ST-04", "East Bus Depot", "A4", 150, "DC", 119],
  ["ST-05", "Residency Block A", "A5", 7, "AC", 8],
  ["ST-06", "Residency Block B", "A6", 7, "AC", 18],
  ["ST-07", "Freight Yard", "A9", 300, "DC", 7],
  ["ST-08", "Logistics Park", "A10", 120, "DC", 43],
]

export function sampleStations() {
  return SITES.map(([id, name, feed, kw, current, count], site) => ({
    id,
    name,
    city: null,
    state: null,
    feed: `mpev:${feed}`,
    source: "Sample station",
    chargers: Array.from({ length: count }, (_, i) => ({
      id: `${id}-C${i + 1}`,
      connector: current === "DC" ? "CCS2" : "Type 2",
      kw,
      status: site === 2 && i === 3 ? "faulty" : site === 6 && i === 2 ? "offline" : "available",
    })),
  }))
}
