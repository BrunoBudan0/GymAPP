import { useNavigation } from '@react-navigation/native';
import { Alert } from 'react-native';

import { buscarSessaoAberta } from './sessoes';

/** Abre a execução do treino, avisando se outro treino está pausado. */
export function useIniciarTreino() {
  const navigation = useNavigation();

  return async (treinoId: string) => {
    const abrir = (id: string) => navigation.navigate('ExecucaoTreino', { treinoId: id });
    const aberta = await buscarSessaoAberta();
    if (!aberta?.treinoId || aberta.treinoId === treinoId) {
      abrir(treinoId);
      return;
    }
    const pausado = aberta.treinoId;
    Alert.alert(
      'Há um treino pausado',
      `Começar outro encerra o ${aberta.nomeTreino ?? 'treino pausado'}. O que já foi feito fica salvo.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Continuar o pausado', onPress: () => abrir(pausado) },
        { text: 'Começar novo', onPress: () => abrir(treinoId) },
      ],
    );
  };
}
