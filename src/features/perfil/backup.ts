import type { SQLiteTable } from 'drizzle-orm/sqlite-core';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { db } from '../../db/client';
import {
  configuracoes,
  exercicios,
  hidratacaoRegistros,
  refeicoes,
  seriesRealizadas,
  sessoes,
  treinoExercicios,
  treinos,
} from '../../db/schema';
import { diaLocal } from '../../lib/datas';

// Ordem de inserção respeita as chaves estrangeiras; a exclusão usa a ordem inversa
const TABELAS: [string, SQLiteTable][] = [
  ['configuracoes', configuracoes],
  ['exercicios', exercicios],
  ['treinos', treinos],
  ['treinoExercicios', treinoExercicios],
  ['sessoes', sessoes],
  ['seriesRealizadas', seriesRealizadas],
  ['hidratacaoRegistros', hidratacaoRegistros],
  ['refeicoes', refeicoes],
];

const VERSAO = 1;

type Backup = {
  app: 'gymapp';
  versao: number;
  exportadoEm: string;
  tabelas: Record<string, Record<string, unknown>[]>;
};

/** Gera o JSON com tudo (inclusive itens excluídos) e abre o menu de compartilhar. */
export async function exportarBackup() {
  const tabelas: Backup['tabelas'] = {};
  for (const [nome, tabela] of TABELAS) {
    tabelas[nome] = (await db.select().from(tabela)) as Record<string, unknown>[];
  }
  const backup: Backup = { app: 'gymapp', versao: VERSAO, exportadoEm: new Date().toISOString(), tabelas };

  const arquivo = new File(Paths.cache, `gymapp-backup-${diaLocal()}.json`);
  if (arquivo.exists) arquivo.delete();
  arquivo.create();
  arquivo.write(JSON.stringify(backup));

  await Sharing.shareAsync(arquivo.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Salvar backup do GymApp',
  });
}

/** Abre o seletor de arquivos e valida o backup. Retorna null se o usuário cancelar. */
export async function escolherBackup(): Promise<Backup | null> {
  const escolha = await File.pickFileAsync({ mimeTypes: '*/*' });
  if (escolha.canceled) return null;

  let dados: Backup;
  try {
    dados = JSON.parse(await escolha.result.text());
  } catch {
    throw new Error('O arquivo escolhido não é um JSON válido.');
  }
  if (dados?.app !== 'gymapp' || typeof dados.tabelas !== 'object') {
    throw new Error('O arquivo escolhido não é um backup do GymApp.');
  }
  if (dados.versao > VERSAO) {
    throw new Error('Este backup foi feito por uma versão mais nova do app.');
  }
  return dados;
}

/** Substitui TODOS os dados pelo backup. Se algo falhar, nada é alterado. */
export function restaurarBackup(backup: Backup) {
  db.transaction((tx) => {
    for (const [, tabela] of [...TABELAS].reverse()) {
      tx.delete(tabela).run();
    }
    for (const [nome, tabela] of TABELAS) {
      const linhas = backup.tabelas[nome] ?? [];
      for (let i = 0; i < linhas.length; i += 100) {
        // Linhas vêm do próprio exportarBackup, com as mesmas colunas da tabela
        tx.insert(tabela).values(linhas.slice(i, i + 100) as never).run();
      }
    }
  });
}
