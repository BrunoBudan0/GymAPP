import type { NavigatorScreenParams } from '@react-navigation/native';

export type TreinoParams = {
  ListaTreinos: undefined;
  FichaTreino: { treinoId: string };
};

export type AbasParams = {
  Treino: NavigatorScreenParams<TreinoParams> | undefined;
  Hidratacao: undefined;
  Home: undefined;
  // novaRefeicao: carimbo de tempo que pede para abrir o formulário de nova refeição
  Alimentacao: { novaRefeicao?: number } | undefined;
  Perfil: undefined;
};

export type RaizParams = {
  Abas: NavigatorScreenParams<AbasParams> | undefined;
  ExecucaoTreino: { treinoId: string };
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RaizParams {}
  }
}
