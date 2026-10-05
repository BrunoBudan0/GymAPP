import { createElement } from 'react';

import { garantirBancoPronto } from '../../db/preparar';
import { lerConfiguracoes } from '../../features/configuracoes/repo';
import { reagendarLembretesAgua } from '../../features/hidratacao/lembretes';
import { registrarAgua } from '../../features/hidratacao/repo';
import { temRecursosNativos } from '../../lib/plataforma';
import { lerDadosWidgetAgua, lerDadosWidgetMetricas, lerDadosWidgetTreino } from './dados';

// Os componentes de widget importam a biblioteca nativa: só carregam no APK Android
type BibliotecaWidget = typeof import('react-native-android-widget');
const biblioteca = (): BibliotecaWidget => require('react-native-android-widget');

export const NOMES_WIDGETS = ['Agua', 'Treino', 'Metricas'] as const;
export type NomeWidget = (typeof NOMES_WIDGETS)[number];

/** Tamanho real do widget na tela (dp), para adaptar o layout. */
type Tamanho = { width: number; height: number };

async function montarWidget(nome: string, { width, height }: Tamanho) {
  if (nome === 'Agua') {
    const { WidgetAgua } = require('./WidgetAgua') as typeof import('./WidgetAgua');
    return createElement(WidgetAgua, { ...(await lerDadosWidgetAgua()), largura: width, altura: height });
  }
  if (nome === 'Metricas') {
    const { WidgetMetricas } = require('./WidgetMetricas') as typeof import('./WidgetMetricas');
    return createElement(WidgetMetricas, { ...(await lerDadosWidgetMetricas()), largura: width });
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
    await atualizarWidgets(['Metricas']); // o de água é redesenhado logo abaixo
  }
  renderWidget(await montarWidget(widgetInfo.widgetName, widgetInfo));
}

/** Redesenha os widgets que estiverem na tela inicial (chamado quando os dados mudam). */
export async function atualizarWidgets(nomes: readonly NomeWidget[] = NOMES_WIDGETS) {
  if (!temRecursosNativos) return;
  const { requestWidgetUpdate } = biblioteca();
  for (const nome of nomes) {
    await requestWidgetUpdate({ widgetName: nome, renderWidget: (info) => montarWidget(nome, info) }).catch(
      (erro: unknown) => console.warn('[widget]', nome, erro),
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
