<div align="center">

<img src="./public/alvora_blue.svg" alt="Alvora" width="420" />

### Sistema de Gestão Escolar e AVA Inteligente (Projeto SiDi / Squad 13)

**Presença auditada por engajamento ativo. Risco preditivo explicável com validação humana.**

</div>

---

## Visão Geral

O **Alvora** integra gestão acadêmica e Ambiente Virtual de Aprendizagem (AVA) assíncrono em uma única plataforma. O objetivo operacional é detectar precocemente sinais de evasão ou reprovação cruzando frequência presencial (via PIN), telemetria assíncrona auditável, notas (AV1/AV2) e engajamento, mantendo decisão humana obrigatória (Human-in-the-Loop) sobre qualquer alteração de status oficial.

---

## Stack Tecnológica

| Camada | Tecnologia |
|---|---|
| **Front-end** | React 19, TypeScript, Vite, Tailwind CSS v4 |
| **Estado e Cache** | TanStack Query v5, Zustand |
| **UI e Ícones** | Radix UI (Dialog, Tabs, Dropdown), Lucide React |
| **Back-end e Dados** | Supabase (PostgreSQL, Auth, Realtime, Storage, Edge Functions) |
| **IA / Serverless** | Vercel Serverless Functions (`api/chat.ts`) + Google Gemini (`@google/generative-ai`) |
| **Segurança** | Row Level Security (RLS) + RPCs `security definer` |
| **Testes** | Vitest + jsdom |

---

## Arquitetura do Repositório

```text
api/
└── chat.ts               # Endpoint serverless do Tutor RAG com guardrails acadêmicos
src/
├── app/                  # Layout principal (Applayout.tsx), rotas e navegação por perfil
├── config/               # Regras acadêmicas configuráveis (regras.ts) e feature flags
├── core/                 # Store de autenticação (Zustand) e UI base (Flat Design 2.0)
├── lib/                  # Cliente Supabase, QueryClient e persistência de sessão
├── modules/
│   ├── aluno/            # Portal, Trilhas AVA, Frequência, Boletim, Secretaria Digital
│   ├── assistente-pedagogico/ # Tutor Alvi (modal global e painel lateral RAG)
│   ├── autenticacao/     # Login (Senha, Magic Link sem celular e Código de Contingência)
│   ├── calendario/       # Agenda acadêmica e eventos
│   ├── central-duvidas/  # Atendimento transversal
│   ├── gestor/           # Radar HITL, Justificativas, Turmas, Usuários, Regras, Auditoria
│   ├── perfil/           # Meu Perfil, Alto Contraste, Economia de Dados, Acesso Inclusivo
│   ├── professor/        # Chamada PIN, Diário, Notas, Conteúdos/Trilhas, Alertas
│   ├── radar/            # Dossiê 360º do Estudante e dimensões de risco
│   └── turmas/           # Visão consolidada de turmas e acesso ao Dossiê 360º
├── services/             # Integração Supabase, stores persistentes, motor de risco e AVA
├── types/                # Tipagens de domínio e esquema gerado do Supabase (database.ts)
└── utils/                # Motor de cálculo de frequência assíncrona (frequencia.ts)
```

---

## Regras de Negócio Principais

### 1. Motor de Frequência Assíncrona Auditável (`src/utils/frequencia.ts`)
O cálculo da presença assíncrona combina telemetria de tempo ativo real (pausado automaticamente por `visibilitychange` e inatividade acima de 60s), consumo de conteúdo, quiz e atividade prática:
- **100% (Presente):** consumo >= 75% do conteúdo/vídeo + conclusão do quiz de fixação + tempo ativo >= 15 minutos.
- **50% (Parcial):** consumo >= 50% + envio da atividade prática.
- **0% (Ausente):** acesso passivo (< 15 min sem entrega) ou ausência de acesso.

A chamada presencial síncrona via PIN (`aula_pins` / `registrar_presenca`) opera de forma complementar ao registro assíncrono.

### 2. Radar de Risco Explicável e Fluxo Human-in-the-Loop (`src/services/radar/scoreRisco.ts`, `src/services/radarRisco.ts`)
- Decomposição transparente em 4 dimensões principais: frequência (presencial + assíncrona), média parcial (AV1/AV2), acesso ao AVA/entregas atrasadas e tendência de notas.
- **Janela Temporal Semanal:** estudantes que concentram acessos nos fins de semana dentro da janela de 7 dias não recebem falso positivo de evasão por inatividade em dias úteis.
- **Human-in-the-Loop (HITL):** nenhuma alteração oficial de status é automatizada. Professores e gestores validam, ajustam ou descartam alertas com justificativa auditável e registram planos de intervenção (`Pendente` -> `Em acompanhamento` -> `Resolvido`).

### 3. Acessibilidade e Autenticação Inclusiva
- **WCAG 2.1 AA:** suporte a navegação por teclado, foco visível, alinhamento numérico (`tabular-nums`), Modo Alto Contraste (`data-contraste="alto"`) e Modo Economia de Dados (`data-economia="true"`).
- **Acesso sem Smartphone:** login via e-mail/senha, Magic Link por e-mail institucional e código reservado de contingência emitido pela secretaria.

---

## Matriz RBAC e Segurança

| Perfil | Escopo de Acesso |
|---|---|
| **Aluno** | Trilhas AVA, chamada por PIN, frequência auditada, boletim, secretaria digital, perfil e Tutor RAG |
| **Professor** | Chamada por PIN, diário de classe, lançamento de notas AV1/AV2, gestão de trilhas/ementas, alertas e Dossiê 360º |
| **Gestor** | Radar de risco HITL, análise de justificativas com parecer, turmas, professores, usuários, regras e auditoria |

Todas as tabelas no Supabase (`profiles`, `turmas`, `matriculas`, `turma_disciplinas`, `frequencias`, `diario_frequencia`, `notas`, `justificativas`, `materiais`, `requerimentos`, `risco_intervencoes`, `auditoria`, `regras`) são protegidas por Row Level Security (RLS) e RPCs `security definer`.

---

## Contratos de IA / PromptOps (`api/chat.ts`)

- Endpoint `POST /api/chat` aceita `messages` e `contextoDisciplina` (`nome`, `ementa`, `topicos`, `materiais`).
- **Guardrails:** respostas exclusivamente em português do Brasil, restritas ao escopo acadêmico e fundamentadas no contexto da disciplina quando acoplado.
- **Citação:** toda resposta contextualizada finaliza com `Referência: <tópico ou material utilizado>`.
- **Auditoria:** botões de feedback (`Útil`, `Não útil`, `Reportar erro`) registrados no cliente para governança pedagógica.

---

## Execução Local

```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente (.env.local)
# VITE_SUPABASE_URL=...
# VITE_SUPABASE_ANON_KEY=...
# GEMINI_API_KEY=... (para Vercel Serverless api/chat.ts)

# 3. Ambiente de desenvolvimento
npm run dev

# 4. Testes unitários
npx vitest run

# 5. Build de produção
npm run build
```
