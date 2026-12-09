import { describe, expect, it } from "vitest";
import { calcularScoreRisco, diasDesde, type EntradaRisco } from "./scoreRisco";

const base: EntradaRisco = {
  frequencia: 95,
  frequenciaMinima: 75,
  media: 8,
  mediaMinima: 6,
  notasRecentes: [8, 8],
  diasSemAcesso: 1,
  justificativasPendentes: 0,
};

describe("calcularScoreRisco", () => {
  it("aluno saudável fica ok", () => {
    const r = calcularScoreRisco(base);
    expect(r).toMatchObject({ score: 0, nivel: "ok" });
  });

  it("frequência muito abaixo do mínimo trava em crítico", () => {
    expect(calcularScoreRisco({ ...base, frequencia: 60 }).nivel).toBe(
      "critico",
    );
  });

  it("queda de notas aumenta a tendência", () => {
    expect(
      calcularScoreRisco({ ...base, notasRecentes: [9, 6] }).dimensoes
        .tendencia,
    ).toBe(75);
  });

  it("sumiço da plataforma gera atenção", () => {
    const r = calcularScoreRisco({
      ...base,
      diasSemAcesso: 15,
      media: 6.5,
      frequencia: 80,
    });
    expect(r.nivel).toBe("atencao");
  });

  it("janela semanal evita falso positivo em aluno que estuda no fim de semana", () => {
    const r = calcularScoreRisco({
      ...base,
      diasSemAcesso: 5,
      estudaFimDeSemana: true,
    });
    expect(r.janelaSemanalAplicada).toBe(true);
    expect(r.dimensoes.engajamento).toBe(0);
    expect(r.nivel).toBe("ok");
  });

  it("retorna decomposição explicável dos fatores", () => {
    const r = calcularScoreRisco({
      ...base,
      frequencia: 72,
      entregasAtrasadas: 2,
    });
    expect(r.fatores.length).toBe(4);
    expect(r.fatores.some((f) => f.chave === "frequencia")).toBe(true);
    expect(r.fatores.some((f) => f.chave === "engajamento")).toBe(true);
  });

  it("dimensões sempre entre 0 e 100", () => {
    const r = calcularScoreRisco({
      ...base,
      frequencia: 0,
      media: 0,
      diasSemAcesso: 500,
    });
    Object.values(r.dimensoes).forEach((v) =>
      expect(v).toBeLessThanOrEqual(100),
    );
  });

  it("sem acesso registrado conta como muito tempo", () => {
    expect(diasDesde(null)).toBe(99);
  });
});
