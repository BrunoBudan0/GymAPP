import * as Notifications from 'expo-notifications';

import { temRecursosNativos } from '../lib/plataforma';
import { tratarRespostaNotificacao } from './respostasNotificacao';
import { registrarTratadorDeWidgets } from './widgets';

const TAREFA_NOTIFICACAO = 'gymapp-resposta-notificacao';

/**
 * Registra o que roda com o app fechado: cliques nos widgets e o botão "+ copo" da notificação.
 * Precisa ser chamado no escopo do módulo de entrada (index.js), antes do app montar.
 */
export function registrarTarefasDeFundo() {
  if (!temRecursosNativos) return;

  registrarTratadorDeWidgets();

  const TaskManager = require('expo-task-manager') as typeof import('expo-task-manager');
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(TAREFA_NOTIFICACAO, async ({ data }) => {
    // No Android, o toque num botão de ação com o app fechado chega aqui
    if (data && 'actionIdentifier' in data) {
      await tratarRespostaNotificacao(data, 'fundo').catch((erro) => console.warn('[tarefa]', erro));
    }
  });
  Notifications.registerTaskAsync(TAREFA_NOTIFICACAO).catch((erro) => console.warn('[tarefa]', erro));
}
