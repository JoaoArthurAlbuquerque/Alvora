/// <reference types="vite/client" />

declare module "@fontsource/inter/*.css";
declare module "*.css";

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_TURMA_DISCIPLINA_ID?: string;
  readonly VITE_FF_RADAR_V2?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
