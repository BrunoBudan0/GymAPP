# 💪 GymApp

Aplicativo pessoal para gerir treinos, hidratação e alimentação — feito em **React Native + Expo**, com todos os dados guardados no próprio celular.

O foco atual são os **treinos**; a ideia de longo prazo é virar uma plataforma para a rotina toda.

## Funcionalidades

- **Treinos**: fichas (Treino A, B, C…) com exercícios, séries, repetições, carga alvo e descansos; rodízio automático do próximo treino.
- **Execução**: modo foco em fundo preto, timer de descanso e registro de cada sessão.
- **Hidratação**: meta diária, registro rápido por copo/garrafa, histórico dos últimos 7 dias.
- **Alimentação**: registro simples das refeições do dia.
- **Home**: painel do dia com próximo treino, água, semana e sequência de semanas na meta.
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
  components/           Tela, Botao, Anel, Folha (formulários), Vazio
  navegacao/            abas, pilhas e tipos de rota
  lib/                  datas, textos/números, IDs
  theme.ts              cores, fontes e tipografia
testes/                 testes de integração dos repositórios
```

## Desenvolvimento

```bash
npm install
npx expo start          # abre no Expo Go
npm test                # testes dos repositórios
npm run typecheck       # checagem de tipos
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
