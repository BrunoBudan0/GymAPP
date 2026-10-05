import * as Notifications from 'expo-notifications';

import { garantirBancoPronto } from '../db/preparar';
import { lerConfiguracoes } from '../features/configuracoes/repo';
import { ACAO_COPO, reagendarLembretesAgua } from '../features/hidratacao/lembretes';
import { registrarAgua } from '../features/hidratacao/repo';
import { irPara } from '../navegacao/ref';
import { atualizarWidgets } from './widgets';

// Com o app em segundo plano (mas vivo), a tarefa de fundo e o ouvinte da tela podem
// receber a mesma resposta: a chave evita registrar o copo duas vezes.
const tratadas = new Set<string>();

/**
 * Toque em notificação ou em botão dela.
 * origem 'fundo': veio da tarefa em segundo plano (app fechado): não navega.
 */
export async function tratarRespostaNotificacao(
  resposta: Notifications.NotificationResponse,
  origem: 'app' | 'fundo',
) {
  const { notification, actionIdentifier } = resposta;
  const chave = `${notification.request.identifier}:${actionIdentifier}:${notification.date}`;
  if (tratadas.has(chave)) return;
  tratadas.add(chave);

  if (actionIdentifier === ACAO_COPO) {
    await garantirBancoPronto();
    const config = await lerConfiguracoes();
    await registrarAgua(config.copoMl);
    await Notifications.dismissNotificationAsync(notification.request.identifier).catch(() => {});
    await reagendarLembretesAgua();
    await atualizarWidgets(['Agua', 'Metricas']);
    return;
  }

  const tipo = (notification.request.content.data as { tipo?: string } | null)?.tipo;
  if (origem === 'app' && actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER && tipo === 'agua') {
    irPara.hidratacao();
  }
}
