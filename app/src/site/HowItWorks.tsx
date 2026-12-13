// Plain-language documentation: what EVOS is, the model, the data and the limits.
import { useEffect, useState, type ReactNode } from "react"
import { ArrowRight } from "lucide-react"
import { fetchEvaluation } from "../services/ml"
import { ButtonLink, cx } from "../components/ui"
import { useLive } from "../operator/data"
import ModelResults from "../operator/ModelResults"

const SECTIONS = [
  ["purpose", "What EVOS is for"],
  ["use", "Using it"],
  ["connected", "How the parts connect"],
  ["model", "Our model"],
  ["accuracy", "How accurate it is"],
  ["data", "The data we used"],
  ["limits", "What it cannot do"],
] as const

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="border-b border-line py-10 first:pt-0 last:border-0">
      <h2 id={`${id}-h`} className="text-2xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-4 space-y-4 leading-relaxed text-muted [&_strong]:text-ink">{children}</div>
    </section>
  )
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-white">
      <table className="w-full min-w-md text-left text-sm">
        <thead className="border-b border-line text-ink">
          <tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row[0]}>{row.map((cell, i) => <td key={i} className={cx("px-4 py-3 align-top", i === 0 && "font-medium text-ink")}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function HowItWorks() {
  const evaluation = useLive(fetchEvaluation, "evaluation")
  const [active, setActive] = useState<string>("purpose")
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-20% 0px -70% 0px" },
    )
    SECTIONS.forEach(([id]) => {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [])
  // The address bar hash is the router, so scroll by hand instead of linking to #id.
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })

  return (
    <>
      <div className="hero-panel bg-deep pt-16 text-white">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">How EVOS works</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/70">Written for anyone, with no background in machine learning needed.</p>
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 lg:grid-cols-[13rem_1fr]">
        <nav aria-label="On this page" className="hidden lg:block">
          <ul className="sticky top-24 space-y-1">
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <button type="button" onClick={() => go(id)} aria-current={active === id ? "true" : undefined} className={cx("w-full border-l-2 py-1.5 pl-3 text-left text-sm transition-colors", active === id ? "border-cyan font-medium text-ink" : "border-line text-muted hover:text-ink")}>
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">
          <Section id="purpose" title="What EVOS is for">
            <p>A company that runs EV charging stations has two daily questions. <strong>What state are my stations and chargers in?</strong> And <strong>how much power will they need soon?</strong></p>
            <p>EVOS answers the first with a register you keep up to date, and the second with a machine learning model that we built and trained.</p>
          </Section>

          <Section id="use" title="Using it">
            <p>EVOS has two separate areas. <strong>Station companies</strong> use the company panel. <strong>Drivers</strong> have their own view with nothing from the company side.</p>
            <Table
              head={["Company panel", "What is in it"]}
              rows={[
                ["Stations", "Your network, station and charger records, and the model’s load forecast."],
                ["Fleet charging (sample)", "Readiness and vehicles by station, the charging scheduler and what-if runs."],
                ["Energy (sample)", "Solar, storage and grid, sustainability and battery health."],
                ["Service (sample)", "Alerts and charger maintenance."],
              ]}
            />
            <Table
              head={["Driver view", "What is in it"]}
              rows={[
                ["My charge", "Where to plug in, your battery, and whether you will be ready to leave."],
                ["Find a charger", "Stations and how many chargers the operator recorded as available."],
                ["India stations", "Public charging station records."],
              ]}
            />
          </Section>

          <Section id="connected" title="How the parts connect">
            <Table
              head={["Part", "What it does"]}
              rows={[
                ["This website", "Shows your stations, chargers and forecasts."],
                ["EVOS backend (Node)", "Saves your station register and passes forecast requests on. The browser never talks to the model directly."],
                ["Forecasting service (Python)", "Holds the trained model. For each request it rebuilds the station’s past seven days and runs the model."],
              ]}
            />
          </Section>

          <Section id="model" title="Our model">
            <p>It is a <strong>Random Forest</strong>: 100 decision trees that each make a guess, averaged together. It predicts a station’s average power in the next four quarter hours.</p>
            <p>It needs <strong>672 readings</strong>, which is seven days of 15-minute values. From them it takes 14 inputs: the latest readings, the same time yesterday and last week, recent averages, the time of day, the day of the week and whether it is the weekend.</p>
            <p>A car that is still plugged in has not finished, so its final energy is not known. The model is only given what could have been known at that moment. Without that rule it would look better than it is.</p>
            <p>We compared it with Linear Regression and with three simple guesses on August to October 2024, and picked the one with the lowest error. It was trained on January to October and then tested on November and December.</p>
          </Section>

          <Section id="accuracy" title="How accurate it is">
            {evaluation.data ? <ModelResults evaluation={evaluation.data} /> : <p>{evaluation.error ? "The figures appear here when the forecasting service is running." : "Loading the test results"}</p>}
            <p>The model’s lead is mostly in the next 15 minutes. It also does worse than “same as right now” at the two small residential stations when they are left out of training.</p>
          </Section>

          <Section id="data" title="The data we used">
            <Table
              head={["Data", "What is in it", "Used for", "Licence"]}
              rows={[
                ["MP-EVData", "Charging sessions and 15-minute load for stations in Shanghai, China, during 2024. We use 8: taxi, bus depot, residential and heavy truck.", "Training, testing and every forecast shown", "CC BY 4.0, as stated by its publisher"],
                ["Open Charge Map", "1,872 charging station records in India, snapshot of 22 April 2026. No usage or load data.", "The India stations list only", "CC BY 4.0"],
                ["Your register", "Stations and chargers you enter.", "Your network and records", "Yours"],
                ["Depot simulation", "Made-up vehicles, tariffs, solar and faults.", "The depot simulator only", "Not real data"],
              ]}
            />
            <p>The power figures in MP-EVData are worked out from each session’s energy, not read from a meter. Two of its sites are battery swap stations and are left out.</p>
          </Section>

          <Section id="limits" title="What it cannot do">
            <ul className="list-disc space-y-2 pl-5">
              <li>It is not connected to your chargers. Charger states are what you record.</li>
              <li>Forecasts replay 2024 research data. They are not about today.</li>
              <li>It has not been tested on any Indian station, so it gives no forecast for them.</li>
              <li>It gives one number, without a range around it, and knows nothing about holidays.</li>
              <li>It should not be used for billing, safety or grid decisions.</li>
              <li>There is no sign-in yet, so run it on your own computer or a private network.</li>
            </ul>
            <ButtonLink to="/app/forecasts" size="lg">Run the model yourself <ArrowRight size={16} aria-hidden /></ButtonLink>
          </Section>
        </div>
      </div>
    </>
  )
}
