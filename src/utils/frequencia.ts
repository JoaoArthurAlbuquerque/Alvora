/** Percentual com 1 casa decimal, arredondado (28/36 -> 77.8). */
export const calcularPercentual = (presencas: number, total: number): number =>
  total ? Math.round((presencas / total) * 1000) / 10 : 100;

export interface EntradaPresencaAssincrona {
  consumoPct: number; // 0 a 100
  quizConcluido: boolean;
  atividadeEnviada: boolean;
  tempoAtivoSegundos: number;
}

export interface ResultadoPresencaAssincrona {
  percentualPresenca: 0 | 50 | 100;
  status: "Presente" | "Parcial" | "Ausente";
  justificativa: string;
  auditado: true;
}

export const TEMPO_MINIMO_SEGUNDOS = 15 * 60; // 15 minutos ativos reais

/**
 * Motor de Frequência Assíncrona Auditável:
 * - 100% (Presente): consumo >= 75% + conclusão do quiz de fixação + tempo ativo >= 15 min
 * - 50% (Parcial): consumo >= 50% + envio de exercício prático
 * - 0% (Ausente): acesso passivo (< 15 min sem entrega) ou não acesso
 */
export function calcularPresencaAssincrona(
  e: EntradaPresencaAssincrona,
): ResultadoPresencaAssincrona {
  const consumo = Math.max(0, Math.min(100, Math.round(e.consumoPct)));
  const minutos = Math.floor(Math.max(0, e.tempoAtivoSegundos) / 60);

  if (
    consumo >= 75 &&
    e.quizConcluido &&
    e.tempoAtivoSegundos >= TEMPO_MINIMO_SEGUNDOS
  ) {
    return {
      percentualPresenca: 100,
      status: "Presente",
      justificativa: `Consumo de ${consumo}% do conteúdo, quiz de fixação concluído e ${minutos} min de tempo ativo real (>= 15 min).`,
      auditado: true,
    };
  }

  if (consumo >= 50 && e.atividadeEnviada) {
    return {
      percentualPresenca: 50,
      status: "Parcial",
      justificativa: `Consumo de ${consumo}% do conteúdo com envio da atividade prática (${minutos} min ativos). Conclua o quiz e atinja 75% + 15 min para presença integral.`,
      auditado: true,
    };
  }

  if (e.tempoAtivoSegundos === 0 && consumo === 0 && !e.atividadeEnviada) {
    return {
      percentualPresenca: 0,
      status: "Ausente",
      justificativa: "Nenhum acesso ativo registrado nesta aula.",
      auditado: true,
    };
  }

  return {
    percentualPresenca: 0,
    status: "Ausente",
    justificativa: `Acesso passivo ou insuficiente (${consumo}% consumido, ${minutos} min ativos, quiz ${e.quizConcluido ? "concluído" : "pendente"}, atividade ${e.atividadeEnviada ? "enviada" : "pendente"}).`,
    auditado: true,
  };
}
