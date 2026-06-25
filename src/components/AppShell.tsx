import {
  AlertTriangle,
  Building2,
  Camera,
  ChevronsLeft,
  ChevronsRight,
  ClipboardList,
  DollarSign,
  Hammer,
  Home,
  LogOut,
  Menu,
  PackageCheck,
  X
} from "lucide-react";
import { useState } from "react";
import { UserRole } from "../types";

export type Page =
  | "dashboard"
  | "projects"
  | "project-detail"
  | "photos"
  | "tasks"
  | "occurrences"
  | "materials"
  | "costs"
  | "foreman"
  | "new-report";

const ownerNav = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "projects", label: "Obras", icon: Building2 },
  { id: "photos", label: "Fotos", icon: Camera },
  { id: "tasks", label: "Pendências", icon: AlertTriangle },
  { id: "occurrences", label: "Ocorrências", icon: Hammer },
  { id: "materials", label: "Materiais", icon: PackageCheck },
  { id: "costs", label: "Custos", icon: DollarSign }
] as const;

const foremanNav = [
  { id: "foreman", label: "Minha rotina", icon: Hammer },
  { id: "new-report", label: "Registrar avanço", icon: ClipboardList },
  { id: "tasks", label: "Pendências", icon: AlertTriangle },
  { id: "materials", label: "Materiais", icon: PackageCheck }
] as const;

export function AppShell({
  role,
  page,
  setPage,
  onLogout,
  onSwitchRole,
  children
}: {
  role: UserRole;
  page: Page;
  setPage: (page: Page) => void;
  onLogout: () => void;
  onSwitchRole: () => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const nav = role === "owner" ? ownerNav : foremanNav;
  const profile = role === "owner"
    ? { name: "Carla Menezes", title: "Dono/Engenheiro" }
    : { name: "Mestre Antônio", title: "Mestre de Obra" };

  return (
    <div className="min-h-screen bg-concrete-50 text-concrete-900">
      <aside className={`fixed inset-y-0 left-0 z-30 w-[min(18rem,88vw)] border-r border-[#e8e8ed] bg-white/85 p-4 shadow-soft backdrop-blur-xl transition-[width,transform] duration-200 lg:translate-x-0 lg:shadow-none ${collapsed ? "lg:w-20" : "lg:w-72"} ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className={`mb-5 flex items-center ${collapsed ? "lg:justify-center" : "justify-between"}`}>
          <button className={`group flex min-w-0 items-center gap-3 text-left ${collapsed ? "lg:h-10 lg:w-10 lg:justify-center lg:rounded-lg lg:transition lg:hover:bg-blue-50" : ""}`} onClick={() => collapsed ? setCollapsed(false) : setPage(role === "owner" ? "dashboard" : "foreman")} title={collapsed ? "Expandir menu" : "ObraCheck"} type="button">
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center">
              <img className={`h-10 w-10 rounded-lg shadow-sm transition ${collapsed ? "lg:group-hover:opacity-0" : ""}`} src="/icons/icon.svg" alt="ObraCheck" />
              {collapsed && <ChevronsRight className="absolute hidden text-trust opacity-0 transition lg:block lg:group-hover:opacity-100" size={22} />}
            </span>
            <span className={collapsed ? "lg:hidden" : ""}>
              <span className="block text-lg font-semibold">ObraCheck</span>
              <span className="block text-xs text-slate-500">Acompanhamento de obra</span>
            </span>
          </button>
          {!collapsed && <button className="hidden rounded-md p-2 text-slate-500 transition hover:bg-concrete-50 hover:text-concrete-900 lg:inline-flex" onClick={() => setCollapsed(true)} aria-label="Recolher menu" type="button"><ChevronsLeft size={20} /></button>}
          <button className="rounded-md p-2 lg:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu">
            <X size={20} />
          </button>
        </div>
        <nav className="space-y-1">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = page === item.id || (page === "project-detail" && item.id === "projects");
            return (
              <button
                key={item.id}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-semibold transition-colors ${collapsed ? "lg:justify-center lg:px-0" : ""} ${active ? "bg-blue-50 text-trust" : "text-concrete-500 hover:bg-concrete-50 hover:text-concrete-900"}`}
                onClick={() => {
                  setPage(item.id as Page);
                  setOpen(false);
                }}
                title={item.label}
              >
                <Icon size={18} />
                <span className={collapsed ? "lg:hidden" : ""}>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className={`absolute bottom-4 left-4 right-4 grid gap-2 ${collapsed ? "lg:grid-cols-1" : "grid-cols-[1fr_auto]"}`}>
          <div className={`min-w-0 rounded-lg border border-[#e8e8ed] bg-concrete-50 p-3 ${collapsed ? "lg:hidden" : ""}`}>
            <p className="truncate text-sm font-bold text-concrete-900">{profile.name}</p>
            <p className="mt-0.5 text-xs font-semibold text-slate-500">{profile.title}</p>
          </div>
          <button className={`flex h-full min-h-[58px] items-center justify-center rounded-lg border border-[#e8e8ed] bg-white text-concrete-500 shadow-sm transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 ${collapsed ? "lg:w-full" : "w-14"}`} onClick={onLogout} title="Sair" type="button">
            <LogOut size={20} />
          </button>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-20 bg-slate-900/30 lg:hidden" onClick={() => setOpen(false)} />}
      <main className={`pb-28 transition-all duration-200 lg:pb-0 ${collapsed ? "lg:pl-20" : "lg:pl-72"}`}>
        <header className="sticky top-0 z-10 flex min-h-14 items-center border-b border-[#e8e8ed] bg-white/75 px-3 py-2 backdrop-blur-xl lg:hidden">
          <button className="rounded-md p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Abrir menu">
            <Menu size={22} />
          </button>
        </header>
        <div className="mx-auto max-w-7xl px-3 py-4 sm:p-4 lg:p-8">{children}</div>
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[#e8e8ed] bg-white/90 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 shadow-panel backdrop-blur-xl lg:hidden">
        <div className="scrollbar-none mx-auto flex max-w-md gap-1 overflow-x-auto">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                className={`flex min-h-14 min-w-[4.75rem] flex-col items-center justify-center gap-1 rounded-md px-1 text-[11px] font-semibold transition-colors ${active ? "bg-blue-50 text-trust" : "text-concrete-500"}`}
                onClick={() => setPage(item.id as Page)}
              >
                <Icon size={19} />
                <span className="max-w-full truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
