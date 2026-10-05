import { getTableName } from 'drizzle-orm';
import * as Notifications from 'expo-notifications';
import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import {
  configuracoes,
  hidratacaoRegistros,
  seriesRealizadas,
  sessoes,
  treinoExercicios,
  treinos,
} from '../db/schema';
import { reagendarLembretesAgua } from '../features/hidratacao/lembretes';
import { atualizarAtalhos, ouvirAtalhos } from './atalhos';
import { tratarRespostaNotificacao } from './respostasNotificacao';
import { atualizarWidgets, type NomeWidget } from './widgets';

const TABELAS_AGUA = new Set<string>([getTableName(hidratacaoRegistros), getTableName(configuracoes)]);
const TABELAS_TREINO = new Set<string>(
  [treinos, treinoExercicios, sessoes, seriesRealizadas, configuracoes].map((t) => getTableName(t)),
);

/**
 * Mantém widgets, atalhos do ícone e lembretes de água em dia com o banco,
 * e trata atalhos e toques em notificações. Usado uma vez, no App, com o banco pronto.
 */
export function useIntegracoes(ativo: boolean) {
  useEffect(() => {
    if (!ativo) return;

    let pendenteAgua = false;
    let pendenteTreino = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    // Várias escritas seguidas (ex.: restaurar backup) viram uma única atualização
    const agendar = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(async () => {
        const agua = pendenteAgua;
        const treino = pendenteTreino;
        pendenteAgua = pendenteTreino = false;
        if (agua) await reagendarLembretesAgua();
        const widgets: NomeWidget[] = ['Metricas']; // mostra água e treino
        if (agua) widgets.push('Agua');
        if (treino) widgets.push('Treino');
        await atualizarWidgets(widgets);
        if (treino || agua) await atualizarAtalhos();
      }, 800);
    };

    const tudo = () => {
      pendenteAgua = pendenteTreino = true;
      agendar();
    };
    tudo(); // ao abrir o app

    const banco = addDatabaseChangeListener(({ tableName }) => {
      if (TABELAS_AGUA.has(tableName)) pendenteAgua = true;
      if (TABELAS_TREINO.has(tableName)) pendenteTreino = true;
      if (pendenteAgua || pendenteTreino) agendar();
    });
    // Voltar ao app (talvez em outro dia) atualiza tudo
    const estado = AppState.addEventListener('change', (s) => {
      if (s === 'active') tudo();
    });

    const pararAtalhos = ouvirAtalhos();
    const respostas = Notifications.addNotificationResponseReceivedListener((r) => {
      tratarRespostaNotificacao(r, 'app').catch((erro) => console.warn('[notificação]', erro));
    });
    // Toque numa notificação que abriu o app do zero. Só o toque comum (navegar):
    // um "+ copo" antigo já foi tratado pela tarefa de fundo e não pode contar de novo.
    Notifications.getLastNotificationResponseAsync()
      .then(async (r) => {
        if (r?.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) {
          await tratarRespostaNotificacao(r, 'app');
        }
        await Notifications.clearLastNotificationResponseAsync();
      })
      .catch(() => {});

    return () => {
      if (timer) clearTimeout(timer);
      banco.remove();
      estado.remove();
      pararAtalhos();
      respostas.remove();
    };
  }, [ativo]);
}
