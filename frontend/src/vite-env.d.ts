/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Set from package.json in vite.config.ts
  readonly VITE_APP_VERSION: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** Parts of km.ts, cut by khmerParts.ts while building. */
declare module 'virtual:km-start' { export const texts: Record<string, string>; }
declare module 'virtual:km-pages' { export const texts: Record<string, string>; }
declare module 'virtual:km-often' { export const texts: Record<string, string>; }
declare module 'virtual:km-rest' { export const texts: Record<string, string>; }
