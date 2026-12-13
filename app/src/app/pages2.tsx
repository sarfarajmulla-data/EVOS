import { useState } from "react";
import { PageHeader } from "./Shell";
import { useStore } from "../lib/store";
import { Link, navigate } from "../lib/router";
import { Panel, Metric, Status, Badge, Segmented, cx, Button, ButtonLink, Empty, Disclosure, InfoTip, ProvBadge, Tween } from "../components/ui";
import { ALGORITHM_VERSION } from "../services";
import { TimeChart, Donut, Legend, Bars, C } from "../components/charts";
import { ScoreBars } from "./pages1";
import { NOW, fmtT, inr, sohTrend, simulateWeek, DAY_NAMES, tariffAt, compareStrategies, STRATEGIES } from "../lib/sim";

export function Battery() {
  const { sim } = useStore();
  const sorted = sim.vehicles.slice().sort((a, b) => a.estSoH - b.estSoH);
  const [id, setId] = useState(sorted[0].id);
  const v = sim.vehicles.find((x) => x.id === id)!;
  const trend = sohTrend(v);
  const flagged = sim.vehicles.filter((x) => x.sohFlag);
  const avg = sim.vehicles.reduce((a, x) => a + x.estSoH, 0) / sim.vehicles.length;
  return (
    <>
      <PageHeader title="Battery health" sub="Estimated state of health (SoH) — remaining capacity relative to new. Estimates carry uncertainty and are not a diagnosis." right={<div className="flex gap-2"><ProvBadge p="simulated" /><ProvBadge p="calculated" /></div>} />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.5fr]">
        <Panel title="Fleet estimates" sub="Sorted lowest first · select a vehicle" pad={false}>
          <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">
            {sorted.map((x) => (
              <li key={x.id}>
                <button onClick={() => setId(x.id)} aria-pressed={id === x.id} className={cx("flex w-full items-center gap-4 px-5 py-3 text-left transition-colors duration-150", id === x.id ? "bg-soft" : "hover:bg-soft/60")}>
                  <span className="w-16 text-sm font-medium">{x.id}</span>
                  <span className="relative h-1.5 flex-1 rounded-full bg-line">
                    <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${((x.estSoH - 70) / 30) * 100}%`, background: x.estSoH < 86 ? C.warn : C.teal }} />
                  </span>
                  <span className="tnum w-24 text-right text-sm">{x.estSoH}% <span className="text-xs text-muted">±{x.sohUnc}</span></span>
                  <span className="w-4 text-center text-warn" aria-label={x.sohFlag ? "flagged" : undefined}>{x.sohFlag ? "◆" : ""}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="border-t border-line px-5 py-3 text-xs text-muted">Bar scale 70–100%. ◆ maintenance or uncertainty flag.</p>
        </Panel>
        <div className="space-y-5">
          <Panel title={`${v.id} · estimated SoH`} sub={v.cls} right={<Link to={`/app/fleet/${v.id}`} className="text-sm font-medium text-[#0d7584] hover:underline">Vehicle detail</Link>}>
            <div key={v.id} className="fade-in">
              <div className="mb-5 grid grid-cols-2 gap-6 sm:grid-cols-4">
                <Metric label="Estimated SoH" value={`${v.estSoH}%`} hint={`± ${v.sohUnc} pts (est. range)`} tone={v.estSoH < 86 ? "warn" : undefined} />
                <Metric label="Equivalent cycles" value={v.cycles} />
                <Metric label="Age" value={v.ageMonths} unit="months" />
                <Metric label="Fast-charge share" value={`${Math.round(v.fastShare * 100)}%`} hint="of energy via DC" />
              </div>
              <dl className="mb-5 grid grid-cols-2 gap-4 rounded-lg bg-soft px-4 py-3 text-sm sm:grid-cols-4">
                <div><dt className="text-xs text-muted">Current SoC</dt><dd className="tnum font-medium">{v.soc}% <span className="text-[11px] text-muted">simulated</span></dd></div>
                <div><dt className="text-xs text-muted">Usable capacity (est.)</dt><dd className="tnum font-medium">{(v.capKWh * v.estSoH / 100).toFixed(1)} kWh</dd></div>
                <div><dt className="flex items-center text-xs text-muted">Remaining useful life<InfoTip label="Remaining useful life">Not shown: no validated RUL method exists yet. It will be enabled after calibration against NASA aging data and fleet telemetry.</InfoTip></dt><dd className="font-medium text-muted">Not implemented</dd></div>
                <div><dt className="text-xs text-muted">Voltage · current · temp.</dt><dd className="font-medium text-muted">No telemetry</dd></div>
              </dl>
              <TimeChart title="SoH trend" summary={`Over 12 months the battery went down to about ${v.estSoH}% of its original capacity.`} unit="%" height={220}
                xLabels={trend.map((p) => `M-${11 - p.m}`)} band={{ lo: trend.map((p) => p.lo), hi: trend.map((p) => p.hi), color: C.teal, label: "Uncertainty band" }}
                refLines={[{ y: 86, label: "Review threshold 86%", color: C.warn }]} yMax={100}
                series={[{ key: "s", label: "Estimated SoH (monthly)", color: C.teal, kind: "line", values: trend.map((p) => p.value) }]} />
              {v.sohFlag ? <p className="mt-3 rounded-lg bg-[#f8eedd] px-4 py-3 text-sm text-[#8a5f1f]">◆ {v.sohFlag}.</p> : <p className="mt-3 text-sm text-muted">No maintenance flag for this vehicle.</p>}
            </div>
          </Panel>
          <div className="grid gap-5 sm:grid-cols-2">
            <Panel title="Fleet summary">
              <div className="grid grid-cols-2 gap-5"><Metric label="Average est. SoH" value={`${avg.toFixed(1)}%`} /><Metric label="Flagged" value={flagged.length} hint={`of ${sim.vehicles.length} vehicles`} tone={flagged.length ? "warn" : undefined} /></div>
            </Panel>
            <Panel title="Ageing indicators used" sub="4 inputs · expand for list" collapsible="bh-ind" defaultOpen={false}>
              <ul className="space-y-1.5 text-sm text-muted"><li>Equivalent full cycles</li><li>Calendar age</li><li>Share of DC fast charging</li><li>Data volume → uncertainty width</li></ul>
            </Panel>
          </div>
          <Disclosure id="bh-method" label="How this is calculated">SoH estimate = 100 − (0.0068 × cycles + 0.085 × months + 2.2 × fast-charge share). Uncertainty widens for high-cycle packs and carts with sparse telemetry. Coefficients are illustrative and uncalibrated. Inputs (cycles, age, DC share) are simulated records.</Disclosure>
          <Disclosure id="bh-calib" label="Calibration status: NASA Li-ion aging data">
            <p><b className="text-ink">Not connected.</b> The NASA PCoE dataset measures individual 18650 cells in a laboratory; it cannot be applied directly to a commercial EV pack. Planned use: fit a cell-level capacity-fade curve, then scale through a pack model (cells in series/parallel, thermal and usage differences) and report the resulting estimates as <i>calibrated simulation</i>, not measurements.</p>
          </Disclosure>
        </div>
      </div>
    </>
  );
}

export function Sustainability() {
  const { sim, eff: a } = useStore();
  const [period, setPeriod] = useState<"day" | "week">("day");
  const week = simulateWeek(a);
  const t = period === "day" ? sim.totals : week.reduce((acc, d) => ({
    pvToLoad: acc.pvToLoad + d.r.totals.pvToLoad, storageToLoad: acc.storageToLoad + d.r.totals.storageToLoad, grid: acc.grid + d.r.totals.grid,
    emissionsKg: acc.emissionsKg + d.r.totals.emissionsKg, baselineKg: acc.baselineKg + d.r.totals.baselineKg, load: acc.load + d.r.totals.load, cost: acc.cost + d.r.totals.cost, baselineCost: acc.baselineCost + d.r.totals.baselineCost,
  }), { pvToLoad: 0, storageToLoad: 0, grid: 0, emissionsKg: 0, baselineKg: 0, load: 0, cost: 0, baselineCost: 0 });
  const share = (t.pvToLoad + t.storageToLoad) / t.load;
  const cmp = compareStrategies(a);
  const diff = t.baselineKg - t.emissionsKg;
  return (
    <>
      <PageHeader title="Sustainability" sub="Energy mix and estimated emissions compared with a stated baseline. Results depend on the assumptions below." right={<Segmented label="Period" value={period} onChange={setPeriod} options={[{ v: "day", label: `Demo day (${DAY_NAMES[a.day]})` }, { v: "week", label: "Demo week" }]} />} />
      <Panel className="mb-5">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <Metric large label="Estimated emissions" value={t.emissionsKg.toFixed(0)} unit="kg CO₂e" hint={period === "day" ? "demo day" : "7 demo days"} />
          <Metric large label="Grid-only baseline" value={t.baselineKg.toFixed(0)} unit="kg CO₂e" hint="same demand, all from grid" />
          <Metric large label="Difference vs baseline" value={diff.toFixed(0)} unit="kg CO₂e" hint={`${((diff / t.baselineKg) * 100).toFixed(0)}% lower in this scenario (estimate)`} tone="ok" />
          <Metric large label="Solar-derived share" value={`${Math.round(share * 100)}%`} hint="PV direct + PV-charged storage" />
        </div>
      </Panel>
      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Estimated emissions by day" sub="kg CO₂e · grey = grid-only baseline, teal = EVOS scenario. Highlighted = selected demo day.">
          <Bars title="Emissions by day" summary="Shorter teal bars mean less CO₂ — EVOS saves the most on sunny days." unit="kg" height={240} highlight={a.day}
            data={week.map((d) => ({ label: DAY_NAMES[d.day], a: d.r.totals.emissionsKg, b: d.r.totals.baselineKg }))} />
        </Panel>
        <Panel title="Energy mix" sub={`${t.load.toFixed(0)} kWh total demand`}>
          <div className="flex flex-wrap items-center gap-6">
            <Donut label="Energy mix" parts={[{ label: "PV", value: t.pvToLoad, color: C.teal }, { label: "Storage", value: t.storageToLoad, color: C.storage }, { label: "Grid", value: t.grid, color: C.grid }]}
              center={<><span className="tnum text-2xl font-semibold">{Math.round(share * 100)}%</span><span className="text-[10px] text-muted">solar-derived</span></>} />
            <Legend items={[{ label: "PV direct", color: C.teal, value: `${t.pvToLoad.toFixed(0)} kWh` }, { label: "Storage", color: C.storage, value: `${t.storageToLoad.toFixed(0)} kWh` }, { label: "Grid import", color: C.grid, value: `${t.grid.toFixed(0)} kWh` }]} />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4">
            <Metric label="Estimated cost" value={inr(t.cost)} />
            <Metric label="Grid-only cost" value={inr(t.baselineCost)} />
          </div>
        </Panel>
      </div>
      <Panel className="mt-5" title="See additional metrics by scheduling strategy" sub="10 metrics for FCFS, rule-based and EVOS · simulated preview, awaiting experiments" collapsible="sus-cmp" defaultOpen={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead className="text-left text-xs text-muted"><tr><th className="pb-2 font-medium">Metric</th><th className="pb-2 font-medium">Basis</th>{cmp.map((c) => <th key={c.id} className={cx("pb-2 text-right font-medium", c.id === a.strategy && "text-ink")}>{c.short}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {([
                ["Total energy consumed", "kWh, demand", (x) => `${x.load.toFixed(0)}`],
                ["Solar-derived share", "% of demand", (x) => `${Math.round(x.renewableShare * 100)}%`],
                ["Grid share", "% of demand", (x) => `${Math.round((x.grid / x.load) * 100)}%`],
                ["Estimated emissions", "kg CO₂e", (x) => x.emissionsKg.toFixed(0)],
                ["Energy cost", "₹, grid import", (x) => inr(x.cost)],
                ["Peak grid demand", "kW", (x) => x.peakGrid.toFixed(1)],
                ["Battery-wear cost", "₹, proxy", (x) => inr(x.wearCostINR)],
                ["Charging completion", "% sessions on time", (x) => `${Math.round(x.completionRate * 100)}%`],
                ["Departure-SoC success", "vehicles", (x) => `${x.onTime}/${x.requested}`],
                ["Unserved by departure", "kWh", (x) => x.unservedKWh.toFixed(1)],
              ] as [string, string, (x: typeof sim.totals) => string][]).map(([l, b, f]) => (
                <tr key={l}><td className="py-2.5">{l}</td><td className="py-2.5 text-xs text-muted">{b}</td>{cmp.map((c) => <td key={c.id} className={cx("tnum py-2.5 text-right", c.id === a.strategy && "font-semibold")}><Tween value={f(c.r.totals)} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <Disclosure id="sus-wear" label="How battery-wear cost is estimated" className="mt-4">Proxy = stationary-battery throughput × ₹2.5/kWh + DC-charged energy × ₹0.6/kWh. Illustrative, uncalibrated coefficients; shown only to make the trade-off visible.</Disclosure>
      </Panel>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <Panel title="Assumptions" sub={`${a.carbonG} gCO₂e/kWh · grid-only baseline · INR`} collapsible="sus-ass" defaultOpen={false}>
          <dl className="space-y-2 text-sm">
            {[["Grid carbon intensity", `${a.carbonG} g CO₂e/kWh (illustrative, constant)`], ["PV & storage emissions", "0 at point of use (lifecycle excluded)"], ["Baseline", "All site demand met by grid import"], ["Weather factors", "Fixed per demo day"], ["Currency", "INR, illustrative tariff"]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>
            ))}
          </dl>
          <Link to="/app/settings" className="mt-4 inline-block text-sm font-medium text-[#0d7584] hover:underline">Edit assumptions</Link>
        </Panel>
        <div className="space-y-3">
          <Disclosure id="sus-calc" label="How this is calculated">Estimated emissions = grid import (kWh) × carbon intensity (g/kWh) ÷ 1000. Baseline = total demand (kWh) × the same intensity. The difference reflects PV and storage use in this simulated scenario only; it is not a measured saving.</Disclosure>
          <Disclosure id="sus-ren" label="How renewable use affects the result">Every kWh served by PV directly or by PV-charged storage displaces a kWh of grid import, reducing estimated emissions by the carbon intensity. Shifting charging into sunny hours raises the solar share; overcast demo days (e.g. Wed, solar ×0.55) lower it.</Disclosure>
        </div>
      </div>
    </>
  );
}
