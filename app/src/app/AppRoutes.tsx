import type { ReactNode } from "react";
import Shell, { PageHeader } from "./Shell";
import { Overview, Fleet, VehicleDetail, Scheduler, Energy } from "./pages1";
import { Battery, Sustainability } from "./pages2";
import { Scenarios, Alerts, Settings } from "./pages3";
import { Maintenance } from "./pages5";
import { ButtonLink } from "../components/ui";
import Network from "../operator/Network";
import MyStations from "../operator/MyStations";
import LiveForecast from "../operator/LiveForecast";
import { DepotProjection } from "../components/DepotProjection";

const PAGES: Record<string, (p?: string) => ReactNode> = {
  network: () => <Network />,
  mystations: (p) => <MyStations id={p} />,
  forecasts: () => <LiveForecast />,
  overview: () => <Overview />,
  fleet: (p) => (p ? <VehicleDetail id={p} /> : <Fleet />),
  scheduler: () => <Scheduler />,
  energy: () => <Energy />,
  projection: () => (
    <>
      <PageHeader title="Depot projection" sub="Site load projected from the depot simulation." />
      <DepotProjection />
    </>
  ),
  maintenance: () => <Maintenance />,
  alerts: () => <Alerts />,
  battery: () => <Battery />,
  sustainability: () => <Sustainability />,
  scenarios: () => <Scenarios />,
  settings: () => <Settings />,
  // Old links: these two pages were merged into others.
  experiments: () => <Scenarios />,
  system: () => <Energy />,
};

export default function AppRoutes({ path }: { path: string }) {
  const [, , section = "network", param] = path.split("/");
  const render = PAGES[section || "network"];
  return (
    <Shell section={section || "network"}>
      <div key={path} className="stagger">
        {render ? render(param) : (
          <>
            <PageHeader title="Page not found" sub={`There is no EVOS page at “${path}”.`} />
            <ButtonLink to="/app/network" variant="secondary">Go to your network</ButtonLink>
          </>
        )}
      </div>
    </Shell>
  );
}
