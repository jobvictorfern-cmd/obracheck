import {
  AlertTriangle,
  Boxes,
  Building2,
  CalendarDays,
  Camera,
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
  | "schedule"
  | "reports"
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
  { id: "schedule", label: "Cronograma", icon: CalendarDays },
  { id: "reports", label: "Avancos", icon: ClipboardList },
  { id: "photos", label: "Fotos", icon: Camera },
  { id: "tasks", label: "Pendencias", icon: AlertTriangle },
  { id: "occurrences", label: "Ocorrencias", icon: Hammer },
  { id: "materials", label: "Materiais", icon: PackageCheck },
  { id: "costs", label: "Custos", icon: DollarSign }
] as const;

const foremanNav = [
  { id: "foreman", label: "Minha rotina", icon: Hammer },
  { id: "new-report", label: "Registrar avanco", icon: ClipboardList },
  { id: "tasks", label: "Pendencias", icon: AlertTriangle },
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
  const nav = role === "owner" ? ownerNav : foremanNav;

  return (
    <div className="min-h-screen bg-concrete-50 text-concrete-900">
      <aside className={`fixed inset-y-0 left-0 z-30 w-72 border-r border-[#e8e8ed] bg-white/85 p-4 shadow-soft backdrop-blur-xl transition-transform lg:translate-x-0 lg:shadow-none ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-8 flex items-center justify-between">
          <button className="flex items-center gap-3 text-left" onClick={() => setPage(role === "owner" ? "dashboard" : "foreman")}>
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-concrete-900 text-white">
              <Boxes size={22} />
            </span>
            <span>
              <span className="block text-lg font-semibold">ObraCheck</span>
              <span className="block text-xs text-slate-500">{role === "owner" ? "Dono/Engenheiro" : "Mestre de Obra"}</span>
            </span>
          </button>
          <button className="rounded-md p-2 lg:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu">
            <X size={20} />
          </button>
        </div>
        <nav className="space-y-1">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-semibold transition-colors ${active ? "bg-blue-50 text-trust" : "text-concrete-500 hover:bg-concrete-50 hover:text-concrete-900"}`}
                onClick={() => {
                  setPage(item.id as Page);
                  setOpen(false);
                }}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </nav>
        <button className="absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold text-concrete-500 hover:bg-concrete-50 hover:text-concrete-900" onClick={onLogout}>
          <LogOut size={18} />
          Sair
        </button>
      </aside>
      {open && <div className="fixed inset-0 z-20 bg-slate-900/30 lg:hidden" onClick={() => setOpen(false)} />}
      <main className="pb-24 lg:pb-0 lg:pl-72">
        <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between gap-3 border-b border-[#e8e8ed] bg-white/75 px-3 py-3 backdrop-blur-xl sm:px-4 lg:px-8">
          <button className="rounded-md p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Abrir menu">
            <Menu size={22} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-trust">Acompanhamento de obra</p>
            <h1 className="truncate text-base font-semibold sm:text-lg">{role === "owner" ? "Painel do dono/engenheiro" : "Rotina do mestre de obra"}</h1>
          </div>
          <button className="shrink-0 rounded-md border border-[#d2d2d7] bg-white/80 px-3 py-2 text-sm font-semibold text-concrete-700 shadow-sm transition hover:border-trust hover:text-trust" onClick={onSwitchRole}>
            <span className="hidden sm:inline">Alternar perfil</span>
            <span className="sm:hidden">Perfil</span>
          </button>
        </header>
        <div className="mx-auto max-w-7xl p-3 sm:p-4 lg:p-8">{children}</div>
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[#e8e8ed] bg-white/90 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 shadow-panel backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {nav.slice(0, 4).map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-md px-1 text-[11px] font-semibold transition-colors ${active ? "bg-blue-50 text-trust" : "text-concrete-500"}`}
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
