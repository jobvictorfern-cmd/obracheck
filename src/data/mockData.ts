import {
  MaterialReceived,
  Occurrence,
  PendingTask,
  ProgressPhoto,
  ProgressReport,
  Project,
  Purchase,
  Stage,
  User
} from "../types";

export const users: User[] = [
  { id: "u1", name: "Carla Menezes", email: "carla@obracheck.com", role: "owner" },
  { id: "u2", name: "Mestre Antonio", email: "antonio@obracheck.com", role: "foreman" }
];

export const projects: Project[] = [
  {
    id: "p1",
    name: "Reforma Casa Joao",
    client: "Joao Ribeiro",
    address: "Rua das Mangueiras, 142 - Salvador",
    status: "em andamento",
    startDate: "2026-05-20",
    deliveryForecast: "2026-08-12",
    plannedBudget: 92000,
    currentSpend: 47650,
    progress: 48,
    plannedProgress: 52,
    foremanId: "u2"
  },
  {
    id: "p2",
    name: "Construcao Residencial Almeida",
    client: "Familia Almeida",
    address: "Av. Paralela, lote 18 - Salvador",
    status: "atrasada",
    startDate: "2026-04-04",
    deliveryForecast: "2026-10-30",
    plannedBudget: 278000,
    currentSpend: 151900,
    progress: 39,
    plannedProgress: 47,
    foremanId: "u2"
  },
  {
    id: "p3",
    name: "Ampliacao Loja Central",
    client: "Mercado Central Ltda.",
    address: "Rua Chile, 88 - Centro",
    status: "planejada",
    startDate: "2026-07-01",
    deliveryForecast: "2026-09-10",
    plannedBudget: 64000,
    currentSpend: 6800,
    progress: 8,
    plannedProgress: 10,
    foremanId: "u2"
  },
  {
    id: "p4",
    name: "Reforma Apartamento Pituba",
    client: "Marina Costa",
    address: "Rua Amazonas, 310 - Pituba",
    status: "concluida",
    startDate: "2026-03-02",
    deliveryForecast: "2026-06-05",
    plannedBudget: 78000,
    currentSpend: 76500,
    progress: 100,
    plannedProgress: 100,
    foremanId: "u2"
  }
];

const stageNames = ["Fundacao", "Alvenaria", "Eletrica", "Hidraulica", "Reboco", "Piso", "Pintura", "Acabamento"];

export const stages: Stage[] = projects.flatMap((project, projectIndex) =>
  stageNames.map((name, index) => {
    const baseProgress = Math.max(0, Math.min(100, project.progress + (3 - index) * 12));
    const status =
      baseProgress === 0 ? "nao iniciada" : baseProgress >= 100 ? "concluida" : project.status === "atrasada" && index < 4 ? "atrasada" : "em andamento";

    return {
      id: `s${projectIndex + 1}${index + 1}`,
      projectId: project.id,
      name,
      plannedStart: `2026-${String(5 + Math.floor(index / 3)).padStart(2, "0")}-${String(4 + index * 3).padStart(2, "0")}`,
      plannedEnd: `2026-${String(5 + Math.floor(index / 2)).padStart(2, "0")}-${String(12 + index * 2).padStart(2, "0")}`,
      progress: project.status === "planejada" ? Math.max(0, 12 - index * 3) : baseProgress,
      plannedProgress: Math.max(0, Math.min(100, project.plannedProgress + (3 - index) * 10)),
      status,
      responsible: index < 2 ? "Mestre Antonio" : index < 6 ? "Equipe tecnica" : "Equipe de acabamento"
    };
  })
);

export const photos: ProgressPhoto[] = [
  { id: "ph1", projectId: "p1", stageId: "s12", reportId: "r1", date: "2026-06-17", responsible: "Mestre Antonio", type: "avanco", label: "Fiadas novas na parede lateral" },
  { id: "ph2", projectId: "p1", stageId: "s12", reportId: "r1", date: "2026-06-17", responsible: "Mestre Antonio", type: "problema", label: "Estoque baixo de bloco ceramico" },
  { id: "ph3", projectId: "p2", stageId: "s22", reportId: "r2", date: "2026-06-18", responsible: "Mestre Antonio", type: "ocorrencia", label: "Area molhada apos chuva forte" },
  { id: "ph4", projectId: "p2", stageId: "s21", reportId: "r3", date: "2026-06-16", responsible: "Mestre Antonio", type: "material recebido", label: "Vergalhao recebido no canteiro" },
  { id: "ph5", projectId: "p4", stageId: "s48", reportId: "r4", date: "2026-06-05", responsible: "Equipe de acabamento", type: "avanco", label: "Acabamento final do banheiro" },
  { id: "ph6", projectId: "p1", stageId: "s13", reportId: "r5", date: "2026-06-18", responsible: "Equipe tecnica", type: "retrabalho", label: "Ajuste em conduite da sala" }
];

export const progressReports: ProgressReport[] = [
  {
    id: "r1",
    projectId: "p1",
    stageId: "s12",
    date: "2026-06-17",
    percent: 70,
    description: "Alvenaria da lateral concluida e preparada para travamento superior.",
    responsible: "Mestre Antonio",
    photoIds: ["ph1", "ph2"],
    occurrenceIds: ["o1"]
  },
  {
    id: "r2",
    projectId: "p2",
    stageId: "s22",
    date: "2026-06-18",
    percent: 45,
    description: "Equipe retomou paredes internas, mas a chuva reduziu produtividade.",
    responsible: "Mestre Antonio",
    photoIds: ["ph3"],
    occurrenceIds: ["o2"]
  },
  {
    id: "r3",
    projectId: "p2",
    stageId: "s21",
    date: "2026-06-16",
    percent: 92,
    description: "Fundacao praticamente fechada, aguardando conferencia de armacao.",
    responsible: "Mestre Antonio",
    photoIds: ["ph4"],
    occurrenceIds: []
  },
  {
    id: "r4",
    projectId: "p4",
    stageId: "s48",
    date: "2026-06-05",
    percent: 100,
    description: "Acabamento finalizado e obra entregue ao cliente.",
    responsible: "Equipe de acabamento",
    photoIds: ["ph5"],
    occurrenceIds: []
  },
  {
    id: "r5",
    projectId: "p1",
    stageId: "s13",
    date: "2026-06-18",
    percent: 24,
    description: "Passagem eletrica iniciada na sala e quartos.",
    responsible: "Equipe tecnica",
    photoIds: ["ph6"],
    occurrenceIds: ["o3"]
  }
];

export const pendingTasks: PendingTask[] = [
  { id: "t1", title: "Comprar 500 blocos ceramicos", projectId: "p1", stageId: "s12", responsible: "Carla Menezes", deadline: "2026-06-20", priority: "alta", status: "aberta", occurrenceId: "o1" },
  { id: "t2", title: "Resolver atraso do fornecedor de areia", projectId: "p2", stageId: "s22", responsible: "Mestre Antonio", deadline: "2026-06-19", priority: "alta", status: "em andamento" },
  { id: "t3", title: "Aprovar mudanca no acabamento do banheiro", projectId: "p4", stageId: "s48", responsible: "Marina Costa", deadline: "2026-06-21", priority: "media", status: "resolvida" },
  { id: "t4", title: "Conferir entrega de cimento", projectId: "p1", stageId: "s11", responsible: "Mestre Antonio", deadline: "2026-06-18", priority: "media", status: "aberta" }
];

export const occurrences: Occurrence[] = [
  { id: "o1", type: "falta de material", projectId: "p1", stageId: "s12", description: "Falta de bloco ceramico para finalizar parede dos fundos.", scheduleImpact: "Pode atrasar alvenaria em 1 dia.", photoIds: ["ph2"], status: "aberta", pendingTaskId: "t1" },
  { id: "o2", type: "chuva", projectId: "p2", stageId: "s22", description: "Chuva forte interrompeu servico externo pela manha.", scheduleImpact: "Perda estimada de meio dia.", photoIds: ["ph3"], status: "em acompanhamento" },
  { id: "o3", type: "retrabalho", projectId: "p1", stageId: "s13", description: "Conduite da sala precisou ser reposicionado.", scheduleImpact: "Sem impacto relevante se corrigido hoje.", photoIds: ["ph6"], status: "aberta" }
];

export const materialsReceived: MaterialReceived[] = [
  { id: "m1", material: "Cimento CP-II", quantity: 30, unit: "sacos", supplier: "Deposito Bahia", receivedAt: "2026-06-18", projectId: "p1", simulatedReceipt: "Nota 18342" },
  { id: "m2", material: "Bloco ceramico", quantity: 500, unit: "unidades", supplier: "Ceramica Norte", receivedAt: "2026-06-15", projectId: "p1", simulatedReceipt: "Canhoto assinado" },
  { id: "m3", material: "Areia media", quantity: 5, unit: "m3", supplier: "Areial Sao Jorge", receivedAt: "2026-06-14", projectId: "p2", simulatedReceipt: "Ticket balanca" },
  { id: "m4", material: "Vergalhao 8mm", quantity: 40, unit: "barras", supplier: "Aco Forte", receivedAt: "2026-06-16", projectId: "p2", simulatedReceipt: "Nota 7621" }
];

export const purchases: Purchase[] = [
  { id: "c1", name: "Compra de cimento CP-II", value: 1350, category: "material", supplier: "Deposito Bahia", date: "2026-06-18", projectId: "p1" },
  { id: "c2", name: "Equipe de alvenaria - semana 3", value: 5800, category: "mao de obra", supplier: "Equipe Antonio", date: "2026-06-17", projectId: "p1" },
  { id: "c3", name: "Frete de areia", value: 420, category: "transporte", supplier: "Areial Sao Jorge", date: "2026-06-14", projectId: "p2" },
  { id: "c4", name: "Locacao de betoneira", value: 760, category: "equipamento", supplier: "LocaObra", date: "2026-06-12", projectId: "p2" },
  { id: "c5", name: "Instalador eletrico", value: 2400, category: "servico terceirizado", supplier: "Eletrica Ramos", date: "2026-06-18", projectId: "p1" }
];
