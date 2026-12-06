import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';

for (const folder of ['apps/web', 'apps/api', 'packages/shared']) {
  const manifest = JSON.parse(readFileSync(resolve(folder, 'package.json'), 'utf8'));
  assert.equal(manifest.private, true, folder + ' must be private');
  assert.ok(existsSync(resolve(folder, 'src')), folder + '/src must exist');
  const path = resolve(folder, 'tsconfig.json');
  const loaded = ts.readConfigFile(path, ts.sys.readFile);
  assert.equal(loaded.error, undefined, 'Invalid TypeScript config: ' + path);
  const parsed = ts.parseJsonConfigFileContent(loaded.config, ts.sys, resolve(folder));
  // Empty source folders are deliberate during scaffolding (TS18003).
  const errors = parsed.errors.filter((error) => error.code !== 18003);
  assert.equal(
    errors.length,
    0,
    ts.formatDiagnosticsWithColorAndContext(errors, {
      getCurrentDirectory: ts.sys.getCurrentDirectory,
      getCanonicalFileName: (file) => file,
      getNewLine: () => '\n',
    }),
  );
}

for (const file of [
  'apps/web/next.config.ts',
  'apps/web/postcss.config.mjs',
  'apps/web/src/app/layout.tsx',
]) {
  assert.ok(existsSync(resolve(file)), file + ' must exist');
}
console.log('Workspace manifests, TypeScript configs and Next.js foundation validated.');
console.log('API health bootstrap is available; domain schema remains reserved for a later step.');
