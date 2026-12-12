import React, { useEffect, useRef, useState } from "react";
import { Send, ThumbsUp, ThumbsDown, Flag, BookOpen } from "lucide-react";
import { Modal } from "../../core/ui/Modal";
import { Button } from "../../core/ui/Button";
import { cn } from "../../core/lib/utils";
import { useAuthStore } from "../../core/auth/useAuthStore";
import { avaActions, type FeedbackTutor } from "../../services/avaStore";

export interface ContextoDisciplinaRAG {
  nome: string;
  ementa?: string;
  topicos?: string[];
  materiais?: string[];
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  contextoDisciplina?: ContextoDisciplinaRAG;
}

const AVATAR = "/alvi.png";

const SUGESTOES_GERAIS = [
  "Ideias para organizar uma aula prática",
  "Estratégias para recuperar frequência",
  "Como estruturar um plano de revisão para a AV2",
];

const AvatarAlvi: React.FC<{ tamanho?: "sm" | "md" }> = ({
  tamanho = "sm",
}) => {
  const [falhou, setFalhou] = useState(false);
  const cls = tamanho === "md" ? "w-10 h-10" : "w-7 h-7";
  return falhou ? (
    <span
      aria-hidden
      className={cn(
        cls,
        "shrink-0 rounded-full bg-[#5170FF] text-white text-xs font-bold flex items-center justify-center",
      )}
    >
      A
    </span>
  ) : (
    <img
      src={AVATAR}
      alt=""
      aria-hidden
      onError={() => setFalhou(true)}
      className={cn(
        cls,
        "shrink-0 rounded-full bg-white object-cover border border-[#5170FF]/25",
      )}
    />
  );
};

export const TutorAlviConteudo: React.FC<{
  contextoDisciplina?: ContextoDisciplinaRAG;
  alturaMaxima?: string;
}> = ({ contextoDisciplina, alturaMaxima = "max-h-[48vh]" }) => (
  <TutorAlviInner
    key={contextoDisciplina?.nome ?? "geral"}
    contextoDisciplina={contextoDisciplina}
    alturaMaxima={alturaMaxima}
  />
);

const TutorAlviInner: React.FC<{
  contextoDisciplina?: ContextoDisciplinaRAG;
  alturaMaxima?: string;
}> = ({ contextoDisciplina, alturaMaxima = "max-h-[48vh]" }) => {
  const usuario = useAuthStore((s) => s.usuario);
  const saudacaoInicial: Message = {
    id: "saudacao",
    role: "assistant",
    content: contextoDisciplina
      ? `Olá. Sou o Alvi, tutor pedagógico contextualizado em ${contextoDisciplina.nome}. Minhas respostas são fundamentadas exclusivamente na ementa e nos materiais desta disciplina.`
      : "Olá. Sou o Alvi, tutor pedagógico do Alvora. Posso apoiar com dúvidas acadêmicas, planos de estudo e organização pedagógica. Evite enviar dados pessoais sensíveis.",
  };

  const [messages, setMessages] = useState<Message[]>([saudacaoInicial]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedbacks, setFeedbacks] = useState<
    Record<string, FeedbackTutor["tipo"]>
  >({});
  const fimRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fimRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sugestoes = contextoDisciplina
    ? [
        `Resuma os pontos principais de ${contextoDisciplina.nome}`,
        "Quais tópicos devo priorizar nesta unidade?",
        "Explique com um exemplo prático da ementa",
      ]
    : SUGESTOES_GERAIS;

  const enviar = async (texto: string) => {
    const t = texto.trim();
    if (!t || loading) return;

    const newMessages: Message[] = [
      ...messages,
      { id: crypto.randomUUID(), role: "user", content: t },
    ];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages.slice(1).map(({ role, content }) => ({
            role,
            content,
          })),
          contextoDisciplina,
        }),
      });
      const data = (await r.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };
      const resposta =
        r.ok && data.reply
          ? data.reply
          : `Aviso: ${data.error ?? "Não foi possível obter resposta."}`;
      setMessages((m) => [
        ...m,
        { id: crypto.randomUUID(), role: "assistant", content: resposta },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Aviso: sem conexão com o servidor. Tente novamente.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const registrarFeedback = (
    msg: Message,
    tipo: FeedbackTutor["tipo"],
  ) => {
    setFeedbacks((prev) => ({ ...prev, [msg.id]: tipo }));
    avaActions.registrarFeedbackTutor({
      usuarioId: usuario?.id ?? "anonimo",
      disciplinaNome: contextoDisciplina?.nome,
      tipo,
      mensagemTrecho: msg.content.slice(0, 140),
    });
  };

  const soSaudacao = messages.length === 1;

  return (
    <div className="flex flex-col gap-3">
      {/* Cabeçalho editorial limpo */}
      <div className="flex items-center gap-3 p-3 rounded-[12px] bg-[#EEF2FF] border border-[#5170FF]/20">
        <AvatarAlvi tamanho="md" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-[#1E293B]">Tutor Alvi</p>
            {contextoDisciplina && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-[#5170FF]/25 text-[10px] font-bold text-[#2A3FD6]">
                <BookOpen size={10} aria-hidden /> RAG Ativo
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 flex items-center gap-1.5 truncate">
            <span
              className="w-2 h-2 rounded-full bg-emerald-600 shrink-0"
              aria-hidden
            />
            {loading
              ? "Processando resposta..."
              : contextoDisciplina
                ? `Contexto: ${contextoDisciplina.nome}`
                : "Pronto para atendimento acadêmico"}
          </p>
        </div>
      </div>

      <div
        className={cn(alturaMaxima, "overflow-y-auto space-y-3 pr-1")}
        aria-live="polite"
      >
        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="flex justify-end">
              <p className="max-w-[85%] px-3.5 py-2.5 rounded-[12px] rounded-br-sm bg-[#5170FF] text-white text-sm whitespace-pre-wrap">
                {m.content}
              </p>
            </div>
          ) : (
            <div key={m.id} className="space-y-1.5">
              <div className="flex items-start gap-2 justify-start">
                <AvatarAlvi />
                <div className="max-w-[85%] px-3.5 py-2.5 rounded-[12px] rounded-bl-sm bg-[#F5F7FF] border border-[#E2E8F0] text-[#1E293B] text-sm whitespace-pre-wrap">
                  {m.content}
                </div>
              </div>
              {m.id !== "saudacao" && (
                <div className="flex items-center gap-1.5 pl-9">
                  {(
                    [
                      { k: "util", label: "Útil", icone: ThumbsUp },
                      { k: "nao_util", label: "Não útil", icone: ThumbsDown },
                      { k: "erro", label: "Reportar erro", icone: Flag },
                    ] as const
                  ).map(({ k, label, icone: Icone }) => {
                    const ativo = feedbacks[m.id] === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => registrarFeedback(m, k)}
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border cursor-pointer transition-colors",
                          ativo
                            ? "bg-[#EEF2FF] border-[#5170FF]/40 text-[#2A3FD6]"
                            : "bg-white border-[#E2E8F0] text-slate-500 hover:text-[#1E293B]",
                        )}
                      >
                        <Icone size={11} aria-hidden />
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ),
        )}

        {loading && (
          <div className="flex items-center gap-2 justify-start">
            <AvatarAlvi />
            <p
              className="px-3.5 py-2.5 rounded-[12px] bg-[#F5F7FF] border border-[#E2E8F0] text-xs text-slate-500"
              aria-label="Alvi está processando"
            >
              Consultando material da disciplina...
            </p>
          </div>
        )}

        {soSaudacao && !loading && (
          <div className="flex flex-wrap gap-1.5 pl-9">
            {sugestoes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => enviar(s)}
                className="px-3 py-1.5 rounded-[10px] text-xs font-medium text-[#2A3FD6] bg-white border border-[#5170FF]/25 cursor-pointer hover:bg-[#EEF2FF] transition-colors text-left"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <div ref={fimRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          enviar(input);
        }}
        className="flex gap-2 pt-1 border-t border-[#E2E8F0]"
      >
        <input
          value={input}
          maxLength={4000}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pergunte sobre o conteúdo..."
          aria-label="Sua pergunta para o tutor Alvi"
          disabled={loading}
          className="flex-1 h-10 px-3.5 rounded-[10px] border border-[#E2E8F0] bg-white text-sm text-[#1E293B] focus:outline-none focus:ring-4 focus:ring-[#5170FF]/15 focus:border-[#5170FF] disabled:opacity-60"
        />
        <Button
          type="submit"
          disabled={loading || !input.trim()}
          icon={<Send size={15} />}
          aria-label="Enviar pergunta"
        />
      </form>
    </div>
  );
};

export const AssistentePedagogicoModal: React.FC<Props> = ({
  isOpen,
  onClose,
  contextoDisciplina,
}) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    title="Alvi · Tutor Pedagógico"
  >
    <TutorAlviConteudo contextoDisciplina={contextoDisciplina} />
  </Modal>
);
