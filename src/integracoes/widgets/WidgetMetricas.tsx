import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';

import { quandoRelativo } from '../../lib/datas';
import { formatarNumero, formatarVolume } from '../../lib/texto';
import { textoVolume, type DadosWidgetMetricas, type EstadoDia } from './dados';
import { CAIXA, COR, FONTES_WIDGET, barrasSvg } from './estilo';

type Props = DadosWidgetMetricas & { largura: number };

const PADDING_CAIXA = 14;

export function WidgetMetricas({ semana, treinosNoMes, volume, recorde, agua, largura }: Props) {
  const larguraGrafico = Math.max(120, Math.round(largura - 8 - PADDING_CAIXA * 2));

  return (
    <FlexWidget
      style={{ height: 'match_parent', width: 'match_parent', padding: 4, flexDirection: 'column', flexGap: 8 }}
    >
      {/* ---------- Treino ---------- */}
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: 'gymapp://treinos' }}
        accessibilityLabel="Abrir treinos"
        style={{
          width: 'match_parent',
          flex: 1,
          backgroundColor: CAIXA,
          borderRadius: 22,
          padding: PADDING_CAIXA,
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <Rotulo texto="TREINO" cor={COR.treino} />
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'row' }}>
          <Numero valor={`${semana.total}/${semana.meta}`} legenda="na semana" />
          <Numero valor={String(semana.sequencia)} legenda={semana.sequencia === 1 ? 'semana na meta' : 'semanas na meta'} />
          <Numero valor={String(treinosNoMes)} legenda="no mês" />
        </FlexWidget>
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'row' }}>
          {semana.dias.map((d, i) => (
            <Dia key={i} inicial={d.inicial} estado={d.estado} />
          ))}
        </FlexWidget>
        <Linha texto={textoVolume(volume.atual, volume.anterior)} />
        {recorde ? (
          <Linha
            texto={`Recorde: ${recorde.nome} ${formatarNumero(recorde.cargaKg, 2)} kg × ${recorde.repeticoes} · ${quandoRelativo(recorde.data)}`}
            cor={COR.treino}
          />
        ) : null}
      </FlexWidget>

      {/* ---------- Água ---------- */}
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: 'gymapp://hidratacao' }}
        accessibilityLabel="Abrir hidratação"
        style={{
          width: 'match_parent',
          backgroundColor: CAIXA,
          borderRadius: 22,
          padding: PADDING_CAIXA,
          flexDirection: 'column',
          flexGap: 8,
        }}
      >
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Rotulo texto="ÁGUA" cor={COR.agua} />
          <TextWidget
            text={`${formatarNumero(agua.hoje / 1000, 2)} de ${formatarVolume(agua.meta)} hoje`}
            style={{ fontSize: 13, fontFamily: FONTES_WIDGET.forte, color: COR.texto }}
          />
        </FlexWidget>
        <SvgWidget
          svg={barrasSvg(agua.ultimos7.map((d) => d.total), agua.meta, larguraGrafico, 44)}
          style={{ width: larguraGrafico, height: 44 }}
        />
        <Linha
          texto={`Média ${formatarVolume(Math.round(agua.media))}/dia · meta em ${agua.diasNaMeta} de 6 dias`}
        />
      </FlexWidget>
    </FlexWidget>
  );
}

function Rotulo({ texto, cor }: { texto: string; cor: `#${string}` }) {
  return <TextWidget text={texto} style={{ fontSize: 11, letterSpacing: 0.12, fontFamily: FONTES_WIDGET.forte, color: cor }} />;
}

function Numero({ valor, legenda }: { valor: string; legenda: string }) {
  return (
    <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
      <TextWidget text={valor} style={{ fontSize: 30, fontFamily: FONTES_WIDGET.numero, color: COR.texto }} />
      <TextWidget text={legenda} maxLines={1} style={{ fontSize: 11, fontFamily: FONTES_WIDGET.texto, color: COR.secundario }} />
    </FlexWidget>
  );
}

function Dia({ inicial, estado }: { inicial: string; estado: EstadoDia }) {
  const bolinha =
    estado === 'feito'
      ? { backgroundColor: COR.treino }
      : estado === 'hoje'
        ? { borderWidth: 2, borderColor: COR.treino }
        : { backgroundColor: estado === 'perdido' ? ('#3A3A40' as const) : ('#232326' as const) };
  return (
    <FlexWidget style={{ flex: 1, flexDirection: 'column', alignItems: 'center', flexGap: 3 }}>
      <FlexWidget style={{ width: 14, height: 14, borderRadius: 7, ...bolinha }} />
      <TextWidget
        text={inicial}
        style={{ fontSize: 10, fontFamily: estado === 'hoje' ? FONTES_WIDGET.forte : FONTES_WIDGET.texto, color: estado === 'hoje' ? COR.texto : COR.secundario }}
      />
    </FlexWidget>
  );
}

function Linha({ texto, cor = COR.secundario }: { texto: string; cor?: `#${string}` }) {
  return <TextWidget text={texto} maxLines={1} truncate="END" style={{ fontSize: 12, fontFamily: FONTES_WIDGET.texto, color: cor }} />;
}
