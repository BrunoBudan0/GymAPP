import { Feather } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AlimentacaoScreen } from '../features/alimentacao/AlimentacaoScreen';
import { HidratacaoScreen } from '../features/hidratacao/HidratacaoScreen';
import { DetalheExercicioScreen } from '../features/historico/DetalheExercicioScreen';
import { DetalheSessaoScreen } from '../features/historico/DetalheSessaoScreen';
import { HistoricoScreen } from '../features/historico/HistoricoScreen';
import { HomeScreen } from '../features/home/HomeScreen';
import { PerfilScreen } from '../features/perfil/PerfilScreen';
import { ExecucaoTreinoScreen } from '../features/treinos/ExecucaoTreinoScreen';
import { FichaTreinoScreen } from '../features/treinos/FichaTreinoScreen';
import { TreinosScreen } from '../features/treinos/TreinosScreen';
import { cores } from '../theme';
import type { AbasParams, RaizParams, TreinoParams } from './tipos';

const Raiz = createStackNavigator<RaizParams>();
const Abas = createBottomTabNavigator<AbasParams>();
const PilhaTreino = createStackNavigator<TreinoParams>();

const ABAS: Record<
  keyof AbasParams,
  { icone: ComponentProps<typeof Feather>['name']; cor: string; rotulo: string }
> = {
  Treino: { icone: 'activity', cor: cores.treino, rotulo: 'Treino' },
  Hidratacao: { icone: 'droplet', cor: cores.agua, rotulo: 'Hidratação' },
  Home: { icone: 'home', cor: cores.treino, rotulo: 'Início' },
  Alimentacao: { icone: 'coffee', cor: cores.alimentacao, rotulo: 'Alimentação' },
  Perfil: { icone: 'user', cor: cores.texto, rotulo: 'Perfil' },
};

function TreinoNavegacao() {
  return (
    <PilhaTreino.Navigator
      screenOptions={{ headerShown: false, cardStyle: { backgroundColor: cores.preto } }}
    >
      <PilhaTreino.Screen name="ListaTreinos" component={TreinosScreen} />
      <PilhaTreino.Screen name="FichaTreino" component={FichaTreinoScreen} />
      <PilhaTreino.Screen name="Historico" component={HistoricoScreen} />
      <PilhaTreino.Screen name="DetalheSessao" component={DetalheSessaoScreen} />
      <PilhaTreino.Screen name="DetalheExercicio" component={DetalheExercicioScreen} />
    </PilhaTreino.Navigator>
  );
}

function AbasNavegacao() {
  const insets = useSafeAreaInsets();
  return (
    <Abas.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => {
        const aba = ABAS[route.name];
        return {
          headerShown: false,
          tabBarShowLabel: false,
          tabBarAccessibilityLabel: aba.rotulo,
          tabBarStyle: {
            backgroundColor: cores.fundo,
            borderTopColor: cores.divisor,
            borderTopWidth: 1,
            height: 64 + insets.bottom,
            paddingTop: 10,
            paddingBottom: insets.bottom,
          },
          tabBarIconStyle: styles.areaIcone,
          tabBarIcon: ({ focused }) => (
            <View style={styles.icone}>
              <Feather
                name={aba.icone}
                size={24}
                color={focused ? cores.texto : cores.textoInativo}
              />
              <View style={[styles.ponto, { backgroundColor: focused ? aba.cor : 'transparent' }]} />
            </View>
          ),
        };
      }}
    >
      <Abas.Screen name="Treino" component={TreinoNavegacao} />
      <Abas.Screen name="Hidratacao" component={HidratacaoScreen} />
      <Abas.Screen name="Home" component={HomeScreen} />
      <Abas.Screen name="Alimentacao" component={AlimentacaoScreen} />
      <Abas.Screen name="Perfil" component={PerfilScreen} />
    </Abas.Navigator>
  );
}

export function Navegacao() {
  return (
    <Raiz.Navigator screenOptions={{ headerShown: false }}>
      <Raiz.Screen name="Abas" component={AbasNavegacao} />
      {/* Fora das abas: durante o treino a barra some (modo foco) */}
      <Raiz.Screen
        name="ExecucaoTreino"
        component={ExecucaoTreinoScreen}
        options={{ gestureEnabled: false, cardStyle: { backgroundColor: cores.preto } }}
      />
    </Raiz.Navigator>
  );
}

const styles = StyleSheet.create({
  areaIcone: { width: 40, height: 36 },
  icone: { alignItems: 'center', gap: 5 },
  ponto: { width: 5, height: 5, borderRadius: 3 },
});
