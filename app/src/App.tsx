import { lazy, Suspense, useEffect } from "react"
import ErrorBoundary from "./components/ErrorBoundary"
import { useRoute } from "./lib/router"
import { StoreProvider } from "./lib/store"
import Site from "./site/Site"
import { Spinner } from "./components/ui"

// The operational app is split from the public site so first paint of the website stays light.
const AppRoutes = lazy(() => import("./app/AppRoutes"))
const DriverApp = lazy(() => import("./driver/DriverApp"))

const TITLES: Record<string, string> = {
  network: "Network",
  mystations: "Stations and chargers",
  forecasts: "Load forecast",
  overview: "Depot overview",
  fleet: "Fleet",
  scheduler: "Charging scheduler",
  energy: "Energy manager",
  projection: "Depot projection",
  maintenance: "Maintenance and faults",
  alerts: "Alerts",
  battery: "Battery health",
  sustainability: "Sustainability",
  scenarios: "What-if simulator",
  system: "Energy manager",
  experiments: "What-if simulator",
  settings: "Configuration",
}

export default function App() {
  const path = useRoute()
  useEffect(() => {
    const seg = path.split("/")[2]
    const name = path === "/how-it-works" ? "How it works" : path.startsWith("/driver") ? "Driver" : seg ? (TITLES[seg] ?? "Not found") : null
    document.title = name
      ? `${name} · EVOS`
      : "EVOS: load forecasting for EV charging station companies"
  }, [path])
  return (
    <ErrorBoundary resetKey={path}>
      <StoreProvider>
        {path.startsWith("/driver") ? (
          <Suspense fallback={<div className="grid min-h-screen place-items-center bg-soft"><Spinner label="Loading EVOS driver" /></div>}>
            <DriverApp path={path} />
          </Suspense>
        ) : path.startsWith("/app") ? (
          <Suspense
            fallback={
              <div className="grid min-h-screen place-items-center bg-soft">
                <Spinner label="Loading EVOS workspace…" />
              </div>
            }
          >
            <AppRoutes path={path} />
          </Suspense>
        ) : (
          <Site path={path} />
        )}
      </StoreProvider>
    </ErrorBoundary>
  )
}
