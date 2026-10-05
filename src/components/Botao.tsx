import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { cores, fontes, raios } from '../theme';

type NomeIcone = ComponentProps<typeof Feather>['name'];

type Props = {
  titulo: string;
  onPress: () => void;
  /** primario: cor de destaque · secundario: cinza · fantasma: só texto · perigo: texto vermelho */
  variante?: 'primario' | 'secundario' | 'fantasma' | 'perigo';
  /** Cor de destaque do módulo (fundo do botão primário). */
  cor?: string;
  icone?: NomeIcone;
  altura?: number;
  desabilitado?: boolean;
  estilo?: ViewStyle;
};

export function Botao({
  titulo,
  onPress,
  variante = 'primario',
  cor = cores.treino,
  icone,
  altura = 56,
  desabilitado,
  estilo,
}: Props) {
  const fundo =
    variante === 'primario' ? cor : variante === 'secundario' ? cores.elevada : 'transparent';
  const corTexto =
    variante === 'primario'
      ? cores.preto
      : variante === 'perigo'
        ? cores.perigo
        : variante === 'fantasma'
          ? cores.textoSecundario
          : cores.texto;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      style={({ pressed }) => [
        styles.botao,
        { backgroundColor: fundo, height: altura, opacity: desabilitado ? 0.4 : pressed ? 0.75 : 1 },
        estilo,
      ]}
    >
      <View style={styles.linha}>
        {icone ? <Feather name={icone} size={20} color={corTexto} /> : null}
        <Text style={[styles.texto, { color: corTexto, fontSize: altura >= 64 ? 20 : 18 }]}>
          {titulo}
        </Text>
      </View>
    </Pressable>
  );
}

type PropsIcone = {
  icone: NomeIcone;
  rotulo: string; // lido pelo leitor de tela
  onPress: () => void;
  cor?: string;
  fundo?: string;
  tamanho?: number;
};

export function BotaoIcone({
  icone,
  rotulo,
  onPress,
  cor = cores.texto,
  fundo = cores.superficie,
  tamanho = 48,
}: PropsIcone) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.icone,
        { backgroundColor: fundo, width: tamanho, height: tamanho, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Feather name={icone} size={Math.round(tamanho * 0.45)} color={cor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  botao: {
    borderRadius: raios.botao,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  texto: { fontFamily: fontes.textoForte },
  icone: { borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
