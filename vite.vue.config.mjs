/* eslint-disable import/no-extraneous-dependencies */
import { defineConfig } from 'vite';
import path from 'path';
import fs from 'fs';
import { execFileSync } from 'child_process';
import vue from '@vitejs/plugin-vue';
import dts from 'vite-plugin-dts';

const { version: packageVersion } = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, 'package.json'), 'utf-8')
);

// The release pipeline sets the package.json version from the tag. Other builds keep the 0.0.1
// placeholder and take the latest git tag, so local apps match the lx-testkit release they pin.
function resolveVersion() {
  if (packageVersion !== '0.0.1') return packageVersion;

  try {
    return execFileSync('git', ['describe', '--tags', '--abbrev=0'], {
      cwd: import.meta.dirname,
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .trim()
      .replace(/^v/, '');
  } catch {
    return packageVersion;
  }
}

const version = resolveVersion();

// https://vitejs.dev/config/
/** @type {import('vite').UserConfig} */
const vueConfig = defineConfig({
  base: './',
  define: {
    __LX_UI_VERSION__: JSON.stringify(version),
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  build: {
    lib: {
      entry: path.resolve(import.meta.dirname, 'src/lib.js'),
      name: 'VueCarbonComponents',
      fileName: (format) => `dativa-lv-lx-ui.${format}.js`,
      formats: ['esm', 'umd'],
    },
    rollupOptions: {
      external: ['vue'],
      output: {
        minifyInternalExports: false,
        assetFileNames: '[name][extname]',
        globals: {
          vue: 'Vue',
        },
      },
    },
  },
  plugins: [
    vue(),
    dts({
      outDir: 'dist/types',
      include: ['src/**/*'],
      exclude: ['tests/**', '**/*.test.*', '**/*.spec.*'],
      afterBuild: () => {
        ['d.ts', 'd.cts'].forEach((ext) => {
          fs.writeFileSync(
            path.resolve(import.meta.dirname, `dist/dativa-lv-lx-ui.${ext}`),
            "export * from './types/lib';\n"
          );
        });
      },
    }),
  ],
  test: {
    globals: true,
    environment: 'happy-dom',
    setupFiles: ['./tests/setup.js'],
    testTimeout: 30_000,
  },
});

export default vueConfig;
