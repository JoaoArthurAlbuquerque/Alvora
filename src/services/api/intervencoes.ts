// src/services/api/intervencoes.ts
import { supabase } from "@/lib/supabase";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type TipoIntervencao = "mensagem" | "acompanhado" | "reuniao";

export interface Intervencao {
  id: string;
  aluno_id: string;
  autor_id: string;
  tipo: TipoIntervencao;
  observacao: string | null;
  created_at: string;
}

export const useIntervencoes = (alunoId: string) =>
  useQuery({
    queryKey: ["intervencoes", alunoId],
    enabled: !!alunoId,
    queryFn: async (): Promise<Intervencao[]> => {
      const { data, error } = await supabase
        .from("risco_intervencoes")
        .select("*")
        .eq("aluno_id", alunoId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Intervencao[];
    },
  });

export const useRegistrarIntervencao = (alunoId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { tipo: TipoIntervencao; observacao?: string }) => {
      const { error } = await supabase
        .from("risco_intervencoes")
        .insert({ aluno_id: alunoId, tipo: v.tipo, observacao: v.observacao ?? null });
      if (error) throw error;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["intervencoes", alunoId] }),
  });
};
