// src/components/RegistradorAcesso.tsx
import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/core/auth/useAuthStore";
import { flags } from "@/config/flags";

export function RegistradorAcesso() {
  const papel = useAuthStore((s) => s.usuario?.papel);

  useEffect(() => {
    if (!flags.radarV2 || papel !== "aluno") return;

    const chave = `acesso:${new Date().toDateString()}`;
    if (sessionStorage.getItem(chave)) return; // 1 chamada por dia/aba

    supabase.rpc("registrar_acesso").then(({ error }) => {
      if (!error) sessionStorage.setItem(chave, "1");
    });
  }, [papel]);

  return null;
}
