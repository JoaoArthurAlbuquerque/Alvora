import React, { useMemo, useState } from "react";
import {
  Plus,
  FileText,
  Receipt,
  CheckCircle2,
  Clock,
  XCircle,
  Printer,
  GraduationCap,
  ShieldCheck,
} from "lucide-react";
import { Card } from "../../core/ui/Card";
import { Badge } from "../../core/ui/Badge";
import { Button } from "../../core/ui/Button";
import { Modal } from "../../core/ui/Modal";
import { PageHeader } from "../../core/ui/PageHeader";
import { IconBubble } from "../../core/ui/IconBubble";
import { EstadoConsulta } from "../../core/ui/EstadoConsulta";
import {
  TIPOS_REQUERIMENTO,
  useMeusRequerimentos,
  useNovoRequerimento,
  type RequerimentoAluno,
} from "../../services/alunoApi";
import {
  obterEmentaDisciplina,
  useAvaStore,
} from "../../services/avaStore";
import { useAuthStore } from "../../core/auth/useAuthStore";
import { useAlunoDados } from "./useAlunoDados";
import { semestreAtual } from "./constantes";
import { cn } from "../../core/lib/utils";

type TipoDocumento = "declaracao" | "boletim" | "historico";

const VISUAL_REQ: Record<
  RequerimentoAluno["status"],
  {
    cls: string;
    icone: React.ReactNode;
    badge: "success" | "warning" | "danger";
  }
> = {
  Concluído: {
    cls: "bg-emerald-50 text-emerald-700",
    icone: <CheckCircle2 size={17} />,
    badge: "success",
  },
  "Em Análise": {
    cls: "bg-amber-50 text-amber-700",
    icone: <Clock size={17} />,
    badge: "warning",
  },
  Indeferido: {
    cls: "bg-rose-50 text-rose-700",
    icone: <XCircle size={17} />,
    badge: "danger",
  },
};

const dataBR = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" });

function codigoVerificacao(alunoId: string, tipo: TipoDocumento): string {
  const base = `${alunoId.slice(0, 6)}-${tipo.slice(0, 3)}-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}`;
  return `ALV-${base.toUpperCase()}`;
}

const Secao: React.FC<{
  titulo: string;
  icone: React.ElementType;
  cor: "primary" | "emerald";
  acao?: React.ReactNode;
  children: React.ReactNode;
}> = ({ titulo, icone, cor, acao, children }) => (
  <Card className="space-y-4">
    <div className="flex items-center gap-3">
      <IconBubble icone={icone} cor={cor} tamanho="sm" />
      <h2 className="flex-1 text-base font-extrabold text-[#1E293B]">
        {titulo}
      </h2>
      {acao}
    </div>
    {children}
  </Card>
);

export const SecretariaAluno: React.FC = () => {
  const usuario = useAuthStore((s) => s.usuario);
  const { aluno, historico, boletim, frequenciaGlobal } = useAlunoDados();
  const ava = useAvaStore();
  const { data: reqs = [], isLoading, error, refetch } = useMeusRequerimentos();
  const novo = useNovoRequerimento();
  const [aberto, setAberto] = useState(false);
  const [tipo, setTipo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [docAberto, setDocAberto] = useState<TipoDocumento | null>(null);

  const ementasDisciplinas = useMemo(
    () =>
      historico.map((h) =>
        obterEmentaDisciplina(ava, h.disciplinaId, h.disciplinaNome),
      ),
    [ava, historico],
  );

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    try {
      await novo.mutateAsync(tipo);
      setAberto(false);
      setTipo("");
    } catch (er) {
      setErro((er as Error).message);
    }
  };

  const imprimirDocumento = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        titulo="Secretaria Digital"
        descricao="Emissão de documentos oficiais, requerimentos e consulta de planos de ensino."
      />

      {/* Emissão de Documentos Acadêmicos */}
      <Card className="space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#1E293B]">
              Documentos Acadêmicos Oficiais
            </h2>
            <p className="text-xs text-slate-500">
              Layout institucional pronto para impressão ou salvamento em PDF com código de auditoria.
            </p>
          </div>
          <Badge variant="primary">
            <ShieldCheck size={12} /> Autenticidade Verificável
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              {
                id: "declaracao" as const,
                titulo: "Declaração de Matrícula",
                desc: "Comprova vínculo ativo no semestre letivo vigente.",
              },
              {
                id: "boletim" as const,
                titulo: "Boletim Escolar Oficial",
                desc: "Notas AV1, AV2, média parcial e situação por disciplina.",
              },
              {
                id: "historico" as const,
                titulo: "Histórico Acadêmico Consolidado",
                desc: "Consolidado de frequência, aproveitamento e carga horária.",
              },
            ] as const
          ).map((d) => (
            <div
              key={d.id}
              className="p-3.5 rounded-[10px] bg-[#F5F7FF] border border-[#E2E8F0] flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-sm font-bold text-[#1E293B]">{d.titulo}</p>
                <p className="text-xs text-slate-600 mt-0.5">{d.desc}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                icon={<Printer size={13} />}
                onClick={() => setDocAberto(d.id)}
              >
                Emitir documento
              </Button>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid md:grid-cols-2 gap-4 items-start no-print">
        <Secao
          titulo="Requerimentos"
          icone={FileText}
          cor="primary"
          acao={
            <Button
              size="sm"
              icon={<Plus size={14} />}
              onClick={() => setAberto(true)}
            >
              Novo
            </Button>
          }
        >
          <EstadoConsulta
            carregando={isLoading}
            erro={error ? (error as Error).message : null}
            vazio={!reqs.length}
            textoVazio="Nenhum requerimento aberto. Clique em Novo para solicitar um documento."
            onTentar={() => refetch()}
          >
            <ul className="space-y-2">
              {reqs.map((r) => {
                const v = VISUAL_REQ[r.status] ?? VISUAL_REQ["Em Análise"];
                return (
                  <li
                    key={r.id}
                    className="flex flex-wrap sm:flex-nowrap items-center gap-3 p-3 rounded-[10px] bg-[#F5F7FF] border border-[#E2E8F0]"
                  >
                    <div
                      aria-hidden
                      className={cn(
                        "w-9 h-9 rounded-full flex items-center justify-center shrink-0",
                        v.cls,
                      )}
                    >
                      {v.icone}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#1E293B] truncate">
                        {r.titulo}
                      </p>
                      <p className="text-xs text-slate-500 tabular">
                        #{r.protocolo} · {dataBR(r.created_at)}
                      </p>
                    </div>
                    <Badge variant={v.badge}>{r.status}</Badge>
                  </li>
                );
              })}
            </ul>
          </EstadoConsulta>
        </Secao>

        <Secao titulo="Financeiro e Atendimento" icone={Receipt} cor="emerald">
          <div className="p-4 rounded-[10px] bg-[#F5F7FF] border border-[#E2E8F0] space-y-1">
            <p className="text-sm font-bold text-[#1E293B]">
              Situação cadastral regular
            </p>
            <p className="text-xs text-slate-600">
              Para emissão de boletos ou segunda via financeira, utilize o protocolo de atendimento da secretaria presencial ou abra um requerimento ao lado.
            </p>
          </div>
        </Secao>
      </div>

      {/* Ementas e Planos de Ensino */}
      <Card className="space-y-3 no-print">
        <div className="flex items-center gap-2">
          <GraduationCap size={17} className="text-[#5170FF]" />
          <h2 className="text-base font-extrabold text-[#1E293B]">
            Ementas e Planos de Ensino ({ementasDisciplinas.length})
          </h2>
        </div>
        {ementasDisciplinas.length === 0 ? (
          <p className="text-xs text-slate-500">
            Nenhuma disciplina matriculada com plano de ensino disponível no momento.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {ementasDisciplinas.map((em, idx) => (
              <div
                key={`${em.disciplinaKey}-${idx}`}
                className="p-3.5 rounded-[10px] bg-[#F5F7FF] border border-[#E2E8F0] space-y-1.5"
              >
                <p className="text-sm font-bold text-[#1E293B]">
                  {em.disciplinaNome}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {em.ementa}
                </p>
                <p className="text-[11px] text-slate-500">
                  <b>Objetivos:</b> {em.objetivos}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Modal de Novo Requerimento */}
      <Modal
        isOpen={aberto}
        onClose={() => setAberto(false)}
        title="Novo requerimento"
      >
        <form onSubmit={enviar} className="space-y-4">
          <div className="grid gap-2">
            {TIPOS_REQUERIMENTO.map((t) => (
              <label
                key={t}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-[10px] border cursor-pointer transition-colors",
                  tipo === t
                    ? "border-[#5170FF] bg-[#EEF2FF]"
                    : "border-[#E2E8F0] hover:bg-[#F5F7FF]",
                )}
              >
                <input
                  type="radio"
                  name="tipo"
                  checked={tipo === t}
                  onChange={() => setTipo(t)}
                  className="accent-[#5170FF]"
                />
                <span className="text-sm font-semibold text-[#1E293B]">{t}</span>
              </label>
            ))}
          </div>
          {erro && (
            <p
              role="alert"
              className="text-sm text-rose-700 bg-rose-50 border border-rose-200 p-3 rounded-[10px]"
            >
              {erro}
            </p>
          )}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={!tipo || novo.isPending}
          >
            {novo.isPending ? "Enviando..." : "Enviar requerimento"}
          </Button>
        </form>
      </Modal>

      {/* Modal / Visualização de Documento Institucional para Impressão/PDF */}
      <Modal
        isOpen={!!docAberto}
        onClose={() => setDocAberto(null)}
        title="Documento Acadêmico Oficial"
      >
        {docAberto && (
          <div className="space-y-4">
            <div className="p-5 rounded-[12px] border border-[#E2E8F0] bg-white space-y-4 text-[#1E293B]">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#5170FF]">
                    Alvora · Secretaria Escolar Digital
                  </p>
                  <h3 className="text-base font-extrabold mt-0.5">
                    {docAberto === "declaracao"
                      ? "DECLARAÇÃO DE MATRÍCULA"
                      : docAberto === "boletim"
                        ? "BOLETIM ESCOLAR OFICIAL"
                        : "HISTÓRICO ACADÊMICO CONSOLIDADO"}
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-slate-500 tabular">
                  Semestre {semestreAtual()}
                </span>
              </div>

              <div className="text-xs space-y-1 bg-[#F5F7FF] p-3 rounded-[8px] border border-[#E2E8F0]">
                <p>
                  <b>Estudante:</b> {usuario?.nome ?? aluno.nome}
                </p>
                <p className="tabular">
                  <b>Matrícula:</b> {usuario?.matricula ?? aluno.matricula} ·{" "}
                  <b>Turma:</b> {usuario?.turmaOuCargo ?? aluno.curso}
                </p>
              </div>

              {docAberto === "declaracao" && (
                <p className="text-xs leading-relaxed text-slate-700">
                  Declaramos, para os devidos fins acadêmicos e administrativos,
                  que o(a) estudante acima identificado(a) encontra-se
                  regularmente matriculado(a) nesta instituição de ensino no
                  período letivo {semestreAtual()}, com frequência global atual
                  de{" "}
                  <b className="tabular">{frequenciaGlobal.toFixed(1)}%</b>.
                </p>
              )}

              {(docAberto === "boletim" || docAberto === "historico") && (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse tabular">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-left text-slate-500">
                        <th className="py-1.5 pr-2">Disciplina</th>
                        <th className="py-1.5 px-2">AV1</th>
                        <th className="py-1.5 px-2">AV2</th>
                        <th className="py-1.5 px-2">Média</th>
                        {docAberto === "historico" && (
                          <th className="py-1.5 px-2">Freq.</th>
                        )}
                        <th className="py-1.5 pl-2">Situação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {boletim.map((b) => {
                        const freq = historico.find(
                          (h) => h.disciplinaId === b.id,
                        );
                        return (
                          <tr key={b.id}>
                            <td className="py-1.5 pr-2 font-semibold">
                              {b.disciplinaNome}
                            </td>
                            <td className="py-1.5 px-2">
                              {b.av1 != null ? b.av1.toFixed(1) : "—"}
                            </td>
                            <td className="py-1.5 px-2">
                              {b.av2 != null ? b.av2.toFixed(1) : "—"}
                            </td>
                            <td className="py-1.5 px-2 font-bold">
                              {b.mediaParcial != null
                                ? b.mediaParcial.toFixed(1)
                                : "—"}
                            </td>
                            {docAberto === "historico" && (
                              <td className="py-1.5 px-2">
                                {freq ? `${freq.percentualFrequencia}%` : "—"}
                              </td>
                            )}
                            <td className="py-1.5 pl-2">{b.status}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  Emitido em {new Date().toLocaleString("pt-BR")}
                </span>
                <span className="font-mono font-bold text-[#1E293B]">
                  Código de verificação:{" "}
                  {codigoVerificacao(usuario?.id ?? aluno.id, docAberto)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 no-print">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDocAberto(null)}
              >
                Fechar
              </Button>
              <Button
                size="sm"
                icon={<Printer size={14} />}
                onClick={imprimirDocumento}
              >
                Imprimir / Salvar PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
