import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { cores, fontes } from '../theme';

type Ponto = { y: number; rotulo: string };

type Props = {
  pontos: Ponto[]; // em ordem cronológica
  cor: string;
  formatar: (valor: number) => string;
  altura?: number;
  /** Descrição para leitores de tela. */
  descricao: string;
};

const MARGEM_ESQ = 44;
const MARGEM_TOPO = 10;
const MARGEM_BASE = 22;

/** Gráfico de linha simples: pontos igualmente espaçados (um por treino), eixo Y com 3 marcas. */
export function GraficoLinha({ pontos, cor, formatar, altura = 180, descricao }: Props) {
  const [largura, setLargura] = useState(0);

  const valores = pontos.map((p) => p.y);
  let minimo = Math.min(...valores);
  let maximo = Math.max(...valores);
  if (minimo === maximo) {
    // linha reta: dá folga para ela ficar no meio
    minimo -= 1;
    maximo += 1;
  }
  const folga = (maximo - minimo) * 0.1;
  minimo -= folga;
  maximo += folga;

  const areaL = Math.max(0, largura - MARGEM_ESQ - 8);
  const areaA = altura - MARGEM_TOPO - MARGEM_BASE;
  const x = (i: number) => MARGEM_ESQ + (pontos.length === 1 ? areaL / 2 : (i / (pontos.length - 1)) * areaL);
  const y = (v: number) => MARGEM_TOPO + (1 - (v - minimo) / (maximo - minimo)) * areaA;
  const marcas = [maximo - folga, (minimo + maximo) / 2, minimo + folga];

  return (
    <View
      accessible
      accessibilityLabel={descricao}
      style={{ height: altura }}
      onLayout={(e) => setLargura(e.nativeEvent.layout.width)}
    >
      {largura > 0 ? (
        <>
          <Svg width={largura} height={altura}>
            {marcas.map((m) => (
              <Line key={m} x1={MARGEM_ESQ} x2={largura} y1={y(m)} y2={y(m)} stroke={cores.divisor} strokeWidth={1} />
            ))}
            {pontos.length > 1 ? (
              <Polyline
                points={pontos.map((p, i) => `${x(i)},${y(p.y)}`).join(' ')}
                fill="none"
                stroke={cor}
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ) : null}
            {pontos.map((p, i) => {
              const ultimo = i === pontos.length - 1;
              return (
                <Circle
                  key={i}
                  cx={x(i)}
                  cy={y(p.y)}
                  r={ultimo ? 5 : pontos.length > 20 ? 0 : 3}
                  fill={ultimo ? cor : cores.preto}
                  stroke={cor}
                  strokeWidth={2}
                />
              );
            })}
          </Svg>
          {marcas.map((m) => (
            <Text key={m} style={[styles.marca, { top: y(m) - 8 }]}>
              {formatar(m)}
            </Text>
          ))}
          <View style={[styles.rodape, { left: MARGEM_ESQ }]}>
            <Text style={styles.data}>{pontos[0].rotulo}</Text>
            {pontos.length > 1 ? <Text style={styles.data}>{pontos[pontos.length - 1].rotulo}</Text> : null}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  marca: {
    position: 'absolute',
    left: 0,
    width: MARGEM_ESQ - 6,
    textAlign: 'right',
    fontFamily: fontes.texto,
    fontSize: 11,
    color: cores.textoSecundario,
  },
  rodape: { position: 'absolute', right: 8, bottom: 0, flexDirection: 'row', justifyContent: 'space-between' },
  data: { fontFamily: fontes.texto, fontSize: 11, color: cores.textoSecundario },
});
