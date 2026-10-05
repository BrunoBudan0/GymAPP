import 'react-native-gesture-handler';

import {
  Barlow_400Regular,
  Barlow_500Medium,
  Barlow_600SemiBold,
} from '@expo-google-fonts/barlow';
import {
  BarlowCondensed_600SemiBold,
  BarlowCondensed_700Bold,
} from '@expo-google-fonts/barlow-condensed';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { garantirBancoPronto } from './src/db/preparar';
import { fecharSessoesAbandonadas } from './src/features/treinos/sessoes';
import { useIntegracoes } from './src/integracoes/useIntegracoes';
import { configurarNotificacoes } from './src/lib/notificacoes';
import { Navegacao } from './src/navegacao/Navegacao';
import { aoFicarPronto, linking, navegacaoRef } from './src/navegacao/ref';
import { cores } from './src/theme';

SplashScreen.preventAutoHideAsync();

const temaNavegacao = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: cores.treino,
    background: cores.fundo,
    card: cores.fundo,
    text: cores.texto,
    border: cores.divisor,
  },
};

export default function App() {
  const [fontesCarregadas, erroFontes] = useFonts({
    Barlow_400Regular,
    Barlow_500Medium,
    Barlow_600SemiBold,
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
  });
  // Cria/atualiza as tabelas antes de qualquer tela abrir (o mesmo usado pelos widgets)
  const [bancoPronto, setBancoPronto] = useState(false);
  const [erroBanco, setErroBanco] = useState<Error | null>(null);
  useEffect(() => {
    garantirBancoPronto()
      .then(() => setBancoPronto(true))
      .catch((erro: Error) => setErroBanco(erro));
  }, []);

  const pronto = (fontesCarregadas || !!erroFontes) && bancoPronto;

  useEffect(() => {
    if (pronto || erroBanco) SplashScreen.hideAsync();
  }, [pronto, erroBanco]);

  useEffect(() => {
    if (!bancoPronto) return;
    configurarNotificacoes();
    // Treinos pausados há mais de 12 h são encerrados (o que foi feito conta)
    fecharSessoesAbandonadas({ apenasAntigas: true }).catch((e) => console.warn(e));
  }, [bancoPronto]);

  // Widgets, atalhos do ícone e lembretes acompanham o banco
  useIntegracoes(bancoPronto);

  if (erroBanco) {
    return (
      <View style={styles.erro}>
        <Text style={styles.tituloErro}>Não foi possível preparar o banco de dados</Text>
        <Text style={styles.textoErro}>{erroBanco.message}</Text>
      </View>
    );
  }
  if (!pronto) return null;

  return (
    <SafeAreaProvider>
      <NavigationContainer
        ref={navegacaoRef}
        theme={temaNavegacao}
        linking={linking}
        onReady={aoFicarPronto}
      >
        <StatusBar style="light" />
        <Navegacao />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  erro: { flex: 1, backgroundColor: cores.fundo, padding: 24, justifyContent: 'center', gap: 12 },
  tituloErro: { color: cores.texto, fontSize: 20, fontWeight: 'bold' },
  textoErro: { color: cores.textoSecundario, fontSize: 15 },
});
