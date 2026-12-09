export type NivelRisco = "ok" | "atencao" | "critico";

export interface EntradaRisco {
  frequencia: number; // 0–100 (%)
  frequenciaMinima: number; // ex.: 75
  frequenciaAssincrona?: number; // 0–100 (%)
  media: number; // 0–10
  mediaMinima: number; // ex.: 6 ou 7
  notasRecentes: number[]; // da mais antiga para a mais nova
  diasSemAcesso: number;
  justificativasPendentes: number;
  entregasAtrasadas?: number;
  /** Quando true, acessos concentrados nos fins de semana dentro de 7 dias não penalizam engajamento */
  estudaFimDeSemana?: boolean;
}

export interface Dimensoes {
  frequencia: number;
  notas: number;
  tendencia: number;
  engajamento: number;
  justificativas: number;
}

export interface FatorRiscoExplicavel {
  chave: string;
  label: string;
  valor: string;
  contribuicaoPct: number;
  impacto: "baixo" | "medio" | "alto";
}

export interface ResultadoRisco {
  score: number;
  nivel: NivelRisco;
  dimensoes: Dimensoes;
  fatores: FatorRiscoExplicavel[];
  janelaSemanalAplicada: boolean;
}

const PESOS: Dimensoes = {
  frequencia: 0.3,
  notas: 0.3,
  tendencia: 0.15,
  engajamento: 0.18,
  justificativas: 0.07,
};

const lim = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

const impactoDe = (v: number): "baixo" | "medio" | "alto" =>
  v >= 65 ? "alto" : v >= 30 ? "medio" : "baixo";

export function calcularScoreRisco(e: EntradaRisco): ResultadoRisco {
  const n = e.notasRecentes;
  const freqCombinada =
    e.frequenciaAssincrona !== undefined
      ? Math.round((e.frequencia * 0.7 + e.frequenciaAssincrona * 0.3) * 10) / 10
      : e.frequencia;

  // Janela temporal semanal: evita falso positivo para quem estuda nos fins de semana (<= 7 dias)
  const janelaSemanalAplicada =
    Boolean(e.estudaFimDeSemana) && e.diasSemAcesso <= 7;
  const diasEfetivos = janelaSemanalAplicada ? 0 : e.diasSemAcesso;
  const atrasos = Math.max(0, e.entregasAtrasadas ?? 0);

  const dimensoes: Dimensoes = {
    frequencia: lim((e.frequenciaMinima + 10 - freqCombinada) * 5),
    notas: lim((e.mediaMinima + 1 - e.media) * 33),
    tendencia: n.length < 2 ? 0 : lim((n[0] - n[n.length - 1]) * 25),
    engajamento: lim((diasEfetivos - 3) * 10 + atrasos * 15),
    justificativas: lim(e.justificativasPendentes * 25),
  };

  const score = lim(
    (Object.keys(PESOS) as (keyof Dimensoes)[]).reduce(
      (s, k) => s + dimensoes[k] * PESOS[k],
      0,
    ),
  );

  // Reprovação iminente é crítica, independente da média ponderada
  const travaCritica = dimensoes.frequencia >= 100 || dimensoes.notas >= 100;
  const nivel: NivelRisco =
    travaCritica || score >= 60 ? "critico" : score >= 30 ? "atencao" : "ok";

  const fatores: FatorRiscoExplicavel[] = [
    {
      chave: "frequencia",
      label: "Frequência (presencial + assíncrona)",
      valor: `${freqCombinada.toFixed(1)}% (mín. ${e.frequenciaMinima}%)`,
      contribuicaoPct: Math.round(dimensoes.frequencia * PESOS.frequencia),
      impacto: impactoDe(dimensoes.frequencia),
    },
    {
      chave: "notas",
      label: "Média parcial (AV1/AV2)",
      valor: `${e.media.toFixed(1)} (mín. ${e.mediaMinima.toFixed(1)})`,
      contribuicaoPct: Math.round(dimensoes.notas * PESOS.notas),
      impacto: impactoDe(dimensoes.notas),
    },
    {
      chave: "engajamento",
      label: "Acesso ao AVA e entregas",
      valor: janelaSemanalAplicada
        ? `Estudo concentrado no fim de semana (${e.diasSemAcesso}d)`
        : `${e.diasSemAcesso}d sem acesso · ${atrasos} atraso(s)`,
      contribuicaoPct: Math.round(dimensoes.engajamento * PESOS.engajamento),
      impacto: impactoDe(dimensoes.engajamento),
    },
    {
      chave: "tendencia",
      label: "Tendência de notas",
      valor:
        n.length >= 2
          ? `${n[0].toFixed(1)} -> ${n[n.length - 1].toFixed(1)}`
          : "Histórico insuficiente",
      contribuicaoPct: Math.round(dimensoes.tendencia * PESOS.tendencia),
      impacto: impactoDe(dimensoes.tendencia),
    },
  ];

  return { score, nivel, dimensoes, fatores, janelaSemanalAplicada };
}

export const diasDesde = (data: string | null, hoje = new Date()) =>
  data
    ? Math.floor((hoje.getTime() - new Date(data).getTime()) / 86_400_000)
    : 99;
