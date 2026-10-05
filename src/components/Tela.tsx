import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cores } from '../theme';

type Props = {
  children: ReactNode;
  /** Fundo preto puro (telas de treino). */
  preta?: boolean;
  /** Conteúdo rola; use false quando a tela tem lista própria (FlatList). */
  rolavel?: boolean;
  /** Fica fixo embaixo, fora da rolagem (ex.: botão principal). */
  rodape?: ReactNode;
  /** Tela sem barra de abas embaixo: reserva o espaço da barra de navegação do sistema. */
  semAbas?: boolean;
  estilo?: ViewStyle;
};

export function Tela({ children, preta, rolavel = true, rodape, semAbas, estilo }: Props) {
  const insets = useSafeAreaInsets();
  const fundo = { backgroundColor: preta ? cores.preto : cores.fundo };
  const inferior = semAbas ? insets.bottom : 0;
  const conteudo = [
    styles.conteudo,
    { paddingTop: insets.top + 16 },
    !rodape && { paddingBottom: 24 + inferior },
    estilo,
  ];

  return (
    <View style={[styles.tela, fundo]}>
      {rolavel ? (
        <ScrollView
          contentContainerStyle={conteudo}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[conteudo, styles.fixo]}>{children}</View>
      )}
      {rodape ? (
        <View style={[styles.rodape, { paddingBottom: 16 + inferior }]}>{rodape}</View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { paddingHorizontal: 20, paddingBottom: 24, gap: 14 },
  fixo: { flex: 1 },
  rodape: { paddingHorizontal: 20, paddingBottom: 16, paddingTop: 8, gap: 6 },
});
