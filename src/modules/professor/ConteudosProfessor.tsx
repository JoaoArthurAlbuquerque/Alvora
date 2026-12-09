import React, { useRef, useState } from "react";
import {
  FolderOpen,
  FileText,
  Upload,
  Download,
  Trash2,
  BookOpen,
  Plus,
  CheckCircle2,
  GraduationCap,
} from "lucide-react";
import { Card } from "../../core/ui/Card";
import { Button } from "../../core/ui/Button";
import { Badge } from "../../core/ui/Badge";
import { IconBubble } from "../../core/ui/IconBubble";
import type { Sala } from "../../services/api/turmas";
import {
  abrirMaterial,
  useEnviarMaterial,
  useExcluirMaterial,
  useMateriais,
} from "../../services/api/professor";
import {
  avaActions,
  listarAulasDisciplina,
  normalizarChaveDisciplina,
  obterEmentaDisciplina,
  useAvaStore,
} from "../../services/avaStore";
import { cn } from "../../core/lib/utils";
import { ComSala } from "./SeletorSala";

const dataBR = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("pt-BR", {
        timeZone: "America/Fortaleza",
      })
    : "";

export const ConteudosProfessor: React.FC<{ sala?: Sala }> = ({ sala }) => (
  <ComSala sala={sala}>{(s) => <ConteudosSala sala={s} />}</ComSala>
);

const ConteudosSala: React.FC<{ sala: Sala }> = ({ sala }) => {
  const { data: materiais = [], isLoading } = useMateriais(sala.id);
  const enviar = useEnviarMaterial(sala.id);
  const excluir = useExcluirMaterial(sala.id);
  const input = useRef<HTMLInputElement>(null);
  const [arrastando, setArrastando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aba, setAba] = useState<"trilha" | "materiais" | "ementa">("trilha");

  const ava = useAvaStore();
  const chaveDisciplina = normalizarChaveDisciplina(sala.disciplinaNome);
  const aulas = listarAulasDisciplina(
    ava,
    chaveDisciplina,
    sala.disciplinaNome,
  );
  const ementaAtual = obterEmentaDisciplina(
    ava,
    chaveDisciplina,
    sala.disciplinaNome,
  );

  // Formulário de nova aula
  const [criandoAula, setCriandoAula] = useState(false);
  const [unidade, setUnidade] = useState("Unidade 1");
  const [tituloAula, setTituloAula] = useState("");
  const [resumoAula, setResumoAula] = useState("");
  const [materialLeitura, setMaterialLeitura] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [anexoUrl, setAnexoUrl] = useState("");
  const [perguntaQuiz, setPerguntaQuiz] = useState("");
  const [opcoesTexto, setOpcoesTexto] = useState("Alternativa A\nAlternativa B\nAlternativa C");
  const [corretaIdx, setCorretaIdx] = useState(0);
  const [atividadePratica, setAtividadePratica] = useState("");

  // Formulário de ementa
  const [objetivos, setObjetivos] = useState(ementaAtual.objetivos);
  const [ementaTexto, setEmentaTexto] = useState(ementaAtual.ementa);
  const [bibliografia, setBibliografia] = useState(ementaAtual.bibliografia);
  const [ementaSalva, setEmentaSalva] = useState(false);

  const enviarArquivos = async (lista: FileList | null) => {
    setErro(null);
    for (const f of Array.from(lista ?? [])) {
      try {
        await enviar.mutateAsync(f);
      } catch (e) {
        setErro((e as Error).message);
      }
    }
    if (input.current) input.current.value = "";
  };

  const salvarNovaAula = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tituloAula.trim() || !materialLeitura.trim()) return;
    const opcoes = opcoesTexto
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    avaActions.salvarAula({
      disciplinaKey: chaveDisciplina,
      ordem: aulas.length + 1,
      unidade: unidade.trim() || "Unidade",
      titulo: tituloAula.trim(),
      resumo: resumoAula.trim() || "Conteúdo assíncrono da disciplina.",
      materialLeitura: materialLeitura.trim(),
      videoUrl: videoUrl.trim() || undefined,
      anexoUrl: anexoUrl.trim() || undefined,
      quiz: {
        pergunta:
          perguntaQuiz.trim() || "Qual o conceito central desta unidade?",
        opcoes: opcoes.length >= 2 ? opcoes : ["Opção A", "Opção B"],
        corretaIndex: Math.min(corretaIdx, Math.max(0, opcoes.length - 1)),
      },
      atividadePratica:
        atividadePratica.trim() ||
        "Escreva uma síntese prática aplicando o conteúdo estudado.",
    });
    setCriandoAula(false);
    setTituloAula("");
    setResumoAula("");
    setMaterialLeitura("");
    setVideoUrl("");
    setAnexoUrl("");
    setPerguntaQuiz("");
    setAtividadePratica("");
  };

  const salvarEmenta = (e: React.FormEvent) => {
    e.preventDefault();
    avaActions.salvarEmenta({
      disciplinaKey: chaveDisciplina,
      disciplinaNome: sala.disciplinaNome,
      objetivos,
      ementa: ementaTexto,
      bibliografia,
    });
    setEmentaSalva(true);
    setTimeout(() => setEmentaSalva(false), 2500);
  };

  const inputCls =
    "w-full h-10 px-3 rounded-[10px] border border-[#E2E8F0] bg-white text-sm text-[#1E293B] focus:outline-none focus:ring-4 focus:ring-[#5170FF]/15 focus:border-[#5170FF]";
  const areaCls =
    "w-full p-3 rounded-[10px] border border-[#E2E8F0] bg-white text-sm text-[#1E293B] focus:outline-none focus:ring-4 focus:ring-[#5170FF]/15 focus:border-[#5170FF]";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "trilha", label: "Trilha AVA e Aulas", icone: BookOpen },
            { id: "materiais", label: "Arquivos e Anexos", icone: FolderOpen },
            { id: "ementa", label: "Ementa e Plano de Ensino", icone: GraduationCap },
          ] as const
        ).map(({ id, label, icone: Icone }) => (
          <button
            key={id}
            type="button"
            onClick={() => setAba(id)}
            className={cn(
              "inline-flex items-center gap-2 px-4 h-9 rounded-[10px] text-xs font-semibold border cursor-pointer transition-colors",
              aba === id
                ? "bg-[#5170FF] text-white border-[#5170FF]"
                : "bg-white text-slate-600 border-[#E2E8F0] hover:border-[#5170FF]/40 hover:text-[#1E293B]",
            )}
          >
            <Icone size={14} aria-hidden />
            {label}
          </button>
        ))}
      </div>

      {aba === "trilha" && (
        <Card className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <IconBubble icone={BookOpen} cor="primary" />
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-extrabold text-[#1E293B]">
                Trilha de Unidades e Aulas
              </h3>
              <p className="text-xs text-slate-500 truncate">
                {sala.turmaNome} · {sala.disciplinaNome} · {aulas.length}{" "}
                aula(s) configurada(s)
              </p>
            </div>
            <Button
              size="sm"
              icon={<Plus size={14} />}
              onClick={() => setCriandoAula((v) => !v)}
            >
              {criandoAula ? "Cancelar" : "Nova aula"}
            </Button>
          </div>

          {criandoAula && (
            <form
              onSubmit={salvarNovaAula}
              className="p-4 rounded-[12px] bg-[#F5F7FF] border border-[#E2E8F0] space-y-3"
            >
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Unidade
                  </label>
                  <input
                    value={unidade}
                    onChange={(e) => setUnidade(e.target.value)}
                    className={inputCls}
                    placeholder="Ex.: Unidade 3 · Aplicações"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Título da aula *
                  </label>
                  <input
                    required
                    value={tituloAula}
                    onChange={(e) => setTituloAula(e.target.value)}
                    className={inputCls}
                    placeholder="Ex.: Modelagem de Dados Relacional"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Resumo / Ementa do tópico
                </label>
                <input
                  value={resumoAula}
                  onChange={(e) => setResumoAula(e.target.value)}
                  className={inputCls}
                  placeholder="Breve descrição dos objetivos desta aula"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Material de leitura *
                </label>
                <textarea
                  required
                  rows={3}
                  value={materialLeitura}
                  onChange={(e) => setMaterialLeitura(e.target.value)}
                  className={areaCls}
                  placeholder="Texto base da aula para leitura ativa e indexação pelo Tutor Alvi"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    URL externa de videoaula (Storage/CDN)
                  </label>
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    className={inputCls}
                    placeholder="https://..."
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Link ou anexo complementar
                  </label>
                  <input
                    type="url"
                    value={anexoUrl}
                    onChange={(e) => setAnexoUrl(e.target.value)}
                    className={inputCls}
                    placeholder="https://..."
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Pergunta do quiz de fixação
                  </label>
                  <input
                    value={perguntaQuiz}
                    onChange={(e) => setPerguntaQuiz(e.target.value)}
                    className={inputCls}
                    placeholder="Pergunta objetiva de verificação"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Alternativa correta (índice 0, 1 ou 2)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={4}
                    value={corretaIdx}
                    onChange={(e) => setCorretaIdx(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Opções do quiz (uma por linha)
                </label>
                <textarea
                  rows={3}
                  value={opcoesTexto}
                  onChange={(e) => setOpcoesTexto(e.target.value)}
                  className={areaCls}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Enunciado da atividade prática
                </label>
                <input
                  value={atividadePratica}
                  onChange={(e) => setAtividadePratica(e.target.value)}
                  className={inputCls}
                  placeholder="Tarefa prática para validação de presença"
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm">
                  Publicar aula na trilha
                </Button>
              </div>
            </form>
          )}

          <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-[12px] overflow-hidden">
            {aulas.map((aula) => (
              <div
                key={aula.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 bg-white hover:bg-[#F5F7FF]/50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">{aula.unidade}</Badge>
                    <p className="text-sm font-bold text-[#1E293B] truncate">
                      {aula.ordem}. {aula.titulo}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {aula.resumo}
                  </p>
                </div>
                {aula.disciplinaKey !== "padrao" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Trash2 size={14} />}
                    aria-label={`Excluir ${aula.titulo}`}
                    onClick={() => avaActions.excluirAula(aula.id)}
                  />
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {aba === "materiais" && (
        <Card className="space-y-5">
          <div className="flex items-center gap-4">
            <IconBubble icone={FolderOpen} cor="amber" />
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-extrabold text-[#1E293B]">
                Materiais de aula
              </h3>
              <p className="text-xs text-slate-500 truncate">
                {sala.turmaNome} · {sala.disciplinaNome}
              </p>
            </div>
            <Button
              size="sm"
              icon={<Upload size={14} />}
              onClick={() => input.current?.click()}
              disabled={enviar.isPending}
            >
              {enviar.isPending ? "Enviando..." : "Upload"}
            </Button>
          </div>

          <label
            onDragOver={(e) => {
              e.preventDefault();
              setArrastando(true);
            }}
            onDragLeave={() => setArrastando(false)}
            onDrop={(e) => {
              e.preventDefault();
              setArrastando(false);
              enviarArquivos(e.dataTransfer.files);
            }}
            className={cn(
              "group flex flex-col items-center gap-1 p-6 rounded-[12px] border-2 border-dashed cursor-pointer transition-colors",
              arrastando
                ? "border-[#5170FF] bg-[#EEF2FF]"
                : "border-[#E2E8F0] hover:border-[#5170FF]/50 hover:bg-[#F5F7FF]",
            )}
          >
            <Upload size={24} className="text-[#5170FF]" />
            <span className="text-sm font-semibold text-[#1E293B]">
              Arraste arquivos ou clique para enviar
            </span>
            <span className="text-xs text-slate-500">
              PDF, slides, roteiros de estudo e imagens
            </span>
            <input
              ref={input}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => enviarArquivos(e.target.files)}
            />
          </label>

          {erro && (
            <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 p-3 rounded-[10px]">
              {erro}
            </p>
          )}

          {isLoading ? (
            <p className="text-sm text-slate-500 text-center py-4">
              Carregando materiais...
            </p>
          ) : !materiais.length ? (
            <p className="text-sm text-slate-500 text-center py-4 border border-dashed border-[#E2E8F0] rounded-[10px]">
              Nenhum material publicado ainda nesta sala.
            </p>
          ) : (
            <ul className="space-y-2">
              {materiais.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center gap-3 p-3 rounded-[10px] bg-[#F5F7FF] border border-[#E2E8F0]"
                >
                  <div className="w-9 h-9 rounded-lg bg-white border border-[#E2E8F0] text-[#5170FF] flex items-center justify-center shrink-0">
                    <FileText size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#1E293B] truncate">
                      {m.titulo}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {m.descricao ? `${m.descricao} · ` : ""}Publicado em{" "}
                      {dataBR(m.created_at)}
                    </p>
                  </div>
                  {m.arquivo_url && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Download size={14} />}
                      aria-label="Baixar"
                      onClick={() =>
                        abrirMaterial(m.arquivo_url!).catch((e) =>
                          setErro((e as Error).message),
                        )
                      }
                    />
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Trash2 size={14} />}
                    aria-label="Excluir"
                    disabled={excluir.isPending}
                    onClick={() =>
                      confirm(`Excluir "${m.titulo}"?`) && excluir.mutate(m)
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {aba === "ementa" && (
        <Card className="space-y-4">
          <div className="flex items-center gap-3">
            <IconBubble icone={GraduationCap} cor="emerald" />
            <div>
              <h3 className="text-base font-extrabold text-[#1E293B]">
                Ementa e Plano de Ensino
              </h3>
              <p className="text-xs text-slate-500">
                Consultável pelos alunos e indexada automaticamente pelo Tutor Alvi.
              </p>
            </div>
          </div>

          <form onSubmit={salvarEmenta} className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Objetivos de aprendizagem
              </label>
              <textarea
                rows={2}
                value={objetivos}
                onChange={(e) => setObjetivos(e.target.value)}
                className={areaCls}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Ementa programática
              </label>
              <textarea
                rows={4}
                value={ementaTexto}
                onChange={(e) => setEmentaTexto(e.target.value)}
                className={areaCls}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Bibliografia recomendada
              </label>
              <input
                value={bibliografia}
                onChange={(e) => setBibliografia(e.target.value)}
                className={inputCls}
              />
            </div>
            <div className="flex items-center justify-between pt-1">
              {ementaSalva ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 size={14} /> Plano de ensino atualizado e indexado.
                </span>
              ) : (
                <span />
              )}
              <Button type="submit" size="sm">
                Salvar plano de ensino
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
};
