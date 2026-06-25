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
  ChevronLeft,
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
import { createPortal } from "react-dom";
import { AppShell, Page } from "./components/AppShell";
import { getPhotoColor, PhotoTile } from "./components/PhotoTile";
import { Badge, Card, displayLabel, ProgressBar, SectionHeader, StatCard } from "./components/ui";
import {
  materialsReceived as seedMaterials,
  occurrences as seedOccurrences,
  pendingTasks,
  photos as seedPhotos,
  progressReports as seedReports,
  projects as seedProjects,
  purchases,
  stages as seedStages,
  users
} from "./data/mockData";
import { FinancialEntry, FinancialEntryStatus, FinancialEntryType, MaterialReceived, Occurrence, OccurrenceType, PendingTask, PhotoType, Priority, ProgressPhoto, ProgressReport, Project, ProjectStatus, Stage, StageStatus, TaskStatus, UserRole } from "./types";
import { formatCurrency, formatDate } from "./utils/formatters";

const today = "2026-06-18";

const ProjectsContext = createContext<Project[]>(seedProjects);
const useProjects = () => useContext(ProjectsContext);
const StagesContext = createContext<Stage[]>(seedStages);
const useStages = () => useContext(StagesContext);
const OccurrencesContext = createContext<Occurrence[]>(seedOccurrences);
const useOccurrences = () => useContext(OccurrencesContext);
const MaterialsContext = createContext<MaterialReceived[]>(seedMaterials);
const useMaterials = () => useContext(MaterialsContext);
const seedFinancialEntries: FinancialEntry[] = [
  { id: "f-income-1", projectId: "p1", type: "entrada", description: "Parcela recebida do cliente", category: "recebimento cliente", counterparty: "João Ribeiro", amount: 60000, date: "2026-06-10", status: "pago" },
  ...purchases.map((purchase) => ({ id: `f-${purchase.id}`, projectId: purchase.projectId, type: "saida" as const, description: purchase.name, category: purchase.category, counterparty: purchase.supplier, amount: purchase.value, date: purchase.date, status: "pago" as const }))
];

const statusTone = (status: string) => {
  if (status.includes("atras")) return "red";
  if (status.includes("conclu") || status.includes("resolvida")) return "green";
  if (status.includes("andamento") || status.includes("acompanhamento")) return "amber";
  return "gray";
};

const priorityTone = (priority: string) => (priority === "alta" ? "red" : priority === "media" ? "amber" : "green");

const stageProgressFromTasks = (tasks: PendingTask[], stageId: string) => {
  const stageTasks = tasks.filter((task) => task.stageId === stageId);
  if (stageTasks.length === 0) return 0;
  const resolvedTasks = stageTasks.filter((task) => task.status === "resolvida").length;
  return Math.round((resolvedTasks / stageTasks.length) * 100);
};

export default function App() {
  const [role, setRole] = useState<UserRole | null>(null);
  const [page, setPage] = useState<Page>("dashboard");
  const [projects, setProjects] = useState<Project[]>(seedProjects);
  const [stages, setStages] = useState<Stage[]>(seedStages);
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
    [projects, reports, stages]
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
    const task = tasks.find((item) => item.id === taskId);
    if (task?.status === "resolvida") {
      setTasks((currentTasks) => currentTasks.map((item) => item.id === taskId ? { ...item, status: "aberta", completionPhotoDataUrl: undefined, completionPhotoName: undefined } : item));
      return;
    }

    setTaskToResolveId(taskId);
  };

  const deleteTask = (taskId: string) => {
    setTaskToDeleteId(taskId);
  };

  const confirmResolveTask = (photo: { dataUrl: string; name: string }) => {
    if (!taskToResolveId) {
      return;
    }

    setTasks((currentTasks) => currentTasks.map((item) => (item.id === taskToResolveId ? { ...item, status: "resolvida", completionPhotoDataUrl: photo.dataUrl, completionPhotoName: photo.name } : item)));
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

  const saveStage = (stage: Stage) => {
    setStages((currentStages) => currentStages.some((item) => item.id === stage.id) ? currentStages.map((item) => item.id === stage.id ? stage : item) : [stage, ...currentStages]);
  };

  const deleteStage = (stageId: string) => {
    setStages((currentStages) => currentStages.filter((stage) => stage.id !== stageId));
    setReports((currentReports) => currentReports.filter((report) => report.stageId !== stageId));
    setPhotos((currentPhotos) => currentPhotos.filter((photo) => photo.stageId !== stageId));
    setTasks((currentTasks) => currentTasks.filter((task) => task.stageId !== stageId));
    setOccurrences((items) => items.filter((item) => item.stageId !== stageId));
  };

  const deleteProject = (projectId: string) => {
    const remainingProjects = projects.filter((project) => project.id !== projectId);
    setProjects(remainingProjects);
    setStages((currentStages) => currentStages.filter((stage) => stage.projectId !== projectId));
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
    <StagesContext.Provider value={stages}>
    <OccurrencesContext.Provider value={occurrences}>
    <MaterialsContext.Provider value={materials}>
    <>
      <AppShell role={role} page={page} setPage={setPage} onLogout={() => setRole(null)} onSwitchRole={switchRole}>
        {page === "dashboard" && <Dashboard reports={reports} photos={photos} tasks={tasks} helpers={helpers} onDeleteTask={deleteTask} onOpenPhoto={(photo) => setSelectedPhotoId(photo.id)} onResolveTask={resolveTask} onOpenProject={(id) => { setSelectedProjectId(id); setPage("project-detail"); }} />}
        {page === "projects" && <ProjectsList onDelete={deleteProject} onSave={saveProject} onOpen={(id) => { setSelectedProjectId(id); setPage("project-detail"); }} />}
        {page === "project-detail" && selectedProject && <ProjectDetail project={selectedProject} reports={reports} photos={photos} tasks={tasks} helpers={helpers} onDeleteStage={deleteStage} onDeleteTask={deleteTask} onOpenPhoto={(photo) => setSelectedPhotoId(photo.id)} onResolveTask={resolveTask} onSaveStage={saveStage} onSaveTask={saveTask} />}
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
          onConfirm={(photo) => { if (photo) confirmResolveTask(photo); }}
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
    </StagesContext.Provider>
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
          <h1 className="text-3xl font-semibold leading-tight text-concrete-900 sm:text-5xl">Acompanhe obras, fotos, pendências e custos em um só lugar.</h1>
          <p className="mt-4 max-w-lg text-base leading-7 text-concrete-500 sm:mt-5 sm:text-lg sm:leading-8">Planeje a obra no computador e registre a execução pelo celular, com tudo vinculado a etapas, datas e responsáveis.</p>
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

function ConfirmTaskModal({ action, task, onCancel, onConfirm }: { action: "resolve" | "delete"; task: PendingTask; onCancel: () => void; onConfirm: (photo?: { dataUrl: string; name: string }) => void }) {
  const projects = useProjects();
  const [completionPhoto, setCompletionPhoto] = useState<{ dataUrl: string; name: string } | null>(null);
  const [photoError, setPhotoError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDelete = action === "delete";
  const Icon = isDelete ? Trash2 : CheckCircle2;
  const title = isDelete ? "Excluir pendência?" : "Concluir pendência?";
  const description = isDelete ? "Confirme para remover esta pendência da lista." : "Anexe uma foto de confirmação para marcar esta atividade como resolvida.";
  const iconClassName = isDelete ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700";
  const confirmClassName = isDelete ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700";
  const confirmLabel = isDelete ? "Excluir" : "Confirmar";
  const canConfirm = isDelete || Boolean(completionPhoto);

  const setPhotoFromFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setPhotoError("Use uma imagem para confirmar a conclusão.");
      return;
    }

    setPhotoError("");
    const reader = new FileReader();
    reader.onload = () => setCompletionPhoto({ dataUrl: String(reader.result), name: file.name });
    reader.onerror = () => setPhotoError("Não foi possível carregar a foto.");
    reader.readAsDataURL(file);
  };

  const selectPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) setPhotoFromFile(file);
  };

  const capturePhoto = async () => {
    setPhotoError("");

    if (!Capacitor.isNativePlatform()) {
      fileInputRef.current?.click();
      return;
    }

    try {
      const image = await CapacitorCamera.getPhoto({
        quality: 78,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera
      });
      if (image.dataUrl) {
        setCompletionPhoto({ dataUrl: image.dataUrl, name: `confirmacao-${task.id}.jpg` });
      }
    } catch {
      setPhotoError("Captura cancelada ou permissão da câmera não concedida.");
    }
  };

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
        {!isDelete && (
          <div className="mt-4 rounded-lg border border-dashed border-[#d2d2d7] bg-concrete-50 p-3">
            {completionPhoto ? (
              <div className="flex items-center gap-3">
                <img className="h-20 w-20 rounded-md border border-[#e8e8ed] object-cover" src={completionPhoto.dataUrl} alt="Confirmação visual da atividade" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-concrete-900">{completionPhoto.name}</p>
                  <button className="mt-2 text-sm font-semibold text-red-700" type="button" onClick={() => { setCompletionPhoto(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}>Remover foto</button>
                </div>
              </div>
            ) : (
              <button className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md border border-[#d2d2d7] bg-white px-4 py-3 text-sm font-semibold text-concrete-900 hover:border-trust hover:text-trust" type="button" onClick={capturePhoto}>
                <Camera size={18} />
                Anexar foto obrigatória
              </button>
            )}
            <input ref={fileInputRef} className="hidden" accept="image/*" type="file" onChange={selectPhoto} />
            {photoError && <p className="mt-2 text-xs font-semibold text-red-700">{photoError}</p>}
          </div>
        )}
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <button className="rounded-md border border-[#d2d2d7] bg-white px-4 py-3 text-sm font-semibold text-concrete-900 shadow-sm transition hover:border-trust hover:text-trust" type="button" onClick={onCancel}>
            Cancelar
          </button>
          <button className={`flex items-center justify-center gap-2 rounded-md px-4 py-3 text-sm font-semibold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${confirmClassName}`} disabled={!canConfirm} type="button" onClick={() => onConfirm(completionPhoto ?? undefined)}>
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
      setActionMessage(error instanceof Error ? error.message : "Não foi possível salvar a foto.");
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
        setActionMessage("O compartilhamento não está disponível neste dispositivo. Use Salvar.");
        return;
      }

      await navigator.share(shareData);
      setActionMessage("Foto compartilhada.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setActionMessage(error instanceof Error ? error.message : "Não foi possível compartilhar a foto.");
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
          <button className="rounded-md p-2 text-slate-500 transition hover:bg-concrete-50 hover:text-concrete-900 focus:outline-none focus:ring-4 focus:ring-blue-100" type="button" onClick={onClose} aria-label="Fechar visualização">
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
              {actionMessage || (!hasOriginalFile ? "Arquivo original indisponível nesta foto demonstrativa." : "")}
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

type AttachmentPreview = {
  caption?: string;
  dataUrl: string;
  fileName?: string;
  mimeType?: string;
  subtitle?: string;
  title: string;
};

function AttachmentPreviewModal({ attachment, onClose }: { attachment: AttachmentPreview; onClose: () => void }) {
  const [actionMessage, setActionMessage] = useState("");
  const isImage = attachment.mimeType?.startsWith("image/") || attachment.dataUrl.startsWith("data:image/");
  const isPdf = attachment.mimeType === "application/pdf" || attachment.dataUrl.startsWith("data:application/pdf");
  const label = attachment.caption || attachment.fileName || attachment.title;

  const getAttachmentFile = async () => {
    const response = await fetch(attachment.dataUrl);
    const blob = await response.blob();
    const fallbackExtension = blob.type.split("/")[1]?.replace("jpeg", "jpg") || "bin";
    const safeLabel = label.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
    return new File([blob], attachment.fileName || `${safeLabel || "anexo"}.${fallbackExtension}`, { type: blob.type || attachment.mimeType || "application/octet-stream" });
  };

  const saveAttachment = async () => {
    try {
      const file = await getAttachmentFile();
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setActionMessage("Anexo salvo no dispositivo.");
    } catch {
      setActionMessage("Não foi possível salvar o anexo.");
    }
  };

  const shareAttachment = async () => {
    try {
      const file = await getAttachmentFile();
      const shareData = { files: [file], title: attachment.title, text: attachment.subtitle || attachment.title };
      if (!navigator.share || (navigator.canShare && !navigator.canShare(shareData))) {
        setActionMessage("O compartilhamento não está disponível neste dispositivo. Use Salvar.");
        return;
      }
      await navigator.share(shareData);
      setActionMessage("Anexo compartilhado.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setActionMessage("Não foi possível compartilhar o anexo.");
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal((
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-lg border border-[#e8e8ed] bg-white shadow-panel">
        <div className="flex items-center justify-between gap-3 border-b border-[#e8e8ed] px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-concrete-900">{attachment.title}</h2>
            {attachment.subtitle && <p className="text-sm text-slate-500">{attachment.subtitle}</p>}
          </div>
          <button className="rounded-md p-2 text-slate-500 transition hover:bg-concrete-50 hover:text-concrete-900 focus:outline-none focus:ring-4 focus:ring-blue-100" type="button" onClick={onClose} aria-label="Fechar visualização">
            <X size={20} />
          </button>
        </div>
        <div className="relative flex h-[56vh] min-h-72 items-end justify-start overflow-hidden bg-concrete-50 p-4">
          {isImage ? <img className="absolute inset-0 h-full w-full bg-slate-950 object-contain" src={attachment.dataUrl} alt={label} /> : isPdf ? <iframe className="absolute inset-0 h-full w-full border-0 bg-white" src={attachment.dataUrl} title={label} /> : <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-concrete-700"><FileText size={56} /><p className="max-w-sm truncate text-sm font-semibold">{attachment.fileName || label}</p></div>}
          {isImage && <div className="relative rounded-md bg-white/90 px-3 py-2 text-sm font-semibold text-concrete-900 shadow-sm backdrop-blur">{label}</div>}
        </div>
        <div className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap gap-2">
              <Badge tone={isImage ? "blue" : "gray"}>{isImage ? "imagem" : isPdf ? "pdf" : "arquivo"}</Badge>
              {attachment.fileName && <Badge>{attachment.fileName}</Badge>}
            </div>
            <p className="text-xs text-slate-500" aria-live="polite">{actionMessage}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#d2d2d7] bg-white px-3 py-2 text-sm font-semibold text-concrete-900 shadow-sm transition hover:border-trust hover:text-trust" type="button" onClick={saveAttachment}>
              <Download size={18} />
              Salvar
            </button>
            <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-trust px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700" type="button" onClick={shareAttachment}>
              <Share2 size={18} />
              Compartilhar
            </button>
          </div>
        </div>
      </div>
    </div>
  ), document.body);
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
  const [photoProjectFilter, setPhotoProjectFilter] = useState("all");
  const activeProjects = projects.filter((project) => project.status === "em andamento").length;
  const lateProjects = projects.filter((project) => project.status === "atrasada").length;
  const openTasks = tasks.filter((task) => task.status !== "resolvida").length;
  const activeOccurrencesList = occurrences.filter((occurrence) => occurrence.status !== "resolvida" && projects.some((project) => project.id === occurrence.projectId));
  const openOccurrencesCount = activeOccurrencesList.filter((occurrence) => occurrence.status === "aberta").length;
  const monitoringOccurrencesCount = activeOccurrencesList.filter((occurrence) => occurrence.status === "em acompanhamento").length;
  const occurrencesHelper = `${openOccurrencesCount} ${openOccurrencesCount === 1 ? "aberta" : "abertas"}, ${monitoringOccurrencesCount} em acompanhamento`;
  const activeCostProjects = projects.filter((project) => project.status !== "concluida");
  const planned = activeCostProjects.reduce((sum, project) => sum + project.plannedBudget, 0);
  const spent = activeCostProjects.reduce((sum, project) => sum + project.currentSpend, 0);
  const consumedBudget = planned > 0 ? Math.round((spent / planned) * 100) : 0;
  const filteredReports = reports.filter((report) => reportProjectFilter === "all" || report.projectId === reportProjectFilter).slice(0, 3);
  const filteredPhotos = photos.filter((photo) => photoProjectFilter === "all" || photo.projectId === photoProjectFilter).slice(0, 2);

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-6">
        <StatCard className="xl:col-span-2" icon={Building2} label="Obras em andamento" value={String(activeProjects)} />
        <StatCard className="xl:col-span-2" icon={AlertTriangle} label="Obras atrasadas" value={String(lateProjects)} />
        <StatCard className="xl:col-span-2" icon={ClipboardList} label="Pendências abertas" value={String(openTasks)} />
        <StatCard
          className="xl:col-span-3"
          contentClassName="flex flex-wrap items-baseline gap-x-3 gap-y-1"
          helperClassName="text-sm font-semibold text-slate-500"
          icon={HardHat}
          label="Ocorrências"
          value={String(activeOccurrencesList.length)}
          valueClassName="text-2xl font-bold text-concrete-900"
          helper={`(${occurrencesHelper})`}
        />
        <StatCard
          className="xl:col-span-3"
          contentClassName="flex flex-wrap items-baseline gap-x-3 gap-y-1"
          helperClassName="text-lg font-semibold text-slate-700"
          icon={DollarSign}
          label={
            <span className="inline-flex items-center gap-2">
              Custo previsto x realizado
              <Badge tone="green">Obras ativas</Badge>
            </span>
          }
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
          <div className="scrollbar-none grid max-h-[420px] gap-3 overflow-y-auto pr-1">
            {projects.slice(0, 4).map((project) => <ProjectRow key={project.id} project={project} onOpen={onOpenProject} />)}
          </div>
        </Card>
        <Card className="p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-trust">
              <AlertTriangle size={20} />
            </div>
            <h2 className="text-base font-bold text-slate-500">Pendências urgentes</h2>
          </div>
          <TasksList className="scrollbar-none max-h-[420px] overflow-y-auto pr-1" items={tasks.filter((task) => task.status !== "resolvida" && (task.priority === "alta" || task.status === "aberta")).slice(0, 4)} onDelete={onDeleteTask} onResolve={onResolveTask} />
        </Card>
      </div>
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-trust">
                <ClipboardList size={20} />
              </div>
              <h2 className="text-base font-bold text-slate-500">Últimos registros</h2>
            </div>
            <select className="rounded-md border border-[#d2d2d7] bg-white px-3 py-2 text-sm font-semibold text-concrete-700 shadow-sm outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100" value={reportProjectFilter} onChange={(event) => setReportProjectFilter(event.target.value)}>
              <option value="all">Todas as obras</option>
              {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
          </div>
          <div className="scrollbar-none max-h-[420px] overflow-y-auto pl-3 pr-1">
            <Timeline reports={filteredReports} helpers={helpers} />
          </div>
        </Card>
        <Card className="p-4 sm:p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-trust">
                <Camera size={20} />
              </div>
              <h2 className="text-base font-bold text-slate-500">Últimas fotos</h2>
            </div>
            <select className="rounded-md border border-[#d2d2d7] bg-white px-3 py-2 text-sm font-semibold text-concrete-700 shadow-sm outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100" value={photoProjectFilter} onChange={(event) => setPhotoProjectFilter(event.target.value)}>
              <option value="all">Todas as obras</option>
              {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
          </div>
          <div className="scrollbar-none max-h-[420px] space-y-3 overflow-y-auto pr-1">
            {filteredPhotos.map((photo) => <PhotoTile key={photo.id} photo={photo} project={helpers.project(photo.projectId)} stage={helpers.stage(photo.stageId)} report={helpers.report(photo.reportId)} compact onOpen={onOpenPhoto} />)}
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
        <div className="flex justify-end">
          <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-trust px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0077ed]" type="button" onClick={openCreateForm}>
            <Plus size={18} />
            Nova obra
          </button>
        </div>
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
                <Info label="Início" value={formatDate(project.startDate)} />
                <Info label="Entrega prevista" value={formatDate(project.deliveryForecast)} />
                <Info label="Orçamento" value={formatCurrency(project.plannedBudget)} />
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
          <button className="rounded-md p-2 text-slate-500 transition hover:bg-concrete-50 hover:text-concrete-900" type="button" onClick={onCancel} aria-label="Fechar formulário"><X size={20} /></button>
        </div>
        <form className="space-y-5 p-4 sm:p-5" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome da obra"><input className={inputClassName} required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field label="Cliente"><input className={inputClassName} required value={form.client} onChange={(event) => setForm({ ...form, client: event.target.value })} /></Field>
            <div className="sm:col-span-2"><Field label="Endereço"><input className={inputClassName} required value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></Field></div>
            <Field label="Status"><select className={inputClassName} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as ProjectStatus })}>{["planejada", "em andamento", "atrasada", "concluida"].map((status) => <option key={status} value={status}>{displayLabel(status)}</option>)}</select></Field>
            <Field label="Responsável"><select className={inputClassName} value={form.foremanId} onChange={(event) => setForm({ ...form, foremanId: event.target.value })}>{users.filter((user) => user.role === "foreman").map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</select></Field>
            <Field label="Data de início"><input className={inputClassName} required type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} /></Field>
            <Field label="Previsão de entrega"><input className={inputClassName} required type="date" value={form.deliveryForecast} onChange={(event) => setForm({ ...form, deliveryForecast: event.target.value })} /></Field>
            <Field label="Orçamento previsto"><input className={inputClassName} min="0" required type="number" value={form.plannedBudget} onChange={(event) => setForm({ ...form, plannedBudget: Number(event.target.value) })} /></Field>
            <Field label="Gasto atual"><input className={inputClassName} min="0" required type="number" value={form.currentSpend} onChange={(event) => setForm({ ...form, currentSpend: Number(event.target.value) })} /></Field>
            <Field label="Avanço realizado (%)"><input className={inputClassName} min="0" max="100" required type="number" value={form.progress} onChange={(event) => setForm({ ...form, progress: Number(event.target.value) })} /></Field>
            <Field label="Avanço planejado (%)"><input className={inputClassName} min="0" max="100" required type="number" value={form.plannedProgress} onChange={(event) => setForm({ ...form, plannedProgress: Number(event.target.value) })} /></Field>
          </div>
          <div className="flex flex-col-reverse gap-2 border-t border-[#e8e8ed] pt-4 sm:flex-row sm:justify-end">
            <button className="min-h-11 rounded-md border border-[#d2d2d7] bg-white px-4 py-2 text-sm font-semibold text-concrete-900" type="button" onClick={onCancel}>Cancelar</button>
            <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-trust px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0077ed]" type="submit"><Save size={18} />{project ? "Salvar alterações" : "Criar obra"}</button>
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
        <div className="flex items-start gap-3"><div className="rounded-lg bg-red-50 p-2 text-red-700"><Trash2 size={20} /></div><div><h2 id="delete-project-title" className="text-lg font-bold">Excluir obra?</h2><p className="mt-1 text-sm text-slate-600">A obra <strong>{project.name}</strong> e seus registros vinculados serão removidos desta sessão.</p></div></div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2"><button className="rounded-md border border-[#d2d2d7] bg-white px-4 py-3 text-sm font-semibold" type="button" onClick={onCancel}>Cancelar</button><button className="inline-flex items-center justify-center gap-2 rounded-md bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700" type="button" onClick={onConfirm}><Trash2 size={18} />Excluir obra</button></div>
      </div>
    </div>
  );
}

function FormModal({ title, submitLabel, children, onCancel, onSubmit }: { title: string; submitLabel: string; children: ReactNode; onCancel: () => void; onSubmit: (event: FormEvent) => void }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true">
    <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#e8e8ed] bg-white shadow-panel">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e8e8ed] bg-white px-4 py-3 sm:px-5"><h2 className="text-lg font-bold">{title}</h2><button className="rounded-md p-2 text-slate-500 hover:bg-concrete-50" type="button" onClick={onCancel} aria-label="Fechar formulário"><X size={20} /></button></div>
      <form className="space-y-5 p-4 sm:p-5" onSubmit={onSubmit}>{children}<div className="flex flex-col-reverse gap-2 border-t border-[#e8e8ed] pt-4 sm:flex-row sm:justify-end"><button className="min-h-11 rounded-md border border-[#d2d2d7] px-4 py-2 text-sm font-semibold" type="button" onClick={onCancel}>Cancelar</button><button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-trust px-4 py-2 text-sm font-semibold text-white" type="submit"><Save size={18} />{submitLabel}</button></div></form>
    </div>
  </div>;
}

function ConfirmEntityDeleteModal({ entityName, itemName, onCancel, onConfirm }: { entityName: string; itemName: string; onCancel: () => void; onConfirm: () => void }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true"><div className="w-full max-w-md rounded-lg border border-[#e8e8ed] bg-white p-5 shadow-panel"><div className="flex items-start gap-3"><div className="rounded-lg bg-red-50 p-2 text-red-700"><Trash2 size={20} /></div><div><h2 className="text-lg font-bold">Excluir {entityName}?</h2><p className="mt-1 text-sm text-slate-600">Confirme para remover <strong>{itemName}</strong>.</p></div></div><div className="mt-5 grid gap-2 sm:grid-cols-2"><button className="rounded-md border border-[#d2d2d7] px-4 py-3 text-sm font-semibold" type="button" onClick={onCancel}>Cancelar</button><button className="inline-flex items-center justify-center gap-2 rounded-md bg-red-600 px-4 py-3 text-sm font-semibold text-white" type="button" onClick={onConfirm}><Trash2 size={18} />Excluir</button></div></div></div>;
}

function ProjectDetail({ project, reports, photos, tasks, helpers, onDeleteStage, onDeleteTask, onOpenPhoto, onResolveTask, onSaveStage, onSaveTask }: ScreenProps & { project: Project; tasks: PendingTask[]; onDeleteStage: (id: string) => void; onDeleteTask: (id: string) => void; onOpenPhoto: (photo: ProgressPhoto) => void; onResolveTask: (id: string) => void; onSaveStage: (stage: Stage) => void; onSaveTask: (task: PendingTask) => void }) {
  const stages = useStages();
  const occurrences = useOccurrences();
  const materials = useMaterials();
  const [editingStage, setEditingStage] = useState<Stage | null>(null);
  const [stageFormOpen, setStageFormOpen] = useState(false);
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [stageTaskFormOpen, setStageTaskFormOpen] = useState(false);
  const [stageToDelete, setStageToDelete] = useState<Stage | null>(null);
  const projectStages = stages
    .filter((stage) => stage.projectId === project.id)
    .map((stage) => ({ ...stage, progress: stageProgressFromTasks(tasks, stage.id) }))
    .sort((a, b) => a.plannedStart.localeCompare(b.plannedStart));
  const selectedStage = projectStages.find((stage) => stage.id === selectedStageId);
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
          <Info label="Avanço geral" value={`${project.progress}%`} />
          <Info label="Orçamento previsto" value={formatCurrency(project.plannedBudget)} />
          <Info label="Total gasto" value={formatCurrency(project.currentSpend)} />
          <Info label="Saldo restante" value={formatCurrency(project.plannedBudget - project.currentSpend)} />
        </div>
      </Card>
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-[minmax(0,2.4fr)_minmax(280px,0.6fr)]">
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Cronograma por etapas" action={<button className="inline-flex min-h-10 items-center gap-2 rounded-md bg-trust px-3 py-2 text-sm font-semibold text-white" type="button" onClick={() => { setEditingStage(null); setStageFormOpen(true); }}><Plus size={18} />Nova etapa</button>} />
          <StageTable items={projectStages} onOpen={(stage) => setSelectedStageId(stage.id)} />
        </Card>
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Últimos registros de avanço" />
          <Timeline reports={projectReports} helpers={helpers} />
        </Card>
      </div>
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-3">
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Fotos recentes" />
          <div className="space-y-3">{projectPhotos.slice(0, 2).map((photo) => <PhotoTile key={photo.id} photo={photo} project={project} stage={helpers.stage(photo.stageId)} report={helpers.report(photo.reportId)} compact onOpen={onOpenPhoto} />)}</div>
        </Card>
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Pendências abertas" />
          <TasksList items={projectTasks} onDelete={onDeleteTask} onResolve={onResolveTask} />
        </Card>
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Ocorrências" />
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
      {stageFormOpen && <StageFormModal project={project} stage={editingStage} onCancel={() => setStageFormOpen(false)} onSave={(stage) => { onSaveStage(stage); setStageFormOpen(false); }} />}
      {selectedStage && <StageDetailModal onClose={() => setSelectedStageId(null)} onCreateTask={() => setStageTaskFormOpen(true)} onDeleteStage={() => setStageToDelete(selectedStage)} onEditStage={() => { setEditingStage(selectedStage); setStageFormOpen(true); }} onDeleteTask={onDeleteTask} onResolveTask={onResolveTask} project={project} stage={selectedStage} tasks={tasks.filter((task) => task.stageId === selectedStage.id)} />}
      {stageTaskFormOpen && selectedStage && <TaskFormModal isNew task={{ id: `t-${Date.now()}`, title: "", projectId: project.id, stageId: selectedStage.id, responsible: selectedStage.responsible, deadline: selectedStage.plannedEnd, priority: "media", status: "aberta" }} onCancel={() => setStageTaskFormOpen(false)} onSave={(task) => { onSaveTask({ ...task, projectId: project.id, stageId: selectedStage.id }); setStageTaskFormOpen(false); }} />}
      {stageToDelete && <ConfirmEntityDeleteModal entityName="etapa" itemName={stageToDelete.name} onCancel={() => setStageToDelete(null)} onConfirm={() => { onDeleteStage(stageToDelete.id); setStageToDelete(null); }} />}
    </div>
  );
}

function StageDetailModal({ onClose, onCreateTask, onDeleteStage, onDeleteTask, onEditStage, onResolveTask, project, stage, tasks }: { onClose: () => void; onCreateTask: () => void; onDeleteStage: () => void; onDeleteTask: (id: string) => void; onEditStage: () => void; onResolveTask: (id: string) => void; project: Project; stage: Stage; tasks: PendingTask[] }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-[#e8e8ed] bg-white shadow-panel">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#e8e8ed] bg-white px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase text-trust">{project.name}</p>
            <h2 className="truncate text-lg font-bold text-concrete-900">{stage.name}</h2>
          </div>
          <button className="rounded-md p-2 text-slate-500 transition hover:bg-concrete-50 hover:text-concrete-900" type="button" onClick={onClose} aria-label="Fechar etapa"><X size={20} /></button>
        </div>
        <div className="space-y-5 p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Info label="Início previsto" value={formatDate(stage.plannedStart)} />
            <Info label="Fim previsto" value={formatDate(stage.plannedEnd)} />
            <Info label="Responsável" value={stage.responsible} />
            <div className="rounded-lg bg-concrete-50 p-3">
              <p className="text-xs font-semibold uppercase text-concrete-500">Status</p>
              <div className="mt-1"><Badge tone={statusTone(stage.status)}>{stage.status}</Badge></div>
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-concrete-900">Planejado x realizado</p>
            <ProgressBar value={stage.progress} compare={stage.plannedProgress} />
          </div>
          <div className="flex flex-col gap-2 border-y border-[#e8e8ed] py-4 sm:flex-row sm:justify-between">
            <div className="flex gap-2">
              <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#d2d2d7] bg-white px-3 py-2 text-sm font-semibold text-concrete-900 shadow-sm transition hover:border-trust hover:text-trust" type="button" onClick={onEditStage}><Pencil size={17} />Editar etapa</button>
              <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#d2d2d7] bg-white px-3 py-2 text-sm font-semibold text-red-700 shadow-sm transition hover:border-red-300 hover:bg-red-50" type="button" onClick={onDeleteStage}><Trash2 size={17} />Excluir etapa</button>
            </div>
            <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-trust px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0077ed]" type="button" onClick={onCreateTask}><Plus size={18} />Nova tarefa</button>
          </div>
          <div>
            <SectionHeader title="Tarefas internas da etapa" />
            <TasksList emptyLabel="Nenhuma tarefa cadastrada nesta etapa." items={tasks} onDelete={onDeleteTask} onResolve={onResolveTask} />
          </div>
        </div>
      </div>
    </div>
  );
}

function StageFormModal({ project, stage, onCancel, onSave }: { project: Project; stage: Stage | null; onCancel: () => void; onSave: (stage: Stage) => void }) {
  const [form, setForm] = useState<Stage>(stage ?? {
    id: `s-${Date.now()}`,
    projectId: project.id,
    name: "",
    plannedStart: project.startDate || today,
    plannedEnd: project.deliveryForecast || today,
    progress: 0,
    plannedProgress: 0,
    status: "nao iniciada",
    responsible: ""
  });
  const inputClassName = "w-full rounded-md border border-[#d2d2d7] bg-white px-3 py-2.5 text-sm outline-none focus:border-trust focus:ring-4 focus:ring-blue-100";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave({ ...form, projectId: project.id });
  };

  return <FormModal title={stage ? "Editar etapa" : "Nova etapa do cronograma"} submitLabel={stage ? "Salvar alterações" : "Criar etapa"} onCancel={onCancel} onSubmit={submit}>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><Field label="Nome da etapa"><input className={inputClassName} required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field></div>
      <Field label="Início previsto"><input className={inputClassName} required type="date" value={form.plannedStart} onChange={(event) => setForm({ ...form, plannedStart: event.target.value })} /></Field>
      <Field label="Fim previsto"><input className={inputClassName} required type="date" value={form.plannedEnd} onChange={(event) => setForm({ ...form, plannedEnd: event.target.value })} /></Field>
      <Field label="Responsável"><input className={inputClassName} required value={form.responsible} onChange={(event) => setForm({ ...form, responsible: event.target.value })} /></Field>
      <Field label="Status"><select className={inputClassName} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as StageStatus })}>{["nao iniciada", "em andamento", "atrasada", "concluida"].map((value) => <option key={value} value={value}>{displayLabel(value)}</option>)}</select></Field>
      <div>
        <p className="mb-2 block text-sm font-semibold text-slate-700">Avanço realizado (%)</p>
        <div className="rounded-md border border-[#d2d2d7] bg-concrete-50 px-3 py-2.5 text-sm font-semibold text-concrete-900">{form.progress}%</div>
      </div>
      <Field label="Avanço planejado (%)"><input className={inputClassName} min="0" max="100" required type="number" value={form.plannedProgress} onChange={(event) => setForm({ ...form, plannedProgress: Number(event.target.value) })} /></Field>
    </div>
  </FormModal>;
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
      <SectionHeader title="Pendências" action={<div className="flex flex-wrap justify-end gap-2">
        <select
          aria-label="Filtrar pendências por obra"
          className="w-full rounded-md border border-[#d2d2d7] bg-white px-3 py-2 text-sm font-semibold text-concrete-700 shadow-sm outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100 sm:w-auto sm:max-w-52"
          value={projectFilter}
          onChange={(event) => setProjectFilter(event.target.value)}
        >
          <option value="all">Todas as obras</option>
          {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
        <button className="inline-flex min-h-10 items-center gap-2 rounded-md bg-trust px-3 py-2 text-sm font-semibold text-white" type="button" onClick={() => { setEditingTask(null); setFormOpen(true); }}><Plus size={18} />Nova pendência</button>
      </div>} />
      <TasksList items={filteredTasks} table onDelete={onDeleteTask} onEdit={(task) => { setEditingTask(task); setFormOpen(true); }} onResolve={onResolveTask} />
      {formOpen && <TaskFormModal task={editingTask} onCancel={() => setFormOpen(false)} onSave={(task) => { onSaveTask(task); setFormOpen(false); }} />}
    </Card>
  );
}

function TaskFormModal({ task, isNew = false, onCancel, onSave }: { task: PendingTask | null; isNew?: boolean; onCancel: () => void; onSave: (task: PendingTask) => void }) {
  const projects = useProjects();
  const stages = useStages();
  const initialProjectId = task?.projectId ?? projects[0]?.id ?? "";
  const [form, setForm] = useState<PendingTask>(task ?? { id: `t-${Date.now()}`, title: "", projectId: initialProjectId, stageId: stages.find((stage) => stage.projectId === initialProjectId)?.id ?? "", responsible: "", deadline: today, priority: "media", status: "aberta" });
  const availableStages = stages.filter((stage) => stage.projectId === form.projectId);
  const inputClassName = "w-full rounded-md border border-[#d2d2d7] bg-white px-3 py-2.5 text-sm outline-none focus:border-trust focus:ring-4 focus:ring-blue-100";
  const creating = isNew || !task;
  return <FormModal title={creating ? "Nova pendência" : "Editar pendência"} submitLabel={creating ? "Criar pendência" : "Salvar alterações"} onCancel={onCancel} onSubmit={(event) => { event.preventDefault(); onSave(form); }}>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><Field label="Título"><input className={inputClassName} required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field></div>
      <Field label="Obra"><select className={inputClassName} required value={form.projectId} onChange={(event) => { const projectId = event.target.value; setForm({ ...form, projectId, stageId: stages.find((stage) => stage.projectId === projectId)?.id ?? "" }); }}>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></Field>
      <Field label="Etapa"><select className={inputClassName} required value={form.stageId} onChange={(event) => setForm({ ...form, stageId: event.target.value })}>{availableStages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}</select></Field>
      <Field label="Responsável"><input className={inputClassName} required value={form.responsible} onChange={(event) => setForm({ ...form, responsible: event.target.value })} /></Field>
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
      <SectionHeader title="Ocorrências" action={<button className="inline-flex min-h-10 items-center gap-2 rounded-md bg-trust px-3 py-2 text-sm font-semibold text-white" type="button" onClick={() => { setEditingOccurrence(null); setFormOpen(true); }}><Plus size={18} />Nova ocorrência</button>} />
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
      {visibleOccurrences.map((occurrence) => {
        const linkedTasks = tasks.filter((task) => task.occurrenceId === occurrence.id || task.id === occurrence.pendingTaskId);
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
          {linkedTasks.length > 0 && <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-3"><p className="text-xs font-semibold uppercase text-trust">Pendências vinculadas</p><div className="mt-2 space-y-2">{linkedTasks.map((task) => <div key={task.id} className="flex items-center justify-between gap-3"><p className="text-sm font-semibold text-concrete-900">{task.title}</p><Badge tone={statusTone(task.status)}>{task.status}</Badge></div>)}</div></div>}
          <button className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-trust transition hover:bg-blue-100" type="button" onClick={() => setOccurrenceForTask(occurrence)}><ClipboardList size={18} />Gerar pendência</button>
          <div className="mt-4 flex gap-2"><button className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#d2d2d7] px-3 py-2 text-sm font-semibold hover:border-trust hover:text-trust" type="button" onClick={() => { setEditingOccurrence(occurrence); setFormOpen(true); }}><Pencil size={17} />Editar</button><button className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-700" type="button" onClick={() => setOccurrenceToDelete(occurrence)} aria-label="Excluir ocorrência"><Trash2 size={18} /></button></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {occurrence.photoIds.map((id) => {
              const photo = photos.find((item) => item.id === id);
              return photo ? <PhotoTile key={id} photo={photo} project={helpers.project(photo.projectId)} stage={helpers.stage(photo.stageId)} report={helpers.report(photo.reportId)} compact onOpen={onOpenPhoto} /> : null;
            })}
          </div>
        </Card>
      );})}
      {visibleOccurrences.length === 0 && <Card className="p-6 text-center text-sm text-slate-500 lg:col-span-2">Nenhuma ocorrência cadastrada.</Card>}
      </div>
      {formOpen && <OccurrenceFormModal occurrence={editingOccurrence} onCancel={() => setFormOpen(false)} onSave={(occurrence) => { onSave(occurrence); setFormOpen(false); }} />}
      {occurrenceForTask && <TaskFormModal isNew task={{ id: `t-${Date.now()}`, title: `Resolver: ${displayLabel(occurrenceForTask.type)}`, projectId: occurrenceForTask.projectId, stageId: occurrenceForTask.stageId, responsible: helpers.stage(occurrenceForTask.stageId)?.responsible ?? "", deadline: today, priority: "alta", status: "aberta", occurrenceId: occurrenceForTask.id }} onCancel={() => setOccurrenceForTask(null)} onSave={(task) => { onLinkTask(occurrenceForTask.id, task); setOccurrenceForTask(null); }} />}
      {occurrenceToDelete && <ConfirmEntityDeleteModal entityName="ocorrência" itemName={String(displayLabel(occurrenceToDelete.type))} onCancel={() => setOccurrenceToDelete(null)} onConfirm={() => { onDelete(occurrenceToDelete.id); setOccurrenceToDelete(null); }} />}
    </div>
  );
}

function OccurrenceFormModal({ occurrence, onCancel, onSave }: { occurrence: Occurrence | null; onCancel: () => void; onSave: (occurrence: Occurrence) => void }) {
  const projects = useProjects();
  const stages = useStages();
  const initialProjectId = occurrence?.projectId ?? projects[0]?.id ?? "";
  const [form, setForm] = useState<Occurrence>(occurrence ?? { id: `o-${Date.now()}`, type: "problema tecnico", projectId: initialProjectId, stageId: stages.find((stage) => stage.projectId === initialProjectId)?.id ?? "", description: "", scheduleImpact: "", photoIds: [], status: "aberta" });
  const availableStages = stages.filter((stage) => stage.projectId === form.projectId);
  const inputClassName = "w-full rounded-md border border-[#d2d2d7] bg-white px-3 py-2.5 text-sm outline-none focus:border-trust focus:ring-4 focus:ring-blue-100";
  const occurrenceTypes: OccurrenceType[] = ["chuva", "falta de material", "erro de execucao", "retrabalho", "atraso de fornecedor", "problema tecnico"];
  return <FormModal title={occurrence ? "Editar ocorrência" : "Nova ocorrência"} submitLabel={occurrence ? "Salvar alterações" : "Criar ocorrência"} onCancel={onCancel} onSubmit={(event) => { event.preventDefault(); onSave(form); }}><div className="grid gap-4 sm:grid-cols-2">
    <Field label="Tipo"><select className={inputClassName} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as OccurrenceType })}>{occurrenceTypes.map((value) => <option key={value} value={value}>{displayLabel(value)}</option>)}</select></Field>
    <Field label="Status"><select className={inputClassName} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as Occurrence["status"] })}>{["aberta", "em acompanhamento", "resolvida"].map((value) => <option key={value} value={value}>{displayLabel(value)}</option>)}</select></Field>
    <Field label="Obra"><select className={inputClassName} required value={form.projectId} onChange={(event) => { const projectId = event.target.value; setForm({ ...form, projectId, stageId: stages.find((stage) => stage.projectId === projectId)?.id ?? "" }); }}>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></Field>
    <Field label="Etapa"><select className={inputClassName} required value={form.stageId} onChange={(event) => setForm({ ...form, stageId: event.target.value })}>{availableStages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}</select></Field>
    <div className="sm:col-span-2"><Field label="Descrição"><textarea className={`${inputClassName} min-h-24`} required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field></div>
    <div className="sm:col-span-2"><Field label="Impacto no cronograma"><textarea className={`${inputClassName} min-h-20`} required value={form.scheduleImpact} onChange={(event) => setForm({ ...form, scheduleImpact: event.target.value })} /></Field></div>
  </div></FormModal>;
}

function Materials({ onDelete, onSave }: { onDelete: (id: string) => void; onSave: (material: MaterialReceived) => void }) {
  const projects = useProjects();
  const materials = useMaterials();
  const [projectFilter, setProjectFilter] = useState("all");
  const [periodMode, setPeriodMode] = useState<"monthly" | "accumulated">("monthly");
  const [monthFilter, setMonthFilter] = useState(today.slice(0, 7));
  const [editingMaterial, setEditingMaterial] = useState<MaterialReceived | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [materialToDelete, setMaterialToDelete] = useState<MaterialReceived | null>(null);
  const [exportMessage, setExportMessage] = useState("");
  const visibleMaterials = materials.filter((material) =>
    projects.some((project) => project.id === material.projectId) &&
    (projectFilter === "all" || material.projectId === projectFilter) &&
    (periodMode === "accumulated" || material.receivedAt.startsWith(monthFilter))
  );
  const exportRows = visibleMaterials.map((material) => ({
    Data: formatDate(material.receivedAt),
    Material: material.material,
    Quantidade: material.quantity,
    Unidade: material.unit,
    Fornecedor: material.supplier,
    Obra: projects.find((project) => project.id === material.projectId)?.name ?? "",
    Anexo: material.attachmentCaption || material.attachmentName || material.simulatedReceipt || ""
  }));

  const saveExport = async (blob: Blob, fileName: string) => {
    if (Capacitor.isNativePlatform()) {
      const dataUrl = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(reader.error); reader.readAsDataURL(blob); });
      await Filesystem.writeFile({ path: `ObraCheck/Relatórios/${fileName}`, data: dataUrl.split(",")[1], directory: Directory.Documents, recursive: true });
      setExportMessage(`Arquivo salvo em Documentos/ObraCheck/Relatórios/${fileName}.`);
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

  const exportExcel = async () => {
    const ExcelJS = await import("exceljs");
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Materiais");
    worksheet.columns = [
      { header: "Data", key: "Data", width: 14 },
      { header: "Material", key: "Material", width: 28 },
      { header: "Quantidade", key: "Quantidade", width: 14 },
      { header: "Unidade", key: "Unidade", width: 12 },
      { header: "Fornecedor", key: "Fornecedor", width: 24 },
      { header: "Obra", key: "Obra", width: 30 },
      { header: "Anexo", key: "Anexo", width: 28 }
    ];
    worksheet.addRows(exportRows);
    worksheet.getRow(1).font = { bold: true };
    await saveExport(new Blob([await workbook.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `materiais-${periodMode === "monthly" ? monthFilter : "acumulado"}.xlsx`);
  };

  const exportPdf = async () => {
    const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
    const document = new jsPDF({ orientation: "landscape" });
    document.setFontSize(16);
    document.text("Relatório de materiais - ObraCheck", 14, 16);
    autoTable(document, { startY: 24, head: [["Data", "Material", "Quantidade", "Unidade", "Fornecedor", "Obra", "Anexo"]], body: exportRows.map((row) => [row.Data, row.Material, row.Quantidade, row.Unidade, row.Fornecedor, row.Obra, row.Anexo]), styles: { fontSize: 8 }, headStyles: { fillColor: [0, 113, 227] } });
    await saveExport(document.output("blob"), `materiais-${periodMode === "monthly" ? monthFilter : "acumulado"}.pdf`);
  };

  return (
    <Card className="p-4 sm:p-5">
      <div className="mb-5 grid gap-3 xl:grid-cols-[minmax(240px,1fr)_minmax(260px,0.8fr)_auto_auto] xl:items-end">
        <Field label="Obra"><select className="w-full rounded-md border border-[#d2d2d7] bg-white px-3 py-3 text-sm font-semibold" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="all">Todas as obras</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></Field>
        <PeriodFilter mode={periodMode} month={monthFilter} onModeChange={setPeriodMode} onMonthChange={setMonthFilter} />
        <Field label="Exportar para"><div className="flex gap-2"><button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#d2d2d7] px-3 py-2 text-sm font-semibold hover:border-trust hover:text-trust disabled:opacity-50" disabled={visibleMaterials.length === 0} type="button" onClick={exportExcel}><FileSpreadsheet size={18} />Excel</button><button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#d2d2d7] px-3 py-2 text-sm font-semibold hover:border-trust hover:text-trust disabled:opacity-50" disabled={visibleMaterials.length === 0} type="button" onClick={exportPdf}><FileText size={18} />PDF</button></div></Field>
        <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-trust px-4 py-2 text-sm font-semibold text-white xl:mb-0.5" type="button" onClick={() => { setEditingMaterial(null); setFormOpen(true); }}><Plus size={18} />Novo material</button>
      </div>
      {exportMessage && <p className="mb-3 text-xs font-semibold text-emerald-700" aria-live="polite">{exportMessage}</p>}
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
      setFileError("O arquivo deve ter no máximo 10 MB.");
      return;
    }
    setFileError("");
    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, attachmentDataUrl: String(reader.result), attachmentName: file.name, attachmentType: file.type }));
    reader.readAsDataURL(file);
  };
  return <FormModal title={material ? "Editar material" : "Novo material"} submitLabel={material ? "Salvar alterações" : "Registrar material"} onCancel={onCancel} onSubmit={(event) => { event.preventDefault(); onSave(form); }}><div className="grid gap-4 sm:grid-cols-2">
    <div className="sm:col-span-2"><Field label="Material"><input className={inputClassName} required value={form.material} onChange={(event) => setForm({ ...form, material: event.target.value })} /></Field></div>
    <Field label="Quantidade"><input className={inputClassName} min="0" step="0.01" required type="number" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: Number(event.target.value) })} /></Field>
    <Field label="Unidade"><input className={inputClassName} required value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} /></Field>
    <Field label="Fornecedor"><input className={inputClassName} required value={form.supplier} onChange={(event) => setForm({ ...form, supplier: event.target.value })} /></Field>
    <Field label="Data de recebimento"><input className={inputClassName} required type="date" value={form.receivedAt} onChange={(event) => setForm({ ...form, receivedAt: event.target.value })} /></Field>
    <Field label="Obra"><select className={inputClassName} required value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })}>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></Field>
    <div className="sm:col-span-2"><Field label="Foto ou nota fiscal"><div className="rounded-lg border border-dashed border-[#d2d2d7] bg-concrete-50 p-4">
      {form.attachmentDataUrl ? <div className="flex flex-col gap-3 sm:flex-row sm:items-center">{form.attachmentType?.startsWith("image/") ? <img className="h-24 w-24 rounded-md border border-[#e8e8ed] object-cover" src={form.attachmentDataUrl} alt="Prévia do anexo" /> : <div className="flex h-20 w-20 items-center justify-center rounded-md bg-white text-trust"><FileText size={30} /></div>}<div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{form.attachmentName}</p><button className="mt-2 text-sm font-semibold text-red-700" type="button" onClick={() => { setForm({ ...form, attachmentDataUrl: undefined, attachmentName: undefined, attachmentType: undefined }); if (attachmentInputRef.current) attachmentInputRef.current.value = ""; }}>Remover anexo</button></div></div> : <button className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md border border-[#d2d2d7] bg-white px-4 py-3 text-sm font-semibold text-concrete-900 hover:border-trust hover:text-trust" type="button" onClick={() => attachmentInputRef.current?.click()}><Upload size={18} />Selecionar imagem ou arquivo</button>}
      {form.attachmentDataUrl && <button className="mt-3 text-sm font-semibold text-trust" type="button" onClick={() => attachmentInputRef.current?.click()}>Substituir arquivo</button>}
      <input ref={attachmentInputRef} className="hidden" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt" type="file" onChange={selectAttachment} />
      {fileError && <p className="mt-2 text-xs font-semibold text-red-700">{fileError}</p>}
    </div></Field></div>
    <div className="sm:col-span-2"><Field label="Legenda do anexo"><input className={inputClassName} placeholder="Ex.: Nota fiscal da entrega de cimento" required={Boolean(form.attachmentDataUrl)} value={form.attachmentCaption ?? ""} onChange={(event) => setForm({ ...form, attachmentCaption: event.target.value })} /></Field></div>
  </div></FormModal>;
}

function PeriodFilter({ mode, month, onModeChange, onMonthChange }: { mode: "monthly" | "accumulated"; month: string; onModeChange: (mode: "monthly" | "accumulated") => void; onMonthChange: (month: string) => void }) {
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [visibleYear, setVisibleYear] = useState(Number(month.slice(0, 4)));
  const monthLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date(`${month}-01T12:00:00`));
  const monthOptions = Array.from({ length: 12 }, (_, index) => ({
    label: new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(new Date(visibleYear, index, 1)).replace(".", ""),
    value: `${visibleYear}-${String(index + 1).padStart(2, "0")}`
  }));
  const openMonthPicker = () => {
    onModeChange("monthly");
    setVisibleYear(Number(month.slice(0, 4)));
    setMonthPickerOpen((open) => !open);
  };

  return <Field label="Período"><div className="relative grid overflow-visible rounded-md border border-[#d2d2d7] bg-white p-1 sm:grid-cols-2">
    <button className={`group grid grid-cols-[1fr_auto_1fr] items-center rounded px-3 py-2.5 text-sm font-semibold ${mode === "monthly" ? "bg-blue-50 text-trust" : "text-slate-500"}`} type="button" onClick={openMonthPicker}>
      <span />
      <span className="justify-self-center">{monthLabel}</span>
      <span className="ml-2 inline-flex h-5 w-5 items-center justify-center justify-self-start rounded-full bg-white/80 text-trust shadow-sm transition group-hover:bg-blue-100 group-hover:text-blue-700" aria-hidden="true">
        <CalendarDays size={13} strokeWidth={2.3} />
      </span>
    </button>
    <button className={`rounded px-3 py-2.5 text-sm font-semibold ${mode === "accumulated" ? "bg-blue-50 text-trust" : "text-slate-500"}`} type="button" onClick={() => onModeChange("accumulated")}>Acumulado</button>
    {monthPickerOpen && mode === "monthly" && (
      <div className="absolute left-0 top-[calc(100%+0.5rem)] z-20 w-full rounded-lg border border-[#e8e8ed] bg-white p-3 shadow-panel sm:w-72">
        <div className="mb-3 flex items-center justify-between">
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition hover:bg-concrete-50 hover:text-concrete-900" type="button" onClick={() => setVisibleYear((year) => year - 1)} aria-label="Ano anterior"><ChevronLeft size={18} /></button>
          <p className="text-sm font-bold text-concrete-900">{visibleYear}</p>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition hover:bg-concrete-50 hover:text-concrete-900" type="button" onClick={() => setVisibleYear((year) => year + 1)} aria-label="Próximo ano"><ChevronRight size={18} /></button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {monthOptions.map((option) => {
            const selected = option.value === month;
            return (
              <button key={option.value} className={`rounded-md px-3 py-2 text-sm font-semibold capitalize transition ${selected ? "bg-trust text-white shadow-sm" : "text-concrete-700 hover:bg-blue-50 hover:text-trust"}`} type="button" onClick={() => { onMonthChange(option.value); setMonthPickerOpen(false); }}>
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    )}
  </div></Field>;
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
      await Filesystem.writeFile({ path: `ObraCheck/Relatórios/${fileName}`, data: dataUrl.split(",")[1], directory: Directory.Documents, recursive: true });
      setExportMessage(`Arquivo salvo em Documentos/ObraCheck/Relatórios/${fileName}.`);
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

  const exportRows = filteredEntries.map((entry) => ({ Data: formatDate(entry.date), Tipo: String(displayLabel(entry.type)), Descrição: entry.description, Categoria: String(displayLabel(entry.category)), Obra: projects.find((project) => project.id === entry.projectId)?.name ?? "", FornecedorOrigem: entry.counterparty, Status: String(displayLabel(entry.status)), Valor: entry.amount }));
  const exportExcel = async () => {
    const ExcelJS = await import("exceljs");
    const workbook = new ExcelJS.Workbook();
    const summary = workbook.addWorksheet("Resumo");
    summary.addRows([["Relatório financeiro - ObraCheck"], ["Período", periodMode === "monthly" ? monthFilter : "Acumulado"], ["Obra", projectFilter === "all" ? "Todas as obras" : projects.find((project) => project.id === projectFilter)?.name], ["Orçamento das obras", planned], ["Entradas recebidas", income], ["Saídas pagas", expenses], ["Saldo financeiro", income - expenses], ["Valores pendentes", pending], ["Percentual do orçamento", `${consumedBudget}%`]]);
    summary.getRow(1).font = { bold: true, size: 16 };
    summary.getColumn(1).width = 26;
    summary.getColumn(2).width = 28;
    [4, 5, 6, 7, 8].forEach((row) => { summary.getCell(row, 2).numFmt = 'R$ #,##0.00'; });
    const worksheet = workbook.addWorksheet("Financeiro");
    worksheet.columns = [{ header: "Data", key: "Data", width: 14 }, { header: "Tipo", key: "Tipo", width: 12 }, { header: "Descrição", key: "Descrição", width: 34 }, { header: "Categoria", key: "Categoria", width: 22 }, { header: "Obra", key: "Obra", width: 30 }, { header: "Fornecedor/Origem", key: "FornecedorOrigem", width: 26 }, { header: "Status", key: "Status", width: 14 }, { header: "Valor", key: "Valor", width: 16 }];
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
    document.text("Relatório financeiro - ObraCheck", 14, 16);
    document.setFontSize(9);
    document.text(`Entradas: ${formatCurrency(income)}   Saídas: ${formatCurrency(expenses)}   Saldo: ${formatCurrency(income - expenses)}   Pendentes: ${formatCurrency(pending)}`, 14, 23);
    autoTable(document, { startY: 28, head: [["Data", "Tipo", "Descrição", "Categoria", "Obra", "Fornecedor/Origem", "Status", "Valor"]], body: exportRows.map((row) => [row.Data, row.Tipo, row.Descrição, row.Categoria, row.Obra, row.FornecedorOrigem, row.Status, formatCurrency(row.Valor)]), styles: { fontSize: 8 }, headStyles: { fillColor: [0, 113, 227] } });
    await saveExport(document.output("blob"), `custos-${periodMode === "monthly" ? monthFilter : "acumulado"}.pdf`);
  };
  return (
    <div className="space-y-6">
      <h1 className="text-lg font-bold text-concrete-900">Controle financeiro</h1>
      <div className="grid gap-3 lg:grid-cols-[minmax(240px,1fr)_minmax(260px,0.8fr)_auto] lg:items-end">
        <Field label="Obra"><select className="w-full rounded-md border border-[#d2d2d7] bg-white px-3 py-3 text-sm font-semibold" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option value="all">Todas as obras</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></Field>
        <PeriodFilter mode={periodMode} month={monthFilter} onModeChange={setPeriodMode} onMonthChange={setMonthFilter} />
        <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-trust px-4 py-2 text-sm font-semibold text-white lg:mb-0.5" type="button" onClick={() => { setEditingEntry(null); setFormOpen(true); }}><Plus size={18} />Novo lançamento</button>
      </div>
      <Card className="overflow-hidden">
        <div className="grid sm:grid-cols-2 xl:grid-cols-5">
          <div className="border-b border-[#eef0f3] p-5 sm:border-r xl:border-b-0"><p className="text-sm font-medium text-slate-500">Orçamento das obras</p><p className="mt-2 text-2xl font-bold">{formatCurrency(planned)}</p><p className="mt-1 text-xs font-semibold text-trust">{consumedBudget}% consumido no período</p></div>
          <div className="border-b border-[#eef0f3] p-5 xl:border-b-0 xl:border-r"><p className="text-sm font-medium text-slate-500">Entradas recebidas</p><p className="mt-2 text-2xl font-bold text-emerald-700">{formatCurrency(income)}</p></div>
          <div className="border-b border-[#eef0f3] p-5 sm:border-r xl:border-b-0"><p className="text-sm font-medium text-slate-500">Saídas pagas</p><p className="mt-2 text-2xl font-bold text-red-700">{formatCurrency(expenses)}</p></div>
          <div className="border-b border-[#eef0f3] p-5 xl:border-b-0 xl:border-r"><p className="text-sm font-medium text-slate-500">Saldo financeiro</p><p className="mt-2 text-2xl font-bold">{formatCurrency(income - expenses)}</p></div>
          <div className="p-5 sm:col-span-2 xl:col-span-1"><p className="text-sm font-medium text-slate-500">Valores pendentes</p><p className="mt-2 text-2xl font-bold">{formatCurrency(pending)}</p></div>
        </div>
      </Card>
      <Card className="p-4 sm:p-5">
        <SectionHeader title="Lançamentos financeiros" action={<div className="flex gap-2"><button className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#d2d2d7] px-3 py-2 text-sm font-semibold hover:border-trust hover:text-trust disabled:opacity-50" disabled={filteredEntries.length === 0} type="button" onClick={exportExcel}><FileSpreadsheet size={18} />Excel</button><button className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#d2d2d7] px-3 py-2 text-sm font-semibold hover:border-trust hover:text-trust disabled:opacity-50" disabled={filteredEntries.length === 0} type="button" onClick={exportPdf}><FileText size={18} />PDF</button></div>} />
        {exportMessage && <p className="mb-3 text-xs font-semibold text-emerald-700" aria-live="polite">{exportMessage}</p>}
        <FinancialEntriesTable entries={filteredEntries} onDelete={setEntryToDelete} onEdit={(entry) => { setEditingEntry(entry); setFormOpen(true); }} />
      </Card>
      {formOpen && <FinancialEntryFormModal entry={editingEntry} onCancel={() => setFormOpen(false)} onSave={(entry) => { onSave(entry); setFormOpen(false); }} />}
      {entryToDelete && <ConfirmEntityDeleteModal entityName="lançamento" itemName={entryToDelete.description} onCancel={() => setEntryToDelete(null)} onConfirm={() => { onDelete(entryToDelete.id); setEntryToDelete(null); }} />}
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
    if (file.size > 10 * 1024 * 1024) { setFileError("O arquivo deve ter no máximo 10 MB."); return; }
    setFileError("");
    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, attachmentDataUrl: String(reader.result), attachmentName: file.name, attachmentType: file.type }));
    reader.readAsDataURL(file);
  };
  return <FormModal title={entry ? "Editar lançamento" : "Novo lançamento"} submitLabel={entry ? "Salvar alterações" : "Criar lançamento"} onCancel={onCancel} onSubmit={(event) => { event.preventDefault(); onSave(form); }}><div className="grid gap-4 sm:grid-cols-2">
    <Field label="Tipo"><select className={inputClassName} value={form.type} onChange={(event) => { const type = event.target.value as FinancialEntryType; setForm({ ...form, type, category: type === "entrada" ? "recebimento cliente" : "material" }); }}><option value="entrada">Entrada</option><option value="saida">Saída</option></select></Field>
    <Field label="Status"><select className={inputClassName} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as FinancialEntryStatus })}><option value="pago">{form.type === "entrada" ? "Recebido" : "Pago"}</option><option value="pendente">Pendente</option></select></Field>
    <div className="sm:col-span-2"><Field label="Descrição"><input className={inputClassName} required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field></div>
    <Field label="Obra"><select className={inputClassName} required value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })}>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></Field>
    <Field label="Categoria"><select className={inputClassName} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((category) => <option key={category} value={category}>{displayLabel(category)}</option>)}</select></Field>
    <Field label={form.type === "entrada" ? "Origem do recurso" : "Fornecedor/beneficiário"}><input className={inputClassName} required value={form.counterparty} onChange={(event) => setForm({ ...form, counterparty: event.target.value })} /></Field>
    <Field label="Valor"><input className={inputClassName} min="0.01" step="0.01" required type="number" value={form.amount} onChange={(event) => setForm({ ...form, amount: Number(event.target.value) })} /></Field>
    <Field label="Data"><input className={inputClassName} required type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
    <div className="sm:col-span-2"><Field label="Nota ou comprovante"><div className="rounded-lg border border-dashed border-[#d2d2d7] bg-concrete-50 p-4">{form.attachmentDataUrl ? <div className="flex items-center gap-3">{form.attachmentType?.startsWith("image/") ? <img className="h-20 w-20 rounded-md object-cover" src={form.attachmentDataUrl} alt="Prévia do comprovante" /> : <div className="flex h-16 w-16 items-center justify-center rounded-md bg-white text-trust"><FileText size={28} /></div>}<div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{form.attachmentName}</p><button className="mt-2 text-sm font-semibold text-red-700" type="button" onClick={() => { setForm({ ...form, attachmentDataUrl: undefined, attachmentName: undefined, attachmentType: undefined }); if (fileInputRef.current) fileInputRef.current.value = ""; }}>Remover anexo</button></div></div> : <button className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md border border-[#d2d2d7] bg-white px-4 py-3 text-sm font-semibold hover:border-trust hover:text-trust" type="button" onClick={() => fileInputRef.current?.click()}><Upload size={18} />Selecionar comprovante</button>}<input ref={fileInputRef} className="hidden" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt" type="file" onChange={selectAttachment} />{fileError && <p className="mt-2 text-xs font-semibold text-red-700">{fileError}</p>}</div></Field></div>
    <div className="sm:col-span-2"><Field label="Legenda do anexo"><input className={inputClassName} required={Boolean(form.attachmentDataUrl)} value={form.attachmentCaption ?? ""} onChange={(event) => setForm({ ...form, attachmentCaption: event.target.value })} /></Field></div>
  </div></FormModal>;
}

function FinancialEntriesTable({ entries, onDelete, onEdit }: { entries: FinancialEntry[]; onDelete: (entry: FinancialEntry) => void; onEdit: (entry: FinancialEntry) => void }) {
  const projects = useProjects();
  const [attachmentPreview, setAttachmentPreview] = useState<AttachmentPreview | null>(null);
  const Attachment = ({ entry }: { entry: FinancialEntry }) => entry.attachmentDataUrl ? <button className="inline-flex items-center gap-2 text-left text-xs font-semibold text-trust transition hover:text-blue-700" type="button" onClick={() => setAttachmentPreview({ caption: entry.attachmentCaption || entry.attachmentName, dataUrl: entry.attachmentDataUrl!, fileName: entry.attachmentName, mimeType: entry.attachmentType, subtitle: `${projects.find((project) => project.id === entry.projectId)?.name || "Obra"} - ${formatDate(entry.date)}`, title: entry.description })}>{entry.attachmentType?.startsWith("image/") ? <img className="h-9 w-9 rounded-md object-cover" src={entry.attachmentDataUrl} alt="" /> : <FileText size={18} />}<span className="max-w-32 truncate">{entry.attachmentCaption || entry.attachmentName}</span></button> : <span className="text-xs text-slate-400">Sem anexo</span>;
  if (entries.length === 0) return <div className="rounded-lg border border-dashed border-[#d2d2d7] px-4 py-8 text-center text-sm text-slate-500">Nenhum lançamento encontrado.</div>;
  return <><div className="space-y-3 md:hidden">{entries.map((entry) => <div key={entry.id} className="rounded-lg border border-[#e8e8ed] p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{entry.description}</p><p className="mt-1 text-xs text-slate-500">{projects.find((project) => project.id === entry.projectId)?.name} · {formatDate(entry.date)}</p></div><p className={`shrink-0 font-bold ${entry.type === "entrada" ? "text-emerald-700" : "text-red-700"}`}>{entry.type === "entrada" ? "+" : "-"} {formatCurrency(entry.amount)}</p></div><div className="mt-3 flex flex-wrap gap-2"><Badge tone={entry.type === "entrada" ? "green" : "red"}>{entry.type}</Badge><Badge tone={entry.status === "pago" ? "green" : "amber"}>{entry.type === "entrada" && entry.status === "pago" ? "recebido" : entry.status}</Badge><Badge>{entry.category}</Badge></div><p className="mt-3 text-xs text-slate-500">{entry.counterparty}</p><div className="mt-3"><Attachment entry={entry} /></div><div className="mt-4 flex gap-2"><button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-trust hover:text-trust" type="button" onClick={() => onEdit(entry)}><Pencil size={17} /></button><button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-red-300 hover:text-red-700" type="button" onClick={() => onDelete(entry)}><Trash2 size={17} /></button></div></div>)}</div><div className="hidden overflow-x-auto scrollbar-soft md:block"><table className="w-full min-w-[780px] text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Data</th><th>Tipo</th><th>Lançamento</th><th>Obra / fornecedor</th><th>Status</th><th>Valor</th><th>Anexo</th><th className="text-right">Ações</th></tr></thead><tbody className="divide-y divide-slate-100">{entries.map((entry) => <tr key={entry.id}><td className="py-4">{formatDate(entry.date)}</td><td><Badge tone={entry.type === "entrada" ? "green" : "red"}>{entry.type}</Badge></td><td><p className="font-semibold">{entry.description}</p><p className="mt-1 text-xs text-slate-500">{entry.category}</p></td><td><p>{projects.find((project) => project.id === entry.projectId)?.name}</p><p className="mt-1 text-xs text-slate-500">{entry.counterparty}</p></td><td><Badge tone={entry.status === "pago" ? "green" : "amber"}>{entry.type === "entrada" && entry.status === "pago" ? "recebido" : entry.status}</Badge></td><td className={entry.type === "entrada" ? "whitespace-nowrap font-semibold text-emerald-700" : "whitespace-nowrap font-semibold text-red-700"}>{entry.type === "entrada" ? "+" : "-"} {formatCurrency(entry.amount)}</td><td><Attachment entry={entry} /></td><td><div className="flex justify-end gap-2"><button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-trust hover:text-trust" type="button" onClick={() => onEdit(entry)} title="Editar lançamento"><Pencil size={17} /></button><button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-red-300 hover:text-red-700" type="button" onClick={() => onDelete(entry)} title="Excluir lançamento"><Trash2 size={17} /></button></div></td></tr>)}</tbody></table></div>{attachmentPreview && <AttachmentPreviewModal attachment={attachmentPreview} onClose={() => setAttachmentPreview(null)} />}</>;
}

function ForemanHome({ setPage, setProject }: { setPage: (page: Page) => void; setProject: (id: string) => void }) {
  const projects = useProjects();
  const stages = useStages();
  const assigned = projects.filter((project) => users[1].id === project.foremanId && project.status !== "concluida");
  const current = assigned[0];

  if (!current) {
    return <Card className="mx-auto max-w-xl p-6 text-center text-sm text-slate-500">Nenhuma obra ativa atribuída.</Card>;
  }
  return (
    <div className="mx-auto max-w-xl space-y-4 sm:space-y-5">
      <SectionHeader title="Obras atribuídas" />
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
          <ActionButton icon={Plus} label="Registrar avanço" onClick={() => setPage("new-report")} primary />
          <ActionButton icon={PackageCheck} label="Registrar material recebido" onClick={() => setPage("materials")} />
          <ActionButton icon={AlertTriangle} label="Registrar ocorrência" onClick={() => setPage("occurrences")} />
          <ActionButton icon={ClipboardList} label="Ver pendências" onClick={() => setPage("tasks")} />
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
  const stages = useStages();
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
    reader.onerror = () => setCameraError("Não foi possível carregar a foto selecionada.");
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
      label: capturedPhoto ? "Foto tirada no canteiro" : photoType === "avanco" ? "Foto simulada do avanço" : `Foto simulada: ${displayLabel(photoType)}`,
      dataUrl: capturedPhoto
    };
    const newReport: ProgressReport = {
      id: reportId,
      projectId,
      stageId,
      date: today,
      percent,
      description: description || "Registro rápido de execução feito pelo mestre de obra.",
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
        <SectionHeader title="Registrar avanço" />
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
          <Field label="Descrição do que foi feito">
            <textarea className="min-h-28 w-full rounded-md border border-[#d2d2d7] px-3 py-3 outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Ex.: Alvenaria da parede lateral avançou até a viga." />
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
              {["avanco", "problema", "material recebido", "retrabalho", "ocorrencia"].map((type) => <option key={type} value={type}>{displayLabel(type)}</option>)}
            </select>
          </Field>
          <Field label="Observações">
            <textarea className="min-h-20 w-full rounded-md border border-[#d2d2d7] px-3 py-3 outline-none transition focus:border-trust focus:ring-4 focus:ring-blue-100" value={notes} onChange={(event) => setNotes(event.target.value)} />
          </Field>
          {!stageId && <p className="text-sm font-semibold text-amber-700">Cadastre etapas para a obra antes de registrar um avanço.</p>}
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

function StageTable({ items, onOpen }: { items: Stage[]; onOpen: (stage: Stage) => void }) {
  if (items.length === 0) {
    return <div className="rounded-lg border border-dashed border-[#d2d2d7] px-4 py-8 text-center text-sm text-slate-500">Nenhuma etapa cadastrada para esta obra.</div>;
  }

  return (
    <>
      <div className="space-y-3 md:hidden">
        {items.map((stage) => (
          <button key={stage.id} className="w-full rounded-lg border border-[#e8e8ed] bg-white/70 p-3 text-left transition hover:border-blue-200 hover:bg-white hover:shadow-soft focus:outline-none focus:ring-4 focus:ring-blue-100" type="button" onClick={() => onOpen(stage)}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">{stage.name}</p>
                <p className="mt-1 text-xs text-concrete-500">{formatDate(stage.plannedStart)} até {formatDate(stage.plannedEnd)}</p>
                <p className="mt-1 text-xs text-concrete-500">{stage.responsible}</p>
              </div>
              <Badge tone={statusTone(stage.status)}>{stage.status}</Badge>
            </div>
            <div className="mt-3">
              <ProgressBar value={stage.progress} compare={stage.plannedProgress} />
            </div>
          </button>
        ))}
      </div>
      <div className="hidden overflow-x-auto scrollbar-soft md:block">
        <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="text-xs uppercase text-slate-500">
          <tr>
            <th className="py-3">Etapa</th>
            <th>Início previsto</th>
            <th>Fim previsto</th>
            <th>Responsável</th>
            <th>Status</th>
            <th className="w-52">Planejado x realizado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((stage) => (
            <tr key={stage.id} className="cursor-pointer transition hover:bg-blue-50/60 focus:bg-blue-50/60 focus:outline-none" tabIndex={0} onClick={() => onOpen(stage)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(stage); } }}>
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
            <p className="text-sm font-bold">{helpers.stage(report.stageId)?.name} - {report.percent}% concluída</p>
            <p className="text-xs text-slate-500">registrado em {formatDate(report.date)} por {report.responsible}</p>
            <p className="mt-2 text-sm text-slate-700">{report.description}</p>
            <p className="mt-2 inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-trust">{helpers.project(report.projectId)?.name}</p>
            {occurrence && <p className="mt-2 text-xs font-semibold text-red-700">Ocorrência: {occurrence.description}</p>}
          </article>
        );
      })}
    </div>
  );
}

function TasksList({ className = "", emptyLabel = "Nenhuma pendência encontrada.", items, table = false, onDelete, onEdit, onResolve }: { className?: string; emptyLabel?: string; items: PendingTask[]; table?: boolean; onDelete?: (id: string) => void; onEdit?: (task: PendingTask) => void; onResolve?: (id: string) => void }) {
  const projects = useProjects();
  const stages = useStages();
  const occurrences = useOccurrences();
  const [attachmentPreview, setAttachmentPreview] = useState<AttachmentPreview | null>(null);
  const OriginLabel = ({ task }: { task: PendingTask }) => {
    const occurrence = occurrences.find((item) => item.id === task.occurrenceId);
    return occurrence ? <p className="mt-1 text-xs font-semibold text-trust">Originada da ocorrência: {displayLabel(occurrence.type)}</p> : null;
  };
  const CheckButton = ({ task }: { task: PendingTask }) => {
    const resolved = task.status === "resolvida";

    return (
      <button
        className={`inline-flex h-9 w-9 items-center justify-center rounded-md border shadow-sm transition focus:outline-none focus:ring-4 focus:ring-emerald-100 ${
          resolved
            ? "border-emerald-100 bg-emerald-50 text-emerald-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700"
            : "border-[#d2d2d7] bg-white text-slate-500 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
        }`}
        disabled={!onResolve}
        onClick={() => onResolve?.(task.id)}
        title={resolved ? "Desmarcar atividade feita" : "Concluir com foto"}
        type="button"
      >
        <CheckCircle2 size={18} />
      </button>
    );
  };

  const CompletionPhoto = ({ task }: { task: PendingTask }) => task.completionPhotoDataUrl ? (
    <button className="mt-2 inline-flex items-center gap-2 text-left text-xs font-semibold text-trust transition hover:text-blue-700" type="button" onClick={() => setAttachmentPreview({ caption: "Foto de confirmação", dataUrl: task.completionPhotoDataUrl!, fileName: task.completionPhotoName, mimeType: "image/*", subtitle: `${projects.find((p) => p.id === task.projectId)?.name || "Obra"} - ${stages.find((s) => s.id === task.stageId)?.name || "Etapa"}`, title: task.title })}>
      <img className="h-9 w-9 rounded-md border border-[#e8e8ed] object-cover" src={task.completionPhotoDataUrl} alt="" />
      <span className="max-w-40 truncate">{task.completionPhotoName || "Foto de confirmação"}</span>
    </button>
  ) : null;

  const DeleteButton = ({ task }: { task: PendingTask }) => (
    <button
      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] bg-white text-slate-500 shadow-sm transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus:outline-none focus:ring-4 focus:ring-red-100"
      disabled={!onDelete}
      onClick={() => onDelete?.(task.id)}
      title="Excluir pendência"
      type="button"
    >
      <Trash2 size={18} />
    </button>
  );

  const TaskActions = ({ task }: { task: PendingTask }) => (
    <div className="flex shrink-0 items-center gap-2">
      {onEdit && <button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] bg-white text-slate-500 shadow-sm transition hover:border-trust hover:text-trust" type="button" onClick={() => onEdit(task)} title="Editar pendência"><Pencil size={17} /></button>}
      <CheckButton task={task} />
      <DeleteButton task={task} />
    </div>
  );

  if (items.length === 0) {
    return <div className="rounded-lg border border-dashed border-[#d2d2d7] px-4 py-8 text-center text-sm text-slate-500">{emptyLabel}</div>;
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
              <CompletionPhoto task={task} />
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone={priorityTone(task.priority)}>{task.priority}</Badge>
                <Badge tone={statusTone(task.status)}>{task.status}</Badge>
              </div>
            </div>
          ))}
        </div>
        <div className="hidden overflow-x-auto scrollbar-soft md:block">
          <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Título</th><th>Obra</th><th>Etapa</th><th>Responsável</th><th>Prazo</th><th>Prioridade</th><th>Status</th><th className="text-right">Ação</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((task) => <tr key={task.id}><td className="py-3"><p className="font-semibold">{task.title}</p><OriginLabel task={task} /><CompletionPhoto task={task} /></td><td>{projects.find((p) => p.id === task.projectId)?.name}</td><td>{stages.find((s) => s.id === task.stageId)?.name}</td><td>{task.responsible}</td><td>{formatDate(task.deadline)}</td><td><Badge tone={priorityTone(task.priority)}>{task.priority}</Badge></td><td><Badge tone={statusTone(task.status)}>{task.status}</Badge></td><td className="text-right"><div className="flex justify-end"><TaskActions task={task} /></div></td></tr>)}
          </tbody>
          </table>
        </div>
        {attachmentPreview && <AttachmentPreviewModal attachment={attachmentPreview} onClose={() => setAttachmentPreview(null)} />}
      </>
    );
  }
  return (
    <>
    <div className={`space-y-3 ${className}`}>
      {items.map((task) => (
        <div key={task.id} className="rounded-lg border border-[#e8e8ed] bg-white/70 p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">{task.title}</p>
              <p className="text-xs text-slate-500">{projects.find((p) => p.id === task.projectId)?.name} · prazo {formatDate(task.deadline)}</p>
              <OriginLabel task={task} />
              <CompletionPhoto task={task} />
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
    {attachmentPreview && <AttachmentPreviewModal attachment={attachmentPreview} onClose={() => setAttachmentPreview(null)} />}
    </>
  );
}

function OccurrenceList({ items, tasks }: { items: Occurrence[]; tasks: PendingTask[] }) {
  return <div className="space-y-3">{items.map((item) => { const linkedTasks = tasks.filter((task) => task.occurrenceId === item.id || task.id === item.pendingTaskId); return <div key={item.id} className="rounded-lg border border-[#e8e8ed] bg-white/70 p-3"><div className="flex justify-between gap-2"><Badge tone="red">{item.type}</Badge><Badge tone={statusTone(item.status)}>{item.status}</Badge></div><p className="mt-2 text-sm text-slate-700">{item.description}</p><p className="mt-1 text-xs font-semibold text-amber-700">{item.scheduleImpact}</p>{linkedTasks.length > 0 && <div className="mt-2 space-y-1">{linkedTasks.map((task) => <p key={task.id} className="text-xs font-semibold text-trust">Pendência vinculada: {task.title} ({displayLabel(task.status)})</p>)}</div>}</div>;})}</div>;
}

function MaterialsTable({ items, onDelete, onEdit }: { items: MaterialReceived[]; onDelete?: (material: MaterialReceived) => void; onEdit?: (material: MaterialReceived) => void }) {
  const projects = useProjects();
  const [attachmentPreview, setAttachmentPreview] = useState<AttachmentPreview | null>(null);
  const AttachmentCell = ({ item }: { item: MaterialReceived }) => {
    const caption = item.attachmentCaption || item.attachmentName || item.simulatedReceipt || "Sem anexo";
    if (!item.attachmentDataUrl) return <span className="text-xs text-slate-500">{caption}</span>;
    return <button className="inline-flex max-w-56 items-center gap-2 rounded-md text-left text-sm font-semibold text-trust transition hover:text-blue-700" type="button" onClick={() => setAttachmentPreview({ caption, dataUrl: item.attachmentDataUrl!, fileName: item.attachmentName, mimeType: item.attachmentType, subtitle: `${projects.find((project) => project.id === item.projectId)?.name || "Obra"} - ${formatDate(item.receivedAt)}`, title: item.material })} title="Abrir anexo">
      {item.attachmentType?.startsWith("image/") ? <img className="h-10 w-10 shrink-0 rounded-md border border-[#e8e8ed] object-cover" src={item.attachmentDataUrl} alt="" /> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-blue-50"><FileText size={20} /></span>}
      <span className="min-w-0"><span className="block truncate">{caption}</span>{item.attachmentName && <span className="block truncate text-[11px] font-normal text-slate-500">{item.attachmentName}</span>}</span>
    </button>;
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
        <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Material</th><th>Quantidade</th><th>Fornecedor</th><th>Data</th><th>Obra</th><th>Foto/nota</th>{(onEdit || onDelete) && <th className="text-right">Ações</th>}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((item) => <tr key={item.id}><td className="py-3 font-semibold">{item.material}</td><td>{item.quantity} {item.unit}</td><td>{item.supplier}</td><td>{formatDate(item.receivedAt)}</td><td>{projects.find((p) => p.id === item.projectId)?.name}</td><td><AttachmentCell item={item} /></td>{(onEdit || onDelete) && <td><div className="flex justify-end gap-2">{onEdit && <button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-trust hover:text-trust" type="button" onClick={() => onEdit(item)} title="Editar material"><Pencil size={17} /></button>}{onDelete && <button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d2d2d7] text-slate-500 hover:border-red-300 hover:text-red-700" type="button" onClick={() => onDelete(item)} title="Excluir material"><Trash2 size={17} /></button>}</div></td>}</tr>)}
        </tbody>
        </table>
      </div>
      {attachmentPreview && <AttachmentPreviewModal attachment={attachmentPreview} onClose={() => setAttachmentPreview(null)} />}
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
