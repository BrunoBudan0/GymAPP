import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Notificações nunca podem quebrar o treino: toda falha vira só um aviso no console.
const seguro = async <T,>(acao: () => Promise<T>) => {
  try {
    return await acao();
  } catch (erro) {
    console.warn('[notificações]', erro);
    return undefined;
  }
};

export const CANAIS = {
  descanso: 'descanso',
  lembretes: 'lembretes',
};
const ID_FIM_DESCANSO = 'fim-do-descanso';

/** Chamado uma vez ao abrir o app. */
export async function configurarNotificacoes() {
  // Com o app aberto, a própria tela avisa (vibração); a notificação só vai para a central
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS !== 'android') return;
  await seguro(() =>
    Notifications.setNotificationChannelAsync(CANAIS.descanso, {
      name: 'Fim do descanso',
      description: 'Avisa quando o descanso entre séries termina',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 400, 200, 400],
      enableVibrate: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    }),
  );
  await seguro(() =>
    Notifications.setNotificationChannelAsync(CANAIS.lembretes, {
      name: 'Lembretes de água',
      description: 'Lembretes ao longo do dia, com botão para registrar um copo',
      importance: Notifications.AndroidImportance.DEFAULT,
    }),
  );
}

/** Pede permissão (Android 13+). Retorna se pode notificar. */
export async function garantirPermissao() {
  const resultado = await seguro(async () => {
    const atual = await Notifications.getPermissionsAsync();
    if (atual.granted) return true;
    if (!atual.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync()).granted;
  });
  return resultado ?? false;
}

export async function agendarFimDoDescanso(segundos: number, proximo: string) {
  await cancelarFimDoDescanso();
  await seguro(() =>
    Notifications.scheduleNotificationAsync({
      identifier: ID_FIM_DESCANSO,
      content: { title: 'Descanso terminou', body: `A seguir: ${proximo}` },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, Math.round(segundos)),
        channelId: CANAIS.descanso,
      },
    }),
  );
}

export async function cancelarFimDoDescanso() {
  await seguro(() => Notifications.cancelScheduledNotificationAsync(ID_FIM_DESCANSO));
  await seguro(() => Notifications.dismissNotificationAsync(ID_FIM_DESCANSO));
}
