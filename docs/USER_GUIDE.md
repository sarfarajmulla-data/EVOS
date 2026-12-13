# User guide

The home page has two doors: **I run charging stations** and **I drive an EV**.
The two views are separate. **How it works** explains the product in plain words.

## Company panel

The menu is grouped; open a group to see its pages.

### Stations (uses the model)

* **Network.** The peak power expected in the next hour across your stations,
  station and charger counts, and a card for each station.
* **Stations and chargers.** Your register. Add a station, add or remove
  chargers, mark one as down, and link a station to a forecast feed. A new
  station of your own has no forecast until there is data for it.
* **Load forecast.** Pick a research station (A1 to A10). You see the four
  forecasts, what actually happened, the typical miss, the last 24 hours and the
  accuracy against simple methods.

**Replay time.** The bar above these pages moves through November and December
2024. Press Play to step forward 15 minutes at a time. This is recorded data, not
live.

### Fleet charging (simulation)

* **Depot overview.** Choose a station to see its chargers and which vehicles are
  connected.
* **Fleet.** Vehicles by station, with battery level and readiness.
* **Scheduler.** Compare first-come, earliest-deadline and EVOS weighted charging.
* **Scenarios.** Ask what happens with a fault, a lower grid limit or more
  vehicles.

### Energy and Service (simulation)

Solar, storage, grid use, cost, emissions, battery health, alerts and
maintenance. These show how the calculations behave on sample values. See
[formulas](../app/docs/ALGORITHMS_AND_FORMULAS.md).

## Driver view

* **My charge:** where you are charging, your battery level, and whether you will
  be ready by your leaving time.
* **Find a charger:** the company's stations and working chargers.
* **India stations:** 1,872 stations from Open Charge Map, with a map. It lists
  places and connectors, not whether a charger is free.

The vehicle, battery and times in the driver view are sample values.

## What is real and what is not

| On screen | Real? |
|---|---|
| Forecasts | A real trained model, run on recorded 2024 data from Shanghai |
| "What actually happened" | The recorded values from that data |
| Your stations and chargers | Whatever you save; sample stations until then |
| Vehicles, batteries, solar, prices | Simulated |
| Indian station directory | Real listing from Open Charge Map; no usage data |
