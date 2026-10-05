import { registerRootComponent } from 'expo';

import App from './App';
import { registrarTarefasDeFundo } from './src/integracoes/tarefas';

// Widgets e o botão "+ copo" da notificação rodam mesmo com o app fechado:
// os tratadores precisam ser registrados antes do app montar.
registrarTarefasDeFundo();

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
