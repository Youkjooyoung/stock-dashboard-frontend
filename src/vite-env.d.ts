interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_PORTONE_IMP_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
