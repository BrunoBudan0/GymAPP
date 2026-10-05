import { createElement } from 'react';

import { garantirBancoPronto } from '../../db/preparar';
import { lerConfiguracoes } from '../../features/configuracoes/repo';
import { reagendarLembretesAgua } from '../../features/hidratacao/lembretes';
import { registrarAgua } from '../../features/hidratacao/repo';
import { temRecursosNativos } from '../../lib/plataforma';
import { lerDadosWidgetAgua, lerDadosWidgetTreino } from './dados';

// Os componentes de widget importam a biblioteca nativa: só carregam no APK Android
type BibliotecaWidget = typeof import('react-native-android-widget');
const biblioteca = (): BibliotecaWidget => require('react-native-android-widget');

export const NOMES_WIDGETS = ['Agua', 'Treino'] as const;
type NomeWidget = (typeof NOMES_WIDGETS)[number];

async function montarWidget(nome: string) {
  if (nome === 'Agua') {
    const { WidgetAgua } = require('./WidgetAgua') as typeof import('./WidgetAgua');
    return createElement(WidgetAgua, await lerDadosWidgetAgua());
  }
  const { WidgetTreino } = require('./WidgetTreino') as typeof import('./WidgetTreino');
  return createElement(WidgetTreino, await lerDadosWidgetTreino());
}

/** Chamado pelo Android (mesmo com o app fechado): desenhar, atualizar e cliques nos botões. */
export async function tratarEventoWidget({
  widgetInfo,
  widgetAction,
  clickAction,
  renderWidget,
}: import('react-native-android-widget').WidgetTaskHandlerProps) {
  if (widgetAction === 'WIDGET_DELETED') return;
  await garantirBancoPronto();

  if (widgetAction === 'WIDGET_CLICK' && (clickAction === 'AGUA_COPO' || clickAction === 'AGUA_GARRAFA')) {
    const config = await lerConfiguracoes();
    await registrarAgua(clickAction === 'AGUA_COPO' ? config.copoMl : config.garrafaMl);
    await reagendarLembretesAgua();
    // O outro widget (treino) não muda; o de água é redesenhado logo abaixo
  }
  renderWidget(await montarWidget(widgetInfo.widgetName));
}

/** Redesenha os widgets que estiverem na tela inicial (chamado quando os dados mudam). */
export async function atualizarWidgets(nomes: readonly NomeWidget[] = NOMES_WIDGETS) {
  if (!temRecursosNativos) return;
  const { requestWidgetUpdate } = biblioteca();
  for (const nome of nomes) {
    await requestWidgetUpdate({ widgetName: nome, renderWidget: () => montarWidget(nome) }).catch((erro: unknown) =>
      console.warn('[widget]', nome, erro),
    );
  }
}

/** Pede ao Android para colocar o widget na tela inicial (o sistema mostra a confirmação). */
export async function fixarWidget(nome: NomeWidget) {
  if (!temRecursosNativos) return false;
  return biblioteca().requestPinWidget({ widgetName: nome });
}

export function registrarTratadorDeWidgets() {
  if (!temRecursosNativos) return;
  biblioteca().registerWidgetTaskHandler(tratarEventoWidget);
}
