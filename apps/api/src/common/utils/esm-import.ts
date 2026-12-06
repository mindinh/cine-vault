// Preserves native ESM dynamic import() when NestJS compiles to CommonJS.
export const dynamicImport = new Function('specifier', 'return import(specifier)') as <T>(
  specifier: string,
) => Promise<T>;
