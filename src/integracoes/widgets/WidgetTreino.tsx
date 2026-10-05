import { FlexWidget, TextWidget } from 'react-native-android-widget';

import type { DadosWidgetTreino } from './dados';
import { FONTES_WIDGET } from './estilo';

export function WidgetTreino({ estado, treinoId, nome, detalhe, semana }: DadosWidgetTreino) {
  const rotulo = estado === 'andamento' ? 'EM ANDAMENTO' : estado === 'proximo' ? 'PRÓXIMO TREINO' : 'TREINOS';
  const linkBotao = treinoId ? `gymapp://executar/${treinoId}` : 'gymapp://treinos';
  const textoBotao = estado === 'andamento' ? 'Continuar' : estado === 'proximo' ? 'Iniciar' : 'Abrir';

  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: 'gymapp://treinos' }}
      accessibilityLabel="Abrir treinos"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#000000',
        borderRadius: 24,
        borderWidth: estado === 'andamento' ? 2 : 0,
        borderColor: '#C6F432',
        padding: 16,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', flexGap: 12 }}>
        <FlexWidget style={{ flex: 1, flexDirection: 'column', flexGap: 2 }}>
          <TextWidget text={rotulo} style={{ fontSize: 11, letterSpacing: 0.12, fontFamily: FONTES_WIDGET.forte, color: '#C6F432' }} />
          <TextWidget
            text={nome}
            maxLines={1}
            truncate="END"
            style={{ fontSize: 28, fontFamily: FONTES_WIDGET.numero, color: '#F5F5F2' }}
          />
          <TextWidget text={detalhe} maxLines={1} truncate="END" style={{ fontSize: 13, fontFamily: FONTES_WIDGET.texto, color: '#A1A1A6' }} />
        </FlexWidget>
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: linkBotao }}
          accessibilityLabel={`${textoBotao} ${nome}`}
          style={{
            height: 44,
            paddingHorizontal: 16,
            borderRadius: 14,
            backgroundColor: '#C6F432',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <TextWidget text={textoBotao} style={{ fontSize: 15, fontFamily: FONTES_WIDGET.forte, color: '#000000' }} />
        </FlexWidget>
      </FlexWidget>
      <TextWidget text={semana} maxLines={1} style={{ fontSize: 13, fontFamily: FONTES_WIDGET.forte, color: '#FF9F43' }} />
    </FlexWidget>
  );
}
