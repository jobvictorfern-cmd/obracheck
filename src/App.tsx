import { Camera as CapacitorCamera, CameraResultType, CameraSource } from "@capacitor/camera";
import { Capacitor } from "@capacitor/core";
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  DollarSign,
  HardHat,
  PackageCheck,
  Plus,
  Save,
  Trash2,
  Upload
} from "lucide-react";
import { ChangeEvent, FormEvent, useMemo, useRef, useState } from "react";
import { AppShell, Page } from "./components/AppShell";
import { PhotoTile } from "./components/PhotoTile";
import { Badge, Card, ProgressBar, SectionHeader, StatCard } from "./components/ui";
import {
  materialsReceived as seedMaterials,
  occurrences,
  pendingTasks,
  photos as seedPhotos,
  progressReports as seedReports,
  projects,
  purchases,
  stages,
  users
} from "./data/mockData";
import { PendingTask, PhotoType, ProgressPhoto, ProgressReport, Project, Stage, UserRole } from "./types";
import { formatCurrency, formatDate } from "./utils/formatters";

const today = "2026-06-18";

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
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0].id);
  const [reports, setReports] = useState<ProgressReport[]>(seedReports);
  const [photos, setPhotos] = useState<ProgressPhoto[]>(seedPhotos);
  const [tasks, setTasks] = useState<PendingTask[]>(pendingTasks);
  const [taskToResolveId, setTaskToResolveId] = useState<string | null>(null);
  const [taskToDeleteId, setTaskToDeleteId] = useState<string | null>(null);

  const selectedProject = projects.find((project) => project.id === selectedProjectId) ?? projects[0];
  const taskToResolve = tasks.find((task) => task.id === taskToResolveId);
  const taskToDelete = tasks.find((task) => task.id === taskToDeleteId);

  const helpers = useMemo(
    () => ({
      project: (id: string) => projects.find((project) => project.id === id),
      stage: (id: string) => stages.find((stage) => stage.id === id),
      report: (id: string) => reports.find((report) => report.id === id)
    }),
    [reports]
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
    setTaskToDeleteId(null);
  };

  return (
    <>
      <AppShell role={role} page={page} setPage={setPage} onLogout={() => setRole(null)} onSwitchRole={switchRole}>
        {page === "dashboard" && <Dashboard reports={reports} photos={photos} tasks={tasks} helpers={helpers} onDeleteTask={deleteTask} onResolveTask={resolveTask} onOpenProject={(id) => { setSelectedProjectId(id); setPage("project-detail"); }} />}
        {page === "projects" && <ProjectsList onOpen={(id) => { setSelectedProjectId(id); setPage("project-detail"); }} />}
        {page === "project-detail" && <ProjectDetail project={selectedProject} reports={reports} photos={photos} tasks={tasks} helpers={helpers} onDeleteTask={deleteTask} onResolveTask={resolveTask} />}
        {page === "schedule" && <Schedule project={selectedProject} setProject={setSelectedProjectId} />}
        {page === "reports" && <Reports reports={reports} photos={photos} helpers={helpers} />}
        {page === "photos" && <Photos photos={photos} reports={reports} helpers={helpers} />}
        {page === "tasks" && <Tasks tasks={tasks} onDeleteTask={deleteTask} onResolveTask={resolveTask} />}
        {page === "occurrences" && <Occurrences photos={photos} helpers={helpers} />}
        {page === "materials" && <Materials />}
        {page === "costs" && <Costs />}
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
    </>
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

function Dashboard({
  reports,
  photos,
  tasks,
  helpers,
  onOpenProject,
  onDeleteTask,
  onResolveTask
}: ScreenProps & { tasks: PendingTask[]; onOpenProject: (id: string) => void; onDeleteTask: (id: string) => void; onResolveTask: (id: string) => void }) {
  const activeProjects = projects.filter((project) => project.status === "em andamento").length;
  const lateProjects = projects.filter((project) => project.status === "atrasada").length;
  const openTasks = tasks.filter((task) => task.status !== "resolvida").length;
  const openOccurrences = occurrences.filter((occurrence) => occurrence.status !== "resolvida").length;
  const planned = projects.reduce((sum, project) => sum + project.plannedBudget, 0);
  const spent = projects.reduce((sum, project) => sum + project.currentSpend, 0);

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
          label="Custo previsto x realizado"
          value={`${Math.round((spent / planned) * 100)}%`}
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
          <SectionHeader title="Ultimos registros" />
          <Timeline reports={reports.slice(0, 3)} helpers={helpers} />
        </Card>
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Ultimas fotos" />
          <div className="space-y-3">
            {photos.slice(0, 2).map((photo) => <PhotoTile key={photo.id} photo={photo} project={helpers.project(photo.projectId)} stage={helpers.stage(photo.stageId)} report={helpers.report(photo.reportId)} compact />)}
          </div>
        </Card>
      </div>
    </div>
  );
}

function ProjectsList({ onOpen }: { onOpen: (id: string) => void }) {
  return (
    <div className="space-y-4">
      <SectionHeader title="Lista de obras" />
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
            <button className="mt-5 rounded-md bg-trust px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0077ed]" onClick={() => onOpen(project.id)}>Ver detalhes</button>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ProjectDetail({ project, reports, photos, tasks, helpers, onDeleteTask, onResolveTask }: ScreenProps & { project: Project; tasks: PendingTask[]; onDeleteTask: (id: string) => void; onResolveTask: (id: string) => void }) {
  const projectStages = stages.filter((stage) => stage.projectId === project.id);
  const projectReports = reports.filter((report) => report.projectId === project.id);
  const projectPhotos = photos.filter((photo) => photo.projectId === project.id);
  const projectTasks = tasks.filter((task) => task.projectId === project.id && task.status !== "resolvida");
  const projectOccurrences = occurrences.filter((occurrence) => occurrence.projectId === project.id);
  const projectMaterials = seedMaterials.filter((material) => material.projectId === project.id);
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
          <div className="space-y-3">{projectPhotos.slice(0, 2).map((photo) => <PhotoTile key={photo.id} photo={photo} project={project} stage={helpers.stage(photo.stageId)} report={helpers.report(photo.reportId)} compact />)}</div>
        </Card>
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Pendencias abertas" />
          <TasksList items={projectTasks} onDelete={onDeleteTask} onResolve={onResolveTask} />
        </Card>
        <Card className="p-4 sm:p-5">
          <SectionHeader title="Ocorrencias" />
          <OccurrenceList items={projectOccurrences} />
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

function Schedule({ project, setProject }: { project: Project; setProject: (id: string) => void }) {
  const projectStages = stages.filter((stage) => stage.projectId === project.id);
  return (
    <Card className="p-4 sm:p-5">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SectionHeader title="Cronograma planejado x realizado" />
        <select className="rounded-md border border-[#d2d2d7] bg-white px-3 py-2 text-sm shadow-sm" value={project.id} onChange={(event) => setProject(event.target.value)}>
          {projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>
      <StageTable items={projectStages} />
    </Card>
  );
}

function Reports({ reports, helpers }: ScreenProps) {
  return (
    <Card className="p-4 sm:p-5">
      <SectionHeader title="Registros de avanco" />
      <Timeline reports={reports} helpers={helpers} detailed />
    </Card>
  );
}

function Photos({ photos, helpers }: ScreenProps) {
  return (
    <div>
      <SectionHeader title="Galeria vinculada a registros" />
      <div className="grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
        {photos.map((photo) => <PhotoTile key={photo.id} photo={photo} project={helpers.project(photo.projectId)} stage={helpers.stage(photo.stageId)} report={helpers.report(photo.reportId)} />)}
      </div>
    </div>
  );
}

function Tasks({ tasks, onDeleteTask, onResolveTask }: { tasks: PendingTask[]; onDeleteTask: (id: string) => void; onResolveTask: (id: string) => void }) {
  return (
    <Card className="p-4 sm:p-5">
      <SectionHeader title="Pendencias" />
      <TasksList items={tasks} table onDelete={onDeleteTask} onResolve={onResolveTask} />
    </Card>
  );
}

function Occurrences({ photos, helpers }: { photos: ProgressPhoto[]; helpers: Helpers }) {
  return (
    <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
      {occurrences.map((occurrence) => (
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
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {occurrence.photoIds.map((id) => {
              const photo = photos.find((item) => item.id === id);
              return photo ? <PhotoTile key={id} photo={photo} project={helpers.project(photo.projectId)} stage={helpers.stage(photo.stageId)} report={helpers.report(photo.reportId)} compact /> : null;
            })}
          </div>
        </Card>
      ))}
    </div>
  );
}

function Materials() {
  return (
    <Card className="p-4 sm:p-5">
      <SectionHeader title="Materiais recebidos" />
      <MaterialsTable items={seedMaterials} />
    </Card>
  );
}

function Costs() {
  const planned = projects.reduce((sum, project) => sum + project.plannedBudget, 0);
  const spent = projects.reduce((sum, project) => sum + project.currentSpend, 0);
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={DollarSign} label="Orcamento previsto" value={formatCurrency(planned)} />
        <StatCard icon={DollarSign} label="Total gasto" value={formatCurrency(spent)} />
        <StatCard icon={DollarSign} label="Saldo restante" value={formatCurrency(planned - spent)} />
        <StatCard icon={CheckCircle2} label="Orcamento consumido" value={`${Math.round((spent / planned) * 100)}%`} />
      </div>
      <Card className="p-4 sm:p-5">
        <SectionHeader title="Compras recentes" />
        <PurchasesTable items={purchases} />
      </Card>
    </div>
  );
}

function ForemanHome({ setPage, setProject }: { setPage: (page: Page) => void; setProject: (id: string) => void }) {
  const assigned = projects.filter((project) => users[1].id === project.foremanId && project.status !== "concluida");
  const current = assigned[0];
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
  const [projectId, setProjectId] = useState(projects[0].id);
  const availableStages = stages.filter((stage) => stage.projectId === projectId);
  const [stageId, setStageId] = useState(availableStages[0].id);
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
          <button className="flex w-full items-center justify-center gap-2 rounded-md bg-trust px-4 py-4 font-semibold text-white shadow-soft transition hover:bg-[#0077ed]" type="submit">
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

function Timeline({ reports, helpers, detailed = false }: { reports: ProgressReport[]; helpers: Helpers; detailed?: boolean }) {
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
            <p className="mt-1 text-xs font-semibold text-slate-500">{helpers.project(report.projectId)?.name}</p>
            {occurrence && <p className="mt-2 text-xs font-semibold text-red-700">Ocorrencia: {occurrence.description}</p>}
            {detailed && <p className="mt-2 text-xs text-slate-500">Fotos vinculadas: {report.photoIds.length}</p>}
          </article>
        );
      })}
    </div>
  );
}

function TasksList({ items, table = false, onDelete, onResolve }: { items: PendingTask[]; table?: boolean; onDelete?: (id: string) => void; onResolve?: (id: string) => void }) {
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
      <CheckButton task={task} />
      <DeleteButton task={task} />
    </div>
  );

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
            {items.map((task) => <tr key={task.id}><td className="py-3 font-semibold">{task.title}</td><td>{projects.find((p) => p.id === task.projectId)?.name}</td><td>{stages.find((s) => s.id === task.stageId)?.name}</td><td>{task.responsible}</td><td>{formatDate(task.deadline)}</td><td><Badge tone={priorityTone(task.priority)}>{task.priority}</Badge></td><td><Badge tone={statusTone(task.status)}>{task.status}</Badge></td><td className="text-right"><div className="flex justify-end"><TaskActions task={task} /></div></td></tr>)}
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

function OccurrenceList({ items }: { items: typeof occurrences }) {
  return <div className="space-y-3">{items.map((item) => <div key={item.id} className="rounded-lg border border-[#e8e8ed] bg-white/70 p-3"><div className="flex justify-between gap-2"><Badge tone="red">{item.type}</Badge><Badge tone={statusTone(item.status)}>{item.status}</Badge></div><p className="mt-2 text-sm text-slate-700">{item.description}</p><p className="mt-1 text-xs font-semibold text-amber-700">{item.scheduleImpact}</p></div>)}</div>;
}

function MaterialsTable({ items }: { items: typeof seedMaterials }) {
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
              <Badge tone="blue">{item.simulatedReceipt}</Badge>
            </div>
            <p className="mt-3 text-xs text-concrete-500">Recebido em {formatDate(item.receivedAt)}</p>
          </div>
        ))}
      </div>
      <div className="hidden overflow-x-auto scrollbar-soft md:block">
        <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Material</th><th>Quantidade</th><th>Fornecedor</th><th>Data</th><th>Obra</th><th>Foto/nota</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((item) => <tr key={item.id}><td className="py-3 font-semibold">{item.material}</td><td>{item.quantity} {item.unit}</td><td>{item.supplier}</td><td>{formatDate(item.receivedAt)}</td><td>{projects.find((p) => p.id === item.projectId)?.name}</td><td><Badge tone="blue">{item.simulatedReceipt}</Badge></td></tr>)}
        </tbody>
        </table>
      </div>
    </>
  );
}

function PurchasesTable({ items }: { items: typeof purchases }) {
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
