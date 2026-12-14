import { NavLink } from "react-router-dom";
import { cn } from "../../lib/utils";

const links = [
  { to: "/", label: "Portfolio", end: true },
  { to: "/clients", label: "Client 360" },
  { to: "/financial", label: "Financial" },
  { to: "/operations", label: "Operations" },
  { to: "/outcomes", label: "Outcomes" },
  { to: "/design", label: "Design" },
  { to: "/data-dictionary", label: "Data dictionary" },
] as const;

export function CsmSidebar() {
  return (
    <aside className="csm-sidebar" aria-label="Quick access">
      <div className="csm-sidebar-brand">
        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-teal-300/90">
          Navigation
        </div>
        <div className="mt-1 text-sm font-semibold text-white">CSM Intelligence</div>
        <p className="mt-1 text-[11px] leading-snug text-slate-400">
          Financial · Operations · Outcomes
        </p>
      </div>

      <nav className="csm-sidebar-nav" aria-label="Sidebar">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={"end" in link ? link.end : false}
            className={({ isActive }) =>
              cn("csm-sidebar-link", isActive && "csm-sidebar-link-active")
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
