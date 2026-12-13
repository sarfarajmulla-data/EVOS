// Navigation and footer shared by the public pages.
import { useEffect, useState, type ReactNode } from "react"
import { ArrowRight } from "lucide-react"
import { Link } from "../lib/router"
import Logo from "../components/Logo"
import { ButtonLink, cx } from "../components/ui"

export default function Frame({ path, children }: { path: string; children: ReactNode }) {
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 12)
    on()
    window.addEventListener("scroll", on, { passive: true })
    return () => window.removeEventListener("scroll", on)
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [path])
  const link = (to: string, label: string) => (
    <Link
      to={to}
      aria-current={path === to ? "page" : undefined}
      className={cx("nav-link grid h-11 place-items-center px-1 text-sm", path === to ? "text-white" : "text-white/70 hover:text-white")}
    >
      {label}
    </Link>
  )
  return (
    <div className="bg-soft">
      <a href="#content" onClick={(e) => { e.preventDefault(); document.getElementById("content")?.focus() }} className="sr-only z-50 rounded-lg bg-white px-4 py-2 text-sm text-deep focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <header className={cx("fixed inset-x-0 top-0 z-40 transition-colors duration-300", solid ? "bg-deep/90 backdrop-blur-md" : "bg-deep")}>
        <div aria-hidden className="scroll-progress h-0.5 bg-cyan" />
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <Link to="/" aria-label="EVOS home"><Logo dark /></Link>
          <nav aria-label="Website" className="flex items-center gap-5">
            {link("/how-it-works", "How it works")}
            {link("/driver", "Drivers")}
            <ButtonLink to="/app/network" size="sm">Companies</ButtonLink>
          </nav>
        </div>
      </header>
      <main key={path} id="content" tabIndex={-1} className="route-enter outline-none">{children}</main>
      <footer className="bg-deep text-white/70">
        <div className="mx-auto max-w-6xl px-5 py-12">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <Logo dark />
            <Link to="/app/network" className="nav-link inline-flex h-11 items-center gap-2 text-sm text-white">
              Open the company panel <ArrowRight size={14} aria-hidden />
            </Link>
          </div>
          <p className="mt-6 max-w-3xl border-t border-white/10 pt-6 text-xs leading-relaxed">
            EVOS is a research project, not an operational grid or billing system. Forecast research data: MP-EVData (Liu et al., Scientific Data 13, 924, 2026), CC BY 4.0. India station records: Open Charge Map contributors, CC BY 4.0.
          </p>
        </div>
      </footer>
    </div>
  )
}
