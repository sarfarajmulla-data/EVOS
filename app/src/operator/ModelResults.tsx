import type { Evaluation, MethodKey } from "../services/ml"
import { Panel, cx } from "../components/ui"

const METHODS: [MethodKey, string][] = [
  ["random_forest", "Our Random Forest"],
  ["previous_day", "Same time yesterday"],
  ["linear_regression", "Linear Regression"],
  ["previous_week", "Same time last week"],
  ["persistence", "Same as right now"],
]

export default function ModelResults({ evaluation, className }: { evaluation: Evaluation; className?: string }) {
  const worst = Math.max(...METHODS.map(([m]) => evaluation.test[m].pooled.mae_kw))
  return (
    <Panel
      className={className}
      title="How accurate is our model?"
      sub="Average miss in kW on two months it never trained on, across 8 stations. Shorter is better."
    >
      <ul className="space-y-3">
        {METHODS.map(([key, label]) => {
          const mae = evaluation.test[key].pooled.mae_kw
          const ours = key === "random_forest"
          return (
            <li key={key} className="grid grid-cols-[9rem_1fr_4rem] items-center gap-3 text-sm sm:grid-cols-[12rem_1fr_5rem]">
              <span className={cx(ours ? "font-semibold text-ink" : "text-muted")}>{label}</span>
              <span className="h-3 overflow-hidden rounded-full bg-soft">
                <span className={cx("grow block h-full rounded-full", ours ? "bg-cyan" : "bg-idle")} style={{ width: `${(mae / worst) * 100}%` }} />
              </span>
              <span className="tnum text-right font-medium">{mae.toFixed(1)}</span>
            </li>
          )
        })}
      </ul>
      <p className="mt-4 text-sm text-muted">
        A weighted mix of the simple rules, tried during review, missed by 80.7 kW, about the same as ours. The model is a research model: it was tested on Chinese stations and is not proven in India.
      </p>
    </Panel>
  )
}
