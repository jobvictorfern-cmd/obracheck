import { ProgressPhoto, ProgressReport, Project, Stage } from "../types";
import { formatDate } from "../utils/formatters";
import { Badge } from "./ui";

const photoColors = ["from-[#0071e3] to-[#1d1d1f]", "from-[#ff9f0a] to-[#424245]", "from-[#34c759] to-[#0071e3]", "from-[#6e6e73] to-[#1d1d1f]"];

export function PhotoTile({
  photo,
  project,
  stage,
  report,
  compact = false
}: {
  photo: ProgressPhoto;
  project?: Project;
  stage?: Stage;
  report?: ProgressReport;
  compact?: boolean;
}) {
  const color = photoColors[photo.id.charCodeAt(photo.id.length - 1) % photoColors.length];

  return (
    <article className="overflow-hidden rounded-lg border border-[#e8e8ed] bg-white shadow-soft">
      <div className={`relative flex ${compact ? "h-28" : "h-40"} items-end overflow-hidden bg-gradient-to-br ${color} p-3`}>
        {photo.dataUrl && <img className="absolute inset-0 h-full w-full object-cover" src={photo.dataUrl} alt={photo.label} />}
        {photo.dataUrl && <div className="absolute inset-0 bg-black/10" />}
        <div className="relative rounded-md bg-white/90 px-2 py-1 text-xs font-semibold text-concrete-900 shadow-sm backdrop-blur">{photo.label}</div>
      </div>
      <div className="space-y-2 p-3 text-sm">
        <div className="flex flex-wrap gap-2">
          <Badge tone="blue">{photo.type}</Badge>
          <Badge>{formatDate(photo.date)}</Badge>
        </div>
        <p className="font-semibold text-concrete-900">{project?.name}</p>
        <p className="text-slate-600">{stage?.name} · {photo.responsible}</p>
        {report && <p className="text-xs text-slate-500">Registro vinculado: {report.percent}% - {report.description}</p>}
      </div>
    </article>
  );
}
