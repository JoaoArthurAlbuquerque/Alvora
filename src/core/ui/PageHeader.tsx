import React from "react";

export const PageHeader: React.FC<{
  titulo: string;
  descricao?: React.ReactNode;
  acao?: React.ReactNode;
}> = ({ titulo, descricao, acao }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-1 border-b border-[#E2E8F0]/80">
    <div>
      <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E293B]">
        {titulo}
      </h1>
      {descricao && (
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{descricao}</p>
      )}
    </div>
    {acao && <div className="shrink-0">{acao}</div>}
  </div>
);
