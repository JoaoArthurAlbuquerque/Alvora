import type { VercelRequest, VercelResponse } from "@vercel/node";
import { GoogleGenerativeAI, type Content } from "@google/generative-ai";

const MODELOS = ["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.5-flash-lite"];
const TIMEOUT_MS = 20000;
const MAX_MENSAGENS = 20;
const MAX_CARACTERES = 4000;

interface ContextoDisciplina {
  nome?: string;
  ementa?: string;
  topicos?: string[];
  materiais?: string[];
}

function montarSystemPrompt(ctx?: ContextoDisciplina): string {
  const base = `
Você é o Alvi, tutor pedagógico oficial da plataforma Alvora.

Diretrizes obrigatórias de conduta (Guardrails RAG):
- Responda sempre em português do Brasil, com linguagem clara, objetiva, respeitosa e sem emojis decorativos.
- Escopo estritamente acadêmico: recuse educadamente qualquer pergunta fora do escopo educacional, escolar ou pedagógico (ex.: entretenimento, fofocas, conselhos médicos/jurídicos, programação fora de aula ou temas pessoais).
- Nunca solicite, armazene ou repita dados pessoais sensíveis (CPF, senhas, endereços, laudos médicos).
- Se não houver informação suficiente no contexto fornecido, informe com transparência e oriente o estudante ou docente a consultar o plano de ensino ou a coordenação.
`.trim();

  if (!ctx?.nome) return base;

  const topicos = ctx.topicos?.length ? ctx.topicos.join("; ") : "Não informados";
  const materiais = ctx.materiais?.length ? ctx.materiais.join("; ") : "Não informados";

  return `${base}

CONTEXTO DA DISCIPLINA ATUAL (RAG):
- Disciplina: ${ctx.nome}
- Ementa / Plano de Ensino: ${ctx.ementa || "Não informada"}
- Tópicos / Unidades da trilha: ${topicos}
- Materiais disponíveis: ${materiais}

Regras estritas de fundamentação:
1. Responda exclusivamente com base no conteúdo, ementa e materiais desta disciplina acima.
2. Ao final de toda resposta acadêmica válida, inclua exatamente uma linha de citação no formato:
Referência: <tópico ou material da disciplina utilizado>.`;
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

type MsgEntrada = {
  role?: string;
  text?: string;
  content?: string;
  parts?: { text?: string }[];
};

type ErroApi = { status?: number; message?: string };

const textoDe = (m: MsgEntrada): string =>
  (m.text ?? m.content ?? m.parts?.map((p) => p.text ?? "").join("") ?? "").slice(0, MAX_CARACTERES);

const paraContent = (m: MsgEntrada): Content => ({
  role: m.role === "user" ? "user" : "model",
  parts: [{ text: textoDe(m) }],
});

function erroTemporario(e: unknown): boolean {
  const err = e as ErroApi;
  return (
    err?.status === 503 ||
    err?.status === 429 ||
    /high demand|overloaded|unavailable|timeout/i.test(err?.message || "")
  );
}

/** Desiste se o Gemini não responder a tempo */
function comTimeout<T>(p: Promise<T>, ms = TIMEOUT_MS): Promise<T> {
  let t: ReturnType<typeof setTimeout>;
  return Promise.race([
    p,
    new Promise<T>((_, rej) => {
      t = setTimeout(() => rej({ status: 503, message: "timeout" } as ErroApi), ms);
    }),
  ]).finally(() => clearTimeout(t));
}

// Aceita: { message }, { prompt }, { input }, { text } ou { messages: [...] }
function extrair(body: Record<string, unknown>) {
  const direto = (body.message ?? body.prompt ?? body.input ?? body.text) as string | undefined;
  const contextoDisciplina = body.contextoDisciplina as ContextoDisciplina | undefined;

  let lista = (body.history ?? body.messages ?? []) as MsgEntrada[];
  if (!Array.isArray(lista)) lista = [];
  lista = lista.filter((m) => textoDe(m).trim()).slice(-MAX_MENSAGENS);

  if (typeof direto === "string" && direto.trim()) {
    return {
      message: direto.slice(0, MAX_CARACTERES),
      history: lista.map(paraContent),
      contextoDisciplina,
    };
  }

  // Só o array: a última mensagem do usuário vira a pergunta
  const idx = lista.map((m) => m.role).lastIndexOf("user");
  if (idx === -1) return { message: "", history: [] as Content[], contextoDisciplina };

  return {
    message: textoDe(lista[idx]),
    history: lista.slice(0, idx).map(paraContent),
    contextoDisciplina,
  };
}

async function gerarComFallback(
  history: Content[],
  message: string,
  contextoDisciplina?: ContextoDisciplina,
) {
  let ultimoErro: unknown;

  // Gemini exige que o histórico comece com "user"
  const inicio = history.findIndex((h) => h.role === "user");
  const hist = inicio === -1 ? [] : history.slice(inicio);
  const systemInstruction = montarSystemPrompt(contextoDisciplina);

  for (const nome of MODELOS) {
    const model = genAI.getGenerativeModel({
      model: nome,
      systemInstruction,
      generationConfig: { temperature: 0.4, maxOutputTokens: 1024 },
    });

    for (let i = 0; i < 2; i++) {
      try {
        const result = await comTimeout(model.startChat({ history: hist }).sendMessage(message));
        return { texto: result.response.text(), modelo: nome };
      } catch (e: unknown) {
        ultimoErro = e;
        console.error(`[${nome}] tentativa ${i + 1}:`, (e as ErroApi)?.message);
        if (!erroTemporario(e)) break;
        await new Promise((r) => setTimeout(r, 1000 * 2 ** i));
      }
    }
  }

  throw ultimoErro;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido" });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: "GEMINI_API_KEY não configurada" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const { message, history, contextoDisciplina } = extrair(body);

    if (!message.trim()) {
      return res.status(400).json({ error: "Mensagem vazia" });
    }

    const { texto, modelo } = await gerarComFallback(history, message, contextoDisciplina);
    const resposta =
      texto?.trim() || "Não foi possível gerar resposta neste momento. Tente reformular a pergunta.";

    return res.status(200).json({ reply: resposta, model: modelo });
  } catch (e: unknown) {
    const err = e as ErroApi;
    const msg = err?.message || "Erro desconhecido";
    console.error("Falha final:", msg);
    return res.status(err?.status === 429 ? 429 : 500).json({
      error:
        msg === "timeout"
          ? "O tutor excedeu o tempo de resposta. Tente novamente."
          : err?.status === 429
            ? "Limite de requisições atingido. Aguarde um minuto."
            : "O tutor não conseguiu responder agora. Tente novamente.",
    });
  }
}
