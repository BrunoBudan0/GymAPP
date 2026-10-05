import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

/**
 * Widgets, atalhos do ícone e tarefas em segundo plano exigem código nativo próprio:
 * só existem no APK (build de preview ou de desenvolvimento) no Android, nunca no Expo Go.
 * Os módulos desses recursos são carregados com require() atrás desta checagem,
 * porque importá-los sem o código nativo derruba o app.
 */
export const temRecursosNativos = Platform.OS === 'android' && !isRunningInExpoGo();
