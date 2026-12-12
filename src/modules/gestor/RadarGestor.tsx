import React, { useMemo, useState } from "react";
import {
  Radar,
  Search,
  Bell,
  BellRing,
  Handshake,
  History,
  FileDown,
  ChevronDown,
  CheckCircle2,
  SlidersHorizontal,
  XCircle,
  Download,
  UserCheck,
} from "lucide-react";
import { Card } from "../../core/ui/Card";
import { Badge } from "../../core/ui/Badge";
import { Button } from "../../core/ui/Button";
import { Modal } from "../../core/ui/Modal";
import { IconBubble } from "../../core/ui/IconBubble";
import {
  useAlertas,
  alertaStore,
  alertaAtivo,
  type NivelRisco,
  type StatusPlanoIntervencao,
} from "../../services/radarRisco";
import { calcularScoreRisco } from "../../services/radar/scoreRisco";
import { useFrequenciaTurma } from "../../services/frequenciaTurma";
import { useRegras } from "../../services/regrasService";
import { cn } from "../../core/lib/utils";
import {
  FILTROS,
  GESTOR_ID,
  SELO_MOTIVO,
  fmt,
  iniciais,
  type Filtro,
} from "./constantes";
import { ModalTexto } from "./ModalTexto";
import {
  DossieAlunoModal,
  type DadosResumoDossie,
} from "../radar/DossieAlunoModal";

const ACOES_INTERVENCAO = [
  "Agendar tutoria individual",
  "Liberar prazo extra contingencial",
  "Enviar trilha de revisão assíncrona",
  "Contato com responsável / coordenação",
];

const NIVEL_BADGE: Record<
  NivelRisco,
  { label: string; variant: "success" | "warning" | "danger" }
> = {
  ok: { label: "BAIXO", variant: "success" },
  atencao: { label: "MÉDIO", variant: "warning" },
  critico: { label: "ALTO", variant: "danger" },
};

export const RadarGestor: React.FC = () => {
  const { frequenciaMinima: FREQ_MINIMA, mediaMinima: MEDIA_MINIMA } =
    useRegras();
  const todos = useAlertas();
  const alertas = useMemo(() => todos.filter(alertaAtivo), [todos]);
  const { alunos } = useFrequenciaTurma();

  const [filtro, setFiltro] = useState<Filtro>("TODOS");
  const [filtroTurma, setFiltroTurma] = useState<string>("TODAS");
  const [filtroNivel, setFiltroNivel] = useState<"TODOS" | NivelRisco>("TODOS");
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState<string | null>(null);

  // Modais HITL e Plano de Intervenção
  const [planoAlertaId, setPlanoAlertaId] = useState<string | null>(null);
  const [acaoSelecionada, setAcaoSelecionada] = useState(ACOES_INTERVENCAO[0]);
  const [obsPlano, setObsPlano] = useState("");

  const [ajustandoId, setAjustandoId] = useState<string | null>(null);
  const [nivelAjuste, setNivelAjuste] = useState<NivelRisco>("atencao");
  const [justAjuste, setJustAjuste] = useState("");

  const [descartandoId, setDescartandoId] = useState<string | null>(null);
  const [dossieAluno, setDossieAluno] = useState<DadosResumoDossie | null>(
    null,
  );

  const porId = useMemo(() => new Map(alunos.map((a) => [a.id, a])), [alunos]);
  const turmasDisponiveis = useMemo(
    () => Array.from(new Set(alertas.map((a) => a.turmaId))).sort(),
    [alertas],
  );

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return alertas
      .filter((a) => filtro === "TODOS" || a.motivo === filtro)
      .filter((a) => filtroTurma === "TODAS" || a.turmaId === filtroTurma)
      .map((al) => {
        const aluno = porId.get(al.alunoId);
        const freq = aluno?.percentualFrequencia ?? 82;
        const score = calcularScoreRisco({
          frequencia: freq,
          frequenciaMinima: FREQ_MINIMA,
          media: al.motivo === "NOTA" || al.motivo === "AMBOS" ? 5.2 : 7.4,
          mediaMinima: MEDIA_MINIMA,
          notasRecentes:
            al.motivo === "NOTA" || al.motivo === "AMBOS" ? [6.8, 5.2] : [7.5, 7.4],
          diasSemAcesso: freq < FREQ_MINIMA ? 8 : 3,
          justificativasPendentes: 0,
          entregasAtrasadas: al.motivo === "AMBOS" ? 2 : 0,
        });
        const nivelEfetivo = al.validacao?.nivelManual ?? score.nivel;
        return { al, aluno, score, nivelEfetivo };
      })
      .filter(
        ({ nivelEfetivo }) =>
          filtroNivel === "TODOS" || nivelEfetivo === filtroNivel,
      )
      .filter(({ al, aluno }) =>
        (aluno?.nome ?? al.alunoId).toLowerCase().includes(termo),
      )
      .sort((x, y) => y.score.score - x.score.score);
  }, [
    alertas,
    filtro,
    filtroTurma,
    filtroNivel,
    busca,
    porId,
    FREQ_MINIMA,
    MEDIA_MINIMA,
  ]);

  const contar = (f: Filtro) =>
    f === "TODOS"
      ? alertas.length
      : alertas.filter((a) => a.motivo === f).length;

  const [agora] = useState(() => Date.now());

  // Evolução temporal simples das últimas 4 semanas (ativos vs resolvidos)
  const serieSemanal = useMemo(() => {
    return [3, 2, 1, 0].map((semAtras) => {
      const fim = agora - semAtras * 7 * 86_400_000;
      const ativos = todos.filter(
        (a) => a.criadoEm <= fim && (!a.resolvidoEm || a.resolvidoEm > fim),
      ).length;
      const resolvidos = todos.filter(
        (a) => a.resolvidoEm && a.resolvidoEm <= fim,
      ).length;
      return {
        label: semAtras === 0 ? "Atual" : `-${semAtras} sem`,
        ativos,
        resolvidos,
      };
    });
  }, [todos, agora]);
  const maxSerie = Math.max(
    1,
    ...serieSemanal.map((s) => Math.max(s.ativos, s.resolvidos)),
  );

  const exportarCSV = () => {
    const cab = [
      "Aluno",
      "Matricula",
      "Turma",
      "NivelRisco",
      "Score",
      "FrequenciaPct",
      "Motivo",
      "StatusHITL",
    ].join(";");
    const linhas = lista.map(({ al, aluno, score, nivelEfetivo }) =>
      [
        aluno?.nome ?? al.alunoId,
        aluno?.matricula ?? "",
        al.turmaId,
        NIVEL_BADGE[nivelEfetivo].label,
        score.score,
        aluno?.percentualFrequencia ?? "",
        al.motivo,
        al.validacao?.status ?? "pendente",
      ].join(";"),
    );
    const blob = new Blob([`${cab}\n${linhas.join("\n")}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `radar-risco-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const alertaPlano = alertas.find((a) => a.id === planoAlertaId) ?? null;

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <IconBubble icone={Radar} cor="primary" />
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-extrabold text-[#1E293B]">
            Radar de Risco Preditivo (HITL)
          </h3>
          <p className="text-xs text-slate-500">
            Score explicável com janela semanal · Nenhuma alteração oficial sem validação docente ou da gestão.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          <Button
            size="sm"
            variant="outline"
            icon={<Download size={14} />}
            onClick={exportarCSV}
          >
            Exportar CSV
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={<FileDown size={14} />}
            onClick={() => window.print()}
          >
            Imprimir / PDF
          </Button>
        </div>
      </div>

      {/* Evolução temporal compacta */}
      <div className="p-3.5 rounded-[12px] bg-[#F5F7FF] border border-[#E2E8F0]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-[#1E293B]">
            Evolução Temporal de Alertas (4 semanas)
          </span>
          <span className="text-[11px] text-slate-500">
            Azul: ativos · Verde: resolvidos
          </span>
        </div>
        <div className="grid grid-cols-4 gap-3 items-end h-16">
          {serieSemanal.map((s) => (
            <div key={s.label} className="flex flex-col items-center gap-1">
              <div className="flex items-end gap-1 h-10">
                <div
                  className="w-3 rounded-t bg-[#5170FF]"
                  style={{
                    height: `${Math.max(4, (s.ativos / maxSerie) * 40)}px`,
                  }}
                  title={`${s.ativos} ativos`}
                />
                <div
                  className="w-3 rounded-t bg-emerald-500"
                  style={{
                    height: `${Math.max(4, (s.resolvidos / maxSerie) * 40)}px`,
                  }}
                  title={`${s.resolvidos} resolvidos`}
                />
              </div>
              <span className="text-[10px] font-medium text-slate-600 tabular">
                {s.label} ({s.ativos})
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-2 no-print">
        {FILTROS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFiltro(f)}
            className={cn(
              "px-3 h-8 rounded-[10px] text-xs font-semibold border cursor-pointer transition-colors",
              filtro === f
                ? "bg-[#5170FF] text-white border-[#5170FF]"
                : "bg-white text-slate-600 border-[#E2E8F0] hover:border-[#5170FF]/40",
            )}
          >
            {f === "TODOS" ? "Todos" : SELO_MOTIVO[f].label}{" "}
            <span className="opacity-80 tabular">({contar(f)})</span>
          </button>
        ))}

        <select
          aria-label="Filtrar por nível de risco"
          value={filtroNivel}
          onChange={(e) =>
            setFiltroNivel(e.target.value as "TODOS" | NivelRisco)
          }
          className="h-8 px-2.5 rounded-[10px] border border-[#E2E8F0] bg-white text-xs text-[#1E293B]"
        >
          <option value="TODOS">Nível: Todos</option>
          <option value="critico">Alto risco</option>
          <option value="atencao">Médio risco</option>
          <option value="ok">Baixo risco</option>
        </select>

        {turmasDisponiveis.length > 0 && (
          <select
            aria-label="Filtrar por turma"
            value={filtroTurma}
            onChange={(e) => setFiltroTurma(e.target.value)}
            className="h-8 px-2.5 rounded-[10px] border border-[#E2E8F0] bg-white text-xs text-[#1E293B]"
          >
            <option value="TODAS">Turma: Todas</option>
            {turmasDisponiveis.map((t) => (
              <option key={t} value={t}>
                Turma {t}
              </option>
            ))}
          </select>
        )}

        <div className="relative ml-auto w-full sm:w-52">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar aluno..."
            className="w-full h-8 pl-8 pr-3 rounded-[10px] border border-[#E2E8F0] bg-white text-xs text-[#1E293B] focus:outline-none focus:border-[#5170FF]"
          />
        </div>
      </div>

      {lista.length === 0 && (
        <p className="text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 p-4 rounded-[12px] text-center">
          Nenhum alerta ativo para os filtros selecionados.
        </p>
      )}

      <div className="space-y-3">
        {lista.map(({ al, aluno, score, nivelEfetivo }) => {
          const selo = SELO_MOTIVO[al.motivo];
          const badgeNivel = NIVEL_BADGE[nivelEfetivo];
          const expandido = aberto === al.id;
          const validacao = al.validacao;

          return (
            <div
              key={al.id}
              className={cn(
                "p-4 rounded-[12px] bg-white border border-[#E2E8F0] border-l-4 space-y-3",
                selo.borda,
              )}
            >
              <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#5170FF] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {iniciais(aluno?.nome ?? al.alunoId)}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setDossieAluno({
                            id: al.alunoId,
                            nome: aluno?.nome ?? al.alunoId,
                            matricula: aluno?.matricula,
                            turmaNome: `Turma ${al.turmaId}`,
                            percentualFrequencia: aluno?.percentualFrequencia,
                            faltas: aluno?.faltas,
                            totalAulas: aluno?.totalAulas,
                          })
                        }
                        className="text-sm font-bold text-[#1E293B] hover:text-[#5170FF] hover:underline cursor-pointer text-left"
                      >
                        {aluno?.nome ?? al.alunoId}
                      </button>
                      {aluno && (
                        <span className="text-[11px] text-slate-500 tabular">
                          {aluno.matricula}
                        </span>
                      )}
                      <Badge variant={badgeNivel.variant}>
                        Risco {badgeNivel.label} · {score.score} pts
                      </Badge>
                      <span
                        className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded-full",
                          selo.cls,
                        )}
                      >
                        {selo.label}
                      </span>
                      {validacao && validacao.status !== "pendente" && (
                        <Badge variant="primary">
                          <UserCheck size={10} /> HITL: {validacao.status}
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Turma {al.turmaId} · aberto em {fmt(al.criadoEm)} ·{" "}
                      {(al.planoIntervencao ?? []).length} ação(ões) no plano
                    </p>
                  </div>
                </div>

                {/* Ações HITL e Plano */}
                <div className="flex flex-wrap items-center gap-1.5 no-print">
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<CheckCircle2 size={13} />}
                    onClick={() => alertaStore.validarAlerta(al.id, GESTOR_ID)}
                  >
                    Validar
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<SlidersHorizontal size={13} />}
                    onClick={() => {
                      setAjustandoId(al.id);
                      setNivelAjuste(nivelEfetivo);
                      setJustAjuste("");
                    }}
                  >
                    Ajustar
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<XCircle size={13} />}
                    onClick={() => setDescartandoId(al.id)}
                  >
                    Descartar
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Handshake size={13} />}
                    onClick={() => setPlanoAlertaId(al.id)}
                  >
                    Intervenção
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={al.notificado.aluno}
                    icon={
                      al.notificado.aluno ? (
                        <BellRing size={13} />
                      ) : (
                        <Bell size={13} />
                      )
                    }
                    onClick={() => alertaStore.notificar(al.id, GESTOR_ID)}
                  >
                    {al.notificado.aluno ? "Notificado" : "Notificar"}
                  </Button>
                  <button
                    type="button"
                    onClick={() => setAberto(expandido ? null : al.id)}
                    className="flex items-center gap-1 px-2.5 h-8 rounded-[10px] text-[11px] font-bold text-[#5170FF] hover:bg-[#EEF2FF] cursor-pointer"
                  >
                    <History size={13} /> {al.historico.length}
                    <ChevronDown
                      size={13}
                      className={cn(
                        "transition-transform",
                        expandido && "rotate-180",
                      )}
                    />
                  </button>
                </div>
              </div>

              {/* Decomposição explicável dos fatores */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-[#E2E8F0]">
                {score.fatores.map((f) => (
                  <div
                    key={f.chave}
                    className="p-2.5 rounded-[10px] bg-[#F5F7FF] border border-[#E2E8F0]"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold text-slate-600 truncate">
                        {f.label}
                      </span>
                      <span className="text-[10px] font-bold text-[#2A3FD6] tabular">
                        +{f.contribuicaoPct} pts
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#1E293B] mt-0.5 tabular">
                      {f.valor}
                    </p>
                  </div>
                ))}
              </div>

              {expandido && (
                <ol className="relative ml-4 border-l-2 border-[#5170FF]/25 space-y-2.5 pt-1">
                  {[...al.historico].reverse().map((h, i) => (
                    <li key={i} className="relative pl-4 text-xs">
                      <span
                        className={cn(
                          "absolute -left-[7px] top-1 w-2.5 h-2.5 rounded-full",
                          i === 0 ? "bg-[#5170FF]" : "bg-slate-300",
                        )}
                      />
                      <p className="font-semibold text-[#1E293B]">{h.acao}</p>
                      <p className="text-[11px] text-slate-500 tabular">
                        {fmt(h.em)} · {h.porId}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal: Plano de Intervenção Pedagógica */}
      <Modal
        isOpen={!!alertaPlano}
        onClose={() => setPlanoAlertaId(null)}
        title="Plano de Intervenção Pedagógica"
      >
        {alertaPlano && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                alertaStore.adicionarAcaoPlano(
                  alertaPlano.id,
                  acaoSelecionada,
                  obsPlano.trim() || undefined,
                  GESTOR_ID,
                );
                setObsPlano("");
              }}
              className="space-y-3 p-3.5 rounded-[12px] bg-[#F5F7FF] border border-[#E2E8F0]"
            >
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Ação estruturada
                </label>
                <select
                  value={acaoSelecionada}
                  onChange={(e) => setAcaoSelecionada(e.target.value)}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#E2E8F0] bg-white text-sm text-[#1E293B]"
                >
                  {ACOES_INTERVENCAO.map((ac) => (
                    <option key={ac} value={ac}>
                      {ac}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Observações e encaminhamento
                </label>
                <textarea
                  rows={2}
                  value={obsPlano}
                  onChange={(e) => setObsPlano(e.target.value)}
                  placeholder="Ex.: Tutoria agendada para quinta às 14h"
                  className="w-full p-2.5 rounded-[10px] border border-[#E2E8F0] bg-white text-sm text-[#1E293B]"
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm">
                  Adicionar ao plano
                </Button>
              </div>
            </form>

            <div className="space-y-2">
              <p className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
                Acompanhamento ({(alertaPlano.planoIntervencao ?? []).length})
              </p>
              {(alertaPlano.planoIntervencao ?? []).length === 0 ? (
                <p className="text-xs text-slate-500">
                  Nenhuma ação registrada ainda.
                </p>
              ) : (
                (alertaPlano.planoIntervencao ?? []).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-[10px] border border-[#E2E8F0] bg-white"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1E293B]">
                        {item.acao}
                      </p>
                      {item.observacao && (
                        <p className="text-[11px] text-slate-500">
                          {item.observacao}
                        </p>
                      )}
                    </div>
                    <select
                      aria-label={`Status de ${item.acao}`}
                      value={item.status}
                      onChange={(e) =>
                        alertaStore.atualizarStatusPlano(
                          alertaPlano.id,
                          item.id,
                          e.target.value as StatusPlanoIntervencao,
                          GESTOR_ID,
                        )
                      }
                      className="h-8 px-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#1E293B]"
                    >
                      <option value="Pendente">Pendente</option>
                      <option value="Em acompanhamento">
                        Em acompanhamento
                      </option>
                      <option value="Resolvido">Resolvido</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Modal: Ajustar Classificação HITL */}
      <Modal
        isOpen={!!ajustandoId}
        onClose={() => setAjustandoId(null)}
        title="Ajustar classificação de risco (HITL)"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!ajustandoId || !justAjuste.trim()) return;
            alertaStore.ajustarClassificacao(
              ajustandoId,
              nivelAjuste,
              justAjuste.trim(),
              GESTOR_ID,
            );
            setAjustandoId(null);
          }}
          className="space-y-3"
        >
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Classificação manual
            </label>
            <select
              value={nivelAjuste}
              onChange={(e) => setNivelAjuste(e.target.value as NivelRisco)}
              className="w-full h-10 px-3 rounded-[10px] border border-[#E2E8F0] bg-white text-sm"
            >
              <option value="ok">Baixo risco</option>
              <option value="atencao">Médio risco</option>
              <option value="critico">Alto risco</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Justificativa obrigatória *
            </label>
            <textarea
              required
              rows={3}
              value={justAjuste}
              onChange={(e) => setJustAjuste(e.target.value)}
              placeholder="Descreva o motivo pedagógico do ajuste..."
              className="w-full p-3 rounded-[10px] border border-[#E2E8F0] bg-white text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAjustandoId(null)}
            >
              Cancelar
            </Button>
            <Button type="submit" size="sm">
              Salvar ajuste
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Descartar com Justificativa */}
      <ModalTexto
        aberto={!!descartandoId}
        titulo="Descartar alerta com justificativa"
        rotulo="Motivo do descarte (auditado)"
        placeholder="Ex.: Aluno concentra estudos no fim de semana e entregou atividade presencialmente"
        confirmar="Descartar alerta"
        onFechar={() => setDescartandoId(null)}
        onConfirmar={(t) =>
          descartandoId &&
          alertaStore.descartarComJustificativa(descartandoId, t, GESTOR_ID)
        }
      />

      <DossieAlunoModal
        aluno={dossieAluno}
        onClose={() => setDossieAluno(null)}
      />
    </Card>
  );
};
