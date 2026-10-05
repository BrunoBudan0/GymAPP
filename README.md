# 💪 GymApp

Aplicativo pessoal para gerir treinos, hidratação e alimentação — feito em **React Native + Expo**, com todos os dados guardados no próprio celular.

O foco atual são os **treinos**; a ideia de longo prazo é virar uma plataforma para a rotina toda.

## Funcionalidades

- **Treinos**: fichas (Treino A, B, C…) com exercícios, séries, repetições, carga alvo e descansos; rodízio automático do próximo treino.
- **Execução**: modo foco em fundo preto; registro de carga e repetições de cada série, já preenchidas com a última vez; timer de descanso com notificação; tela sempre acesa; pausar e retomar (até 12 h).
- **Histórico e evolução**: treinos feitos por mês, detalhe de cada sessão, gráfico por exercício (carga máxima, 1RM estimado, volume) e aviso de recorde durante o treino.
- **Hidratação**: meta diária, registro rápido por copo/garrafa, gráfico de 7 ou 30 dias, lembretes com botão "+ copo".
- **Alimentação**: registro simples das refeições, com navegação pelos dias.
- **Home**: painel do dia com próximo treino (ou o pausado), água, semana e sequência de semanas na meta.
- **Fora do app (Android, APK)**: widget de água com registro rápido, widget do próximo treino e atalhos ao segurar o ícone.
- **Backup**: exportar e restaurar todos os dados em JSON.

## Tecnologias

| Área | Ferramenta |
|---|---|
| App | Expo SDK 57, React Native, TypeScript |
| Navegação | React Navigation (abas + pilhas) |
| Banco local | `expo-sqlite` + [Drizzle ORM](https://orm.drizzle.team) com migrações |
| Build | EAS Build (APK) |
| Testes | `node:test` + `node:sqlite` (repositórios contra SQLite real) |

## Estrutura

```
App.tsx                 carrega fontes e migrações, monta a navegação
src/
  db/                   schema, cliente, migrações e o hook useConsulta
  features/<módulo>/    telas e repositório de cada módulo
  integracoes/          widgets, atalhos do ícone, notificações e tarefas em segundo plano
  components/           Tela, Botao, Anel, Folha, Stepper, Pilulas, GraficoLinha, Vazio
  navegacao/            abas, pilhas e tipos de rota
  lib/                  datas, textos/números, IDs
  theme.ts              cores, fontes e tipografia
testes/                 testes de integração dos repositórios
```

## Desenvolvimento

```bash
npm install
npx expo start          # abre no build de desenvolvimento (instalado com o perfil "development")
npm run start:go        # abre no Expo Go (sem widgets, atalhos e tarefas em segundo plano)
npm test                # testes dos repositórios e integrações
npm run typecheck       # checagem de tipos
```

Widgets, atalhos do ícone e o botão "+ copo" com o app fechado usam código nativo: só funcionam
num APK. Para desenvolver com eles, instale uma vez o build de desenvolvimento e depois use
`npx expo start` normalmente (mudanças em JS aparecem na hora; mudanças nativas pedem build novo):

```bash
eas build -p android --profile development
```

Mudou o `src/db/schema.ts`? Gere a migração e reinicie limpando o cache:

```bash
npm run db:generate
npx expo start -c
```

APK para instalar no celular:

```bash
eas build -p android --profile preview
```

## Desenvolvido por

**Bruno Budano Mello** — começou como projeto acadêmico no Expo Snack e hoje é meu app de treinos do dia a dia.
