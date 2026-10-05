import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cores, fontes, raios, tipografia } from '../theme';

type Props = {
  visivel: boolean;
  titulo: string;
  aoFechar: () => void;
  children: ReactNode;
};

/** Painel que sobe de baixo, usado para formulários curtos. */
export function Folha({ visivel, titulo, aoFechar, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visivel} transparent animationType="slide" onRequestClose={aoFechar}>
      {/* Com edge-to-edge (padrão no Android 15+) a janela não encolhe sozinha com o teclado */}
      <KeyboardAvoidingView style={styles.raiz} behavior="padding">
        <Pressable style={styles.fundo} onPress={aoFechar} accessibilityLabel="Fechar" />
        <View style={[styles.painel, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.alca} />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.conteudo}>
            <Text style={tipografia.tituloCard}>{titulo}</Text>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

type PropsCampo = TextInputProps & { rotulo: string; sufixo?: string };

export function Campo({ rotulo, sufixo, style, ...props }: PropsCampo) {
  return (
    <View style={styles.campo}>
      <Text style={tipografia.rotulo}>{rotulo.toUpperCase()}</Text>
      <View style={styles.caixa}>
        <TextInput
          placeholderTextColor={cores.textoInativo}
          selectionColor={cores.texto}
          style={[styles.entrada, style]}
          {...props}
        />
        {sufixo ? <Text style={styles.sufixo}>{sufixo}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1, justifyContent: 'flex-end' },
  fundo: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.6)' },
  painel: {
    backgroundColor: cores.superficie,
    borderTopLeftRadius: raios.card,
    borderTopRightRadius: raios.card,
    maxHeight: '90%',
  },
  alca: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: cores.borda,
    marginTop: 10,
  },
  conteudo: { padding: 20, gap: 16 },
  campo: { gap: 8 },
  caixa: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: cores.controle,
    borderRadius: raios.controle,
    paddingHorizontal: 14,
  },
  entrada: {
    flex: 1,
    minHeight: 52,
    color: cores.texto,
    fontFamily: fontes.textoMedio,
    fontSize: 17,
  },
  sufixo: { fontFamily: fontes.texto, fontSize: 15, color: cores.textoSecundario, marginLeft: 8 },
});
