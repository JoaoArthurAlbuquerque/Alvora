import React, { useMemo } from "react";
import {
  User,
  BookOpen,
  CalendarCheck,
  FileCheck2,
  Activity,
  Handshake,
} from "lucide-react";
import { Modal } from "../../core/ui/Modal";
import { Badge } from "../../core/ui/Badge";
import { useJustificativas } from "../../services/justificativaStore";
import { useIntervencoes } from "../../services/api/intervencoes";
import {
  auditarPresencaAula,
  statusAulaDoAluno,
  useAvaStore,
} from "../../services/avaStore";
import { useAlertas } from "../../services/radarRisco";

export interface DadosResumoDossie {
  id: string;
  nome: string;
  matricula?: string;
  turmaNome?: string;
  percentualFrequencia?: number;
  faltas?: number;
  totalAulas?: number;
  mediaAtual?: number | null;
}

export const DossieAlunoModal: React.FC<{
  aluno: DadosResumoDossie | null;
  onClose: () => void;
}> = ({ aluno, onClose }) => {
  const ava = useAvaStore();
  const justificativas = useJustificativas();
  const alertas = useAlertas();
  const { data: intervencoes = [] } = useIntervencoes(aluno?.id ?? "");

  const progressosAluno = useMemo(
    () =>
      aluno ? ava.progressos.filter((p) => p.alunoId === aluno.id) : [],
    [ava.progressos, aluno],
  );

  const justAluno = useMemo(
    () =>
      aluno ? justificativas.filter((j) => j.alunoId === aluno.id) : [],
    [justificativas, aluno],
  );

  const alertasAluno = useMemo(
    () => (aluno ? alertas.filter((a) => a.alunoId === aluno.id) : []),
    [alertas, aluno],
  );

  if (!aluno) return null;

  const tempoTotalMin = Math.floor(
    progressosAluno.reduce((s, p) => s + p.tempoAtivoSegundos, 0) / 60,
  );
  const concluidas = progressosAluno.filter(
    (p) => statusAulaDoAluno(p) === "Concluída",
  ).length;
  const mediaConsumo = progressosAluno.length
    ? Math.round(
        progressosAluno.reduce((s, p) => s + p.consumoPct, 0) /
          progressosAluno.length,
      )
    : 0;

  return (
    <Modal
      isOpen={!!aluno}
      onClose={onClose}
      title="Dossiê 360º do Estudante"
    >
      <div className="space-y-4 max-h-[72vh] overflow-y-auto pr-1">
        {/* Cabeçalho cadastral */}
        <div className="flex items-center gap-3 p-3.5 rounded-[12px] bg-[#EEF2FF] border border-[#5170FF]/25">
          <div className="w-11 h-11 rounded-full bg-[#5170FF] text-white flex items-center justify-center shrink-0">
            <User size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-base font-extrabold text-[#1E293B] truncate">
              {aluno.nome}
            </p>
            <p className="text-xs text-slate-600 tabular">
              Matrícula: {aluno.matricula ?? "Não informada"}
              {aluno.turmaNome ? ` · ${aluno.turmaNome}` : ""}
            </p>
          </div>
        </div>

        {/* Indicadores rápidos */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular">
          <div className="p-3 rounded-[10px] bg-white border border-[#E2E8F0]">
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <CalendarCheck size={12} className="text-[#5170FF]" /> Frequência
            </p>
            <p className="text-lg font-extrabold text-[#1E293B] mt-0.5">
              {aluno.percentualFrequencia != null
                ? `${aluno.percentualFrequencia}%`
                : "—"}
            </p>
          </div>
          <div className="p-3 rounded-[10px] bg-white border border-[#E2E8F0]">
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <BookOpen size={12} className="text-[#5170FF]" /> Média parcial
            </p>
            <p className="text-lg font-extrabold text-[#1E293B] mt-0.5">
              {aluno.mediaAtual != null ? aluno.mediaAtual.toFixed(1) : "—"}
            </p>
          </div>
          <div className="p-3 rounded-[10px] bg-white border border-[#E2E8F0]">
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <Activity size={12} className="text-[#5170FF]" /> Tempo AVA
            </p>
            <p className="text-lg font-extrabold text-[#1E293B] mt-0.5">
              {tempoTotalMin} min
            </p>
          </div>
          <div className="p-3 rounded-[10px] bg-white border border-[#E2E8F0]">
            <p className="text-[11px] text-slate-500">Consumo médio</p>
            <p className="text-lg font-extrabold text-[#1E293B] mt-0.5">
              {mediaConsumo}%
            </p>
          </div>
        </div>

        {/* Engajamento AVA */}
        <div className="p-3.5 rounded-[12px] bg-[#F5F7FF] border border-[#E2E8F0] space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-extrabold text-[#1E293B] uppercase tracking-wider">
              Engajamento Assíncrono (AVA)
            </h4>
            <Badge variant="primary">{concluidas} aula(s) concluída(s)</Badge>
          </div>
          {progressosAluno.length === 0 ? (
            <p className="text-xs text-slate-500">
              Sem registros de trilhas assíncronas neste dispositivo.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {progressosAluno.map((p) => {
                const audit = auditarPresencaAula(p);
                return (
                  <li
                    key={p.aulaId}
                    className="flex items-center justify-between gap-2 text-xs bg-white p-2 rounded-[8px] border border-[#E2E8F0]"
                  >
                    <span className="font-medium text-[#1E293B] truncate">
                      Aula {p.aulaId} · {p.consumoPct}% consumido
                    </span>
                    <Badge
                      variant={
                        audit.status === "Presente"
                          ? "success"
                          : audit.status === "Parcial"
                            ? "warning"
                            : "danger"
                      }
                    >
                      {audit.percentualPresenca}% ({audit.status})
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Justificativas enviadas */}
        <div className="p-3.5 rounded-[12px] bg-white border border-[#E2E8F0] space-y-2">
          <h4 className="text-xs font-extrabold text-[#1E293B] uppercase tracking-wider flex items-center gap-1.5">
            <FileCheck2 size={13} className="text-[#5170FF]" />
            Justificativas de Falta ({justAluno.length})
          </h4>
          {justAluno.length === 0 ? (
            <p className="text-xs text-slate-500">
              Nenhuma justificativa registrada.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {justAluno.map((j) => (
                <li
                  key={j.id}
                  className="text-xs p-2.5 rounded-[8px] bg-[#F5F7FF] border border-[#E2E8F0] space-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#1E293B]">
                      {j.disciplinaNome} · {j.dataFalta}
                    </span>
                    <Badge
                      variant={
                        j.status === "aprovada"
                          ? "success"
                          : j.status === "recusada"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {j.status}
                    </Badge>
                  </div>
                  <p className="text-slate-600">{j.motivo}</p>
                  {j.parecer && (
                    <p className="text-slate-500 italic">Parecer: {j.parecer}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Histórico de Intervenções Pedagógicas */}
        <div className="p-3.5 rounded-[12px] bg-white border border-[#E2E8F0] space-y-2">
          <h4 className="text-xs font-extrabold text-[#1E293B] uppercase tracking-wider flex items-center gap-1.5">
            <Handshake size={13} className="text-[#5170FF]" />
            Intervenções Pedagógicas
          </h4>
          {intervencoes.length === 0 && alertasAluno.length === 0 ? (
            <p className="text-xs text-slate-500">
              Nenhuma intervenção registrada até o momento.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {intervencoes.map((iv) => (
                <li
                  key={iv.id}
                  className="text-xs p-2 rounded-[8px] bg-[#F5F7FF] border border-[#E2E8F0]"
                >
                  <span className="font-bold text-[#1E293B] uppercase">
                    {iv.tipo}
                  </span>
                  {iv.observacao ? ` — ${iv.observacao}` : ""}
                </li>
              ))}
              {alertasAluno.flatMap((al) =>
                (al.planoIntervencao ?? []).map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 text-xs p-2 rounded-[8px] bg-[#F5F7FF] border border-[#E2E8F0]"
                  >
                    <span className="font-medium text-[#1E293B]">
                      {p.acao}
                    </span>
                    <Badge
                      variant={
                        p.status === "Resolvido"
                          ? "success"
                          : p.status === "Em acompanhamento"
                            ? "primary"
                            : "warning"
                      }
                    >
                      {p.status}
                    </Badge>
                  </li>
                )),
              )}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
};
