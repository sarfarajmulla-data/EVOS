# Machine learning guide

The model: **`evos-mh-1.2.0`**, a multi-output Random Forest that forecasts a
station's power (kW) for the next 15, 30, 45 and 60 minutes.

## Data

| | |
|---|---|
| Source | MP-EVData (CC BY 4.0), eight charging stations in Shanghai |
| Stations | A1, A2, A3, A4, A5, A6, A9, A10 |
| Resolution | 15 minutes |
| Target | average power, calculated from charging sessions (not metered) |
| Training | January to October 2024 |
| Test | November and December 2024, never used to choose anything |

Other sources that were examined and why they were not used are listed in the
[dataset register](../ml/docs/DATASET_REGISTER.md).

## No looking into the future

The publisher's load series spreads each session's energy using its end time. At
the moment of forecasting, a car still plugged in has no known end. Using the
published series as input would therefore leak the future and flatter the score.

The history is rebuilt "as of" the issue time: finished sessions use their real
values; unfinished ones use an estimate. An
[independent audit](../ml/reports/independent_evaluation_report.md) found the
leak in an earlier version, which was then fixed.

## Features

All power values are divided by the station's seven-day average, so a small and a
large station can share one model.

| Feature | Meaning | Importance |
|---|---|---|
| `yesterday_next_60m` | the coming hour, one day ago | 0.20 |
| `mean_last_1h` | average of the last hour | 0.15 |
| `last_week_next_60m` | the coming hour, one week ago | 0.13 |
| `hour_sin`, `hour_cos` | time of day as a circle, so 23:45 is near 00:00 | 0.11, 0.09 |
| `power_15m_ago`, `power_now`, `power_1h_ago` | recent level | 0.09, 0.07, 0.04 |
| `mean_last_7d_kw` | station size | 0.05 |
| `yesterday_next_15m`, `last_week_next_15m` | next quarter hour, then | 0.03, 0.02 |
| `mean_last_24h`, `day_of_week`, `is_weekend` | longer patterns | 0.02 or less |

Importance is the forest's own measure; it shows what the trees used, not cause.

## Algorithm

**Decision tree:** a chain of yes/no questions ending in a number. Each question
is chosen to make the examples in each branch as alike as possible.

**Random forest:** 100 trees, each grown on a random half of the examples and
offered a random half of the features at each split. The forecast is their
average, which cancels much of each tree's error.

**Target:** the change from the current power, not the power itself:

```
forecast(h) = power_now + predicted_change(h) x seven_day_average,   h = 15, 30, 45, 60 min
```

Results are limited to a sensible range (never below zero).

**Compared with:** Linear Regression (a weighted sum of the features) and three
rules: no change, same time yesterday, same time last week.

## How it was evaluated

* Split **by time**, never shuffled.
* Settings chosen on August, September and October, each trained on earlier months only.
* Final score on November and December.
* **MAE** (average miss in kW) is the headline; RMSE, WAPE and R² are also recorded.

| Method | MAE kW | RMSE kW | WAPE % |
|---|---|---|---|
| Random Forest | 79.3 | 149.3 | 18.9 |
| Same time yesterday | 103.1 | 199.6 | 24.6 |
| Linear Regression | 103.6 | 261.3 | 24.7 |
| Same time last week | 105.8 | 210.9 | 25.2 |
| No change | 173.3 | 544.4 | 41.3 |

The pooled R² is high (0.976) mainly because stations differ greatly in size, so
do not read it as accuracy. Per-station figures are in
[`evaluation.json`](../ml/artifacts/final/evaluation.json) and the
[final report](../ml/docs/FINAL_MODEL_REPORT.md).

## Limits

* A weighted mix of the three rules scored 80.7 kW, a tie overall.
* Left out of training, the two small residential stations are forecast worse
  than by "no change".
* One point value per step, with no range.
* Sudden peaks are under-predicted.
* Not approved for operating real equipment.

## Using it on your own station

1. Collect average kW every 15 minutes for several months (more is better).
2. Keep the timestamps local and regular; do not fill long gaps with guesses.
3. Retrain and compare against the three simple rules **on your own data**.
4. Use the model only if it beats them.

See [methodology](../ml/docs/FORECASTING_METHODOLOGY.md) and
[reproducibility](../ml/docs/REPRODUCIBILITY.md).
