import {
  Activity,
  BatteryMedium,
  Bell,
  BookOpen,
  CalendarClock,
  FlaskConical,
  LayoutDashboard,
  LineChart,
  Leaf,
  Network,
  PlugZap,
  Settings,
  Truck,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react"

export type NavItem = { to: string; label: string; icon: LucideIcon; hint: string; href?: string }

/** Single source of truth for application navigation (sidebar, top bar, command palette). */
export type NavGroup = { label: string; items: NavItem[] }

export const GROUPS: NavGroup[] = [
  {
    label: "Stations",
    items: [
      { to: "network", label: "Network", icon: Network, hint: "Every station and the next hour" },
      { to: "mystations", label: "Stations & chargers", icon: PlugZap, hint: "Your station and charger records" },
      { to: "forecasts", label: "Load forecast", icon: Activity, hint: "Our model, on demand" },
    ],
  },
  {
    label: "Fleet charging",
    items: [
      { to: "overview", label: "Depot overview", icon: LayoutDashboard, hint: "Readiness by station" },
      { to: "fleet", label: "Fleet", icon: Truck, hint: "Vehicles by station" },
      { to: "scheduler", label: "Scheduler", icon: CalendarClock, hint: "Charger lanes and strategy" },
      { to: "scenarios", label: "Scenarios", icon: FlaskConical, hint: "What-if and strategy runs" },
    ],
  },
  {
    label: "Energy",
    items: [
      { to: "energy", label: "Energy manager", icon: Zap, hint: "Solar, storage and grid" },
      { to: "projection", label: "Depot projection", icon: LineChart, hint: "Simulated site load" },
      { to: "sustainability", label: "Sustainability", icon: Leaf, hint: "Emissions and renewable share" },
      { to: "battery", label: "Battery health", icon: BatteryMedium, hint: "Estimated health and flags" },
    ],
  },
  {
    label: "Service",
    items: [
      { to: "alerts", label: "Alerts", icon: Bell, hint: "Open and acknowledged alerts" },
      { to: "maintenance", label: "Maintenance", icon: Wrench, hint: "Charger faults and service" },
    ],
  },
]

export const LOWER: NavItem[] = [
  { to: "how-it-works", label: "How it works", icon: BookOpen, hint: "The model, the data and the limits", href: "/how-it-works" },
  { to: "settings", label: "Configuration", icon: Settings, hint: "Site and tariff assumptions" },
]

export const ALL_NAV: NavItem[] = [...GROUPS.flatMap((g) => g.items), ...LOWER]

export function navContext(section: string) {
  const group = GROUPS.find((g) => g.items.some((i) => i.to === section))
  const item = ALL_NAV.find((i) => i.to === section)
  return { group: group?.label ?? "Workspace", item }
}
