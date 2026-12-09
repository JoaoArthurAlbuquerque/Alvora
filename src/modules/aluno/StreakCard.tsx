import { useEffect, useState } from "react";
import { Flame, Trophy } from "lucide-react";
import { supabase } from "@/lib/supabase";

export function StreakCard() {
  const [atual, setAtual] = useState<number | null>(null);
  const [recorde, setRecorde] = useState(0);

  useEffect(() => {
    supabase.rpc("sequencia_acessos").then(({ data }) => {
      const r = data?.[0];
      setAtual(r?.atual ?? 0);
      setRecorde(r?.recorde ?? 0);
    });
  }, []);

  if (atual === null) return null;

  const msg =
    atual === 0
      ? "Comece sua sequência hoje!"
      : atual >= recorde && atual > 1
        ? "Novo recorde! 🚀"
        : "Volte amanhã pra manter";

  return (
    <div className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-red-500 text-white shadow-md">
        <Flame className="h-6 w-6" />
      </div>
      <div className="flex-1">
        <p className="text-sm text-gray-500">Sequência</p>
        <p className="text-2xl font-bold text-gray-900">
          {atual} {atual === 1 ? "dia" : "dias"}
        </p>
        <p className="text-xs text-gray-500">{msg}</p>
      </div>
      {recorde > 0 && (
        <div className="flex items-center gap-1 text-xs text-gray-400">
          <Trophy className="h-3.5 w-3.5" />
          {recorde}
        </div>
      )}
    </div>
  );
}
