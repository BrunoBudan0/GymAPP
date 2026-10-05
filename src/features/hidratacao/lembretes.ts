import * as Notifications from 'expo-notifications';

import { deslocarDias, diaLocal } from '../../lib/datas';
import { CANAIS } from '../../lib/notificacoes';
import { formatarVolume } from '../../lib/texto';
import { lerConfiguracoes } from '../configuracoes/repo';
import { totaisAguaPorDia } from './repo';

export const CATEGORIA_AGUA = 'agua';
export const ACAO_COPO = 'copo';
const PREFIXO = 'agua-';
const DIAS_A_FRENTE = 3;

/**
 * Horários dos lembretes de hoje (só os que ainda não passaram) e dos próximos dias.
 * Ex.: início 8, fim 22, a cada 2 h -> 8h, 10h, …, 22h.
 */
export function calcularHorariosLembrete(
  p: { inicio: number; fim: number; intervaloH: number },
  agora: Date,
  dias = DIAS_A_FRENTE,
) {
  const horarios: Date[] = [];
  if (p.intervaloH <= 0 || p.fim < p.inicio) return horarios;
  for (let d = 0; d < dias; d++) {
    const base = deslocarDias(agora, d);
    for (let h = p.inicio; h <= p.fim; h += p.intervaloH) {
      const quando = new Date(base);
      quando.setHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0);
      if (quando.getTime() > agora.getTime()) horarios.push(quando);
    }
  }
  return horarios;
}

/**
 * Refaz os lembretes agendados. Roda ao abrir o app, ao registrar água e ao mudar a configuração:
 * se a meta de hoje já foi batida, os lembretes restantes de hoje somem.
 * Agenda só alguns dias à frente; se o app ficar dias sem abrir, os lembretes param.
 */
export async function reagendarLembretesAgua() {
  try {
    const agendadas = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      agendadas
        .filter((n) => n.identifier.startsWith(PREFIXO))
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
    );

    const config = await lerConfiguracoes();
    if (!config.lembreteAguaAtivo) return;

    await Notifications.setNotificationCategoryAsync(CATEGORIA_AGUA, [
      {
        identifier: ACAO_COPO,
        buttonTitle: `+ ${config.copoMl} ml`,
        options: { opensAppToForeground: false },
      },
    ]);

    const hoje = diaLocal();
    const bebidoHoje = (await totaisAguaPorDia([hoje]))[hoje] ?? 0;
    const metaBatida = bebidoHoje >= config.metaAguaMl;
    const horarios = calcularHorariosLembrete(
      { inicio: config.lembreteAguaInicio, fim: config.lembreteAguaFim, intervaloH: config.lembreteAguaIntervaloH },
      new Date(),
    ).filter((d) => !(metaBatida && diaLocal(d) === hoje));

    for (const quando of horarios) {
      const ehHoje = diaLocal(quando) === hoje;
      await Notifications.scheduleNotificationAsync({
        identifier: `${PREFIXO}${quando.getTime()}`,
        content: {
          title: 'Hora de beber água',
          body: ehHoje
            ? `Você está em ${formatarVolume(bebidoHoje)} de ${formatarVolume(config.metaAguaMl)} hoje.`
            : `Meta do dia: ${formatarVolume(config.metaAguaMl)}.`,
          categoryIdentifier: CATEGORIA_AGUA,
          data: { tipo: 'agua' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: quando,
          channelId: CANAIS.lembretes,
        },
      });
    }
  } catch (erro) {
    console.warn('[lembretes]', erro);
  }
}
