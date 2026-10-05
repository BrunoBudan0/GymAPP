import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from './schema';

// enableChangeListener: as telas se atualizam sozinhas quando uma tabela muda (ver useConsulta)
const conexao = openDatabaseSync('gymapp.db', { enableChangeListener: true });
conexao.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

export const db = drizzle(conexao, { schema });
