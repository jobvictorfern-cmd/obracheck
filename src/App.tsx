import { Camera as CapacitorCamera, CameraResultType, CameraSource } from "@capacitor/camera";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  DollarSign,
  Download,
  FileText,
  FileSpreadsheet,
  HardHat,
  PackageCheck,
  Pencil,
  Plus,
  Save,
  Share2,
  Trash2,
  Upload,
  X
} from "lucide-react";
import { ChangeEvent, createContext, FormEvent, ReactNode, useContext, useMemo, useRef, useState } from "react";
import { AppShell, Page } from "./components/AppShell";
import { getPhotoColor, PhotoTile } from "./components/PhotoTile";
import { Badge, Card, ProgressBar, SectionHeader, StatCard } from "./components/ui";
import {
  materialsReceived as seedMaterials,
  occurrences as seedOccurrences,
  pendingTasks,
  photos as seedPhotos,
  progressReports as seedReports,
  projects as seedProjects,
  purchases,
  stages,
  users
} from "./data/mockData";
import { FinancialEntry, FinancialEntryStatus, FinancialEntryType, MaterialReceived, Occurrence, OccurrenceType, PendingTask, PhotoType, Priority, ProgressPhoto, ProgressReport, Project, ProjectStatus, Stage, TaskStatus, UserRole } from "./types";
import { formatCurrency, formatDate } from "./utils/formatters";

const today = "2026-06-18";

const ProjectsContext = createContext<Project[]>(seedProjects);
const useProjects = () => useContext(ProjectsContext);
const OccurrencesContext = createContext<Occurrence[]>(seedOccurrences);
const useOccurrences = () => useContext(OccurrencesContext);
const MaterialsContext = createContext<MaterialReceived[]>(seedMaterials);
const useMaterials = () => useContext(MaterialsContext);
const seedFinancialEntries: FinancialEntry[] = [
  { id: "f-income-1", projectId: "p1", type: "entrada", description: "Parcela recebida do cliente", category: "recebimento cliente", counterparty: "Joao Ribeiro", amount: 60000, date: "2026-06-10", status: "pago" },
  ...purchases.map((purchase) => ({ id: `f-${purchase.id}`, projectId: purchase.projectId, type: "saida" as const, description: purchase.name, category: purchase.category, counterparty: purchase.supplier, amount: purchase.value, date: purchase.date, status: "pago" as const }))
];

const statusTone = (status: string) => {
  if (status.includes("atras")) return "red";
  if (status.includes("conclu") || status.includes("resolvida")) return "green";
  if (status.includes("andamento") || status.includes("acompanhamento")) return "amber";
  return "gray";
};

const priorityTone = (priority: string) => (priority === "alta" ? "red" : priority === "media" ? "amber" : "green");

export default function App() {
  const [role, setRole] = useState<UserRole | null>(null);
  const [page, setPage] = useState<Page>("dashboard");
  const [projects, setProjects] = useState<Project[]>(seedProjects);
  const [selectedProjectId, setSelectedProjectId] = useState(seedProjects[0].id);
  const [reports, setReports] = useState<ProgressReport[]>(seedReports);
  const [photos, setPhotos] = useState<ProgressPhoto[]>(seedPhotos);
  const [tasks, setTasks] = useState<PendingTask[]>(pendingTasks);
  const [occurrences, setOccurrences] = useState<Occurrence[]>(seedOccurrences);
  const [materials, setMaterials] = useState<MaterialReceived[]>(seedMaterials);
  const [financialEntries, setFinancialEntries] = useState<FinancialEntry[]>(seedFinancialEntries);
  const [taskToResolveId, setTaskToResolveId] = useState<string | null>(null);
  const [taskToDeleteId, setTaskToDeleteId] = useState<string | null>(null);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);

  const selectedProject = projects.find((project) => project.id === selectedProjectId) ?? projects[0];
  const taskToResolve = tasks.find((task) => task.id === taskToResolveId);
  const taskToDelete = tasks.find((task) => task.id === taskToDeleteId);
  const selectedPhoto = photos.find((photo) => photo.id === selectedPhotoId);

  const helpers = useMemo(
    () => ({
      project: (id: string) => projects.find((project) => project.id === id),
      stage: (id: string) => stages.find((stage) => stage.id === id),
      report: (id: string) => reports.find((report) => report.id === id)
    }),
    [projects, reports]
  );

  const enter = (nextRole: UserRole) => {
    setRole(nextRole);
    setPage(nextRole === "owner" ? "dashboard" : "foreman");
  };

  if (!role) {
    return <Login onEnter={enter} />;
  }

  const switchRole = () => {
    const nextRole = role === "owner" ? "foreman" : "owner";
    setRole(nextRole);
    setPage(nextRole === "owner" ? "dashboard" : "foreman");
  };

  const resolveTask = (taskId: string) => {
    setTaskToResolveId(taskId);
  };

  const deleteTask = (taskId: string) => {
    setTaskToDeleteId(taskId);
  };

  const confirmResolveTask = () => {
    if (!taskToResolveId) {
      return;
    }

    setTasks((currentTasks) => currentTasks.map((item) => (item.id === taskToResolveId ? { ...item, status: "resolvida" } : item)));
    setTaskToResolveId(null);
  };

  const confirmDeleteTask = () => {
    if (!taskToDeleteId) {
      return;
    }

    setTasks((currentTasks) => currentTasks.filter((item) => item.id !== taskToDeleteId));
    setOccurrences((items) => items.map((item) => item.pendingTaskId === taskToDeleteId ? { ...item, pendingTaskId: undefined } : item));
    setTaskToDeleteId(null);
  };

  const saveTask = (task: PendingTask) => setTasks((items) => items.some((item) => item.id === task.id) ? items.map((item) => item.id === task.id ? task : item) : [task, ...items]);
  const saveOccurrence = (occurrence: Occurrence) => setOccurrences((items) => items.some((item) => item.id === occurrence.id) ? items.map((item) => item.id === occurrence.id ? occurrence : item) : [occurrence, ...items]);
  const deleteOccurrence = (id: string) => {
    setOccurrences((items) => items.filter((item) => item.id !== id));
    setTasks((items) => items.map((item) => item.occurrenceId === id ? { ...item, occurrenceId: undefined } : item));
  };
  const linkTaskToOccurrence = (occurrenceId: string, task: PendingTask) => {
    saveTask({ ...task, occurrenceId });
    setOccurrences((items) => items.map((item) => item.id === occurrenceId ? { ...item, pendingTaskId: task.id } : item));
  };
  const saveMaterial = (material: MaterialReceived) => setMaterials((items) => items.some((item) => item.id === material.id) ? items.map((item) => item.id === material.id ? material : item) : [material, ...items]);
  const deleteMaterial = (id: string) => setMaterials((items) => items.filter((item) => item.id !== id));
  const saveFinancialEntry = (entry: FinancialEntry) => {
    const previousEntry = financialEntries.find((item) => item.id === entry.id);
    const previousExpense = previousEntry?.type === "saida" && previousEntry.status === "pago" ? previousEntry.amount : 0;
    const nextExpense = entry.type === "saida" && entry.status === "pago" ? entry.amount : 0;
    setProjects((items) => items.map((project) => {
      const removed = previousEntry?.projectId === project.id ? previousExpense : 0;
      const added = entry.projectId === project.id ? nextExpense : 0;
      return removed || added ? { ...project, currentSpend: Math.max(0, project.currentSpend - removed + added) } : project;
    }));
    setFinancialEntries((items) => items.some((item) => item.id === entry.id) ? items.map((item) => item.id === entry.id ? entry : item) : [entry, ...items]);
  };
  const deleteFinancialEntry = (id: string) => {
    const entry = financialEntries.find((item) => item.id === id);
    if (entry?.type === "saida" && entry.status === "pago") setProjects((items) => items.map((project) => project.id === entry.projectId ? { ...project, currentSpend: Math.max(0, project.currentSpend - entry.amount) } : project));
    setFinancialEntries((items) => items.filter((item) => item.id !== id));
  };

  const saveProject = (project: Project) => {
    setProjects((currentProjects) => {
      const exists = currentProjects.some((item) => item.id === project.id);
      return exists ? currentProjects.map((item) => (item.id === project.id ? project : item)) : [project, ...currentProjects];
    });
  };

  const deleteProject = (projectId: string) => {
    const remainingProjects = projects.filter((project) => project.id !== projectId);
    setProjects(remainingProjects);
    setReports((currentReports) => currentReports.filter((report) => report.projectId !== projectId));
    setPhotos((currentPhotos) => currentPhotos.filter((photo) => photo.projectId !== projectId));
    setTasks((currentTasks) => currentTasks.filter((task) => task.projectId !== projectId));
    setOccurrences((items) => items.filter((item) => item.projectId !== projectId));
    setMaterials((items) => items.filter((item) => item.projectId !== projectId));
    setFinancialEntries((items) => items.filter((item) => item.projectId !== projectId));
    if (selectedProjectId === projectId) setSelectedProjectId(remainingProjects[0]?.id ?? "");
  };

  return (
    <ProjectsContext.Provider value={projects}>
    <OccurrencesContext.Provider value={occurrences}>
    <MaterialsContext.Provider value={materials}>
    <>
      <AppShell role={role} page={page} setPage={setPage} onLogout={() => setRole(null)} onSwitchRole={switchRole}>
        {page === "dashboard" && <Dashboard reports={reports} photos={photos} tasks={tasks} helpers={helpers} onDeleteTask={deleteTask} onOpenPhoto={(photo) => setSelectedPhotoId(photo.id)} onResolveTask={resolveTask} onOpenProject={(id) => { setSelectedProjectId(id); setPage("project-detail"); }} />}
        {page === "projects" && <ProjectsList onDelete={deleteProject} onSave={saveProject} onOpen={(id) => { setSelectedProjectId(id); setPage("project-detail"); }} />}
        {page === "project-detail" && selectedProject && <ProjectDetail project={selectedProject} reports={reports} photos={photos} tasks={tasks} helpers={helpers} onDeleteTask={deleteTask} onOpenPhoto={(photo) => setSelectedPhotoId(photo.id)} onResolveTask={resolveTask} />}
        {page === "photos" && <Photos photos={photos} reports={reports} helpers={helpers} onOpenPhoto={(photo) => setSelectedPhotoId(photo.id)} />}
        {page === "tasks" && <Tasks tasks={tasks} onDeleteTask={deleteTask} onResolveTask={resolveTask} onSaveTask={saveTask} />}
        {page === "occurrences" && <Occurrences tasks={tasks} photos={photos} helpers={helpers} onDelete={deleteOccurrence} onLinkTask={linkTaskToOccurrence} onSave={saveOccurrence} onOpenPhoto={(photo) => setSelectedPhotoId(photo.id)} />}
        {page === "materials" && <Materials onDelete={deleteMaterial} onSave={saveMaterial} />}
        {page === "costs" && <Costs entries={financialEntries} onDelete={deleteFinancialEntry} onSave={saveFinancialEntry} />}
        {page === "foreman" && <ForemanHome setPage={setPage} setProject={setSelectedProjectId} />}
        {page === "new-report" && <NewReport reports={reports} setReports={setReports} photos={photos} setPhotos={setPhotos} />}
      </AppShell>
      {taskToResolve && (
        <ConfirmTaskModal
          action="resolve"
          task={taskToResolve}
          onCancel={() => setTaskToResolveId(null)}
          onConfirm={confirmResolveTask}
        />
      )}
      {taskToDelete && (
        <ConfirmTaskModal
          action="delete"
          task={taskToDelete}
          onCancel={() => setTaskToDeleteId(null)}
          onConfirm={confirmDeleteTask}
        />
      )}
      {selectedPhoto && (
        <PhotoPreviewModal
          helpers={helpers}
          onClose={() => setSelectedPhotoId(null)}
          photo={selectedPhoto}
        />
      )}
    </>
    </MaterialsContext.Provider>
    </OccurrencesContext.Provider>
    </ProjectsContext.Provider>
  );
}

function Login({ onEnter }: { onEnter: (role: UserRole) => void }) {
  return (
    <main className="grid min-h-screen bg-concrete-50 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="flex flex-col justify-center px-5 py-8 sm:px-6 sm:py-12 lg:px-16">
        <div className="max-w-xl">
          <div className="mb-6 flex items-center gap-3 sm:mb-8">
            <img className="h-11 w-11 rounded-lg shadow-soft sm:h-12 sm:w-12" src="/icons/icon.svg" alt="ObraCheck" />
            <span className="text-2xl font-semibold text-concrete-900 sm:text-3xl">ObraCheck</span>
          </div>
          <h1 className="text-3xl font-semibold leading-tight text-concrete-900 sm:text-5xl">Acompanhe obras, fotos, pendencias e custos em um so lugar.</h1>
          <p className="mt-4 max-w-lg text-base leading-7 text-concrete-500 sm:mt-5 sm:text-lg sm:leading-8">Planeje a obra no computador e registre a execucao pelo celular, com tudo vinculado a etapas, datas e responsaveis.</p>
          <div className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-3">
            {["Planejado x realizado", "Fotos vinculadas", "Custos claros"].map((item) => (
              <div key={item} className="rounded-lg border border-[#e8e8ed] bg-white/80 p-4 text-sm font-semibold text-concrete-700 shadow-soft backdrop-blur">{item}</div>
            ))}
          </div>
        </div>
      </section>
      <section className="flex items-center justify-center bg-white px-5 py-8 sm:px-6 sm:py-10">
        <Card className="w-full max-w-md p-5 shadow-panel sm:p-6">
          <h2 className="text-2xl font-semibold">Entrar</h2>
          <p className="mt-1 text-sm text-concrete-500">Use qualquer dado para acessar o prototipo.</p>
          <label className="mt-6 block text-sm font-semibold text-slate-700">E-mail</label>
          <input className="mt-2 w-full rounded-md border border-[#d2d2d7] px-3 py-3 outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100" placeholder="voce@empresa.com" />
          <label className="mt-4 block text-sm font-semibold text-slate-700">Senha</label>
          <input className="mt-2 w-full rounded-md border border-[#d2d2d7] px-3 py-3 outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100" placeholder="********" type="password" />
          <div className="mt-6 space-y-3">
            <button className="w-full rounded-md bg-trust px-4 py-3 font-semibold text-white shadow-soft transition hover:bg-[#0077ed]" onClick={() => onEnter("owner")}>Entrar como Dono/Engenheiro</button>
            <button className="w-full rounded-md border border-[#d2d2d7] bg-white px-4 py-3 font-semibold text-concrete-900 shadow-sm transition hover:border-trust hover:text-trust" onClick={() => onEnter("foreman")}>Entrar como Mestre de Obra</button>
          </div>
        </Card>
      </section>
    </main>
  );
}

function ConfirmTaskModal({ action, task, onCancel, onConfirm }: { action: "resolve" | "delete"; task: PendingTask; onCancel: () => void; onConfirm: () => void }) {
  const projects = useProjects();
  const isDelete = action === "delete";
  const Icon = isDelete ? Trash2 : CheckCircle2;
  const title = isDelete ? "Excluir pendencia?" : "Concluir pendencia?";
  const description = isDelete ? "Confirme para remover esta pendencia da lista." : "Confirme para marcar esta pendencia como resolvida.";
  const iconClassName = isDelete ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700";
  const confirmClassName = isDelete ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700";
  const confirmLabel = isDelete ? "Excluir" : "Confirmar";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="confirm-task-title">
      <div className="w-full max-w-md rounded-lg border border-[#e8e8ed] bg-white p-5 shadow-panel">
        <div className="flex items-start gap-3">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconClassName}`}>
            <Icon size={20} />
          </div>
          <div className="min-w-0">
            <h2 id="confirm-task-title" className="text-lg font-bold text-concrete-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{description}</p>
          </div>
        </div>
        <div className="mt-4 rounded-lg border border-[#e8e8ed] bg-concrete-50 p-3">
          <p className="font-semibold text-concrete-900">{task.title}</p>
          <p className="mt-1 text-xs text-slate-500">{projects.find((project) => project.id === task.projectId)?.name} · prazo {formatDate(task.deadline)}</p>
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <button className="rounded-md border border-[#d2d2d7] bg-white px-4 py-3 text-sm font-semibold text-concrete-900 shadow-sm transition hover:border-trust hover:text-trust" type="button" onClick={onCancel}>
            Cancelar
          </button>
          <button className={`flex items-center justify-center gap-2 rounded-md px-4 py-3 text-sm font-semibold text-white shadow-sm transition ${confirmClassName}`} type="button" onClick={onConfirm}>
            <Icon size={18} />
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function PhotoPreviewModal({ photo, helpers, onClose }: { photo: ProgressPhoto; helpers: Helpers; onClose: () => void }) {
  const [actionMessage, setActionMessage] = useState("");
  const report = helpers.report(photo.reportId);
  const project = helpers.project(photo.projectId);
  const stage = helpers.stage(photo.stageId);
  const color = getPhotoColor(photo);
  const hasOriginalFile = Boolean(photo.dataUrl);

  const getPhotoFile = async () => {
    if (!photo.dataUrl) {
      throw new Error("Esta foto demonstrativa nao possui um arquivo original.");
    }

    const response = await fetch(photo.dataUrl);
    const blob = await response.blob();
    const extension = blob.type.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
    const safeLabel = photo.label.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
    return new File([blob], `${safeLabel || "foto-obra"}.${extension}`, { type: blob.type || "image/jpeg" });
  };

  const savePhoto = async () => {
    try {
      const file = await getPhotoFile();

      if (Capacitor.isNativePlatform() && photo.dataUrl) {
        await Filesystem.writeFile({
          path: `ObraCheck/${file.name}`,
          data: photo.dataUrl.split(",")[1],
          directory: Directory.Documents,
          recursive: true
        });
        setActionMessage("Foto salva em Documentos/ObraCheck.");
        return;
      }

      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setActionMessage("Foto salva no dispositivo.");
    } catch (error) {
      setActionMessage(error instanceof Error ? error.message : "Nao foi possivel salvar a foto.");
    }
  };

  const sharePhoto = async () => {
    try {
      const file = await getPhotoFile();

      if (Capacitor.isNativePlatform() && photo.dataUrl) {
        const cachedFile = await Filesystem.writeFile({
          path: file.name,
          data: photo.dataUrl.split(",")[1],
          directory: Directory.Cache
        });
        await Share.share({
          title: photo.label,
          text: `${project?.name || "Obra"} - ${photo.label}`,
          files: [cachedFile.uri],
          dialogTitle: "Compartilhar foto"
        });
        setActionMessage("Foto compartilhada.");
        return;
      }

      const shareData = { files: [file], title: photo.label, text: `${project?.name || "Obra"} - ${photo.label}` };

      if (!navigator.share || (navigator.canShare && !navigator.canShare(shareData))) {
        setActionMessage("O compartilhamento nao esta disponivel neste dispositivo. Use Salvar.");
        return;
      }

      await navigator.share(shareData);
      setActionMessage("Foto compartilhada.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setActionMessage(error instanceof Error ? error.message : "Nao foi possivel compartilhar a foto.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="photo-preview-title">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-lg border border-[#e8e8ed] bg-white shadow-panel">
        <div className="flex items-center justify-between gap-3 border-b border-[#e8e8ed] px-4 py-3">
          <div className="min-w-0">
            <h2 id="photo-preview-title" className="truncate text-base font-bold text-concrete-900">{photo.label}</h2>
            <p className="text-sm text-slate-500">{project?.name} · {stage?.name}</p>
          </div>
          <button className="rounded-md p-2 text-slate-500 transition hover:bg-concrete-50 hover:text-concrete-900 focus:outline-none focus:ring-4 focus:ring-blue-100" type="button" onClick={onClose} aria-label="Fechar visualizacao">
            <X size={20} />
          </button>
        </div>
        <div className={`relative flex h-[56vh] min-h-72 items-end justify-start overflow-hidden bg-gradient-to-br ${color} p-4`}>
          {photo.dataUrl && <img className="absolute inset-0 h-full w-full object-contain bg-slate-950" src={photo.dataUrl} alt={photo.label} />}
          {!photo.dataUrl && <div className="relative rounded-md bg-white/90 px-3 py-2 text-sm font-semibold text-concrete-900 shadow-sm backdrop-blur">{photo.label}</div>}
        </div>
        <div className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap gap-2">
              <Badge tone="blue">{photo.type}</Badge>
              <Badge>{formatDate(photo.date)}</Badge>
              <Badge>{photo.responsible}</Badge>
            </div>
            {report && <p className="text-sm text-slate-600">Registro vinculado: {report.percent}% - {report.description}</p>}
            <p className="text-xs text-slate-500" aria-live="polite">
              {actionMessage || (!hasOriginalFile ? "Arquivo original indisponivel nesta foto demonstrativa." : "")}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#d2d2d7] bg-white px-3 py-2 text-sm font-semibold text-concrete-900 shadow-sm transition hover:border-trust hover:text-trust disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[#d2d2d7] disabled:hover:text-concrete-900" type="button" onClick={savePhoto} disabled={!hasOriginalFile} title="Salvar foto no dispositivo">
              <Download size={18} />
              Salvar
            </button>
            <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-trust px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-45" type="button" onClick={sharePhoto} disabled={!hasOriginalFile} title="Compartilhar foto">
              <Share2 size={18} />
              Compartilhar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Dashboard({
  reports,
  photos,
  tasks,
  helpers,
  onOpenProject,
  onOpenPhoto,
  onDeleteTask,
  onResolveTask
}: ScreenProps & { tasks: PendingTask[]; onOpenProject: (id: string) => void; onOpenPhoto: (photo: ProgressPhoto) => void; onDeleteTask: (id: string) => void; onResolveTask: (id: string) => void }) {
  const projects = useProjects();
  const occurrences = useOccurrences();
  const [reportProjectFilter, setReportProjectFilter] = useState("all");
  const activeProjects = projects.filter((project) => project.status === "em andamento").length;
  const lateProjects = projects.filter((project) => project.status === "atrasada").length;
  const openTasks = tasks.filter((task) => task.status !== "resolvida").length;
  const openOccurrences = occurrences.filter((occurrence) => occurrence.status !== "resolvida" && projects.some((project) => project.id === occurrence.projectId)).length;
  const activeCostProjects = projects.filter((project) => project.status !== "concluida");
  const planned = activeCostProjects.reduce((sum, project) => sum + project.plannedBudget, 0);
  const spent = activeCostProjects.reduce((sum, project) => sum + project.currentSpend, 0);
  const consumedBudget = planned > 0 ? Math.round((spent / planned) * 100) : 0;
  const filteredReports = reports.filter((report) => reportProjectFilter === "all" || report.projectId === reportProjectFilter).slice(0, 3);

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-6">
        <StatCard className="xl:col-span-2" icon={Building2} label="Obras em andamento" value={String(activeProjects)} />
        <StatCard className="xl:col-span-2" icon={AlertTriangle} label="Obras atrasadas" value={String(lateProjects)} />
        <StatCard className="xl:col-span-2" icon={ClipboardList} label="Pendencias abertas" value={String(openTasks)} />
        <StatCard className="xl:col-span-3" icon={HardHat} label="Ocorrencias abertas" value={String(openOccurrences)} />
        <StatCard
          className="xl:col-span-3"
          contentClassName="flex flex-wrap items-baseline gap-x-3 gap-y-1"
          helperClassName="text-lg font-semibold text-slate-700"
          icon={DollarSign}
          label="Custo previsto x realizado - obras ativas"
          value={`${consumedBudget}%`}
          valueClassName="text-2xl font-bold text-concrete-900"
          helper={`${formatCurrency(spent)} de ${formatCurrency(planned)}`}
        />
      </div>
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-trust">
              <Building2 size={20} />
            </div>
            <h2 className="text-base font-bold text-slate-500">Obras recentes</h2>
          </div>
          <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            {projects.slice(0, 4).map((project) => <ProjectRow key={project.id} project={project} onOpen={onOpenProject} />)}
          </div>
        </Card>
        <Card className="p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-trust">
              <AlertTriangle size={20} />
            </div>
            <h2 className="text-base font-bold text-slate-500">Pendencias urgentes</h2>
          </div>
          <TasksList items={tasks.filter((task) => task.status !== "resolvida" && (task.priority === "alta" || task.status === "aberta")).slice(0, 4)} onDelete={onDeleteTask} onResolve={onResolveTask} />
        </Card>
      </div>
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base font-bold text-concrete-900">Ultimos registros</h2>
            <select className="rounded-md border border-[#d2d2d7] bg-white px-3 py-2 text-sm font-semibold text-concrete-700 shadow-sm outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100" value={reportProjectFilter} onChange={(event) => setReportProjectFilter(event.target.value)}>
              <option value="all">Todas as obras</option>
              {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
          </div>
          <Timeline reports={filteredReports} helpers={helpers} />
        </Card>
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Ultimas fotos" />
          <div className="space-y-3">
            {photos.slice(0, 2).map((photo) => <PhotoTile key={photo.id} photo={photo} project={helpers.project(photo.projectId)} stage={helpers.stage(photo.stageId)} report={helpers.report(photo.reportId)} compact onOpen={onOpenPhoto} />)}
          </div>
        </Card>
      </div>
    </div>
  );
}

function ProjectsList({ onDelete, onOpen, onSave }: { onDelete: (id: string) => void; onOpen: (id: string) => void; onSave: (project: Project) => void }) {
  const projects = useProjects();
  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);

  const openCreateForm = () => {
    setEditingProject(null);
    setFormOpen(true);
  };

  const openEditForm = (project: Project) => {
    setEditingProject(project);
    setFormOpen(true);
  };

  return (
    <>
      <div className="space-y-4">
        <SectionHeader title="Lista de obras" action={(
          <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-trust px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0077ed]" type="button" onClick={openCreateForm}>
            <Plus size={18} />
            Nova obra
          </button>
        )} />
        <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
          {projects.map((project) => (
            <Card key={project.id} className="p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold sm:text-xl">{project.name}</h2>
                  <p className="mt-1 text-sm text-slate-600">{project.client}</p>
                  <p className="text-sm text-slate-500">{project.address}</p>
                </div>
                <Badge tone={statusTone(project.status)}>{project.status}</Badge>
              </div>
              <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                <Info label="Inicio" value={formatDate(project.startDate)} />
                <Info label="Entrega prevista" value={formatDate(project.deliveryForecast)} />
                <Info label="Orcamento" value={formatCurrency(project.plannedBudget)} />
                <Info label="Gasto atual" value={formatCurrency(project.currentSpend)} />
              </div>
              <div className="mt-5">
                <ProgressBar value={project.progress} compare={project.plannedProgress} />
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <button className="min-h-10 rounded-md bg-trust px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0077ed]" type="button" onClick={() => onOpen(project.id)}>Ver detalhes</button>
                <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#d2d2d7] bg-white px-3 py-2 text-sm font-semibold text-concrete-900 shadow-sm transition hover:border-trust hover:text-trust" type="button" onClick={() => openEditForm(project)}>
                  <Pencil size={17} />
                  Editar
                </button>
                <button className="ml-auto inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#d2d2d7] bg-white text-slate-500 shadow-sm transition hover:border-red-300 hover:bg-red-50 hover:text-red-700" type="button" onClick={() => setProjectToDelete(project)} aria-label={`Excluir ${project.name}`} title="Excluir obra">
                  <Trash2 size={18} />
                </button>
              </div>
            </Card>
          ))}
          {projects.length === 0 && <Card className="p-6 text-center text-sm text-slate-500 lg:col-span-2">Nenhuma obra cadastrada.</Card>}
        </div>
      </div>
      {formOpen && <ProjectFormModal project={editingProject} onCancel={() => setFormOpen(false)} onSave={(project) => { onSave(project); setFormOpen(false); }} />}
      {projectToDelete && <ConfirmProjectDeleteModal project={projectToDelete} onCancel={() => setProjectToDelete(null)} onConfirm={() => { onDelete(projectToDelete.id); setProjectToDelete(null); }} />}
    </>
  );
}

function ProjectFormModal({ project, onCancel, onSave }: { project: Project | null; onCancel: () => void; onSave: (project: Project) => void }) {
  const [form, setForm] = useState<Project>(project ?? {
    id: `p-${Date.now()}`,
    name: "",
    client: "",
    address: "",
    status: "planejada",
    startDate: today,
    deliveryForecast: today,
    plannedBudget: 0,
    currentSpend: 0,
    progress: 0,
    plannedProgress: 0,
    foremanId: users.find((user) => user.role === "foreman")?.id ?? ""
  });
  const inputClassName = "w-full rounded-md border border-[#d2d2d7] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="project-form-title">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#e8e8ed] bg-white shadow-panel">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#e8e8ed] bg-white px-4 py-3 sm:px-5">
          <h2 id="project-form-title" className="text-lg font-bold text-concrete-900">{project ? "Editar obra" : "Nova obra"}</h2>
          <button className="rounded-md p-2 text-slate-500 transition hover:bg-concrete-50 hover:text-concrete-900" type="button" onClick={onCancel} aria-label="Fechar formulario"><X size={20} /></button>
        </div>
        <form className="space-y-5 p-4 sm:p-5" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome da obra"><input className={inputClassName} required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field label="Cliente"><input className={inputClassName} required value={form.client} onChange={(event) => setForm({ ...form, client: event.target.value })} /></Field>
            <div className="sm:col-span-2"><Field label="Endereco"><input className={inputClassName} required value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></Field></div>
            <Field label="Status"><select className={inputClassName} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as ProjectStatus })}>{["planejada", "em andamento", "atrasada", "concluida"].map((status) => <option key={status} value={status}>{status}</option>)}</select></Field>
            <Field label="Responsavel"><select className={inputClassName} value={form.foremanId} onChange={(event) => setForm({ ...form, foremanId: event.target.value })}>{users.filter((user) => user.role === "foreman").map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</select></Field>
            <Field label="Data de inicio"><input className={inputClassName} required type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} /></Field>
            <Field label="Previsao de entrega"><input className={inputClassName} required type="date" value={form.deliveryForecast} onChange={(event) => setForm({ ...form, deliveryForecast: event.target.value })} /></Field>
            <Field label="Orcamento previsto"><input className={inputClassName} min="0" required type="number" value={form.plannedBudget} onChange={(event) => setForm({ ...form, plannedBudget: Number(event.target.value) })} /></Field>
            <Field label="Gasto atual"><input className={inputClassName} min="0" required type="number" value={form.currentSpend} onChange={(event) => setForm({ ...form, currentSpend: Number(event.target.value) })} /></Field>
            <Field label="Avanco realizado (%)"><input className={inputClassName} min="0" max="100" required type="number" value={form.progress} onChange={(event) => setForm({ ...form, progress: Number(event.target.value) })} /></Field>
            <Field label="Avanco planejado (%)"><input className={inputClassName} min="0" max="100" required type="number" value={form.plannedProgress} onChange={(event) => setForm({ ...form, plannedProgress: Number(event.target.value) })} /></Field>
          </div>
          <div className="flex flex-col-reverse gap-2 border-t border-[#e8e8ed] pt-4 sm:flex-row sm:justify-end">
            <button className="min-h-11 rounded-md border border-[#d2d2d7] bg-white px-4 py-2 text-sm font-semibold text-concrete-900" type="button" onClick={onCancel}>Cancelar</button>
            <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-trust px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0077ed]" type="submit"><Save size={18} />{project ? "Salvar alteracoes" : "Criar obra"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ConfirmProjectDeleteModal({ project, onCancel, onConfirm }: { project: Project; onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="delete-project-title">
      <div className="w-full max-w-md rounded-lg border border-[#e8e8ed] bg-white p-5 shadow-panel">
        <div className="flex items-start gap-3"><div className="rounded-lg bg-red-50 p-2 text-red-700"><Trash2 size={20} /></div><div><h2 id="delete-project-title" className="text-lg font-bold">Excluir obra?</h2><p className="mt-1 text-sm text-slate-600">A obra <strong>{project.name}</strong> e seus registros vinculados serao removidos desta sessao.</p></div></div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2"><button className="rounded-md border border-[#d2d2d7] bg-white px-4 py-3 text-sm font-semibold" type="button" onClick={onCancel}>Cancelar</button><button className="inline-flex items-center justify-center gap-2 rounded-md bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700" type="button" onClick={onConfirm}><Trash2 size={18} />Excluir obra</button></div>
      </div>
    </div>
  );
}

function FormModal({ title, submitLabel, children, onCancel, onSubmit }: { title: string; submitLabel: string; children: ReactNode; onCancel: () => void; onSubmit: (event: FormEvent) => void }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true">
    <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#e8e8ed] bg-white shadow-panel">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e8e8ed] bg-white px-4 py-3 sm:px-5"><h2 className="text-lg font-bold">{title}</h2><button className="rounded-md p-2 text-slate-500 hover:bg-concrete-50" type="button" onClick={onCancel} aria-label="Fechar formulario"><X size={20} /></button></div>
      <form className="space-y-5 p-4 sm:p-5" onSubmit={onSubmit}>{children}<div className="flex flex-col-reverse gap-2 border-t border-[#e8e8ed] pt-4 sm:flex-row sm:justify-end"><button className="min-h-11 rounded-md border border-[#d2d2d7] px-4 py-2 text-sm font-semibold" type="button" onClick={onCancel}>Cancelar</button><button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-trust px-4 py-2 text-sm font-semibold text-white" type="submit"><Save size={18} />{submitLabel}</button></div></form>
    </div>
  </div>;
}

function ConfirmEntityDeleteModal({ entityName, itemName, onCancel, onConfirm }: { entityName: string; itemName: string; onCancel: () => void; onConfirm: () => void }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true"><div className="w-full max-w-md rounded-lg border border-[#e8e8ed] bg-white p-5 shadow-panel"><div className="flex items-start gap-3"><div className="rounded-lg bg-red-50 p-2 text-red-700"><Trash2 size={20} /></div><div><h2 className="text-lg font-bold">Excluir {entityName}?</h2><p className="mt-1 text-sm text-slate-600">Confirme para remover <strong>{itemName}</strong>.</p></div></div><div className="mt-5 grid gap-2 sm:grid-cols-2"><button className="rounded-md border border-[#d2d2d7] px-4 py-3 text-sm font-semibold" type="button" onClick={onCancel}>Cancelar</button><button className="inline-flex items-center justify-center gap-2 rounded-md bg-red-600 px-4 py-3 text-sm font-semibold text-white" type="button" onClick={onConfirm}><Trash2 size={18} />Excluir</button></div></div></div>;
}

function ProjectDetail({ project, reports, photos, tasks, helpers, onDeleteTask, onOpenPhoto, onResolveTask }: ScreenProps & { project: Project; tasks: PendingTask[]; onDeleteTask: (id: string) => void; onOpenPhoto: (photo: ProgressPhoto) => void; onResolveTask: (id: string) => void }) {
  const occurrences = useOccurrences();
  const materials = useMaterials();
  const projectStages = stages.filter((stage) => stage.projectId === project.id);
  const projectReports = reports.filter((report) => report.projectId === project.id);
  const projectPhotos = photos.filter((photo) => photo.projectId === project.id);
  const projectTasks = tasks.filter((task) => task.projectId === project.id && task.status !== "resolvida");
  const projectOccurrences = occurrences.filter((occurrence) => occurrence.projectId === project.id);
  const projectMaterials = materials.filter((material) => material.projectId === project.id);
  const projectPurchases = purchases.filter((purchase) => purchase.projectId === project.id);

  return (
    <div className="space-y-6">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold">{project.name}</h2>
            <p className="mt-1 text-slate-600">{project.client} · {project.address}</p>
          </div>
          <Badge tone={statusTone(project.status)}>{project.status}</Badge>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Info label="Avanco geral" value={`${project.progress}%`} />
          <Info label="Orcamento previsto" value={formatCurrency(project.plannedBudget)} />
          <Info label="Total gasto" value={formatCurrency(project.currentSpend)} />
          <Info label="Saldo restante" value={formatCurrency(project.plannedBudget - project.currentSpend)} />
        </div>
      </Card>
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Cronograma por etapas" />
          <StageTable items={projectStages} />
        </Card>
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Ultimos registros de avanco" />
          <Timeline reports={projectReports} helpers={helpers} />
        </Card>
      </div>
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-3">
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Fotos recentes" />
          <div className="space-y-3">{projectPhotos.slice(0, 2).map((photo) => <PhotoTile key={photo.id} photo={photo} project={project} stage={helpers.stage(photo.stageId)} report={helpers.report(photo.reportId)} compact onOpen={onOpenPhoto} />)}</div>
        </Card>
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Pendencias abertas" />
          <TasksList items={projectTasks} onDelete={onDeleteTask} onResolve={onResolveTask} />
        </Card>
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Ocorrencias" />
          <OccurrenceList items={projectOccurrences} tasks={tasks} />
        </Card>
      </div>
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Materiais recebidos" />
          <MaterialsTable items={projectMaterials} />
        </Card>
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Compras recentes" />
          <PurchasesTable items={projectPurchases} />
        </Card>
      </div>
    </div>
  );
}

function Photos({ photos, helpers, onOpenPhoto }: ScreenProps & { onOpenPhoto: (photo: ProgressPhoto) => void }) {
  return (
    <div>
      <SectionHeader title="Galeria vinculada a registros" />
      <div className="grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
        {photos.map((photo) => <PhotoTile key={photo.id} photo={photo} project={helpers.project(photo.projectId)} stage={helpers.stage(photo.stageId)} report={helpers.report(photo.reportId)} onOpen={onOpenPhoto} />)}
      </div>
    </div>
  );
}

function Tasks({ tasks, onDeleteTask, onResolveTask, onSaveTask }: { tasks: PendingTask[]; onDeleteTask: (id: string) => void; onResolveTask: (id: string) => void; onSaveTask: (task: PendingTask) => void }) {
  const projects = useProjects();
  const [projectFilter, setProjectFilter] = useState("all");
  const [editingTask, setEditingTask] = useState<PendingTask | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const filteredTasks = tasks.filter((task) => projectFilter === "all" || task.projectId === projectFilter);

  return (
    <Card className="p-4 sm:p-5">
      <SectionHeader title="Pendencias" action={<div className="flex flex-wrap justify-end gap-2">
        <select
          aria-label="Filtrar pendencias por obra"
          className="w-full rounded-md border border-[#d2d2d7] bg-white px-3 py-2 text-sm font-semibold text-concrete-700 shadow-sm outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100 sm:w-auto sm:max-w-52"
          value={projectFilter}
          onChange={(event) => setProjectFilter(event.target.value)}
        >
          <option value="all">Todas as obras</option>
          {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
        <button className="inline-flex min-h-10 items-center gap-2 rounded-md bg-trust px-3 py-2 text-sm font-semibold text-white" type="button" onClick={() => { setEditingTask(null); setFormOpen(true); }}><Plus size={18} />Nova pendencia</button>
      </div>} />
      <TasksList items={filteredTasks} table onDelete={onDeleteTask} onEdit={(task) => { setEditingTask(task); setFormOpen(true); }} onResolve={onResolveTask} />
      {formOpen && <TaskFormModal task={editingTask} onCancel={() => setFormOpen(false)} onSave={(task) => { onSaveTask(task); setFormOpen(false); }} />}
    </Card>
  );
}

function TaskFormModal({ task, isNew = false, onCancel, onSave }: { task: PendingTask | null; isNew?: boolean; onCancel: () => void; onSave: (task: PendingTask) => void }) {
  const projects = useProjects();
  const initialProjectId = task?.projectId ?? projects[0]?.id ?? "";
  const [form, setForm] = useState<PendingTask>(task ?? { id: `t-${Date.now()}`, title: "", projectId: initialProjectId, stageId: stages.find((stage) => stage.projectId === initialProjectId)?.id ?? "", responsible: "", deadline: today, priority: "media", status: "aberta" });
  const availableStages = stages.filter((stage) => stage.projectId === form.projectId);
  const inputClassName = "w-full rounded-md border border-[#d2d2d7] bg-white px-3 py-2.5 text-sm outline-none focus:border-trust focus:ring-4 focus:ring-blue-100";
  const creating = isNew || !task;
  return <FormModal title={creating ? "Nova pendencia" : "Editar pendencia"} submitLabel={creating ? "Criar pendencia" : "Salvar alteracoes"} onCancel={onCancel} onSubmit={(event) => { event.preventDefault(); onSave(form); }}>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><Field label="Titulo"><input className={inputClassName} required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field></div>
      <Field label="Obra"><select className={inputClassName} required value={form.projectId} onChange={(event) => { const projectId = event.target.value; setForm({ ...form, projectId, stageId: stages.find((stage) => stage.projectId === projectId)?.id ?? "" }); }}>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></Field>
      <Field label="Etapa"><select className={inputClassName} required value={form.stageId} onChange={(event) => setForm({ ...form, stageId: event.target.value })}>{availableStages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}</select></Field>
      <Field label="Responsavel"><input className={inputClassName} required value={form.responsible} onChange={(event) => setForm({ ...form, responsible: event.target.value })} /></Field>
      <Field label="Prazo"><input className={inputClassName} required type="date" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} /></Field>
      <Field label="Prioridade"><select className={inputClassName} value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as Priority })}>{["baixa", "media", "alta"].map((value) => <option key={value}>{value}</option>)}</select></Field>
      <Field label="Status"><select className={inputClassName} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as TaskStatus })}>{["aberta", "em andamento", "resolvida"].map((value) => <option key={value}>{value}</option>)}</select></Field>
    </div>
  </FormModal>;
}

function Occurrences({ tasks, photos, helpers, onDelete, onLinkTask, onSave, onOpenPhoto }: { tasks: PendingTask[]; photos: ProgressPhoto[]; helpers: Helpers; onDelete: (id: string) => void; onLinkTask: (occurrenceId: string, task: PendingTask) => void; onSave: (occurrence: Occurrence) => void; onOpenPhoto: (photo: ProgressPhoto) => void }) {
  const projects = useProjects();
  const occurrences = useOccurrences();
  const [editingOccurrence, setEditingOccurrence] = useState<Occurrence | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [occurrenceToDelete, setOccurrenceToDelete] = useState<Occurrence | null>(null);
  const [occurrenceForTask, setOccurrenceForTask] = useState<Occurrence | null>(null);
  const visibleOccurrences = occurrences.filter((occurrence) => projects.some((project) => project.id === occurrence.projectId));
  return (
    <div className="space-y-4">
      <SectionHeader title="Ocorrencias" action={<button className="inline-flex min-h-10 items-center gap-2 rounded-md bg-trust px-3 py-2 text-sm font-semibold text-white" type="button" onClick={() => { setEditingOccurrence(null); setFormOpen(true); }}><Plus size={18} />Nova ocorrencia</button>} />
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
      {visibleOccurrences.map((occurrence) => {
        const linkedTask = tasks.find((task) => task.id === occurrence.pendingTaskId);
        return (
        <Card key={occurrence.id} className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Badge tone="red">{occurrence.type}</Badge>
              <h3 className="mt-3 text-lg font-bold">{helpers.project(occurrence.projectId)?.name}</h3>
              <p className="text-sm text-slate-500">{helpers.stage(occurrence.stageId)?.name}</p>
            </div>
            <Badge tone={statusTone(occurrence.status)}>{occurrence.status}</Badge>
          </div>
          <p className="mt-4 text-sm text-slate-700">{occurrence.description}</p>
          <p className="mt-2 text-sm font-semibold text-amber-700">Impacto: {occurrence.scheduleImpact}</p>
          {linkedTask ? <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-3"><p className="text-xs font-semibold uppercase text-trust">Pendencia vinculada</p><div className="mt-1 flex items-center justify-between gap-3"><p className="text-sm font-semibold text-concrete-900">{linkedTask.title}</p><Badge tone={statusTone(linkedTask.status)}>{linkedTask.status}</Badge></div></div> : <button className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-trust transition hover:bg-blue-100" type="button" onClick={() => setOccurrenceForTask(occurrence)}><ClipboardList size={18} />Gerar pendencia</button>}
          <div className="mt-4 flex gap-2"><button className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#d2d2d7] px-3 py-2 text-sm font-semibold hover:border-trust hover:text-trust" type="button" onClick={() => { setEditingOccurrence(occurrence); setFormOpen(true); }}><Pencil size={17} />Editar</button><button className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-700" type="button" onClick={() => setOccurrenceToDelete(occurrence)} aria-label="Excluir ocorrencia"><Trash2 size={18} /></button></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {occurrence.photoIds.map((id) => {
              const photo = photos.find((item) => item.id === id);
              return photo ? <PhotoTile key={id} photo={photo} project={helpers.project(photo.projectId)} stage={helpers.stage(photo.stageId)} report={helpers.report(photo.reportId)} compact onOpen={onOpenPhoto} /> : null;
            })}
          </div>
        </Card>
      );})}
      {visibleOccurrences.length === 0 && <Card className="p-6 text-center text-sm text-slate-500 lg:col-span-2">Nenhuma ocorrencia cadastrada.</Card>}
      </div>
      {formOpen && <OccurrenceFormModal occurrence={editingOccurrence} onCancel={() => setFormOpen(false)} onSave={(occurrence) => { onSave(occurrence); setFormOpen(false); }} />}
      {occurrenceForTask && <TaskFormModal isNew task={{ id: `t-${Date.now()}`, title: `Resolver: ${occurrenceForTask.type}`, projectId: occurrenceForTask.projectId, stageId: occurrenceForTask.stageId, responsible: helpers.stage(occurrenceForTask.stageId)?.responsible ?? "", deadline: today, priority: "alta", status: "aberta", occurrenceId: occurrenceForTask.id }} onCancel={() => setOccurrenceForTask(null)} onSave={(task) => { onLinkTask(occurrenceForTask.id, task); setOccurrenceForTask(null); }} />}
      {occurrenceToDelete && <ConfirmEntityDeleteModal entityName="ocorrencia" itemName={occurrenceToDelete.type} onCancel={() => setOccurrenceToDelete(null)} onConfirm={() => { onDelete(occurrenceToDelete.id); setOccurrenceToDelete(null); }} />}
    </div>
  );
}

function OccurrenceFormModal({ occurrence, onCancel, onSave }: { occurrence: Occurrence | null; onCancel: () => void; onSave: (occurrence: Occurrence) => void }) {
  const projects = useProjects();
  const initialProjectId = occurrence?.projectId ?? projects[0]?.id ?? "";
  const [form, setForm] = useState<Occurrence>(occurrence ?? { id: `o-${Date.now()}`, type: "problema tecnico", projectId: initialProjectId, stageId: stages.find((stage) => stage.projectId === initialProjectId)?.id ?? "", description: "", scheduleImpact: "", photoIds: [], status: "aberta" });
  const availableStages = stages.filter((stage) => stage.projectId === form.projectId);
  const inputClassName = "w-full rounded-md border border-[#d2d2d7] bg-white px-3 py-2.5 text-sm outline-none focus:border-trust focus:ring-4 focus:ring-blue-100";
  const occurrenceTypes: OccurrenceType[] = ["chuva", "falta de material", "erro de execucao", "retrabalho", "atraso de fornecedor", "problema tecnico"];
  return <FormModal title={occurrence ? "Editar ocorrencia" : "Nova ocorrencia"} submitLabel={occurrence ? "Salvar alteracoes" : "Criar ocorrencia"} onCancel={onCancel} onSubmit={(event) => { event.preventDefault(); onSave(form); }}><div className="grid gap-4 sm:grid-cols-2">
    <Field label="Tipo"><select className={inputClassName} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as OccurrenceType })}>{occurrenceTypes.map((value) => <option key={value}>{value}</option>)}</select></Field>
    <Field label="Status"><select className={inputClassName} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as Occurrence["status"] })}>{["aberta", "em acompanhamento", "resolvida"].map((value) => <option key={value}>{value}</option>)}</select></Field>
    <Field label="Obra"><select className={inputClassName} required value={form.projectId} onChange={(event) => { const projectId = event.target.value; setForm({ ...form, projectId, stageId: stages.find((stage) => stage.projectId === projectId)?.id ?? "" }); }}>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></Field>
    <Field label="Etapa"><select className={inputClassName} required value={form.stageId} onChange={(event) => setForm({ ...form, stageId: event.target.value })}>{availableStages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}</select></Field>
    <div className="sm:col-span-2"><Field label="Descricao"><textarea className={`${inputClassName} min-h-24`} required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field></div>
    <div className="sm:col-span-2"><Field label="Impacto no cronograma"><textarea className={`${inputClassName} min-h-20`} required value={form.scheduleImpact} onChange={(event) => setForm({ ...form, scheduleImpact: event.target.value })} /></Field></div>
  </div></FormModal>;
}

function Materials({ onDelete, onSave }: { onDelete: (id: string) => void; onSave: (material: MaterialReceived) => void }) {
  const projects = useProjects();
  const materials = useMaterials();
  const [editingMaterial, setEditingMaterial] = useState<MaterialReceived | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [materialToDelete, setMaterialToDelete] = useState<MaterialReceived | null>(null);
  const visibleMaterials = materials.filter((material) => projects.some((project) => project.id === material.projectId));
  return (
    <Card className="p-4 sm:p-5">
      <SectionHeader title="Materiais recebidos" action={<button className="inline-flex min-h-10 items-center gap-2 rounded-md bg-trust px-3 py-2 text-sm font-semibold text-white" type="button" onClick={() => { setEditingMaterial(null); setFormOpen(true); }}><Plus size={18} />Novo material</button>} />
      <MaterialsTable items={visibleMaterials} onDelete={(material) => setMaterialToDelete(material)} onEdit={(material) => { setEditingMaterial(material); setFormOpen(true); }} />
      {formOpen && <MaterialFormModal material={editingMaterial} onCancel={() => setFormOpen(false)} onSave={(material) => { onSave(material); setFormOpen(false); }} />}
      {materialToDelete && <ConfirmEntityDeleteModal entityName="material" itemName={materialToDelete.material} onCancel={() => setMaterialToDelete(null)} onConfirm={() => { onDelete(materialToDelete.id); setMaterialToDelete(null); }} />}
    </Card>
  );
}

function MaterialFormModal({ material, onCancel, onSave }: { material: MaterialReceived | null; onCancel: () => void; onSave: (material: MaterialReceived) => void }) {
  const projects = useProjects();
  const [form, setForm] = useState<MaterialReceived>(material ?? { id: `m-${Date.now()}`, material: "", quantity: 1, unit: "un", supplier: "", receivedAt: today, projectId: projects[0]?.id ?? "" });
  const [fileError, setFileError] = useState("");
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const inputClassName = "w-full rounded-md border border-[#d2d2d7] bg-white px-3 py-2.5 text-sm outline-none focus:border-trust focus:ring-4 focus:ring-blue-100";
  const selectAttachment = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setFileError("O arquivo deve ter no maximo 10 MB.");
      return;
    }
    setFileError("");
    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, attachmentDataUrl: String(reader.result), attachmentName: file.name, attachmentType: file.type }));
    reader.readAsDataURL(file);
  };
  return <FormModal title={material ? "Editar material" : "Novo material"} submitLabel={material ? "Salvar alteracoes" : "Registrar material"} onCancel={onCancel} onSubmit={(event) => { event.preventDefault(); onSave(form); }}><div className="grid gap-4 sm:grid-cols-2">
    <div className="sm:col-span-2"><Field label="Material"><input className={inputClassName} required value={form.material} onChange={(event) => setForm({ ...form, material: event.target.value })} /></Field></div>
    <Field label="Quantidade"><input className={inputClassName} min="0" step="0.01" required type="number" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: Number(event.target.value) })} /></Field>
    <Field label="Unidade"><input className={inputClassName} required value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} /></Field>
    <Field label="Fornecedor"><input className={inputClassName} required value={form.supplier} onChange={(event) => setForm({ ...form, supplier: event.target.value })} /></Field>
    <Field label="Data de recebimento"><input className={inputClassName} required type="date" value={form.receivedAt} onChange={(event) => setForm({ ...form, receivedAt: event.target.value })} /></Field>
    <Field label="Obra"><select className={inputClassName} required value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })}>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></Field>
    <div className="sm:col-span-2"><Field label="Foto ou nota fiscal"><div className="rounded-lg border border-dashed border-[#d2d2d7] bg-concrete-50 p-4">
      {form.attachmentDataUrl ? <div className="flex flex-col gap-3 sm:flex-row sm:items-center">{form.attachmentType?.startsWith("image/") ? <img className="h-24 w-24 rounded-md border border-[#e8e8ed] object-cover" src={form.attachmentDataUrl} alt="Previa do anexo" /> : <div className="flex h-20 w-20 items-center justify-center rounded-md bg-white text-trust"><FileText size={30} /></div>}<div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{form.attachmentName}</p><button className="mt-2 text-sm font-semibold text-red-700" type="button" onClick={() => { setForm({ ...form, attachmentDataUrl: undefined, attachmentName: undefined, attachmentType: undefined }); if (attachmentInputRef.current) attachmentInputRef.current.value = ""; }}>Remover anexo</button></div></div> : <button className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md border border-[#d2d2d7] bg-white px-4 py-3 text-sm font-semibold text-concrete-900 hover:border-trust hover:text-trust" type="button" onClick={() => attachmentInputRef.current?.click()}><Upload size={18} />Selecionar imagem ou arquivo</button>}
      {form.attachmentDataUrl && <button className="mt-3 text-sm font-semibold text-trust" type="button" onClick={() => attachmentInputRef.current?.click()}>Substituir arquivo</button>}
      <input ref={attachmentInputRef} className="hidden" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt" type="file" onChange={selectAttachment} />
      {fileError && <p className="mt-2 text-xs font-semibold text-red-700">{fileError}</p>}
    </div></Field></div>
    <div className="sm:col-span-2"><Field label="Legenda do anexo"><input className={inputClassName} placeholder="Ex.: Nota fiscal da entrega de cimento" required={Boolean(form.attachmentDataUrl)} value={form.attachmentCaption ?? ""} onChange={(event) => setForm({ ...form, attachmentCaption: event.target.value })} /></Field></div>
  </div></FormModal>;
}

function PeriodFilter({ mode, month, onModeChange, onMonthChange }: { mode: "monthly" | "accumulated"; month: string; onModeChange: (mode: "monthly" | "accumulated") => void; onMonthChange: (month: string) => void }) {
  return <Field label="Periodo"><div className="grid overflow-hidden rounded-md border border-[#d2d2d7] bg-white sm:grid-cols-[minmax(220px,1fr)_200px]"><div className="grid grid-cols-2 p-1"><button className={`rounded px-3 py-2.5 text-sm font-semibold ${mode === "monthly" ? "bg-blue-50 text-trust" : "text-slate-500"}`} type="button" onClick={() => onModeChange("monthly")}>Mensal</button><button className={`rounded px-3 py-2.5 text-sm font-semibold ${mode === "accumulated" ? "bg-blue-50 text-trust" : "text-slate-500"}`} type="button" onClick={() => onModeChange("accumulated")}>Acumulado</button></div><div className="border-t border-[#e8e8ed] sm:border-l sm:border-t-0">{mode === "monthly" ? <input aria-label="Mes do periodo" className="h-full w-full border-0 bg-white px-3 py-2.5 text-sm outline-none" type="month" value={month} onChange={(event) => onMonthChange(event.target.value)} /> : <div className="flex h-full min-h-12 items-center justify-center px-3 text-sm text-slate-500">Todo o historico</div>}</div></div></Field>;
}

function Costs({ entries, onDelete, onSave }: { entries: FinancialEntry[]; onDelete: (id: string) => void; onSave: (entry: FinancialEntry) => void }) {
  const projects = useProjects();
  const [projectFilter, setProjectFilter] = useState("all");
  const [periodMode, setPeriodMode] = useState<"monthly" | "accumulated">("monthly");
  const [monthFilter, setMonthFilter] = useState(today.slice(0, 7));
  const [editingEntry, setEditingEntry] = useState<FinancialEntry | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [entryToDelete, setEntryToDelete] = useState<FinancialEntry | null>(null);
  const [exportMessage, setExportMessage] = useState("");
  const filteredEntries = entries.filter((entry) => (projectFilter === "all" || entry.projectId === projectFilter) && (periodMode === "accumulated" || entry.date.startsWith(monthFilter)));
  const budgetProjects = projects.filter((project) => projectFilter === "all" || project.id === projectFilter);
  const planned = budgetProjects.reduce((sum, project) => sum + project.plannedBudget, 0);
  const paidEntries = filteredEntries.filter((entry) => entry.status === "pago");
  const income = paidEntries.filter((entry) => entry.type === "entrada").reduce((sum, entry) => sum + entry.amount, 0);
  const expenses = paidEntries.filter((entry) => entry.type === "saida").reduce((sum, entry) => sum + entry.amount, 0);
  const pending = filteredEntries.filter((entry) => entry.status === "pendente").reduce((sum, entry) => sum + entry.amount, 0);
  const consumedBudget = planned > 0 ? Math.round((expenses / planned) * 100) : 0;

  const saveExport = async (blob: Blob, fileName: string) => {
    if (Capacitor.isNativePlatform()) {
      const dataUrl = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(reader.error); reader.readAsDataURL(blob); });
      await Filesystem.writeFile({ path: `ObraCheck/Relatorios/${fileName}`, data: dataUrl.split(",")[1], directory: Directory.Documents, recursive: true });
      setExportMessage(`Arquivo salvo em Documentos/ObraCheck/Relatorios/${fileName}.`);
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setExportMessage(`${fileName} exportado.`);
  };

  const exportRows = filteredEntries.map((entry) => ({ Data: formatDate(entry.date), Tipo: entry.type, Descricao: entry.description, Categoria: entry.category, Obra: projects.find((project) => project.id === entry.projectId)?.name ?? "", FornecedorOrigem: entry.counterparty, Status: entry.status, Valor: entry.amount }));
  const exportExcel = async () => {
    const ExcelJS = await import("exceljs");
    const workbook = new ExcelJS.Workbook();
    const summary = workbook.addWorksheet("Resumo");
    summary.addRows([["Relatorio financeiro - ObraCheck"], ["Periodo", periodMode === "monthly" ? monthFilter : "Acumulado"], ["Obra", projectFilter === "all" ? "Todas as obras" : projects.find((project) => project.id === projectFilter)?.name], ["Orcamento das obras", planned], ["Entradas recebidas", income], ["Saidas pagas", expenses], ["Saldo financeiro", income - expenses], ["Valores pendentes", pending], ["Percentual do orcamento", `${consumedBudget}%`]]);
    summary.getRow(1).font = { bold: true, size: 16 };
    summary.getColumn(1).width = 26;
    summary.getColumn(2).width = 28;
    [4, 5, 6, 7, 8].forEach((row) => { summary.getCell(row, 2).numFmt = 'R$ #,##0.00'; });
    const worksheet = workbook.addWorksheet("Financeiro");
    worksheet.columns = [{ header: "Data", key: "Data", width: 14 }, { header: "Tipo", key: "Tipo", width: 12 }, { header: "Descricao", key: "Descricao", width: 34 }, { header: "Categoria", key: "Categoria", width: 22 }, { header: "Obra", key: "Obra", width: 30 }, { header: "Fornecedor/Origem", key: "FornecedorOrigem", width: 26 }, { header: "Status", key: "Status", width: 14 }, { header: "Valor", key: "Valor", width: 16 }];
    worksheet.addRows(exportRows);
    worksheet.getRow(1).font = { bold: true };
    worksheet.getColumn("Valor").numFmt = 'R$ #,##0.00';
    const buffer = await workbook.xlsx.writeBuffer();
    await saveExport(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `custos-${periodMode === "monthly" ? monthFilter : "acumulado"}.xlsx`);
  };
  const exportPdf = async () => {
    const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
    const document = new jsPDF({ orientation: "landscape" });
    document.setFontSize(16);
    document.text("Relatorio financeiro - ObraCheck", 14, 16);
    document.setFontSize(9);
    document.text(`Entradas: ${formatCurrency(income)}   Saidas: ${formatCurrency(expenses)}   Saldo: ${formatCurrency(income - expenses)}   Pendentes: ${formatCurrency(pending)}`, 14, 23);
    autoTable(document, { startY: 28, head: [["Data", "Tipo", "Descricao", "Categoria", "Obra", "Fornecedor/Origem", "Status", "Valor"]], body: exportRows.map((row) => [row.Data, row.Tipo, row.Descricao, row.Categoria, row.Obra, row.FornecedorOrigem, row.Status, formatCurrency(row.Valor)]), styles: { fontSize: 8 }, headStyles: { fillColor: [0, 113, 227] } });
    await saveExport(document.output("blob"), `custos-${periodMode === "monthly" ? monthFilter : "acumulado"}.pdf`);
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-lg font-bold text-concrete-900">Controle financeiro</h1>
        <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-trust px-4 py-2 text-sm font-semibold text-white" type="button" onClick={() => { setEditingEntry(null); setFormOpen(true); }}><Plus size={18} />Novo lancamento</button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
          <Field label="Obra"><select className="w-full rounded-md border border-[#d2d2d7] bg-white px-3 py-3 text-sm font-semibold" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="all">Todas as obras</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></Field>
          <PeriodFilter mode={periodMode} month={monthFilter} onModeChange={setPeriodMode} onMonthChange={setMonthFilter} />
      </div>
      <Card className="overflow-hidden">
        <div className="grid sm:grid-cols-2 xl:grid-cols-5">
          <div className="border-b border-[#eef0f3] p-5 sm:border-r xl:border-b-0"><p className="text-sm font-medium text-slate-500">Orcamento das obras</p><p className="mt-2 text-2xl font-bold">{formatCurrency(planned)}</p><p className="mt-1 text-xs font-semibold text-trust">{consumedBudget}% consumido no periodo</p></div>
          <div className="border-b border-[#eef0f3] p-5 xl:border-b-0 xl:border-r"><p className="text-sm font-medium text-slate-500">Entradas recebidas</p><p className="mt-2 text-2xl font-bold text-emerald-700">{formatCurrency(income)}</p></div>
          <div className="border-b border-[#eef0f3] p-5 sm:border-r xl:border-b-0"><p className="text-sm font-medium text-slate-500">Saidas pagas</p><p className="mt-2 text-2xl font-bold text-red-700">{formatCurrency(expenses)}</p></div>
          <div className="border-b border-[#eef0f3] p-5 xl:border-b-0 xl:border-r"><p className="text-sm font-medium text-slate-500">Saldo financeiro</p><p className="mt-2 text-2xl font-bold">{formatCurrency(income - expenses)}</p></div>
          <div className="p-5 sm:col-span-2 xl:col-span-1"><p className="text-sm font-medium text-slate-500">Valores pendentes</p><p className="mt-2 text-2xl font-bold">{formatCurrency(pending)}</p></div>
        </div>
      </Card>
      <Card className="p-4 sm:p-5">
        <SectionHeader title="Lancamentos financeiros" action={<div className="flex gap-2"><button className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#d2d2d7] px-3 py-2 text-sm font-semibold hover:border-trust hover:text-trust disabled:opacity-50" disabled={filteredEntries.length === 0} type="button" onClick={exportExcel}><FileSpreadsheet size={18} />Excel</button><button className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#d2d2d7] px-3 py-2 text-sm font-semibold hover:border-trust hover:text-trust disabled:opacity-50" disabled={filteredEntries.length === 0} type="button" onClick={exportPdf}><FileText size={18} />PDF</button></div>} />
        {exportMessage && <p className="mb-3 text-xs font-semibold text-emerald-700" aria-live="polite">{exportMessage}</p>}
        <FinancialEntriesTable entries={filteredEntries} onDelete={setEntryToDelete} onEdit={(entry) => { setEditingEntry(entry); setFormOpen(true); }} />
      </Card>
      {formOpen && <FinancialEntryFormModal entry={editingEntry} onCancel={() => setFormOpen(false)} onSave={(entry) => { onSave(entry); setFormOpen(false); }} />}
      {entryToDelete && <ConfirmEntityDeleteModal entityName="lancamento" itemName={entryToDelete.description} onCancel={() => setEntryToDelete(null)} onConfirm={() => { onDelete(entryToDelete.id); setEntryToDelete(null); }} />}
    </div>
  );
}

function FinancialEntryFormModal({ entry, onCancel, onSave }: { entry: FinancialEntry | null; onCancel: () => void; onSave: (entry: FinancialEntry) => void }) {
  const projects = useProjects();
  const [form, setForm] = useState<FinancialEntry>(entry ?? { id: `f-${Date.now()}`, projectId: projects[0]?.id ?? "", type: "saida", description: "", category: "material", counterparty: "", amount: 0, date: today, status: "pago" });
  const [fileError, setFileError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputClassName = "w-full rounded-md border border-[#d2d2d7] bg-white px-3 py-2.5 text-sm outline-none focus:border-trust focus:ring-4 focus:ring-blue-100";
  const categories = form.type === "entrada" ? ["recebimento cliente", "aporte", "reembolso", "outros"] : ["material", "mao de obra", "equipamento", "transporte", "servico terceirizado", "outros"];
  const selectAttachment = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setFileError("O arquivo deve ter no maximo 10 MB."); return; }
    setFileError("");
    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, attachmentDataUrl: String(reader.result), attachmentName: file.name, attachmentType: file.type }));
    reader.readAsDataURL(file);
  };
  return <FormModal title={entry ? "Editar lancamento" : "Novo lancamento"} submitLabel={entry ? "Salvar alteracoes" : "Criar lancamento"} onCancel={onCancel} onSubmit={(event) => { event.preventDefault(); onSave(form); }}><div className="grid gap-4 sm:grid-cols-2">
    <Field label="Tipo"><select className={inputClassName} value={form.type} onChange={(event) => { const type = event.target.value as FinancialEntryType; setForm({ ...form, type, category: type === "entrada" ? "recebimento cliente" : "material" }); }}><option value="entrada">Entrada</option><option value="saida">Saida</option></select></Field>
    <Field label="Status"><select className={inputClassName} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as FinancialEntryStatus })}><option value="pago">{form.type === "entrada" ? "Recebido" : "Pago"}</option><option value="pendente">Pendente</option></select></Field>
    <div className="sm:col-span-2"><Field label="Descricao"><input className={inputClassName} required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field></div>
    <Field label="Obra"><select className={inputClassName} required value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })}>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></Field>
    <Field label="Categoria"><select className={inputClassName} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></Field>
    <Field label={form.type === "entrada" ? "Origem do recurso" : "Fornecedor/beneficiario"}><input className={inputClassName} required value={form.counterparty} onChange={(event) => setForm({ ...form, counterparty: event.target.value })} /></Field>
    <Field label="Valor"><input className={inputClassName} min="0.01" step="0.01" required type="number" value={form.amount} onChange={(event) => setForm({ ...form, amount: Number(event.target.value) })} /></Field>
    <Field label="Data"><input className={inputClassName} required type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
    <div className="sm:col-span-2"><Field label="Nota ou comprovante"><div className="rounded-lg border border-dashed border-[#d2d2d7] bg-concrete-50 p-4">{form.attachmentDataUrl ? <div className="flex items-center gap-3">{form.attachmentType?.startsWith("image/") ? <img className="h-20 w-20 rounded-md object-cover" src={form.attachmentDataUrl} alt="Previa do comprovante" /> : <div className="flex h-16 w-16 items-center justify-center rounded-md bg-white text-trust"><FileText size={28} /></div>}<div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{form.attachmentName}</p><button className="mt-2 text-sm font-semibold text-red-700" type="button" onClick={() => { setForm({ ...form, attachmentDataUrl: undefined, attachmentName: undefined, attachmentType: undefined }); if (fileInputRef.current) fileInputRef.current.value = ""; }}>Remover anexo</button></div></div> : <button className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md border border-[#d2d2d7] bg-white px-4 py-3 text-sm font-semibold hover:border-trust hover:text-trust" type="button" onClick={() => fileInputRef.current?.click()}><Upload size={18} />Selecionar comprovante</button>}<input ref={fileInputRef} className="hidden" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt" type="file" onChange={selectAttachment} />{fileError && <p className="mt-2 text-xs font-semibold text-red-700">{fileError}</p>}</div></Field></div>
    <div className="sm:col-span-2"><Field label="Legenda do anexo"><input className={inputClassName} required={Boolean(form.attachmentDataUrl)} value={form.attachmentCaption ?? ""} onChange={(event) => setForm({ ...form, attachmentCaption: event.target.value })} /></Field></div>
  </div></FormModal>;
}

function FinancialEntriesTable({ entries, onDelete, onEdit }: { entries: FinancialEntry[]; onDelete: (entry: FinancialEntry) => void; onEdit: (entry: FinancialEntry) => void }) {
  const projects = useProjects();
  const Attachment = ({ entry }: { entry: FinancialEntry }) => entry.attachmentDataUrl ? <a className="inline-flex items-center gap-2 text-xs font-semibold text-trust hover:underline" href={entry.attachmentDataUrl} target="_blank" rel="noreferrer">{entry.attachmentType?.startsWith("image/") ? <img className="h-9 w-9 rounded-md object-cover" src={entry.attachmentDataUrl} alt="" /> : <FileText size={18} />}<span className="max-w-32 truncate">{entry.attachmentCaption || entry.attachmentName}</span></a> : <span className="text-xs text-slate-400">Sem anexo</span>;
  if (entries.length === 0) return <div className="rounded-lg border border-dashed border-[#d2d2d7] px-4 py-8 text-center text-sm text-slate-500">Nenhum lancamento encontrado.</div>;
  return <><div className="space-y-3 md:hidden">{entries.map((entry) => <div key={entry.id} className="rounded-lg border border-[#e8e8ed] p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{entry.description}</p><p className="mt-1 text-xs text-slate-500">{projects.find((project) => project.id === entry.projectId)?.name} · {formatDate(entry.date)}</p></div><p className={`shrink-0 font-bold ${entry.type === "entrada" ? "text-emerald-700" : "text-red-700"}`}>{entry.type === "entrada" ? "+" : "-"} {formatCurrency(entry.amount)}</p></div><div className="mt-3 flex flex-wrap gap-2"><Badge tone={entry.type === "entrada" ? "green" : "red"}>{entry.type}</Badge><Badge tone={entry.status === "pago" ? "green" : "amber"}>{entry.type === "entrada" && entry.status === "pago" ? "recebido" : entry.status}</Badge><Badge>{entry.category}</Badge></div><p className="mt-3 text-xs text-slate-500">{entry.counterparty}</p><div className="mt-3"><Attachment entry={entry} /></div><div className="mt-4 flex gap-2"><button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-trust hover:text-trust" type="button" onClick={() => onEdit(entry)}><Pencil size={17} /></button><button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-red-300 hover:text-red-700" type="button" onClick={() => onDelete(entry)}><Trash2 size={17} /></button></div></div>)}</div><div className="hidden overflow-x-auto scrollbar-soft md:block"><table className="w-full min-w-[780px] text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Data</th><th>Tipo</th><th>Lancamento</th><th>Obra / fornecedor</th><th>Status</th><th>Valor</th><th>Anexo</th><th className="text-right">Acoes</th></tr></thead><tbody className="divide-y divide-slate-100">{entries.map((entry) => <tr key={entry.id}><td className="py-4">{formatDate(entry.date)}</td><td><Badge tone={entry.type === "entrada" ? "green" : "red"}>{entry.type}</Badge></td><td><p className="font-semibold">{entry.description}</p><p className="mt-1 text-xs text-slate-500">{entry.category}</p></td><td><p>{projects.find((project) => project.id === entry.projectId)?.name}</p><p className="mt-1 text-xs text-slate-500">{entry.counterparty}</p></td><td><Badge tone={entry.status === "pago" ? "green" : "amber"}>{entry.type === "entrada" && entry.status === "pago" ? "recebido" : entry.status}</Badge></td><td className={entry.type === "entrada" ? "whitespace-nowrap font-semibold text-emerald-700" : "whitespace-nowrap font-semibold text-red-700"}>{entry.type === "entrada" ? "+" : "-"} {formatCurrency(entry.amount)}</td><td><Attachment entry={entry} /></td><td><div className="flex justify-end gap-2"><button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-trust hover:text-trust" type="button" onClick={() => onEdit(entry)} title="Editar lancamento"><Pencil size={17} /></button><button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-red-300 hover:text-red-700" type="button" onClick={() => onDelete(entry)} title="Excluir lancamento"><Trash2 size={17} /></button></div></td></tr>)}</tbody></table></div></>;
}

function ForemanHome({ setPage, setProject }: { setPage: (page: Page) => void; setProject: (id: string) => void }) {
  const projects = useProjects();
  const assigned = projects.filter((project) => users[1].id === project.foremanId && project.status !== "concluida");
  const current = assigned[0];

  if (!current) {
    return <Card className="mx-auto max-w-xl p-6 text-center text-sm text-slate-500">Nenhuma obra ativa atribuida.</Card>;
  }
  return (
    <div className="mx-auto max-w-xl space-y-4 sm:space-y-5">
      <SectionHeader title="Obras atribuidas" />
      <div className="space-y-3">
        {assigned.map((project) => (
          <button key={project.id} className="w-full rounded-lg border border-[#e8e8ed] bg-white/95 p-4 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-[#d2d2d7]" onClick={() => setProject(project.id)}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-bold">{project.name}</p>
                <p className="text-sm text-slate-500">{project.address}</p>
              </div>
              <Badge tone={statusTone(project.status)}>{project.status}</Badge>
            </div>
            <div className="mt-3"><ProgressBar value={project.progress} compare={project.plannedProgress} /></div>
          </button>
        ))}
      </div>
      <Card className="p-4 sm:p-5">
        <p className="text-sm font-semibold text-slate-500">Obra atual</p>
        <h2 className="mt-1 text-2xl font-semibold">{current.name}</h2>
        <p className="mt-1 text-sm text-slate-600">{current.client}</p>
        <div className="mt-5 grid gap-3">
          <ActionButton icon={Plus} label="Registrar avanco" onClick={() => setPage("new-report")} primary />
          <ActionButton icon={PackageCheck} label="Registrar material recebido" onClick={() => setPage("materials")} />
          <ActionButton icon={AlertTriangle} label="Registrar ocorrencia" onClick={() => setPage("occurrences")} />
          <ActionButton icon={ClipboardList} label="Ver pendencias" onClick={() => setPage("tasks")} />
        </div>
      </Card>
    </div>
  );
}

function NewReport({ reports, setReports, photos, setPhotos }: {
  reports: ProgressReport[];
  setReports: (reports: ProgressReport[]) => void;
  photos: ProgressPhoto[];
  setPhotos: (photos: ProgressPhoto[]) => void;
}) {
  const projects = useProjects();
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const availableStages = stages.filter((stage) => stage.projectId === projectId);
  const [stageId, setStageId] = useState(availableStages[0]?.id ?? "");
  const [percent, setPercent] = useState(50);
  const [description, setDescription] = useState("");
  const [photoType, setPhotoType] = useState<PhotoType>("avanco");
  const [notes, setNotes] = useState("");
  const [capturedPhoto, setCapturedPhoto] = useState<string | undefined>();
  const [cameraError, setCameraError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const capturePhoto = async () => {
    setCameraError("");

    if (!Capacitor.isNativePlatform()) {
      fileInputRef.current?.click();
      return;
    }

    try {
      const image = await CapacitorCamera.getPhoto({
        quality: 78,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
        width: 1280
      });

      if (image.dataUrl) {
        setCapturedPhoto(image.dataUrl);
      }
    } catch {
      setCameraError("Captura cancelada ou permissao da camera nao concedida.");
    }
  };

  const selectPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCapturedPhoto(reader.result);
        setCameraError("");
      }
    };
    reader.onerror = () => setCameraError("Nao foi possivel carregar a foto selecionada.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!projectId || !stageId) return;
    const reportId = `r-local-${Date.now()}`;
    const photoId = `ph-local-${Date.now()}`;
    const newPhoto: ProgressPhoto = {
      id: photoId,
      projectId,
      stageId,
      reportId,
      date: today,
      responsible: "Mestre Antonio",
      type: photoType,
      label: capturedPhoto ? "Foto tirada no canteiro" : photoType === "avanco" ? "Foto simulada do avanco" : `Foto simulada: ${photoType}`,
      dataUrl: capturedPhoto
    };
    const newReport: ProgressReport = {
      id: reportId,
      projectId,
      stageId,
      date: today,
      percent,
      description: description || "Registro rapido de execucao feito pelo mestre de obra.",
      responsible: "Mestre Antonio",
      photoIds: [photoId],
      occurrenceIds: [],
      notes
    };
    setPhotos([newPhoto, ...photos]);
    setReports([newReport, ...reports]);
    setDescription("");
    setNotes("");
    setCapturedPhoto(undefined);
    setCameraError("");
  };

  return (
    <div className="mx-auto max-w-xl space-y-4 sm:space-y-5">
      <Card className="p-4 sm:p-5">
        <SectionHeader title="Registrar avanco" />
        <form className="space-y-4" onSubmit={submit}>
          <Field label="Obra">
            <select className="w-full rounded-md border border-[#d2d2d7] px-3 py-3 outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100" value={projectId} onChange={(event) => { setProjectId(event.target.value); setStageId(stages.find((stage) => stage.projectId === event.target.value)?.id ?? ""); }}>
              {projects.filter((project) => project.status !== "concluida").length === 0 && <option value="">Nenhuma obra ativa</option>}
              {projects.filter((project) => project.status !== "concluida").map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
          </Field>
          <Field label="Etapa">
            <select className="w-full rounded-md border border-[#d2d2d7] px-3 py-3 outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100" value={stageId} onChange={(event) => setStageId(event.target.value)}>
              {availableStages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}
            </select>
          </Field>
          <Field label={`Percentual concluido: ${percent}%`}>
            <input className="w-full accent-trust" min={0} max={100} type="range" value={percent} onChange={(event) => setPercent(Number(event.target.value))} />
          </Field>
          <Field label="Descricao do que foi feito">
            <textarea className="min-h-28 w-full rounded-md border border-[#d2d2d7] px-3 py-3 outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Ex.: Alvenaria da parede lateral avancou ate a viga." />
          </Field>
          <div className="rounded-lg border border-dashed border-[#d2d2d7] bg-concrete-50 p-4 text-center sm:p-5">
            {capturedPhoto ? (
              <div className="overflow-hidden rounded-lg border border-[#e8e8ed] bg-white">
                <img className="h-52 w-full object-cover" src={capturedPhoto} alt="Foto capturada para o registro" />
              </div>
            ) : (
              <Upload className="mx-auto text-trust" />
            )}
            <p className="mt-3 text-sm font-semibold">{capturedPhoto ? "Foto pronta para salvar" : "Adicionar foto do canteiro"}</p>
            <p className="text-xs text-slate-500">A foto fica vinculada a obra, etapa, data e registro.</p>
            {cameraError && <p className="mt-2 text-xs font-semibold text-red-700">{cameraError}</p>}
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button className="flex min-h-12 items-center justify-center gap-2 rounded-md bg-trust px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0077ed]" type="button" onClick={capturePhoto}>
                <Camera size={18} />
                Tirar foto
              </button>
              <button className="min-h-12 rounded-md border border-[#d2d2d7] bg-white px-4 py-3 text-sm font-semibold text-concrete-900 shadow-sm transition hover:border-trust hover:text-trust" type="button" onClick={() => fileInputRef.current?.click()}>
                Escolher arquivo
              </button>
            </div>
            <input ref={fileInputRef} className="hidden" accept="image/*" capture="environment" type="file" onChange={selectPhoto} />
            {capturedPhoto && (
              <button className="mt-3 text-sm font-semibold text-concrete-500" type="button" onClick={() => setCapturedPhoto(undefined)}>
                Remover foto
              </button>
            )}
          </div>
          <Field label="Tipo da foto">
            <select className="w-full rounded-md border border-[#d2d2d7] px-3 py-3 outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100" value={photoType} onChange={(event) => setPhotoType(event.target.value as PhotoType)}>
              {["avanco", "problema", "material recebido", "retrabalho", "ocorrencia"].map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </Field>
          <Field label="Observacoes">
            <textarea className="min-h-20 w-full rounded-md border border-[#d2d2d7] px-3 py-3 outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100" value={notes} onChange={(event) => setNotes(event.target.value)} />
          </Field>
          {!stageId && <p className="text-sm font-semibold text-amber-700">Cadastre etapas para a obra antes de registrar um avanco.</p>}
          <button className="flex w-full items-center justify-center gap-2 rounded-md bg-trust px-4 py-4 font-semibold text-white shadow-soft transition hover:bg-[#0077ed] disabled:cursor-not-allowed disabled:opacity-50" disabled={!projectId || !stageId} type="submit">
            <Save size={18} />
            Salvar registro
          </button>
        </form>
      </Card>
      <Card className="p-4 sm:p-5">
        <SectionHeader title="Historico local" />
        <Timeline reports={reports.slice(0, 4)} helpers={{ project: (id) => projects.find((project) => project.id === id), stage: (id) => stages.find((stage) => stage.id === id), report: (id) => reports.find((report) => report.id === id) }} />
      </Card>
    </div>
  );
}

type Helpers = {
  project: (id: string) => Project | undefined;
  stage: (id: string) => Stage | undefined;
  report: (id: string) => ProgressReport | undefined;
};

type ScreenProps = {
  reports: ProgressReport[];
  photos: ProgressPhoto[];
  helpers: Helpers;
};

function ProjectRow({ project, onOpen }: { project: Project; onOpen: (id: string) => void }) {
  return (
    <button className="group w-full rounded-lg border border-[#e8e8ed] bg-white/80 p-3 text-left transition hover:-translate-y-0.5 hover:border-blue-200 hover:bg-white hover:shadow-soft focus:outline-none focus:ring-4 focus:ring-blue-100" onClick={() => onOpen(project.id)}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-bold text-concrete-900 transition group-hover:text-trust">{project.name}</p>
          <p className="text-sm text-slate-500">{project.client}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Badge tone={statusTone(project.status)}>{project.status}</Badge>
          <ChevronRight className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-trust" size={18} />
        </div>
      </div>
      <div className="mt-3"><ProgressBar value={project.progress} compare={project.plannedProgress} /></div>
    </button>
  );
}

function StageTable({ items }: { items: Stage[] }) {
  return (
    <>
      <div className="space-y-3 md:hidden">
        {items.map((stage) => (
          <div key={stage.id} className="rounded-lg border border-[#e8e8ed] bg-white/70 p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{stage.name}</p>
                <p className="mt-1 text-xs text-concrete-500">{formatDate(stage.plannedStart)} ate {formatDate(stage.plannedEnd)}</p>
                <p className="mt-1 text-xs text-concrete-500">{stage.responsible}</p>
              </div>
              <Badge tone={statusTone(stage.status)}>{stage.status}</Badge>
            </div>
            <div className="mt-3">
              <ProgressBar value={stage.progress} compare={stage.plannedProgress} />
            </div>
          </div>
        ))}
      </div>
      <div className="hidden overflow-x-auto scrollbar-soft md:block">
        <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="text-xs uppercase text-slate-500">
          <tr>
            <th className="py-3">Etapa</th>
            <th>Inicio previsto</th>
            <th>Fim previsto</th>
            <th>Responsavel</th>
            <th>Status</th>
            <th className="w-52">Planejado x realizado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((stage) => (
            <tr key={stage.id}>
              <td className="py-3 font-semibold">{stage.name}</td>
              <td>{formatDate(stage.plannedStart)}</td>
              <td>{formatDate(stage.plannedEnd)}</td>
              <td>{stage.responsible}</td>
              <td><Badge tone={statusTone(stage.status)}>{stage.status}</Badge></td>
              <td><ProgressBar value={stage.progress} compare={stage.plannedProgress} /></td>
            </tr>
          ))}
        </tbody>
        </table>
      </div>
    </>
  );
}

function Timeline({ reports, helpers }: { reports: ProgressReport[]; helpers: Helpers }) {
  const occurrences = useOccurrences();
  return (
    <div className="space-y-4">
      {reports.map((report) => {
        const occurrence = occurrences.find((item) => report.occurrenceIds.includes(item.id));
        return (
          <article key={report.id} className="relative border-l-2 border-blue-100 pl-4">
            <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-trust" />
            <p className="text-sm font-bold">{helpers.stage(report.stageId)?.name} - {report.percent}% concluida</p>
            <p className="text-xs text-slate-500">registrado em {formatDate(report.date)} por {report.responsible}</p>
            <p className="mt-2 text-sm text-slate-700">{report.description}</p>
            <p className="mt-2 inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-trust">{helpers.project(report.projectId)?.name}</p>
            {occurrence && <p className="mt-2 text-xs font-semibold text-red-700">Ocorrencia: {occurrence.description}</p>}
          </article>
        );
      })}
    </div>
  );
}

function TasksList({ items, table = false, onDelete, onEdit, onResolve }: { items: PendingTask[]; table?: boolean; onDelete?: (id: string) => void; onEdit?: (task: PendingTask) => void; onResolve?: (id: string) => void }) {
  const projects = useProjects();
  const occurrences = useOccurrences();
  const OriginLabel = ({ task }: { task: PendingTask }) => {
    const occurrence = occurrences.find((item) => item.id === task.occurrenceId);
    return occurrence ? <p className="mt-1 text-xs font-semibold text-trust">Originada da ocorrencia: {occurrence.type}</p> : null;
  };
  const CheckButton = ({ task }: { task: PendingTask }) => {
    const resolved = task.status === "resolvida";

    return (
      <button
        className={`inline-flex h-9 w-9 items-center justify-center rounded-md border shadow-sm transition focus:outline-none focus:ring-4 focus:ring-emerald-100 ${
          resolved
            ? "cursor-default border-emerald-100 bg-emerald-50 text-emerald-600"
            : "border-[#d2d2d7] bg-white text-slate-500 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
        }`}
        disabled={resolved || !onResolve}
        onClick={() => onResolve?.(task.id)}
        title={resolved ? "Pendencia concluida" : "Concluir pendencia"}
        type="button"
      >
        <CheckCircle2 size={18} />
      </button>
    );
  };

  const DeleteButton = ({ task }: { task: PendingTask }) => (
    <button
      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] bg-white text-slate-500 shadow-sm transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus:outline-none focus:ring-4 focus:ring-red-100"
      disabled={!onDelete}
      onClick={() => onDelete?.(task.id)}
      title="Excluir pendencia"
      type="button"
    >
      <Trash2 size={18} />
    </button>
  );

  const TaskActions = ({ task }: { task: PendingTask }) => (
    <div className="flex shrink-0 items-center gap-2">
      {onEdit && <button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] bg-white text-slate-500 shadow-sm transition hover:border-trust hover:text-trust" type="button" onClick={() => onEdit(task)} title="Editar pendencia"><Pencil size={17} /></button>}
      <CheckButton task={task} />
      <DeleteButton task={task} />
    </div>
  );

  if (items.length === 0) {
    return <div className="rounded-lg border border-dashed border-[#d2d2d7] px-4 py-8 text-center text-sm text-slate-500">Nenhuma pendencia encontrada.</div>;
  }

  if (table) {
    return (
      <>
        <div className="space-y-3 md:hidden">
          {items.map((task) => (
            <div key={task.id} className="rounded-lg border border-[#e8e8ed] bg-white/70 p-3">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold">{task.title}</p>
                <TaskActions task={task} />
              </div>
              <p className="mt-1 text-xs text-concrete-500">{projects.find((p) => p.id === task.projectId)?.name}</p>
              <OriginLabel task={task} />
              <p className="mt-1 text-xs text-concrete-500">{stages.find((s) => s.id === task.stageId)?.name} · {task.responsible}</p>
              <p className="mt-1 text-xs text-concrete-500">Prazo {formatDate(task.deadline)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone={priorityTone(task.priority)}>{task.priority}</Badge>
                <Badge tone={statusTone(task.status)}>{task.status}</Badge>
              </div>
            </div>
          ))}
        </div>
        <div className="hidden overflow-x-auto scrollbar-soft md:block">
          <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Titulo</th><th>Obra</th><th>Etapa</th><th>Responsavel</th><th>Prazo</th><th>Prioridade</th><th>Status</th><th className="text-right">Acao</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((task) => <tr key={task.id}><td className="py-3"><p className="font-semibold">{task.title}</p><OriginLabel task={task} /></td><td>{projects.find((p) => p.id === task.projectId)?.name}</td><td>{stages.find((s) => s.id === task.stageId)?.name}</td><td>{task.responsible}</td><td>{formatDate(task.deadline)}</td><td><Badge tone={priorityTone(task.priority)}>{task.priority}</Badge></td><td><Badge tone={statusTone(task.status)}>{task.status}</Badge></td><td className="text-right"><div className="flex justify-end"><TaskActions task={task} /></div></td></tr>)}
          </tbody>
          </table>
        </div>
      </>
    );
  }
  return (
    <div className="space-y-3">
      {items.map((task) => (
        <div key={task.id} className="rounded-lg border border-[#e8e8ed] bg-white/70 p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">{task.title}</p>
              <p className="text-xs text-slate-500">{projects.find((p) => p.id === task.projectId)?.name} · prazo {formatDate(task.deadline)}</p>
              <OriginLabel task={task} />
            </div>
            <TaskActions task={task} />
          </div>
          <div className="mt-2 flex gap-2">
            <Badge tone={priorityTone(task.priority)}>{task.priority}</Badge>
            <Badge tone={statusTone(task.status)}>{task.status}</Badge>
          </div>
        </div>
      ))}
    </div>
  );
}

function OccurrenceList({ items, tasks }: { items: Occurrence[]; tasks: PendingTask[] }) {
  return <div className="space-y-3">{items.map((item) => { const linkedTask = tasks.find((task) => task.id === item.pendingTaskId); return <div key={item.id} className="rounded-lg border border-[#e8e8ed] bg-white/70 p-3"><div className="flex justify-between gap-2"><Badge tone="red">{item.type}</Badge><Badge tone={statusTone(item.status)}>{item.status}</Badge></div><p className="mt-2 text-sm text-slate-700">{item.description}</p><p className="mt-1 text-xs font-semibold text-amber-700">{item.scheduleImpact}</p>{linkedTask && <p className="mt-2 text-xs font-semibold text-trust">Pendencia vinculada: {linkedTask.title} ({linkedTask.status})</p>}</div>;})}</div>;
}

function MaterialsTable({ items, onDelete, onEdit }: { items: MaterialReceived[]; onDelete?: (material: MaterialReceived) => void; onEdit?: (material: MaterialReceived) => void }) {
  const projects = useProjects();
  const AttachmentCell = ({ item }: { item: MaterialReceived }) => {
    const caption = item.attachmentCaption || item.attachmentName || item.simulatedReceipt || "Sem anexo";
    if (!item.attachmentDataUrl) return <span className="text-xs text-slate-500">{caption}</span>;
    return <a className="inline-flex max-w-56 items-center gap-2 rounded-md text-left text-sm font-semibold text-trust hover:underline" href={item.attachmentDataUrl} target="_blank" rel="noreferrer" title="Abrir anexo">
      {item.attachmentType?.startsWith("image/") ? <img className="h-10 w-10 shrink-0 rounded-md border border-[#e8e8ed] object-cover" src={item.attachmentDataUrl} alt="" /> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-blue-50"><FileText size={20} /></span>}
      <span className="min-w-0"><span className="block truncate">{caption}</span>{item.attachmentName && <span className="block truncate text-[11px] font-normal text-slate-500">{item.attachmentName}</span>}</span>
    </a>;
  };
  if (items.length === 0) return <div className="rounded-lg border border-dashed border-[#d2d2d7] px-4 py-8 text-center text-sm text-slate-500">Nenhum material cadastrado.</div>;
  return (
    <>
      <div className="space-y-3 md:hidden">
        {items.map((item) => (
          <div key={item.id} className="rounded-lg border border-[#e8e8ed] bg-white/70 p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{item.material}</p>
                <p className="mt-1 text-xs text-concrete-500">{item.quantity} {item.unit} · {item.supplier}</p>
                <p className="mt-1 text-xs text-concrete-500">{projects.find((p) => p.id === item.projectId)?.name}</p>
              </div>
              <AttachmentCell item={item} />
            </div>
            <p className="mt-3 text-xs text-concrete-500">Recebido em {formatDate(item.receivedAt)}</p>
            {(onEdit || onDelete) && <div className="mt-3 flex gap-2">{onEdit && <button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-trust hover:text-trust" type="button" onClick={() => onEdit(item)} title="Editar material"><Pencil size={17} /></button>}{onDelete && <button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-red-300 hover:text-red-700" type="button" onClick={() => onDelete(item)} title="Excluir material"><Trash2 size={17} /></button>}</div>}
          </div>
        ))}
      </div>
      <div className="hidden overflow-x-auto scrollbar-soft md:block">
        <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Material</th><th>Quantidade</th><th>Fornecedor</th><th>Data</th><th>Obra</th><th>Foto/nota</th>{(onEdit || onDelete) && <th className="text-right">Acoes</th>}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((item) => <tr key={item.id}><td className="py-3 font-semibold">{item.material}</td><td>{item.quantity} {item.unit}</td><td>{item.supplier}</td><td>{formatDate(item.receivedAt)}</td><td>{projects.find((p) => p.id === item.projectId)?.name}</td><td><AttachmentCell item={item} /></td>{(onEdit || onDelete) && <td><div className="flex justify-end gap-2">{onEdit && <button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-trust hover:text-trust" type="button" onClick={() => onEdit(item)} title="Editar material"><Pencil size={17} /></button>}{onDelete && <button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-red-300 hover:text-red-700" type="button" onClick={() => onDelete(item)} title="Excluir material"><Trash2 size={17} /></button>}</div></td>}</tr>)}
        </tbody>
        </table>
      </div>
    </>
  );
}

function PurchasesTable({ items }: { items: typeof purchases }) {
  const projects = useProjects();
  return (
    <>
      <div className="space-y-3 md:hidden">
        {items.map((item) => (
          <div key={item.id} className="rounded-lg border border-[#e8e8ed] bg-white/70 p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{item.name}</p>
                <p className="mt-1 text-xs text-concrete-500">{item.supplier} · {formatDate(item.date)}</p>
                <p className="mt-1 text-xs text-concrete-500">{projects.find((p) => p.id === item.projectId)?.name}</p>
              </div>
              <p className="shrink-0 font-semibold text-concrete-900">{formatCurrency(item.value)}</p>
            </div>
            <div className="mt-3">
              <Badge tone="blue">{item.category}</Badge>
            </div>
          </div>
        ))}
      </div>
      <div className="hidden overflow-x-auto scrollbar-soft md:block">
        <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Compra</th><th>Valor</th><th>Categoria</th><th>Fornecedor</th><th>Data</th><th>Obra</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((item) => <tr key={item.id}><td className="py-3 font-semibold">{item.name}</td><td>{formatCurrency(item.value)}</td><td><Badge tone="blue">{item.category}</Badge></td><td>{item.supplier}</td><td>{formatDate(item.date)}</td><td>{projects.find((p) => p.id === item.projectId)?.name}</td></tr>)}
        </tbody>
        </table>
      </div>
    </>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-concrete-50 p-3"><p className="text-xs font-semibold uppercase text-concrete-500">{label}</p><p className="mt-1 font-semibold text-concrete-900">{value}</p></div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm font-semibold text-slate-700"><span className="mb-2 block">{label}</span>{children}</label>;
}

function ActionButton({ icon: Icon, label, onClick, primary = false }: { icon: typeof Plus; label: string; onClick: () => void; primary?: boolean }) {
  return (
    <button className={`flex w-full items-center justify-center gap-2 rounded-md px-4 py-4 font-semibold shadow-sm transition ${primary ? "bg-trust text-white hover:bg-[#0077ed]" : "border border-[#d2d2d7] bg-white text-concrete-900 hover:border-trust hover:text-trust"}`} onClick={onClick}>
      <Icon size={20} />
      {label}
    </button>
  );
}
