import { FlexWidget, OverlapWidget, SvgWidget, TextWidget } from 'react-native-android-widget';

import { formatarNumero, formatarVolume } from '../../lib/texto';
import type { DadosWidgetAgua } from './dados';
import { CAIXA_AGUA, COR, FONTES_WIDGET, anelSvg } from './estilo';

const ALTURA_BOTAO = 34;
const MARGEM = 6;

type Props = DadosWidgetAgua & { largura: number; altura: number };

/** 2x2: anel em cima, botões embaixo. Se faltar largura, fica só o da garrafa. */
export function WidgetAgua({ totalMl, metaMl, copoMl, garrafaMl, largura, altura }: Props) {
  const anel = Math.round(
    Math.min(Math.max(Math.min(largura - MARGEM * 2, altura - MARGEM * 3 - ALTURA_BOTAO), 56), 140),
  );
  const doisBotoes = largura >= 136;
  const espessura = Math.max(7, Math.round(anel * 0.09));

  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: 'gymapp://hidratacao' }}
      accessibilityLabel="Abrir hidratação"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        padding: MARGEM,
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        flexGap: MARGEM,
      }}
    >
      <OverlapWidget style={{ width: anel, height: anel }}>
        <SvgWidget
          svg={anelSvg(totalMl / metaMl, COR.agua, '#26303B', anel, espessura, true)}
          style={{ width: anel, height: anel }}
        />
        <FlexWidget
          style={{ width: anel, height: anel, flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
        >
          <TextWidget
            text={`${formatarNumero(totalMl / 1000, 2)} L`}
            style={{ fontSize: Math.round(anel * 0.22), fontFamily: FONTES_WIDGET.numero, color: COR.texto }}
          />
          {anel >= 76 ? (
            <TextWidget
              text={`de ${formatarVolume(metaMl)}`}
              style={{ fontSize: Math.max(10, Math.round(anel * 0.1)), fontFamily: FONTES_WIDGET.texto, color: COR.secundario }}
            />
          ) : null}
        </FlexWidget>
      </OverlapWidget>

      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', flexGap: MARGEM }}>
        {doisBotoes ? <BotaoAgua acao="AGUA_COPO" ml={copoMl} rotulo="Registrar copo" /> : null}
        <BotaoAgua acao="AGUA_GARRAFA" ml={garrafaMl} rotulo="Registrar garrafa" />
      </FlexWidget>
    </FlexWidget>
  );
}

function BotaoAgua({ acao, ml, rotulo }: { acao: string; ml: number; rotulo: string }) {
  return (
    <FlexWidget
      clickAction={acao}
      accessibilityLabel={rotulo}
      style={{
        flex: 1,
        height: ALTURA_BOTAO,
        borderRadius: 12,
        backgroundColor: CAIXA_AGUA,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <TextWidget text={`+${formatarVolume(ml)}`} style={{ fontSize: 13, fontFamily: FONTES_WIDGET.forte, color: COR.aguaTexto }} />
    </FlexWidget>
  );
}
