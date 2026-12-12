import React, { Suspense, lazy, useEffect, useState } from "react";
import {
  NavLink,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Menu,
  X,
  LogOut,
  Sparkles,
  CircleHelp,
  CalendarDays,
  Search,
  ChevronRight,
} from "lucide-react";
import { useAuthStore } from "../core/auth/useAuthStore";
import { cn } from "../core/lib/utils";
import type { PapelUsuario } from "../types";
import {
  navPorPapel,
  acoesExtras,
  rotuloPapel,
  tituloDaRota,
  paginasDoPapel,
  buscarPaginas,
} from "./navegacao";

const AssistentePedagogicoModal = lazy(() =>
  import("../modules/assistente-pedagogico/AssistentePedagogicoModal").then(
    (m) => ({
      default: m.AssistentePedagogicoModal,
    }),
  ),
);
const CentralDuvidasDrawer = lazy(() =>
  import("../modules/central-duvidas/CentralDuvidasDrawer").then((m) => ({
    default: m.CentralDuvidasDrawer,
  })),
);
const CalendarioModal = lazy(() =>
  import("../modules/calendario/CalendarioModal").then((m) => ({
    default: m.CalendarioModal,
  })),
);

type Ferramenta = "ia" | "duvidas" | "calendario";

const AVATAR_ALVI = "/alvi.png"; // public/alvi.png

/** Avatar do Alvi; cai para o ícone Sparkles se a imagem não carregar */
const IconeAlvi: React.FC<{ size?: number; className?: string }> = ({
  size = 18,
  className,
}) => {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return <Sparkles size={size} className={className} aria-hidden />;
  return (
    <img
      src={AVATAR_ALVI}
      alt=""
      aria-hidden
      width={size}
      height={size}
      onError={() => setFalhou(true)}
      className={cn("shrink-0 rounded-full bg-white object-cover", className)}
      style={{ width: size, height: size }}
    />
  );
};

const foco =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25";
const itemBase = cn(
  "group relative w-full flex items-center gap-3 px-3.5 h-10 rounded-[10px] text-sm font-medium text-left cursor-pointer transition-colors duration-150",
  foco,
);
const itemInativo = "text-slate-600 hover:text-[#5170FF] hover:bg-[#EEF2FF]/70";
const iconeBtn = cn("p-2 rounded-lg cursor-pointer transition-colors", foco);

/** Busca global: procura as páginas que o perfil logado pode abrir */
const BuscaPaginas: React.FC<{ papel: PapelUsuario }> = ({ papel }) => {
  const navigate = useNavigate();
  const [termo, setTermo] = useState("");
  const resultados = buscarPaginas(termo, paginasDoPapel(papel));
  const ir = (path: string) => {
    setTermo("");
    navigate(path);
  };

  return (
    <div className="relative hidden lg:block w-64 shrink-0">
      <div className="flex items-center gap-2 h-10 px-4 rounded-full bg-white border border-primary/10 shadow-flat-sm focus-within:ring-4 focus-within:ring-primary/15 transition">
        <Search size={16} className="text-slate-400" aria-hidden />
        <input
          type="search"
          role="combobox"
          aria-expanded={!!termo.trim()}
          aria-controls="busca-resultados"
          aria-label="Buscar páginas"
          placeholder="Buscar páginas..."
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && resultados[0]) ir(resultados[0].path);
            if (e.key === "Escape") setTermo("");
          }}
          className="flex-1 min-w-0 bg-transparent text-sm outline-none placeholder:text-slate-400"
        />
      </div>
      {termo.trim() && (
        <ul
          id="busca-resultados"
          role="listbox"
          className="absolute right-0 top-12 z-20 w-full p-1.5 rounded-2xl bg-white shadow-flat-2 border border-primary/10 animate-fade-in"
        >
          {resultados.length ? (
            resultados.map(({ label, path, icone: I }) => (
              <li key={path}>
                <button
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => ir(path)}
                  className="w-full flex items-center gap-2.5 px-3 h-10 rounded-xl text-sm text-left text-ink cursor-pointer hover:bg-primary/5"
                >
                  <I size={16} className="text-primary" aria-hidden /> {label}
                </button>
              </li>
            ))
          ) : (
            <li className="px-3 py-3 text-xs text-slate-500">
              Nenhuma página encontrada. A busca procura as telas do menu, o
              perfil e o calendário.
            </li>
          )}
        </ul>
      )}
    </div>
  );
};

export const AppLayout: React.FC = () => {
  const { usuario, logout } = useAuthStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuAberto, setMenuAberto] = useState(false);
  const [aberto, setAberto] = useState<Ferramenta | null>(null);
  const [carregados, setCarregados] = useState<Set<Ferramenta>>(
    () => new Set(),
  );

  const papel = usuario?.papel;
  const nav = papel ? navPorPapel[papel] : undefined;

  useEffect(() => {
    if (usuario && !nav) logout();
  }, [usuario, nav, logout]);

  // Aplica preferências globais de acessibilidade e baixa banda do usuário
  useEffect(() => {
    if (!usuario?.id) return;
    try {
      const raw = localStorage.getItem(`alvora:prefs:${usuario.id}`);
      const prefs = raw ? JSON.parse(raw) : {};
      document.documentElement.dataset.contraste = prefs.altoContraste
        ? "alto"
        : "padrao";
      document.documentElement.dataset.economia = prefs.economiaDados
        ? "true"
        : "false";
    } catch {
      document.documentElement.dataset.contraste = "padrao";
      document.documentElement.dataset.economia = "false";
    }
  }, [usuario?.id]);

  // Esc fecha o menu mobile
  useEffect(() => {
    if (!menuAberto) return;
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && setMenuAberto(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuAberto]);

  if (!usuario || !nav || !papel) return <Navigate to="/login" replace />;

  const nome =
    usuario.nome?.trim() || usuario.email?.split("@")[0] || "Usuário";
  const inicial = nome
    .replace(/^(Prof\.|Profa\.|Dra?\.)\s*/, "")
    .charAt(0)
    .toUpperCase();
  const paginaAtual = tituloDaRota(pathname, nav);

  const fechar = () => setMenuAberto(false);
  const abrir = (f: Ferramenta) => () => {
    fechar();
    setCarregados((s) => (s.has(f) ? s : new Set(s).add(f)));
    setAberto(f);
  };
  const fecharFerramenta = () => setAberto(null);
  const sair = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  // O Alvi fica só no card de baixo, sem repetir aqui
  const ferramentas = [
    { label: "Calendário", icone: CalendarDays, onClick: abrir("calendario") },
  ];

  const sidebar = (
    <>
      <div className="flex items-center justify-between h-16 px-3">
        <img src="/alvora_blue.svg" alt="Alvora" className="h-8 w-auto" />
        <button
          type="button"
          onClick={fechar}
          className={cn(
            "md:hidden text-slate-500 hover:bg-slate-100",
            iconeBtn,
          )}
          aria-label="Fechar menu"
        >
          <X size={18} />
        </button>
      </div>

      <nav aria-label="Principal" className="mt-4 space-y-1 stagger">
        {nav.map(({ label, path, icone: Icone }) => (
          <NavLink
            key={path}
            to={path}
            end={path === `/${papel}`}
            onClick={fechar}
            className={({ isActive }) =>
              cn(
                itemBase,
                isActive
                  ? "bg-[#5170FF] text-white font-semibold"
                  : itemInativo,
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icone size={18} strokeWidth={isActive ? 2.4 : 2} aria-hidden />
                <span className="flex-1">{label}</span>
                {isActive && (
                  <ChevronRight size={15} className="opacity-80" aria-hidden />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-8">
        <p className="px-4 mb-2 text-[10px] font-bold text-slate-500 uppercase tracking-[0.15em]">
          Ferramentas
        </p>
        <div className="space-y-1">
          {(acoesExtras[papel] ?? []).map(({ label, path, icone: Icone }) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                fechar();
                navigate(path);
              }}
              className={cn(itemBase, itemInativo)}
            >
              <Icone size={18} aria-hidden /> {label}
            </button>
          ))}
          {ferramentas.map(({ label, icone: Icone, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className={cn(itemBase, itemInativo)}
            >
              <Icone size={18} aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Card do Alvi (Flat Design 2.0 institucional) */}
      <button
        type="button"
        onClick={abrir("ia")}
        aria-label="Conversar com o Alvi, tutor pedagógico"
        className={cn(
          "group mt-auto mb-3 rounded-[12px] bg-[#EEF2FF] border border-[#5170FF]/25 p-3.5 text-left text-[#1E293B] cursor-pointer hover:border-[#5170FF]/60 hover:bg-[#EEF2FF]/80 transition-colors",
          foco,
        )}
      >
        <div className="flex items-center gap-2.5">
          <IconeAlvi size={32} className="border border-[#5170FF]/25" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#1E293B] leading-tight">
              Tutor Alvi
            </p>
            <p className="text-[11px] text-[#2A3FD6] font-medium truncate">
              Tirar dúvida acadêmica
            </p>
          </div>
        </div>
      </button>

      {/* Único acesso ao perfil (o atalho duplicado do cabeçalho saiu: QA-04) */}
      <div className="pt-3 border-t border-[#E2E8F0] flex items-center gap-1">
        <NavLink
          to={`/${papel}/perfil`}
          onClick={fechar}
          className={cn(
            "flex-1 flex items-center gap-2.5 p-2 rounded-[10px] hover:bg-[#EEF2FF]/60 min-w-0 transition-colors",
            foco,
          )}
        >
          <div className="w-9 h-9 rounded-full bg-[#5170FF] text-white text-sm font-bold flex items-center justify-center shrink-0">
            {inicial}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink truncate">{nome}</p>
            <p className="text-xs text-slate-500">{rotuloPapel[papel]}</p>
          </div>
        </NavLink>
        <button
          type="button"
          onClick={sair}
          title="Sair"
          aria-label="Sair"
          className={cn(
            "text-slate-500 hover:text-rose-500 hover:bg-rose-50",
            iconeBtn,
          )}
        >
          <LogOut size={17} />
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F7FF]">
      <aside className="hidden md:flex w-64 h-[calc(100vh-1.5rem)] sticky top-3 m-3 mr-0 bg-white border border-[#E2E8F0] rounded-[12px] flex-col px-3 pb-3 shrink-0 overflow-y-auto">
        {sidebar}
      </aside>

      {menuAberto && (
        <div
          className="md:hidden fixed inset-0 z-40"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div
            className="absolute inset-0 bg-slate-900/35 animate-fade-in"
            onClick={fechar}
          />
          <aside className="absolute left-3 top-3 bottom-3 w-72 max-w-[85vw] bg-white border border-[#E2E8F0] rounded-[12px] shadow-xl flex flex-col px-3 pb-3 overflow-y-auto animate-slide-in">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Fundo opaco no desktop: o conteúdo não aparece por baixo ao rolar (QA-02) */}
        <header className="sticky top-0 z-20 px-4 sm:px-6 lg:px-8 pt-3">
          <div className="h-14 flex items-center gap-3 px-4 rounded-[12px] bg-white border border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setMenuAberto(true)}
              className={cn(
                "md:hidden -ml-1 text-slate-600 hover:bg-slate-100",
                iconeBtn,
              )}
              aria-label="Abrir menu"
              aria-expanded={menuAberto}
            >
              <Menu size={20} />
            </button>
            <h2
              key={paginaAtual}
              className="flex-1 min-w-0 text-base md:text-xl font-extrabold text-[#1E293B] truncate"
            >
              {paginaAtual}
            </h2>
            <BuscaPaginas papel={papel} />
          </div>
        </header>

        <main
          key={pathname}
          className="flex-1 px-4 sm:px-6 lg:px-8 py-5 overflow-x-hidden"
        >
          <Outlet />
        </main>
      </div>

      {/* Botão flutuante de dúvidas */}
      <button
        type="button"
        onClick={abrir("duvidas")}
        aria-label="Central de Dúvidas"
        className={cn(
          "fixed bottom-5 right-5 z-30 w-12 h-12 rounded-full bg-[#5170FF] text-white border border-[#2A3FD6]/30 shadow-md flex items-center justify-center cursor-pointer hover:bg-[#3B59FF] transition-colors",
          foco,
        )}
      >
        <CircleHelp size={22} />
      </button>

      <Suspense fallback={null}>
        {carregados.has("ia") && (
          <AssistentePedagogicoModal
            isOpen={aberto === "ia"}
            onClose={fecharFerramenta}
          />
        )}
        {carregados.has("duvidas") && (
          <CentralDuvidasDrawer
            isOpen={aberto === "duvidas"}
            onClose={fecharFerramenta}
          />
        )}
        {carregados.has("calendario") && (
          <CalendarioModal
            isOpen={aberto === "calendario"}
            onClose={fecharFerramenta}
          />
        )}
      </Suspense>
    </div>
  );
};
