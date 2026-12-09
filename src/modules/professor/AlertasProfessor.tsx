import React, { useState } from "react";
import { BellRing, ShieldCheck, TriangleAlert, UserSearch } from "lucide-react";
import { Card } from "../../core/ui/Card";
import { Badge } from "../../core/ui/Badge";
import { Button } from "../../core/ui/Button";
import { PageHeader } from "../../core/ui/PageHeader";
import { IconBubble } from "../../core/ui/IconBubble";
import { EstadoConsulta } from "../../core/ui/EstadoConsulta";
import { cn } from "../../core/lib/utils";
import { useRegras } from "../../services/regrasService";
import { classificar } from "../../services/radarRisco";
import { calcularScoreRisco } from "../../services/radar/scoreRisco";
import {
  useFrequenciaSala,
  type ResumoAluno,
} from "../../services/api/professor";
import {
  DossieAlunoModal,
  type DadosResumoDossie,
} from "../radar/DossieAlunoModal";
import { iniciais } from "./constantes";
import { SeletorSala } from "./SeletorSala";
import { useSalaSelecionada } from "./useSalaSelecionada";

const LinhaAluno: React.FC<{
  a: ResumoAluno;
  risco: boolean;
  limite: number;
  freqMinima: number;
  mediaMinima: number;
  onAbrirDossie: () => void;
}> = ({ a, risco, limite, freqMinima, mediaMinima, onAbrirDossie }) => {
  const resta = Math.floor((a.totalAulas * limite) / 100) - a.faltas;
  const uso = Math.min(100, (a.percentualFaltas / limite) * 100);
  const pctFreq = Math.max(0, 100 - a.percentualFaltas);
  const score = calcularScoreRisco({
    frequencia: pctFreq,
    frequenciaMinima: freqMinima,
    media: mediaMinima,
    mediaMinima,
    notasRecentes: [mediaMinima],
    diasSemAcesso: risco ? 7 : 3,
    justificativasPendentes: 0,
  });

  return (
    <li className="flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 rounded-[10px] bg-[#F5F7FF] border border-[#E2E8F0]">
      <div
        className={cn(
          "w-9 h-9 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0",
          risco ? "bg-rose-600" : "bg-amber-600",
        )}
      >
        {iniciais(a.nome)}
      </div>
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onAbrirDossie}
            className="text-sm font-bold text-[#1E293B] hover:text-[#5170FF] hover:underline truncate cursor-pointer text-left"
          >
            {a.nome}
          </button>
          <span
            className={cn(
              "text-sm font-extrabold tabular",
              risco ? "text-rose-700" : "text-amber-700",
            )}
          >
            {a.percentualFaltas}% faltas · Score {score.score}
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-all",
              risco ? "bg-rose-600" : "bg-amber-500",
            )}
            style={{ width: `${uso}%` }}
          />
        </div>
        <p className="text-[11px] text-slate-600 tabular">
          {a.faltas} faltas em {a.totalAulas} aulas
          {a.faltasAbonadas > 0 && ` · ${a.faltasAbonadas} abonada(s)`} ·{" "}
          {resta > 0 ? (
            `pode faltar mais ${resta}`
          ) : (
            <b className="text-rose-700">limite atingido</b>
          )}
        </p>
      </div>
      <Button
        size="sm"
        variant="outline"
        icon={<UserSearch size={13} />}
        onClick={onAbrirDossie}
      >
        Dossiê 360º
      </Button>
    </li>
  );
};

export const AlertasProfessor: React.FC = () => {
  const regras = useRegras();
  const limite = regras.limiteAlertaFaltas;
  const { salas, sala, setId, carregando, erro, recarregar } =
    useSalaSelecionada();
  const { data: freq } = useFrequenciaSala(sala?.id);
  const alunos = freq?.alunos ?? [];
  const [dossie, setDossie] = useState<DadosResumoDossie | null>(null);

  const emRisco = alunos
    .filter((a) => a.percentualFaltas > limite)
    .sort((x, y) => y.percentualFaltas - x.percentualFaltas);
  const atencao = alunos
    .filter(
      (a) =>
        a.percentualFaltas <= limite &&
        classificar(a.percentualFaltas, null, regras).nivel === "atencao",
    )
    .sort((x, y) => y.percentualFaltas - x.percentualFaltas);

  return (
    <div className="space-y-6">
      {/* O cabeçalho do layout já mostra "Alertas de Faltas": aqui vai a turma */}
      <PageHeader
        titulo={
          sala
            ? `${sala.turmaNome} · ${sala.disciplinaNome}`
            : "Selecione uma turma"
        }
        descricao={`Alunos desta turma · limite de faltas: ${limite}% das aulas`}
        acao={<SeletorSala salas={salas} valor={sala?.id} onChange={setId} />}
      />

      <EstadoConsulta
        carregando={carregando}
        erro={erro}
        vazio={!sala}
        textoVazio="Nenhuma disciplina vinculada a você ainda."
        onTentar={() => recarregar()}
      >
        <div className="grid grid-cols-3 gap-3">
          {[
            {
              l: "Em risco",
              v: emRisco.length,
              i: BellRing,
              c: "rose" as const,
            },
            {
              l: "Atenção",
              v: atencao.length,
              i: TriangleAlert,
              c: "amber" as const,
            },
            {
              l: "Regulares",
              v: alunos.length - emRisco.length - atencao.length,
              i: ShieldCheck,
              c: "emerald" as const,
            },
          ].map((k) => (
            <Card
              key={k.l}
              className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left"
            >
              <IconBubble icone={k.i} cor={k.c} tamanho="sm" />
              <div>
                <p className="text-[11px] text-slate-500">{k.l}</p>
                <p className="text-2xl font-extrabold text-ink tabular">
                  {k.v}
                </p>
              </div>
            </Card>
          ))}
        </div>

        {[
          {
            titulo: "Acima do limite",
            lista: emRisco,
            risco: true,
            badge: "danger" as const,
          },
          {
            titulo: "Perto do limite",
            lista: atencao,
            risco: false,
            badge: "warning" as const,
          },
        ].map((s) => (
          <Card key={s.titulo} className="space-y-3">
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-ink">{s.titulo}</h3>
              <Badge variant={s.badge}>{s.lista.length}</Badge>
            </div>
            {s.lista.length ? (
              <ul className="space-y-2">
                {s.lista.map((a) => (
                  <LinhaAluno
                    key={a.id}
                    a={a}
                    risco={s.risco}
                    limite={limite}
                    freqMinima={regras.frequenciaMinima}
                    mediaMinima={regras.mediaMinima}
                    onAbrirDossie={() =>
                      setDossie({
                        id: a.id,
                        nome: a.nome,
                        turmaNome: sala?.turmaNome,
                        percentualFrequencia: Math.max(
                          0,
                          100 - a.percentualFaltas,
                        ),
                        faltas: a.faltas,
                        totalAulas: a.totalAulas,
                      })
                    }
                  />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500 py-4 text-center">
                Nenhum estudante nesta faixa de risco.
              </p>
            )}
          </Card>
        ))}
      </EstadoConsulta>
      <DossieAlunoModal aluno={dossie} onClose={() => setDossie(null)} />
    </div>
  );
};
