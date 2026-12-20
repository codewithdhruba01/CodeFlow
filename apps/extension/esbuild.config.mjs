import esbuild from 'esbuild';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

const require = createRequire(import.meta.url);
const isWatch = process.argv.includes('--watch');

async function copySqlWasm() {
  const wasmSource = require.resolve('sql.js/dist/sql-wasm.wasm', {
    paths: [path.resolve('../../packages/database'), process.cwd()],
  });
  const wasmDest = path.resolve('dist/sql-wasm.wasm');
  await fs.mkdir(path.dirname(wasmDest), { recursive: true });
  await fs.copyFile(wasmSource, wasmDest);
}

async function buildTailwindCss() {
  const inputPath = path.resolve('webview/index.css');
  const outputPath = path.resolve('dist/webview/index.css');
  const css = await fs.readFile(inputPath, 'utf8');
  const result = await postcss([tailwindcss('./tailwind.config.cjs'), autoprefixer]).process(css, {
    from: inputPath,
    to: outputPath,
  });
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, result.css, 'utf8');
}

const cssRebuildPlugin = {
  name: 'tailwind-css-build',
  setup(build) {
    build.onEnd(async (result) => {
      if (result.errors.length === 0) {
        await buildTailwindCss();
      }
    });
  },
};

async function main() {
  const extensionCtx = await esbuild.context({
    entryPoints: ['src/extension.ts'],
    bundle: true,
    outfile: 'dist/extension.js',
    external: ['vscode'],
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    sourcemap: true,
    minify: !isWatch,
  });

  const webviewCtx = await esbuild.context({
    entryPoints: ['webview/main.tsx'],
    bundle: true,
    outfile: 'dist/webview/index.js',
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    sourcemap: true,
    minify: !isWatch,
    plugins: [cssRebuildPlugin],
  });

  await copySqlWasm();

  if (isWatch) {
    await Promise.all([extensionCtx.watch(), webviewCtx.watch()]);
    console.log('[CodeFlow] Watching extension and webview...');
  } else {
    await Promise.all([extensionCtx.rebuild(), webviewCtx.rebuild()]);
    await Promise.all([extensionCtx.dispose(), webviewCtx.dispose()]);
    console.log('[CodeFlow] Build complete.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
