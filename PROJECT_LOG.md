# Registro de Continuidade e Arquitetura — Alvora

## Stack Atual

- **Front-end**: Vite 8 + React 19 + TypeScript 6
- **Estilização**: Tailwind CSS v4 (tokens `@theme` em `src/index.css`, paleta `#5170FF` / `#F5F7FF` / `#1E293B`, bordas `1px solid #E2E8F0`, `border-radius: 12px`)
- **Backend**: Supabase (Auth, PostgreSQL com RLS, Realtime, Storage, Edge Functions)
- **Serverless IA**: Vercel Serverless (`api/chat.ts`) com Google Gemini e fallback entre modelos
- **Estado**: Zustand (sessão e autenticação) + TanStack Query v5 + stores persistentes locais
- **Testes**: Vitest + jsdom

## Evolução Consolidada (Flat Design 2.0, AVA Assíncrono, Radar HITL e Secretaria Digital)

### Pilar 1 — Refatoração Visual e Baixa Banda
- Remoção de gradientes roxo/violeta clichês e sombras pesadas em `src/index.css`, `src/core/ui/*` (`Card`, `Badge`, `Button`, `PageHeader`, `EstadoConsulta`), `src/app/Applayout.tsx` e `src/modules/aluno/AlunoShell.tsx`.
- Substituição do banner em gradiente do Alvi na sidebar por componente institucional sólido (`#EEF2FF` com borda `#5170FF`).
- Remoção dos arquivos pesados de vídeo (`public/aula.mp4` a `public/aula5.mp4`) do bundle estático; `LoginPage.tsx` utiliza painel editorial leve com mídia externa opcional via `VITE_LOGIN_MEDIA_URL`.

### Pilar 2 — AVA Assíncrono, Telemetria e Tutor RAG
- Criado `src/services/avaStore.ts` para gestão de trilhas de unidades/aulas, ementas/planos de ensino, progresso do aluno e feedbacks de auditoria do tutor.
- Implementado `calcularPresencaAssincrona` em `src/utils/frequencia.ts` com regras auditáveis (100%, 50%, 0%) e testes unitários em `src/utils/frequencia.test.ts`.
- Evoluído `DisciplinasAluno.tsx` com barra de progresso real, botão "Continuar de onde parei", telemetria de tempo ativo real (`visibilitychange` + detecção de inatividade de 60s), selo `Calculado automaticamente • Auditado` e painel lateral acoplado do Tutor Alvi.
- Evoluído `ConteudosProfessor.tsx` com cadastro de trilhas/aulas, upload de materiais no Supabase Storage e edição de ementa/plano de ensino.
- Atualizado `api/chat.ts` e `AssistentePedagogicoModal.tsx` com guardrails RAG estritos, citação de referência, recusa fora do escopo acadêmico e botões de feedback (`Útil`, `Não útil`, `Reportar erro`).

### Pilar 3 — Radar de Risco Explicável e Human-in-the-Loop (HITL)
- Evoluído `src/services/radar/scoreRisco.ts` com decomposição explicável de fatores, suporte a entregas atrasadas, frequência assíncrona e janela temporal semanal (evitando falso positivo para estudantes de fim de semana).
- Evoluído `src/services/radarRisco.ts` com ações HITL (`validarAlerta`, `ajustarClassificacao`, `descartarComJustificativa`) e gestão de Plano de Intervenção (`Pendente` -> `Em acompanhamento` -> `Resolvido`).
- Atualizado `RadarGestor.tsx` e `AlertasProfessor.tsx` com filtros, série temporal de 4 semanas, exportação CSV/PDF e abertura do Dossiê 360º.

### Pilar 4 e Pilar 5 — Perfil Inclusivo, Dossiê 360º e Secretaria Digital
- Evoluído `PerfilPage.tsx` e `LoginPage.tsx` com Modo Alto Contraste, Modo Economia de Dados, Magic Link sem smartphone e Código Reservado de Contingência.
- Criado `src/modules/radar/DossieAlunoModal.tsx` acessível via Radar de Risco, Alertas do Professor e Turmas.
- Evoluído `SecretariaAluno.tsx` e `BoletimAluno.tsx` com emissão de Declaração de Matrícula, Boletim Escolar Oficial e Histórico Acadêmico Consolidado formatados para impressão (`@media print`) com código de verificação, além de consulta de ementas.
