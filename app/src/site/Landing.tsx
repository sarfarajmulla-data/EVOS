import { useEffect, useRef, useState, type ReactNode } from "react"
import { Link } from "../lib/router"
import { Activity, ArrowRight, ClipboardList, StepForward, Wrench } from "lucide-react"
import { fetchEvaluation, fetchNetwork } from "../services/ml"
import { Badge, Button, ButtonLink, Tween, cx } from "../components/ui"
import { addMinutes, useLive } from "../operator/data"
import ModelResults from "../operator/ModelResults"
import { ModelStamp, clockTime, dayLabel, kw } from "../operator/shared"

/** The product itself in the hero: the model really runs when this loads. */
function LiveCard() {
  const [at, setAt] = useState("2024-12-18T08:00")
  const run = useLive(() => fetchNetwork(at), at)
  const d = run.data
  const peak = d ? Math.max(...d.total.map((t) => t.power_kw)) : 1
  return (
    <div className="hero-card rounded-2xl border border-white/10 bg-deep2 p-5 text-white shadow-pop">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">8 research stations</p>
        <ModelStamp dark version={d?.model_version} ms={d?.inference_ms} running={run.loading} />
      </div>
      {run.error ? (
        <p className="mt-6 min-h-48 text-sm text-white/70">
          The forecasting service is not running, so there is nothing to show yet. Start it with python scripts/start_api.py, then reload.
        </p>
      ) : (
        <>
          <p className="mt-5 text-xs text-white/60">
            {d ? `${dayLabel(d.issue_time)}, ${clockTime(d.issue_time)} · replayed from 2024` : "Running the model"}
          </p>
          <p className="tnum mt-1 text-4xl font-semibold tracking-tight">
            {d ? <Tween value={kw(d.current_kw)} /> : "…"} <span className="text-base font-medium text-white/60">kW now</span>
          </p>
          <ol className="mt-5 grid grid-cols-4 gap-2" aria-label="Forecast for the next hour">
            {[0, 1, 2, 3].map((i) => {
              const t = d?.total[i]
              return (
                <li key={i} className="text-center">
                  <div className="flex h-28 items-end rounded-lg bg-white/5">
                    <div className="bar w-full rounded-lg bg-cyan" style={{ height: t ? `${(t.power_kw / peak) * 100}%` : "4%" }} />
                  </div>
                  <p className="tnum mt-1.5 text-sm font-medium">{t ? kw(t.power_kw) : "…"}</p>
                  <p className="text-[11px] text-white/60">in {(i + 1) * 15} min</p>
                </li>
              )
            })}
          </ol>
          <Button variant="onDark" size="sm" className="mt-4 w-full" onClick={() => setAt(addMinutes(at, 15))} disabled={at >= "2024-12-31T22:45"}>
            <StepForward size={14} aria-hidden /> Run the next 15 minutes
          </Button>
        </>
      )}
    </div>
  )
}

const FLOW = [
  ["A vehicle plugs in", "Every charging session has a start, an end and the energy delivered.", ["08:02 plugged in", "09:47 unplugged", "63.4 kWh delivered"]],
  ["Sessions become readings", "We turn them into the station’s average power for every 15 minutes, using only what was known at that moment.", ["07:30   212 kW", "07:45   198 kW", "08:00   231 kW"]],
  ["Our model reads seven days", "A Random Forest we trained looks at 672 readings: the last hour, the same time yesterday and last week, and the time of day.", ["100 decision trees", "14 inputs", "4 outputs"]],
  ["You get the next hour", "Power needed in 15, 30, 45 and 60 minutes, for each station and for your whole network.", ["+15 min", "+30 min", "+45 min", "+60 min"]],
] as const

/** Scroll story: the picture stays put while the four steps move past it. */
function Flow() {
  const [step, setStep] = useState(0)
  const items = useRef<(HTMLLIElement | null)[]>([])
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setStep(Number((e.target as HTMLElement).dataset.step))),
      { rootMargin: "-45% 0px -45% 0px" },
    )
    items.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])
  return (
    <section aria-labelledby="flow" className="mx-auto max-w-6xl px-5 py-24">
      <h2 id="flow" className="max-w-2xl text-3xl font-semibold tracking-tight md:text-4xl">From a plug-in to a power forecast</h2>
      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <ol>
          {FLOW.map(([title, text], i) => (
            <li
              key={title}
              ref={(el) => { items.current[i] = el }}
              data-step={i}
              className={cx("flex min-h-[45vh] flex-col justify-center border-l-2 pl-6 transition-colors duration-500", step === i ? "border-cyan" : "border-line")}
            >
              <h3 className="text-xl font-semibold">{title}</h3>
              <p className="mt-2 max-w-md text-muted">{text}</p>
            </li>
          ))}
        </ol>
        <div className="hidden md:block">
          <div className="sticky top-32 grid h-96 place-items-center overflow-hidden rounded-2xl bg-deep p-8">
            <ul key={step} className="stagger tnum w-full max-w-xs space-y-3 font-mono text-sm text-white">
              {FLOW[step][2].map((line) => (
                <li key={line} className="rounded-lg border border-white/10 bg-white/5 px-4 py-3">{line}</li>
              ))}
            </ul>
            <p className="absolute bottom-4 text-xs text-white/50">Step {step + 1} of 4 · example values</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function Landing() {
  const evaluation = useLive(fetchEvaluation, "evaluation")
  return (
    <>
      <section className="hero-panel relative bg-deep pt-16 text-white">
        <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl items-center gap-10 px-5 py-14 lg:grid-cols-[1.15fr_1fr]">
          <div className="hero-copy">
            <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-6xl">
              Know the power your charging stations need next
            </h1>
            <p className="mt-6 max-w-xl text-lg text-white/70">
              EVOS is for EV charging station companies. Keep every station and charger on record, and let our machine learning model forecast the load for the next hour. Drivers get their own simple view.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/app/network" size="lg">I run charging stations <ArrowRight size={16} aria-hidden /></ButtonLink>
              <ButtonLink to="/driver" variant="onDark" size="lg">I drive an EV</ButtonLink>
            </div>
          </div>
          <LiveCard />
        </div>
      </section>

      <section aria-labelledby="jobs" className="mx-auto max-w-6xl px-5 py-24">
        <h2 id="jobs" className="max-w-2xl text-3xl font-semibold tracking-tight md:text-4xl">Run your stations from one place</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-5">
          <ButtonCard to="/app/mystations" className="md:col-span-3" icon={ClipboardList} title="Station and charger records" text="Each station, each charger, its connector, power and state. Add, change and remove them as your sites change.">
            <ul className="mt-6 space-y-2 text-sm">
              {[["ST-03-C1", "CCS2 · 120 kW", "ok", "Available"], ["ST-03-C4", "CCS2 · 120 kW", "err", "Faulty"]].map(([id, spec, tone, state]) => (
                <li key={id} className="flex items-center justify-between gap-3 rounded-lg bg-soft px-4 py-3">
                  <span className="tnum font-medium">{id}</span>
                  <span className="text-muted">{spec}</span>
                  <Badge tone={tone as "ok" | "err"}>{state}</Badge>
                </li>
              ))}
            </ul>
          </ButtonCard>
          <ButtonCard to="/app/network" className="md:col-span-2" icon={Wrench} title="Spot chargers that are down" text="The network view counts faulty and offline chargers per station, so the visit gets booked before drivers complain." />
          <ButtonCard to="/app/forecasts" className="md:col-span-5" icon={Activity} title="Forecast the load with our model" text="Pick a station and a moment. The model runs there and then, and shows what it predicted next to what really happened." />
        </div>
      </section>

      <Flow />

      <section aria-label="Model accuracy" className="mx-auto max-w-6xl px-5 pb-24">
        {evaluation.data ? (
          <ModelResults evaluation={evaluation.data} />
        ) : (
          <p className="text-muted">{evaluation.error ? "Accuracy figures appear when the forecasting service is running." : "Loading accuracy figures"}</p>
        )}
        <div className="mt-16 flex flex-col items-center gap-6 rounded-2xl bg-deep px-6 py-16 text-center text-white">
          <h2 className="max-w-xl text-3xl font-semibold tracking-tight">Start with the sample network, then add your own stations</h2>
          <ButtonLink to="/app/network" size="lg">Open the company panel <ArrowRight size={16} aria-hidden /></ButtonLink>
        </div>
      </section>
    </>
  )
}

function ButtonCard({ to, icon: Icon, title, text, className, children }: { to: string; icon: typeof Activity; title: string; text: string; className?: string; children?: ReactNode }) {
  return (
    <Link to={to} className={cx("lift-card group block rounded-2xl border border-line bg-white p-7 shadow-card", className)}>
      <Icon size={22} aria-hidden className="text-teal" />
      <h3 className="mt-4 text-xl font-semibold">{title}</h3>
      <p className="mt-2 max-w-lg text-muted">{text}</p>
      {children}
    </Link>
  )
}
