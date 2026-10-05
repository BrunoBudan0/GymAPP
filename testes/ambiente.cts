/*
 * Ambiente de teste: roda os repositórios do app contra um SQLite real (node:sqlite, Node 22+),
 * substituindo só os módulos nativos do Expo/React Native.
 * Importe este arquivo ANTES de qualquer módulo do app.
 */
const Module = require('module');
const fs = require('fs');
const path = require('path');
const nodeCrypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const PROJETO = path.resolve(__dirname, '..');

/** Estado compartilhado dos módulos simulados, para os testes inspecionarem. */
const simulado = {
  arquivoBackup: '',
  notificacoes: [] as unknown[],
};

const mocks: Record<string, unknown> = {
  'expo-sqlite': {
    openDatabaseSync() {
      const banco = new DatabaseSync(':memory:');
      return {
        execSync: (sql: string) => banco.exec(sql),
        prepareSync: (sql: string) => {
          const st = banco.prepare(sql);
          const ehConsulta = st.columns().length > 0;
          return {
            executeSync(params: unknown[] = []) {
              if (ehConsulta) {
                const linhas = st.all(...params);
                return { changes: 0, lastInsertRowId: 0, getAllSync: () => linhas, getFirstSync: () => linhas[0] ?? null };
              }
              const r = st.run(...params);
              return { changes: r.changes, lastInsertRowId: Number(r.lastInsertRowid), getAllSync: () => [], getFirstSync: () => null };
            },
            executeForRawResultSync(params: unknown[] = []) {
              st.setReturnArrays(true);
              const linhas = st.all(...params);
              st.setReturnArrays(false);
              return { getAllSync: () => linhas };
            },
            finalizeSync() {},
          };
        },
      };
    },
    addDatabaseChangeListener: () => ({ remove() {} }),
  },
  'expo-crypto': { randomUUID: () => nodeCrypto.randomUUID() },
  'react-native': {
    AppState: { addEventListener: () => ({ remove() {} }) },
    Platform: { OS: 'android' },
  },
  'expo-sharing': { shareAsync: async () => {} },
  'expo-file-system': {
    Paths: { cache: 'cache' },
    File: class {
      uri: string;
      exists = false;
      constructor(_dir: string, nome: string) {
        this.uri = nome;
      }
      delete() {}
      create() {}
      write(texto: string) {
        simulado.arquivoBackup = texto;
      }
      static async pickFileAsync() {
        return { canceled: false, result: { text: async () => simulado.arquivoBackup } };
      }
    },
  },
};

const carregarOriginal = Module._load;
Module._load = function (pedido: string, ...resto: unknown[]) {
  if (pedido in mocks) return mocks[pedido];
  return carregarOriginal.call(this, pedido, ...resto);
};
require.extensions['.sql'] = (m: { exports: unknown }, arquivo: string) => {
  m.exports = fs.readFileSync(arquivo, 'utf8');
};

/** Carrega um módulo do app pelo caminho relativo à raiz do projeto. */
const app = (relativo: string) => require(path.join(PROJETO, relativo));

/** Cria as tabelas no banco em memória, como o app faz ao abrir. */
async function prepararBanco() {
  const { db } = app('src/db/client.ts');
  const { migrate } = app('node_modules/drizzle-orm/expo-sqlite/migrator.js');
  await migrate(db, app('src/db/migrations/migrations.js').default);
  return db;
}

module.exports = { app, prepararBanco, simulado, mocks, novoId: () => nodeCrypto.randomUUID() };
