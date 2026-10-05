import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

type Props = {
  tamanho: number;
  espessura: number;
  /** 0 a 1 */
  progresso: number;
  cor: string;
  trilho: string;
  children?: ReactNode;
};

/** Anel de progresso circular, começando no topo e girando no sentido horário. */
export function Anel({ tamanho, espessura, progresso, cor, trilho, children }: Props) {
  const raio = (tamanho - espessura) / 2;
  const circunferencia = 2 * Math.PI * raio;
  const preenchido = Math.min(Math.max(progresso, 0), 1) * circunferencia;
  const centro = tamanho / 2;

  return (
    <View style={{ width: tamanho, height: tamanho }}>
      <Svg width={tamanho} height={tamanho} style={styles.girado}>
        <Circle cx={centro} cy={centro} r={raio} stroke={trilho} strokeWidth={espessura} fill="none" />
        {preenchido > 0 ? (
          <Circle
            cx={centro}
            cy={centro}
            r={raio}
            stroke={cor}
            strokeWidth={espessura}
            strokeLinecap="round"
            strokeDasharray={`${preenchido} ${circunferencia}`}
            fill="none"
          />
        ) : null}
      </Svg>
      <View style={styles.centro}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  girado: { transform: [{ rotate: '-90deg' }] },
  centro: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
