import React from "react";
import { AlertCircle, Inbox } from "lucide-react";
import { Skeleton } from "./Skeleton";
import { Button } from "./Button";

export const EstadoConsulta: React.FC<{
  carregando: boolean;
  erro: string | null;
  vazio: boolean;
  textoVazio: string;
  acaoVazio?: React.ReactNode;
  onTentar: () => void;
  children: React.ReactNode;
}> = ({
  carregando,
  erro,
  vazio,
  textoVazio,
  acaoVazio,
  onTentar,
  children,
}) => {
  if (carregando)
    return (
      <div className="space-y-2.5">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
    );
  if (erro)
    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-3 py-10 px-4 rounded-[12px] border border-rose-200 bg-rose-50/50 text-center"
      >
        <AlertCircle className="text-rose-600" size={20} />
        <p className="text-sm font-medium text-rose-700">{erro}</p>
        <Button size="sm" variant="outline" onClick={onTentar}>
          Tentar novamente
        </Button>
      </div>
    );
  if (vazio)
    return (
      <div className="flex flex-col items-center gap-3 py-10 px-4 rounded-[12px] border border-dashed border-[#E2E8F0] bg-white text-slate-600 text-center">
        <Inbox size={20} className="text-slate-400" />
        <p className="text-sm">{textoVazio}</p>
        {acaoVazio}
      </div>
    );
  return <>{children}</>;
};
