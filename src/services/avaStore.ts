import { criarStorePersistente } from "./storePersistente";
import {
  calcularPresencaAssincrona,
  type ResultadoPresencaAssincrona,
} from "../utils/frequencia";

export type StatusAulaAluno = "Não iniciada" | "Em andamento" | "Concluída";

export interface QuizAula {
  pergunta: string;
  opcoes: string[];
  corretaIndex: number;
}

export interface AulaTrilha {
  id: string;
  disciplinaKey: string; // pode ser disciplinaId ou nome normalizado
  ordem: number;
  unidade: string;
  titulo: string;
  resumo: string;
  materialLeitura: string;
  anexoUrl?: string;
  videoUrl?: string;
  quiz: QuizAula;
  atividadePratica: string;
}

export interface ProgressoAulaAluno {
  aulaId: string;
  alunoId: string;
  consumoPct: number;
  tempoAtivoSegundos: number;
  quizConcluido: boolean;
  quizAcertou?: boolean;
  atividadeEnviada: boolean;
  respostaAtividade?: string;
  atualizadoEm: number;
}

export interface EmentaDisciplina {
  disciplinaKey: string;
  disciplinaNome: string;
  objetivos: string;
  ementa: string;
  bibliografia: string;
  atualizadoEm: number;
}

export interface FeedbackTutor {
  id: string;
  usuarioId: string;
  disciplinaNome?: string;
  tipo: "util" | "nao_util" | "erro";
  mensagemTrecho: string;
  criadoEm: number;
}

export interface EstadoAva {
  aulas: AulaTrilha[];
  progressos: ProgressoAulaAluno[];
  ementas: EmentaDisciplina[];
  feedbacksTutor: FeedbackTutor[];
}

const AULAS_INICIAIS: AulaTrilha[] = [
  {
    id: "aula-padrao-1",
    disciplinaKey: "padrao",
    ordem: 1,
    unidade: "Unidade 1 · Fundamentos",
    titulo: "Introdução, Conceitos-Chave e Metodologia",
    resumo:
      "Panorama dos conceitos fundamentais da disciplina, critérios de avaliação e aplicação prática no contexto escolar.",
    materialLeitura:
      "Nesta unidade introdutória, estabelecemos a base conceitual da disciplina. A compreensão dos fundamentos permite conectar teoria e resolução de problemas reais. Recomenda-se anotar os termos-chave e revisar os exemplos antes de responder ao quiz de fixação.",
    anexoUrl: "https://developer.mozilla.org/pt-BR/",
    videoUrl: "",
    quiz: {
      pergunta:
        "Qual é o principal objetivo da etapa de fixação ao final de cada unidade assíncrona?",
      opcoes: [
        "Substituir integralmente as avaliações semestrais",
        "Consolidar os conceitos-chave e validar a compreensão ativa do conteúdo",
        "Registrar apenas o horário de abertura da aba no navegador",
      ],
      corretaIndex: 1,
    },
    atividadePratica:
      "Elabore um resumo estruturado (3 a 5 linhas) destacando o principal conceito desta unidade e um exemplo de aplicação.",
  },
  {
    id: "aula-padrao-2",
    disciplinaKey: "padrao",
    ordem: 2,
    unidade: "Unidade 2 · Aprofundamento",
    titulo: "Análise Aplicada e Resolução de Estudos de Caso",
    resumo:
      "Aplicação guiada dos conceitos da Unidade 1 em cenários práticos, com foco em interpretação crítica.",
    materialLeitura:
      "Ao analisar um estudo de caso, identifique primeiro as variáveis envolvidas, depois relacione-as às regras estudadas na Unidade 1 e valide sua hipótese com evidências concretas do enunciado.",
    videoUrl: "",
    quiz: {
      pergunta:
        "Qual é o primeiro passo recomendado na análise de um estudo de caso?",
      opcoes: [
        "Identificar as variáveis e restrições do problema",
        "Pular diretamente para a conclusão sem leitura prévia",
        "Ignorar os dados quantitativos apresentados",
      ],
      corretaIndex: 0,
    },
    atividadePratica:
      "Descreva uma situação prática em que os conceitos desta unidade ajudam a tomar uma decisão fundamentada.",
  },
];

const EMENTAS_INICIAIS: EmentaDisciplina[] = [
  {
    disciplinaKey: "padrao",
    disciplinaNome: "Plano de Ensino Institucional",
    objetivos:
      "Desenvolver competências analíticas, leitura crítica e aplicação prática dos conteúdos curriculares com acompanhamento contínuo.",
    ementa:
      "Unidade 1: Fundamentos teóricos e metodológicos. Unidade 2: Estudos de caso aplicados e resolução de problemas. Avaliação contínua via AV1, AV2, atividades práticas e engajamento assíncrono.",
    bibliografia:
      "Material didático institucional Alvora; Guias de estudo e cadernos de exercícios da turma.",
    atualizadoEm: Date.now(),
  },
];

const store = criarStorePersistente<EstadoAva>("alvora:ava:v1", {
  aulas: AULAS_INICIAIS,
  progressos: [],
  ementas: EMENTAS_INICIAIS,
  feedbacksTutor: [],
});

export const useAvaStore = store.use;

export function normalizarChaveDisciplina(nomeOuId: string): string {
  return nomeOuId
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function listarAulasDisciplina(
  estado: EstadoAva,
  disciplinaId: string,
  disciplinaNome?: string,
): AulaTrilha[] {
  const chaveNome = disciplinaNome
    ? normalizarChaveDisciplina(disciplinaNome)
    : "";
  const especificas = estado.aulas.filter(
    (a) =>
      a.disciplinaKey === disciplinaId ||
      (chaveNome && a.disciplinaKey === chaveNome),
  );
  const lista =
    especificas.length > 0
      ? especificas
      : estado.aulas.filter((a) => a.disciplinaKey === "padrao");
  return [...lista].sort((a, b) => a.ordem - b.ordem);
}

export function obterEmentaDisciplina(
  estado: EstadoAva,
  disciplinaId: string,
  disciplinaNome?: string,
): EmentaDisciplina {
  const chaveNome = disciplinaNome
    ? normalizarChaveDisciplina(disciplinaNome)
    : "";
  return (
    estado.ementas.find(
      (e) =>
        e.disciplinaKey === disciplinaId ||
        (chaveNome && e.disciplinaKey === chaveNome),
    ) ?? {
      ...EMENTAS_INICIAIS[0],
      disciplinaNome: disciplinaNome ?? EMENTAS_INICIAIS[0].disciplinaNome,
    }
  );
}

export function statusAulaDoAluno(
  progresso?: ProgressoAulaAluno,
): StatusAulaAluno {
  if (!progresso) return "Não iniciada";
  if (
    progresso.consumoPct >= 75 &&
    progresso.quizConcluido &&
    progresso.atividadeEnviada
  ) {
    return "Concluída";
  }
  if (
    progresso.consumoPct > 0 ||
    progresso.tempoAtivoSegundos > 0 ||
    progresso.quizConcluido ||
    progresso.atividadeEnviada
  ) {
    return "Em andamento";
  }
  return "Não iniciada";
}

export function auditarPresencaAula(
  progresso?: ProgressoAulaAluno,
): ResultadoPresencaAssincrona {
  if (!progresso) {
    return calcularPresencaAssincrona({
      consumoPct: 0,
      quizConcluido: false,
      atividadeEnviada: false,
      tempoAtivoSegundos: 0,
    });
  }
  return calcularPresencaAssincrona({
    consumoPct: progresso.consumoPct,
    quizConcluido: progresso.quizConcluido,
    atividadeEnviada: progresso.atividadeEnviada,
    tempoAtivoSegundos: progresso.tempoAtivoSegundos,
  });
}

export const avaActions = {
  salvarAula(aula: Omit<AulaTrilha, "id"> & { id?: string }) {
    const atual = store.get();
    const id = aula.id ?? crypto.randomUUID();
    const existe = atual.aulas.some((a) => a.id === id);
    const novas = existe
      ? atual.aulas.map((a) => (a.id === id ? { ...aula, id } : a))
      : [...atual.aulas, { ...aula, id }];
    store.set({ ...atual, aulas: novas });
  },

  excluirAula(id: string) {
    const atual = store.get();
    store.set({
      ...atual,
      aulas: atual.aulas.filter((a) => a.id !== id),
    });
  },

  salvarEmenta(ementa: Omit<EmentaDisciplina, "atualizadoEm">) {
    const atual = store.get();
    const registro: EmentaDisciplina = { ...ementa, atualizadoEm: Date.now() };
    const existe = atual.ementas.some(
      (e) => e.disciplinaKey === ementa.disciplinaKey,
    );
    const novas = existe
      ? atual.ementas.map((e) =>
          e.disciplinaKey === ementa.disciplinaKey ? registro : e,
        )
      : [...atual.ementas, registro];
    store.set({ ...atual, ementas: novas });
  },

  atualizarProgresso(
    alunoId: string,
    aulaId: string,
    patch: Partial<Omit<ProgressoAulaAluno, "alunoId" | "aulaId">>,
  ) {
    const atual = store.get();
    const idx = atual.progressos.findIndex(
      (p) => p.alunoId === alunoId && p.aulaId === aulaId,
    );
    const base: ProgressoAulaAluno =
      idx >= 0
        ? atual.progressos[idx]
        : {
            alunoId,
            aulaId,
            consumoPct: 0,
            tempoAtivoSegundos: 0,
            quizConcluido: false,
            atividadeEnviada: false,
            atualizadoEm: Date.now(),
          };
    const atualizado: ProgressoAulaAluno = {
      ...base,
      ...patch,
      consumoPct: Math.max(base.consumoPct, patch.consumoPct ?? base.consumoPct),
      tempoAtivoSegundos: Math.max(
        base.tempoAtivoSegundos,
        patch.tempoAtivoSegundos ?? base.tempoAtivoSegundos,
      ),
      atualizadoEm: Date.now(),
    };
    const progressos =
      idx >= 0
        ? atual.progressos.map((p, i) => (i === idx ? atualizado : p))
        : [...atual.progressos, atualizado];
    store.set({ ...atual, progressos });
  },

  registrarFeedbackTutor(fb: Omit<FeedbackTutor, "id" | "criadoEm">) {
    const atual = store.get();
    store.set({
      ...atual,
      feedbacksTutor: [
        { ...fb, id: crypto.randomUUID(), criadoEm: Date.now() },
        ...atual.feedbacksTutor,
      ].slice(0, 200),
    });
  },
};
