import { migrate } from 'drizzle-orm/expo-sqlite/migrator';

import { db } from './client';
import migrations from './migrations/migrations';

let pronto: Promise<void> | null = null;

/**
 * Garante as tabelas antes de usar o banco fora da tela do app (widget, notificação em
 * segundo plano), quando o App.tsx e o useMigrations podem nem ter rodado.
 */
export function garantirBancoPronto() {
  pronto ??= migrate(db, migrations);
  return pronto;
}
