import { FlexWidget, OverlapWidget, SvgWidget, TextWidget } from 'react-native-android-widget';

import { formatarNumero, formatarVolume } from '../../lib/texto';
import { cores } from '../../theme';
import type { DadosWidgetAgua } from './dados';
import { FONTES_WIDGET, anelSvg } from './estilo';

const TAMANHO_ANEL = 96;

export function WidgetAgua({ totalMl, metaMl, copoMl, garrafaMl }: DadosWidgetAgua) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: 'gymapp://hidratacao' }}
      accessibilityLabel="Abrir hidratação"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#161618',
        borderRadius: 24,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        flexGap: 14,
      }}
    >
      <OverlapWidget style={{ width: TAMANHO_ANEL, height: TAMANHO_ANEL }}>
        <SvgWidget
          svg={anelSvg(totalMl / metaMl, cores.agua, cores.aguaTrilho, TAMANHO_ANEL, 10)}
          style={{ width: TAMANHO_ANEL, height: TAMANHO_ANEL }}
        />
        <FlexWidget
          style={{ width: TAMANHO_ANEL, height: TAMANHO_ANEL, flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
        >
          <TextWidget
            text={`${formatarNumero(totalMl / 1000, 2)} L`}
            style={{ fontSize: 22, fontFamily: FONTES_WIDGET.numero, color: '#F5F5F2' }}
          />
          <TextWidget
            text={`de ${formatarVolume(metaMl)}`}
            style={{ fontSize: 11, fontFamily: FONTES_WIDGET.texto, color: '#A1A1A6' }}
          />
        </FlexWidget>
      </OverlapWidget>

      <FlexWidget style={{ flex: 1, height: 'match_parent', flexDirection: 'column', justifyContent: 'center', flexGap: 8 }}>
        <TextWidget
          text="ÁGUA"
          style={{ fontSize: 11, letterSpacing: 0.12, fontFamily: FONTES_WIDGET.forte, color: '#4DA8FF' }}
        />
        <BotaoWidget acao="AGUA_COPO" texto={`+ ${formatarVolume(copoMl)}`} rotulo="Registrar copo" />
        <BotaoWidget acao="AGUA_GARRAFA" texto={`+ ${formatarVolume(garrafaMl)}`} rotulo="Registrar garrafa" />
      </FlexWidget>
    </FlexWidget>
  );
}

function BotaoWidget({ acao, texto, rotulo }: { acao: string; texto: string; rotulo: string }) {
  return (
    <FlexWidget
      clickAction={acao}
      accessibilityLabel={rotulo}
      style={{
        width: 'match_parent',
        height: 38,
        borderRadius: 12,
        backgroundColor: '#1E2A36',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <TextWidget text={texto} style={{ fontSize: 15, fontFamily: FONTES_WIDGET.forte, color: '#8CC6FF' }} />
    </FlexWidget>
  );
}
