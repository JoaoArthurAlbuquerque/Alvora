import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  XCircle,
  CalendarClock,
  ArrowRight,
  PlayCircle,
  Clock,
  ShieldCheck,
  ChevronLeft,
  ExternalLink,
  FileCheck2,
  PauseCircle,
} from "lucide-react";
import { Card } from "../../core/ui/Card";
import { Badge } from "../../core/ui/Badge";
import { Button } from "../../core/ui/Button";
import { PageHeader } from "../../core/ui/PageHeader";
import { IconBubble } from "../../core/ui/IconBubble";
import { EstadoConsulta } from "../../core/ui/EstadoConsulta";
import { situacaoFrequencia } from "../../services/diarioStore";
import {
  auditarPresencaAula,
  avaActions,
  listarAulasDisciplina,
  obterEmentaDisciplina,
  statusAulaDoAluno,
  useAvaStore,
  type AulaTrilha,
} from "../../services/avaStore";
import { TutorAlviConteudo } from "../assistente-pedagogico/AssistentePedagogicoModal";
import { useAlunoDados } from "./useAlunoDados";
import { BADGE_FREQ, CORES_DISC } from "./constantes";
import { cn } from "../../core/lib/utils";

const fmt = (v: number | null | undefined) => (v == null ? "—" : v.toFixed(1));

const BADGE_STATUS_AULA = {
  "Não iniciada": "neutral",
  "Em andamento": "warning",
  Concluída: "success",
} as const;

const BADGE_AUDITORIA = {
  Presente: "success",
  Parcial: "warning",
  Ausente: "danger",
} as const;

const formatarTempo = (seg: number) => {
  const m = Math.floor(seg / 60);
  const s = seg % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

export const DisciplinasAluno: React.FC = () => {
  const { aluno, historico, boletim, carregando, erro } = useAlunoDados();
  const ava = useAvaStore();
  const [disciplinaAtivaId, setDisciplinaAtivaId] = useState<string | null>(null);
  const [aulaAtivaId, setAulaAtivaId] = useState<string | null>(null);

  const disciplinaAtiva = useMemo(
    () => historico.find((h) => h.disciplinaId === disciplinaAtivaId) ?? null,
    [historico, disciplinaAtivaId],
  );

  const aulasDaAtiva = useMemo(() => {
    if (!disciplinaAtiva) return [];
    return listarAulasDisciplina(
      ava,
      disciplinaAtiva.disciplinaId,
      disciplinaAtiva.disciplinaNome,
    );
  }, [ava, disciplinaAtiva]);

  const aulaAtiva = useMemo(
    () =>
      aulasDaAtiva.find((a) => a.id === aulaAtivaId) ?? aulasDaAtiva[0] ?? null,
    [aulasDaAtiva, aulaAtivaId],
  );

  const abrirTrilha = (discId: string, discNome: string) => {
    const aulas = listarAulasDisciplina(ava, discId, discNome);
    // "Continuar de onde parei": prioriza aula em andamento, depois não iniciada
    const emAndamento = aulas.find((a) => {
      const p = ava.progressos.find(
        (pr) => pr.alunoId === aluno.id && pr.aulaId === a.id,
      );
      return statusAulaDoAluno(p) === "Em andamento";
    });
    const naoIniciada = aulas.find((a) => {
      const p = ava.progressos.find(
        (pr) => pr.alunoId === aluno.id && pr.aulaId === a.id,
      );
      return statusAulaDoAluno(p) === "Não iniciada";
    });
    setDisciplinaAtivaId(discId);
    setAulaAtivaId((emAndamento ?? naoIniciada ?? aulas[0])?.id ?? null);
  };

  if (disciplinaAtiva && aulaAtiva) {
    return (
      <SalaAulaAssincrona
        alunoId={aluno.id}
        disciplinaId={disciplinaAtiva.disciplinaId}
        disciplinaNome={disciplinaAtiva.disciplinaNome}
        aulas={aulasDaAtiva}
        aulaAtiva={aulaAtiva}
        onSelecionarAula={setAulaAtivaId}
        onVoltar={() => {
          setDisciplinaAtivaId(null);
          setAulaAtivaId(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        titulo="Minhas disciplinas"
        descricao={`${historico.length} disciplina${historico.length === 1 ? "" : "s"} neste semestre · Trilhas assíncronas e acompanhamento`}
      />
      <EstadoConsulta
        carregando={carregando}
        erro={erro}
        vazio={!historico.length}
        textoVazio="Nenhuma disciplina com aulas registradas ainda."
        onTentar={() => location.reload()}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {historico.map((d, i) => {
            const aulas = listarAulasDisciplina(
              ava,
              d.disciplinaId,
              d.disciplinaNome,
            );
            const concluidas = aulas.filter((a) => {
              const p = ava.progressos.find(
                (pr) => pr.alunoId === aluno.id && pr.aulaId === a.id,
              );
              return statusAulaDoAluno(p) === "Concluída";
            }).length;
            const emAndamento = aulas.some((a) => {
              const p = ava.progressos.find(
                (pr) => pr.alunoId === aluno.id && pr.aulaId === a.id,
              );
              return statusAulaDoAluno(p) === "Em andamento";
            });
            const progTrilha = aulas.length
              ? Math.round((concluidas / aulas.length) * 100)
              : 0;

            const badge =
              BADGE_FREQ[situacaoFrequencia(d.percentualFrequencia)];
            const notas = boletim.find((b) => b.id === d.disciplinaId);
            const infos = [
              {
                icone: CheckCircle2,
                valor: d.presencas,
                label: "presenças",
                cor: "text-emerald-600",
              },
              {
                icone: XCircle,
                valor: d.faltas,
                label: "faltas",
                cor: "text-rose-600",
              },
              {
                icone: CalendarClock,
                valor: Math.max(0, d.totalAulas - (d.presencas + d.faltas)),
                label: "restantes",
                cor: "text-[#5170FF]",
              },
            ];

            return (
              <Card key={d.disciplinaId} className="space-y-4">
                <div className="flex items-start gap-3.5">
                  <IconBubble
                    icone={BookOpen}
                    cor={CORES_DISC[i % CORES_DISC.length]}
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-[#1E293B] truncate">
                      {d.disciplinaNome}
                    </h3>
                    {notas?.professorNome && (
                      <p className="text-xs text-slate-500 truncate">
                        {notas.professorNome}
                      </p>
                    )}
                  </div>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {infos.map(({ icone: I, valor, label, cor }) => (
                    <div
                      key={label}
                      className="rounded-[10px] bg-[#F5F7FF] border border-[#E2E8F0] p-2.5 text-center"
                    >
                      <I size={14} className={`mx-auto ${cor}`} aria-hidden />
                      <p className="text-base font-extrabold text-[#1E293B] tabular mt-1">
                        {valor}
                      </p>
                      <p className="text-[11px] text-slate-500">{label}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium text-slate-600 tabular">
                    <span>Trilha AVA ({aulas.length} aulas)</span>
                    <span className="text-[#1E293B] font-bold">
                      {concluidas}/{aulas.length} concluídas ({progTrilha}%)
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`Progresso na trilha de ${d.disciplinaNome}`}
                    aria-valuenow={progTrilha}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2 bg-slate-100 rounded-full overflow-hidden"
                  >
                    <div
                      className="h-full bg-[#5170FF] rounded-full transition-all duration-300"
                      style={{ width: `${progTrilha}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                  <p className="text-xs text-slate-600 tabular">
                    AV1 <b className="text-[#1E293B]">{fmt(notas?.av1)}</b> ·
                    AV2 <b className="text-[#1E293B]">{fmt(notas?.av2)}</b> ·
                    Média{" "}
                    <b className="text-[#2A3FD6]">{fmt(notas?.mediaParcial)}</b>
                  </p>
                  <div className="flex items-center gap-2">
                    <Link
                      to="/aluno/boletim"
                      className="text-xs font-semibold text-[#5170FF] flex items-center gap-1 rounded hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5170FF]/25"
                    >
                      Notas <ArrowRight size={12} aria-hidden />
                    </Link>
                    <Button
                      size="sm"
                      icon={<PlayCircle size={14} />}
                      onClick={() =>
                        abrirTrilha(d.disciplinaId, d.disciplinaNome)
                      }
                    >
                      {emAndamento ? "Continuar de onde parei" : "Abrir trilha"}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </EstadoConsulta>
    </div>
  );
};

const SalaAulaAssincrona: React.FC<{
  alunoId: string;
  disciplinaId: string;
  disciplinaNome: string;
  aulas: AulaTrilha[];
  aulaAtiva: AulaTrilha;
  onSelecionarAula: (id: string) => void;
  onVoltar: () => void;
}> = ({
  alunoId,
  disciplinaId,
  disciplinaNome,
  aulas,
  aulaAtiva,
  onSelecionarAula,
  onVoltar,
}) => {
  const ava = useAvaStore();
  const progresso = ava.progressos.find(
    (p) => p.alunoId === alunoId && p.aulaId === aulaAtiva.id,
  );
  const ementa = obterEmentaDisciplina(ava, disciplinaId, disciplinaNome);
  const auditoria = auditarPresencaAula(progresso);

  // Telemetria de tempo ativo real (pausa com visibilitychange ou 60s de inatividade)
  const [contadorAtivo, setContadorAtivo] = useState(true);
  const ultimaInteracaoRef = useRef(0);
  const segundosRef = useRef(progresso?.tempoAtivoSegundos ?? 0);

  useEffect(() => {
    segundosRef.current = progresso?.tempoAtivoSegundos ?? 0;
  }, [aulaAtiva.id, progresso?.tempoAtivoSegundos]);

  useEffect(() => {
    ultimaInteracaoRef.current = Date.now();
    const registrarInteracao = () => {
      ultimaInteracaoRef.current = Date.now();
      if (!document.hidden) setContadorAtivo(true);
    };
    const onVisibility = () => {
      if (document.hidden) {
        setContadorAtivo(false);
      } else {
        ultimaInteracaoRef.current = Date.now();
        setContadorAtivo(true);
      }
    };

    window.addEventListener("mousemove", registrarInteracao, { passive: true });
    window.addEventListener("keydown", registrarInteracao, { passive: true });
    window.addEventListener("scroll", registrarInteracao, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    const timer = setInterval(() => {
      const inativoMs = Date.now() - ultimaInteracaoRef.current;
      const ativo = !document.hidden && inativoMs < 60_000;
      setContadorAtivo(ativo);
      if (!ativo) return;

      segundosRef.current += 5;
      avaActions.atualizarProgresso(alunoId, aulaAtiva.id, {
        tempoAtivoSegundos: segundosRef.current,
        consumoPct: Math.min(100, Math.max(progresso?.consumoPct ?? 0, 25)),
      });
    }, 5000);

    return () => {
      clearInterval(timer);
      window.removeEventListener("mousemove", registrarInteracao);
      window.removeEventListener("keydown", registrarInteracao);
      window.removeEventListener("scroll", registrarInteracao);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [alunoId, aulaAtiva.id, progresso?.consumoPct]);

  const [opcaoQuiz, setOpcaoQuiz] = useState<number | null>(null);
  const [respostaAtividade, setRespostaAtividade] = useState(
    progresso?.respostaAtividade ?? "",
  );
  const economiaDados =
    typeof document !== "undefined" &&
    document.documentElement.dataset.economia === "true";

  const concluirLeitura = () => {
    avaActions.atualizarProgresso(alunoId, aulaAtiva.id, {
      consumoPct: Math.max(progresso?.consumoPct ?? 0, 80),
    });
  };

  const responderQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (opcaoQuiz === null) return;
    avaActions.atualizarProgresso(alunoId, aulaAtiva.id, {
      quizConcluido: true,
      quizAcertou: opcaoQuiz === aulaAtiva.quiz.corretaIndex,
      consumoPct: Math.max(progresso?.consumoPct ?? 0, 85),
    });
  };

  const enviarAtividade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!respostaAtividade.trim()) return;
    avaActions.atualizarProgresso(alunoId, aulaAtiva.id, {
      atividadeEnviada: true,
      respostaAtividade: respostaAtividade.trim(),
      consumoPct: Math.max(progresso?.consumoPct ?? 0, 75),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            icon={<ChevronLeft size={15} />}
            onClick={onVoltar}
          >
            Voltar às disciplinas
          </Button>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#1E293B]">
              {disciplinaNome}
            </h1>
            <p className="text-xs text-slate-500">
              {aulaAtiva.unidade} · {aulaAtiva.titulo}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-semibold border tabular",
              contadorAtivo
                ? "bg-[#EEF2FF] text-[#2A3FD6] border-[#5170FF]/25"
                : "bg-amber-50 text-amber-800 border-amber-200",
            )}
          >
            {contadorAtivo ? (
              <Clock size={13} aria-hidden />
            ) : (
              <PauseCircle size={13} aria-hidden />
            )}
            {contadorAtivo ? "Tempo ativo:" : "Pausado por inatividade:"}{" "}
            {formatarTempo(progresso?.tempoAtivoSegundos ?? 0)}
          </span>
          <Badge variant={BADGE_AUDITORIA[auditoria.status]}>
            <ShieldCheck size={12} aria-hidden />
            {auditoria.percentualPresenca}% ({auditoria.status})
          </Badge>
        </div>
      </div>

      {/* Barra de trilha das aulas */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {aulas.map((a) => {
          const p = ava.progressos.find(
            (pr) => pr.alunoId === alunoId && pr.aulaId === a.id,
          );
          const st = statusAulaDoAluno(p);
          const ativa = a.id === aulaAtiva.id;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                onSelecionarAula(a.id);
                setOpcaoQuiz(null);
              }}
              className={cn(
                "shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-[10px] border text-left cursor-pointer transition-colors",
                ativa
                  ? "bg-[#EEF2FF] border-[#5170FF] text-[#1E293B]"
                  : "bg-white border-[#E2E8F0] text-slate-600 hover:border-[#5170FF]/40",
              )}
            >
              <span className="text-xs font-bold">
                {a.ordem}. {a.titulo}
              </span>
              <Badge variant={BADGE_STATUS_AULA[st]}>{st}</Badge>
            </button>
          );
        })}
      </div>

      {/* Layout acoplado: Conteúdo da Aula (esquerda) + Tutor RAG (direita) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 space-y-4">
          {/* Auditoria transparente de frequência assíncrona */}
          <Card className="bg-[#F5F7FF] border-[#5170FF]/20 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2A3FD6]">
                <ShieldCheck size={14} aria-hidden />
                Calculado automaticamente • Auditado
              </span>
              <span className="text-xs font-bold text-[#1E293B] tabular">
                Consumo: {progresso?.consumoPct ?? 0}%
              </span>
            </div>
            <p className="text-xs text-slate-600">{auditoria.justificativa}</p>
          </Card>

          {/* Material / Videoaula leve */}
          <Card className="space-y-4">
            <div>
              <h2 className="text-base font-extrabold text-[#1E293B]">
                {aulaAtiva.titulo}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">{aulaAtiva.resumo}</p>
            </div>

            {aulaAtiva.videoUrl && (
              <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F5F7FF] p-3">
                {economiaDados ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-600">
                      Modo economia de dados ativo: vídeo sob demanda.
                    </span>
                    <a
                      href={aulaAtiva.videoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#5170FF] hover:underline"
                    >
                      Abrir vídeo externo <ExternalLink size={12} />
                    </a>
                  </div>
                ) : (
                  <video
                    src={aulaAtiva.videoUrl}
                    controls
                    preload="metadata"
                    className="w-full rounded-[8px] max-h-72 bg-slate-900"
                    onEnded={() =>
                      avaActions.atualizarProgresso(alunoId, aulaAtiva.id, {
                        consumoPct: 80,
                      })
                    }
                  />
                )}
              </div>
            )}

            <div className="p-4 rounded-[10px] bg-white border border-[#E2E8F0] text-sm text-[#1E293B] leading-relaxed">
              {aulaAtiva.materialLeitura}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {aulaAtiva.anexoUrl ? (
                <a
                  href={aulaAtiva.anexoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5170FF] hover:underline"
                >
                  Material complementar <ExternalLink size={13} />
                </a>
              ) : (
                <span />
              )}
              <Button
                size="sm"
                variant={
                  (progresso?.consumoPct ?? 0) >= 75 ? "secondary" : "primary"
                }
                icon={<CheckCircle2 size={14} />}
                onClick={concluirLeitura}
              >
                {(progresso?.consumoPct ?? 0) >= 75
                  ? "Leitura concluída (80%+)"
                  : "Marcar leitura como concluída"}
              </Button>
            </div>
          </Card>

          {/* Quiz de fixação */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#1E293B]">
                Quiz de Fixação
              </h3>
              <Badge variant={progresso?.quizConcluido ? "success" : "neutral"}>
                {progresso?.quizConcluido ? "Concluído" : "Pendente"}
              </Badge>
            </div>
            <p className="text-sm text-[#1E293B] font-medium">
              {aulaAtiva.quiz.pergunta}
            </p>
            <form onSubmit={responderQuiz} className="space-y-2">
              {aulaAtiva.quiz.opcoes.map((op, idx) => (
                <label
                  key={op}
                  className={cn(
                    "flex items-center gap-2.5 p-2.5 rounded-[10px] border text-sm cursor-pointer transition-colors",
                    opcaoQuiz === idx
                      ? "bg-[#EEF2FF] border-[#5170FF] text-[#1E293B]"
                      : "bg-white border-[#E2E8F0] text-slate-700 hover:bg-[#F5F7FF]",
                  )}
                >
                  <input
                    type="radio"
                    name={`quiz-${aulaAtiva.id}`}
                    checked={opcaoQuiz === idx}
                    onChange={() => setOpcaoQuiz(idx)}
                    className="accent-[#5170FF]"
                  />
                  <span>{op}</span>
                </label>
              ))}
              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  size="sm"
                  disabled={opcaoQuiz === null}
                >
                  Validar resposta
                </Button>
              </div>
            </form>
          </Card>

          {/* Atividade prática */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#1E293B] flex items-center gap-2">
                <FileCheck2 size={16} className="text-[#5170FF]" />
                Atividade Prática
              </h3>
              <Badge
                variant={progresso?.atividadeEnviada ? "success" : "neutral"}
              >
                {progresso?.atividadeEnviada ? "Enviada" : "Pendente"}
              </Badge>
            </div>
            <p className="text-xs text-slate-600">{aulaAtiva.atividadePratica}</p>
            <form onSubmit={enviarAtividade} className="space-y-2">
              <textarea
                rows={3}
                value={respostaAtividade}
                onChange={(e) => setRespostaAtividade(e.target.value)}
                placeholder="Digite sua resposta ou síntese prática..."
                className="w-full p-3 rounded-[10px] border border-[#E2E8F0] bg-white text-sm text-[#1E293B] focus:outline-none focus:ring-4 focus:ring-[#5170FF]/15 focus:border-[#5170FF]"
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={!respostaAtividade.trim()}
                >
                  {progresso?.atividadeEnviada
                    ? "Atualizar entrega"
                    : "Enviar atividade"}
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* Painel Lateral Acoplado: Tutor RAG + Ementa */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
          <Card className="space-y-3">
            <h3 className="text-sm font-extrabold text-[#1E293B]">
              Ementa da Disciplina
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {ementa.ementa}
            </p>
            <p className="text-[11px] text-slate-500">
              <b>Objetivos:</b> {ementa.objetivos}
            </p>
          </Card>

          <Card>
            <TutorAlviConteudo
              alturaMaxima="max-h-[42vh]"
              contextoDisciplina={{
                nome: disciplinaNome,
                ementa: `${ementa.ementa} Objetivos: ${ementa.objetivos}`,
                topicos: aulas.map((a) => `${a.unidade}: ${a.titulo} - ${a.resumo}`),
                materiais: [
                  aulaAtiva.materialLeitura,
                  ementa.bibliografia,
                ],
              }}
            />
          </Card>
        </div>
      </div>
    </div>
  );
};
