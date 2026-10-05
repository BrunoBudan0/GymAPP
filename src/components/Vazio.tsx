import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { cores, tipografia } from '../theme';

type Props = {
  icone: ComponentProps<typeof Feather>['name'];
  titulo: string;
  texto?: string;
};

export function Vazio({ icone, titulo, texto }: Props) {
  return (
    <View style={styles.vazio}>
      <Feather name={icone} size={32} color={cores.textoInativo} />
      <Text style={tipografia.corpoForte}>{titulo}</Text>
      {texto ? <Text style={[tipografia.secundario, styles.centro]}>{texto}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  vazio: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
  centro: { textAlign: 'center' },
});
