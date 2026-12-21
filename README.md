# Lumina — Livraria Premium

Aplicativo mobile-first de livraria digital, construído com Expo, Expo Router, React Native e TypeScript.

## Requisitos

- Node.js 22 ou superior
- Corepack (incluído no Node.js)
- pnpm 9.12.0 (ativado automaticamente pelo Corepack)

## Instalação local

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Para iniciar somente a experiência web:

```bash
pnpm build:web
```

O resultado estático será gerado em `dist/`.

## Publicação Web na Vercel

1. Importe este repositório na Vercel.
2. Use a raiz do projeto (`.`).
3. O `vercel.json` configura a instalação e a exportação web.
4. Configure as variáveis públicas de OAuth/API somente quando os serviços correspondentes estiverem disponíveis.

> A exportação web estática publica a interface. O servidor Express em `server/` é um serviço separado e precisa de hospedagem Node.js e das variáveis de ambiente do provedor de autenticação/armazenamento.

## Aplicativos Android e iOS (Expo EAS)

```bash
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform ios --profile preview
```

Para builds de loja:

```bash
npx eas-cli@latest build --platform all --profile production
```

A publicação nas lojas também exige contas de desenvolvedor e metadados próprios da Google Play e Apple App Store.

## Variáveis de ambiente

Não inclua segredos em variáveis `EXPO_PUBLIC_*`. O app espera configuração de OAuth/API em tempo de build e o servidor usa segredos apenas no backend.

Variáveis identificadas no código do projeto:

- `MANUS_PROJECT_ID` ou `VITE_APP_ID`
- `MANUS_OAUTH_PORTAL_URL` ou `VITE_OAUTH_PORTAL_URL`
- `MANUS_OAUTH_API_URL` ou `OAUTH_SERVER_URL`
- `EXPO_PUBLIC_API_BASE_URL`
- `MANUS_JWT_SECRET` ou `JWT_SECRET` (somente backend)
- `DATABASE_URL` (somente backend, MySQL)
- `BUILT_IN_FORGE_API_URL` e `BUILT_IN_FORGE_API_KEY` (somente backend, se os recursos correspondentes forem usados)
- `OWNER_OPEN_ID` (somente backend)

O projeto ainda depende da configuração do provedor OAuth e do banco de dados para habilitar autenticação persistente e operações administrativas reais. O fluxo de compra descrito nos requisitos do MVP é demonstrativo; pagamentos reais não estão configurados.

## Identificadores do aplicativo

- Expo slug: `lumina`
- Android package / iOS bundle ID: `com.kyoquintino.lumina`
- Deep link scheme: `lumina`
