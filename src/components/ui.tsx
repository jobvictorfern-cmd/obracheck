import { LucideIcon } from "lucide-react";
import { ReactNode } from "react";

type Tone = "green" | "amber" | "red" | "blue" | "gray";

const toneClasses: Record<Tone, string> = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  amber: "bg-amber-50 text-amber-700 ring-amber-100",
  red: "bg-red-50 text-red-700 ring-red-100",
  blue: "bg-blue-50 text-blue-700 ring-blue-100",
  gray: "bg-[#f5f5f7] text-concrete-700 ring-[#e8e8ed]"
};

const labelMap: Record<string, string> = {
  aberta: "aberta",
  alta: "alta",
  atrasada: "atrasada",
  avanco: "avanço",
  "em acompanhamento": "em acompanhamento",
  "em andamento": "em andamento",
  entrada: "entrada",
  "erro de execucao": "erro de execução",
  "atraso de fornecedor": "atraso de fornecedor",
  aporte: "aporte",
  chuva: "chuva",
  concluida: "concluída",
  equipamento: "equipamento",
  "falta de material": "falta de material",
  "mao de obra": "mão de obra",
  material: "material",
  "material recebido": "material recebido",
  media: "média",
  "nao iniciada": "não iniciada",
  ocorrencia: "ocorrência",
  paga: "paga",
  pago: "pago",
  pendente: "pendente",
  pdf: "PDF",
  planejada: "planejada",
  problema: "problema",
  "problema tecnico": "problema técnico",
  recebido: "recebido",
  "recebimento cliente": "recebimento do cliente",
  resolvida: "resolvida",
  retrabalho: "retrabalho",
  saida: "saída",
  "servico terceirizado": "serviço terceirizado",
  transporte: "transporte"
};

export const displayLabel = (children: ReactNode) => typeof children === "string" ? labelMap[children] ?? children : children;

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-lg border border-[#e8e8ed] bg-white/95 shadow-soft backdrop-blur ${className}`}>{children}</section>;
}

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: Tone }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${toneClasses[tone]}`}>{displayLabel(children)}</span>;
}

export function ProgressBar({ value, compare }: { value: number; compare?: number }) {
  return (
    <div className="space-y-1">
      <div className="h-2.5 overflow-hidden rounded-full bg-[#e8e8ed]">
        {compare !== undefined && <div className="h-full rounded-full bg-[#d2d2d7]" style={{ width: `${Math.min(compare, 100)}%` }} />}
        <div className="-mt-2.5 h-full rounded-full bg-trust" style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
      {compare !== undefined && (
        <div className="flex justify-between text-[11px] text-slate-500">
          <span>Realizado {value}%</span>
          <span>Planejado {compare}%</span>
        </div>
      )}
    </div>
  );
}

export function StatCard({
  icon: Icon,
  label,
  value,
  helper,
  className = "",
  contentClassName = "",
  valueClassName = "text-2xl font-bold text-concrete-900",
  helperClassName = ""
}: {
  icon: LucideIcon;
  label: ReactNode;
  value: string;
  helper?: string;
  className?: string;
  contentClassName?: string;
  valueClassName?: string;
  helperClassName?: string;
}) {
  return (
    <Card className={`p-4 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <div className={`mt-2 ${contentClassName}`}>
            <p className={valueClassName}>{value}</p>
            {helper && <p className={helperClassName || "text-xs text-slate-500"}>{helper}</p>}
          </div>
        </div>
        <div className="rounded-lg bg-blue-50 p-2 text-trust">
          <Icon size={20} />
        </div>
      </div>
    </Card>
  );
}

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
      <h2 className="text-base font-bold text-concrete-900">{title}</h2>
      {action}
    </div>
  );
}
