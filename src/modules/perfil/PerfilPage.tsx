import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LogOut,
  Mail,
  IdCard,
  KeyRound,
  RefreshCw,
  Bell,
  Contrast,
  WifiLow,
  ShieldCheck,
  Send,
  Copy,
  Check,
  GraduationCap,
} from "lucide-react";
import { Card } from "../../core/ui/Card";
import { PageHeader } from "../../core/ui/PageHeader";
import { Badge } from "../../core/ui/Badge";
import { Button } from "../../core/ui/Button";
import { cn } from "../../core/lib/utils";
import { useAuthStore } from "../../core/auth/useAuthStore";
import { supabase } from "../../lib/supabase";
import { ler, gravar } from "../../services/storage";
import { useAlunoDados } from "../aluno/useAlunoDados";
import { iniciais } from "../gestor/constantes";

const PAPEIS = {
  aluno: {
    label: "Aluno",
    variant: "primary",
    frase: "Dados cadastrais, preferências de acessibilidade e segurança de acesso.",
  },
  professor: {
    label: "Professor",
    variant: "warning",
    frase: "Configurações docentes, preferências de interface e credenciais.",
  },
  gestor: {
    label: "Gestor",
    variant: "success",
    frase: "Perfil administrativo e preferências da plataforma.",
  },
} as const;

type Prefs = {
  notificacoes: boolean;
  altoContraste: boolean;
  economiaDados: boolean;
};

const PREFS_PADRAO: Prefs = {
  notificacoes: true,
  altoContraste: false,
  economiaDados: false,
};

const OPCOES: {
  k: keyof Prefs;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    k: "notificacoes",
    label: "Notificações acadêmicas",
    desc: "Alertas de frequência, notas e prazos de entrega.",
    icon: <Bell size={16} />,
  },
  {
    k: "altoContraste",
    label: "Modo Alto Contraste (WCAG AA+)",
    desc: "Reforça bordas, textos e indicadores de foco por teclado.",
    icon: <Contrast size={16} />,
  },
  {
    k: "economiaDados",
    label: "Modo Economia de Dados (Baixa Banda)",
    desc: "Desativa animações e substitui players automáticos por links sob demanda.",
    icon: <WifiLow size={16} />,
  },
];

function gerarCodigoReserva(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const arr = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(arr, (n) => chars[n % chars.length]).join("");
}

const ResumoAproveitamentoAluno: React.FC = () => {
  const { frequenciaGlobal, boletim } = useAlunoDados();
  const notasComMedia = boletim.filter((b) => b.mediaParcial != null);
  const mediaGeral = notasComMedia.length
    ? notasComMedia.reduce((s, b) => s + (b.mediaParcial ?? 0), 0) /
      notasComMedia.length
    : null;

  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-2">
        <GraduationCap size={16} className="text-[#5170FF]" />
        <h3 className="text-xs font-extrabold text-[#1E293B] uppercase tracking-wider">
          Resumo Consolidado de Aproveitamento
        </h3>
      </div>
      <div className="grid grid-cols-3 gap-3 tabular">
        <div className="p-3 rounded-[10px] bg-[#F5F7FF] border border-[#E2E8F0]">
          <p className="text-[11px] text-slate-500">Frequência global</p>
          <p className="text-lg font-extrabold text-[#1E293B]">
            {frequenciaGlobal.toFixed(1)}%
          </p>
        </div>
        <div className="p-3 rounded-[10px] bg-[#F5F7FF] border border-[#E2E8F0]">
          <p className="text-[11px] text-slate-500">Média geral</p>
          <p className="text-lg font-extrabold text-[#2A3FD6]">
            {mediaGeral != null ? mediaGeral.toFixed(1) : "—"}
          </p>
        </div>
        <div className="p-3 rounded-[10px] bg-[#F5F7FF] border border-[#E2E8F0]">
          <p className="text-[11px] text-slate-500">Disciplinas</p>
          <p className="text-lg font-extrabold text-[#1E293B]">
            {boletim.length}
          </p>
        </div>
      </div>
    </Card>
  );
};

export const PerfilPage: React.FC = () => {
  const usuario = useAuthStore((s) => s.usuario);
  const logout = useAuthStore((s) => s.logout);
  const recarregar = useAuthStore((s) => s.recarregarPerfil);
  const navigate = useNavigate();

  const chavePrefs = `prefs:${usuario?.id}`;
  const [prefs, setPrefs] = useState<Prefs>(() => ({
    ...PREFS_PADRAO,
    ...ler(chavePrefs, PREFS_PADRAO),
  }));
  const [emailMagic, setEmailMagic] = useState(usuario?.email ?? "");
  const [statusMagic, setStatusMagic] = useState<string | null>(null);
  const [codigoReserva, setCodigoReserva] = useState<string>(() =>
    ler(`codigo_reserva:${usuario?.id}`, gerarCodigoReserva()),
  );
  const [copiado, setCopiado] = useState(false);

  const [senha, setSenha] = useState("");
  const [confirma, setConfirma] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState<
    "senha" | "sync" | "sair" | "magic" | null
  >(null);

  if (!usuario) return null;
  const papel = PAPEIS[usuario.papel as keyof typeof PAPEIS];

  const alternar = (k: keyof Prefs) =>
    setPrefs((p) => {
      const novo = { ...p, [k]: !p[k] };
      gravar(chavePrefs, novo);
      document.documentElement.dataset.contraste = novo.altoContraste
        ? "alto"
        : "padrao";
      document.documentElement.dataset.economia = novo.economiaDados
        ? "true"
        : "false";
      return novo;
    });

  const enviarMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailMagic.trim()) return;
    setOcupado("magic");
    setStatusMagic(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: emailMagic.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    setOcupado(null);
    setStatusMagic(
      error
        ? `Não foi possível enviar: ${error.message}`
        : `Link de acesso único enviado para ${emailMagic.trim()}.`,
    );
  };

  const regenerarCodigo = () => {
    const novo = gerarCodigoReserva();
    setCodigoReserva(novo);
    gravar(`codigo_reserva:${usuario.id}`, novo);
  };

  const copiarCodigo = async () => {
    await navigator.clipboard.writeText(codigoReserva).catch(() => {});
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const trocarSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (senha.length < 6)
      return setMsg({ ok: false, texto: "Mínimo de 6 caracteres." });
    if (senha !== confirma)
      return setMsg({ ok: false, texto: "As senhas não conferem." });
    setOcupado("senha");
    const { error } = await supabase.auth.updateUser({ password: senha });
    setOcupado(null);
    setMsg(
      error
        ? { ok: false, texto: error.message }
        : { ok: true, texto: "Senha atualizada com sucesso." },
    );
    if (!error) {
      setSenha("");
      setConfirma("");
    }
  };

  const sincronizar = async () => {
    setOcupado("sync");
    await recarregar();
    setOcupado(null);
  };

  const sair = async () => {
    setOcupado("sair");
    await logout();
    navigate("/login", { replace: true });
  };

  const input =
    "w-full h-10 px-3 rounded-[10px] bg-white border border-[#E2E8F0] text-sm text-[#1E293B] focus:outline-none focus:ring-4 focus:ring-[#5170FF]/15 focus:border-[#5170FF]";

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader
        titulo="Meu perfil"
        descricao={papel?.frase}
        acao={
          <Button
            variant="outline"
            size="sm"
            onClick={sincronizar}
            disabled={!!ocupado}
            icon={
              <RefreshCw
                size={14}
                className={cn(ocupado === "sync" && "animate-spin")}
              />
            }
          >
            Atualizar dados
          </Button>
        }
      />

      <Card>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-[12px] bg-[#5170FF] text-white text-lg font-extrabold flex items-center justify-center shrink-0">
            {iniciais(usuario.nome || "U")}
          </div>
          <div className="flex-1 min-w-0 space-y-0.5">
            <h2 className="text-lg font-extrabold text-[#1E293B] truncate">
              {usuario.nome}
            </h2>
            <p className="flex items-center gap-1.5 text-xs text-slate-600 truncate">
              <Mail size={12} /> {usuario.email}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              {usuario.matricula && (
                <span className="flex items-center gap-1 tabular">
                  <IdCard size={12} /> Matrícula {usuario.matricula}
                </span>
              )}
              {usuario.turmaOuCargo && (
                <span>· {usuario.turmaOuCargo}</span>
              )}
            </div>
          </div>
          {papel && <Badge variant={papel.variant}>{papel.label}</Badge>}
        </div>
      </Card>

      {usuario.papel === "aluno" && <ResumoAproveitamentoAluno />}

      <Card className="space-y-3">
        <p className="text-xs font-extrabold text-[#1E293B] uppercase tracking-wider">
          Acessibilidade e Baixa Banda
        </p>
        <div className="space-y-2">
          {OPCOES.map(({ k, label, desc, icon }) => (
            <button
              key={k}
              type="button"
              role="switch"
              aria-checked={prefs[k]}
              onClick={() => alternar(k)}
              className="w-full flex items-center gap-3 p-3 rounded-[10px] bg-[#F5F7FF] border border-[#E2E8F0] hover:border-[#5170FF]/40 cursor-pointer transition-colors"
            >
              <span className="text-[#5170FF] shrink-0">{icon}</span>
              <span className="flex-1 text-left">
                <span className="block text-xs font-bold text-[#1E293B]">
                  {label}
                </span>
                <span className="block text-[11px] text-slate-500">{desc}</span>
              </span>
              <span
                className={cn(
                  "w-10 h-6 rounded-full p-0.5 transition-colors shrink-0",
                  prefs[k] ? "bg-[#5170FF]" : "bg-slate-300",
                )}
              >
                <span
                  className={cn(
                    "block w-5 h-5 rounded-full bg-white shadow transition-transform",
                    prefs[k] && "translate-x-4",
                  )}
                />
              </span>
            </button>
          ))}
        </div>
      </Card>

      {/* Autenticação Inclusiva sem Smartphone */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-[#5170FF]" />
          <div>
            <h3 className="text-xs font-extrabold text-[#1E293B] uppercase tracking-wider">
              Autenticação Inclusiva sem Smartphone
            </h3>
            <p className="text-[11px] text-slate-500">
              Acesso garantido via computador da escola ou e-mail, sem necessidade de celular ou SMS.
            </p>
          </div>
        </div>

        <form onSubmit={enviarMagicLink} className="space-y-2">
          <label className="text-xs font-semibold text-slate-600 block">
            E-mail para Magic Link (link de acesso único)
          </label>
          <div className="flex gap-2">
            <input
              type="email"
              value={emailMagic}
              onChange={(e) => setEmailMagic(e.target.value)}
              className={input}
              placeholder="seu.email@escola.edu.br"
            />
            <Button
              type="submit"
              size="sm"
              variant="secondary"
              disabled={ocupado === "magic" || !emailMagic.trim()}
              icon={<Send size={13} />}
            >
              Enviar link
            </Button>
          </div>
          {statusMagic && (
            <p className="text-xs font-medium text-[#2A3FD6]">{statusMagic}</p>
          )}
        </form>

        <div className="p-3.5 rounded-[10px] bg-[#F5F7FF] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#1E293B]">
              Código Reservado de Contingência
            </p>
            <p className="text-[11px] text-slate-500">
              Apresente ou utilize este código caso precise acessar sem senha em terminais da escola.
            </p>
            <p className="mt-1.5 font-mono text-base font-extrabold tracking-widest text-[#2A3FD6] tabular">
              {codigoReserva}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              icon={copiado ? <Check size={13} /> : <Copy size={13} />}
              onClick={copiarCodigo}
            >
              {copiado ? "Copiado" : "Copiar"}
            </Button>
            <Button size="sm" variant="ghost" onClick={regenerarCodigo}>
              Gerar novo
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <form onSubmit={trocarSenha} className="space-y-3">
          <p className="flex items-center gap-2 text-xs font-extrabold text-[#1E293B] uppercase tracking-wider">
            <KeyRound size={14} className="text-[#5170FF]" /> Alterar senha
          </p>
          <div className="grid sm:grid-cols-2 gap-2.5">
            <input
              type="password"
              placeholder="Nova senha"
              autoComplete="new-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className={input}
            />
            <input
              type="password"
              placeholder="Confirmar nova senha"
              autoComplete="new-password"
              value={confirma}
              onChange={(e) => setConfirma(e.target.value)}
              className={input}
            />
          </div>
          {msg && (
            <p
              className={cn(
                "text-xs font-semibold",
                msg.ok ? "text-emerald-700" : "text-rose-700",
              )}
            >
              {msg.texto}
            </p>
          )}
          <Button type="submit" size="sm" disabled={!senha || !!ocupado}>
            {ocupado === "senha" ? "Salvando..." : "Salvar senha"}
          </Button>
        </form>
      </Card>

      <Button
        variant="danger"
        className="w-full"
        onClick={sair}
        disabled={!!ocupado}
        icon={<LogOut size={16} />}
      >
        {ocupado === "sair" ? "Saindo..." : "Sair da conta"}
      </Button>
    </div>
  );
};
