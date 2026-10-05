import { createNavigationContainerRef, type LinkingOptions } from '@react-navigation/native';

import type { RaizParams } from './tipos';

/** Navegação fora dos componentes (atalhos do ícone, toque em notificação). */
export const navegacaoRef = createNavigationContainerRef<RaizParams>();

let pendentes: (() => void)[] = [];

/** Executa a navegação assim que o NavigationContainer estiver montado. */
export function quandoPronto(acao: () => void) {
  if (navegacaoRef.isReady()) acao();
  else pendentes.push(acao);
}

export function aoFicarPronto() {
  const lista = pendentes;
  pendentes = [];
  lista.forEach((acao) => acao());
}

export const irPara = {
  hidratacao: () => quandoPronto(() => navegacaoRef.navigate('Abas', { screen: 'Hidratacao' })),
  historico: () =>
    quandoPronto(() =>
      navegacaoRef.navigate('Abas', { screen: 'Treino', params: { screen: 'Historico', initial: false } }),
    ),
  execucao: (treinoId: string) => quandoPronto(() => navegacaoRef.navigate('ExecucaoTreino', { treinoId })),
};

/** Links gymapp://… usados pelos widgets. */
export const linking: LinkingOptions<RaizParams> = {
  prefixes: ['gymapp://'],
  config: {
    initialRouteName: 'Abas',
    screens: {
      Abas: {
        screens: {
          Home: 'home',
          Hidratacao: 'hidratacao',
          Alimentacao: 'alimentacao',
          Perfil: 'perfil',
          Treino: { screens: { ListaTreinos: 'treinos' } },
        },
      },
      ExecucaoTreino: 'executar/:treinoId',
    },
  },
};
