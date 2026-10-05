import { FlexWidget, TextWidget } from 'react-native-android-widget';

import type { DadosWidgetTreino } from './dados';
import { CAIXA, COR, FONTES_WIDGET } from './estilo';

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
        padding: 4,
        flexDirection: 'column',
        justifyContent: 'center',
        flexGap: 6,
      }}
    >
      <FlexWidget
        style={{
          width: 'match_parent',
          backgroundColor: CAIXA,
          borderRadius: 22,
          borderWidth: estado === 'andamento' ? 2 : 0,
          borderColor: COR.treino,
          padding: 14,
          flexDirection: 'row',
          alignItems: 'center',
          flexGap: 12,
        }}
      >
        <FlexWidget style={{ flex: 1, flexDirection: 'column', flexGap: 2 }}>
          <TextWidget text={rotulo} style={{ fontSize: 11, letterSpacing: 0.12, fontFamily: FONTES_WIDGET.forte, color: COR.treino }} />
          <TextWidget
            text={nome}
            maxLines={1}
            truncate="END"
            style={{ fontSize: 28, fontFamily: FONTES_WIDGET.numero, color: COR.texto }}
          />
          <TextWidget text={detalhe} maxLines={1} truncate="END" style={{ fontSize: 13, fontFamily: FONTES_WIDGET.texto, color: COR.secundario }} />
        </FlexWidget>
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: linkBotao }}
          accessibilityLabel={`${textoBotao} ${nome}`}
          style={{
            height: 44,
            paddingHorizontal: 16,
            borderRadius: 14,
            backgroundColor: COR.treino,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <TextWidget text={textoBotao} style={{ fontSize: 15, fontFamily: FONTES_WIDGET.forte, color: COR.preto }} />
        </FlexWidget>
      </FlexWidget>

      <FlexWidget
        style={{ width: 'match_parent', backgroundColor: CAIXA, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8 }}
      >
        <TextWidget text={semana} maxLines={1} style={{ fontSize: 13, fontFamily: FONTES_WIDGET.forte, color: COR.laranja }} />
      </FlexWidget>
    </FlexWidget>
  );
}
