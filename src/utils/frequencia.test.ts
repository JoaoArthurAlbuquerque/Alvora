import { describe, expect, it } from "vitest";
import {
  calcularPresencaAssincrona,
  TEMPO_MINIMO_SEGUNDOS,
} from "./frequencia";

describe("calcularPresencaAssincrona", () => {
  it("retorna 100% (Presente) quando consumo >= 75%, quiz concluído e tempo >= 15 min", () => {
    const res = calcularPresencaAssincrona({
      consumoPct: 80,
      quizConcluido: true,
      atividadeEnviada: false,
      tempoAtivoSegundos: TEMPO_MINIMO_SEGUNDOS,
    });
    expect(res.percentualPresenca).toBe(100);
    expect(res.status).toBe("Presente");
    expect(res.auditado).toBe(true);
  });

  it("retorna 50% (Parcial) quando consumo >= 50% e atividade prática enviada sem cumprir 100%", () => {
    const res = calcularPresencaAssincrona({
      consumoPct: 60,
      quizConcluido: false,
      atividadeEnviada: true,
      tempoAtivoSegundos: 600,
    });
    expect(res.percentualPresenca).toBe(50);
    expect(res.status).toBe("Parcial");
    expect(res.auditado).toBe(true);
  });

  it("retorna 0% (Ausente) em acesso passivo (< 15 min sem entrega)", () => {
    const res = calcularPresencaAssincrona({
      consumoPct: 85,
      quizConcluido: true,
      atividadeEnviada: false,
      tempoAtivoSegundos: 300, // 5 min < 15 min
    });
    expect(res.percentualPresenca).toBe(0);
    expect(res.status).toBe("Ausente");
    expect(res.justificativa).toContain("Acesso passivo");
  });

  it("retorna 0% (Ausente) quando não há acesso", () => {
    const res = calcularPresencaAssincrona({
      consumoPct: 0,
      quizConcluido: false,
      atividadeEnviada: false,
      tempoAtivoSegundos: 0,
    });
    expect(res.percentualPresenca).toBe(0);
    expect(res.status).toBe("Ausente");
  });
});
