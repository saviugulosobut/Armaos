<!-- coderabbit-ai-generated:v1 -->

# Contribuir

Use Node 24 e npm ci. Faça mudanças em uma branch, mantenha o lockfile e não versione dist nem public/wasm. Preserve os pesos dos modelos ao formatar. <!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:95526e2132508ec3869716d95cde52b32c0e124c9544b86416868efe93b73022 -->

Antes de enviar, rode npm test e npm run build. Para os testes de integração, instale o Chromium do Playwright com npx playwright install chromium e rode npm run test:e2e após o build. A automação em .github/workflows/ci.yml executa essas verificações em push e pull request.

<!-- /coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:087eb56ad5858bc446ba2f78ff45816d725e6afa6d6770958de7919fc47ab109 -->

## Testes de navegador

Para exercitar a entrada por coordenadas sintéticas, abra o servidor de desenvolvimento (npm run dev) em 1440 × 700 com o desktop vazio e rode `coderabbit-agent-browser eval --stdin < tests/gestures.js` após carregar os atalhos. O teste importa o módulo TypeScript via Vite.

<!-- /coderabbit-ai-generated:v1 -->

Os scripts em tests/*.js são expressões assíncronas para executar no console de um perfil descartável, sem dados de usuário. Eles modificam preferências, criam e removem dados locais. Em um ambiente com coderabbit-agent-browser conectado ao Chromium, execute com npm run preview ativo após o build:

```sh
coderabbit-agent-browser open http://localhost:4173
coderabbit-agent-browser set viewport 1440 700
coderabbit-agent-browser eval --stdin < tests/desktop.js
coderabbit-agent-browser reload
coderabbit-agent-browser eval --stdin < tests/recover.js
coderabbit-agent-browser eval --stdin < tests/apps.js
```

Aguarde a notificação desaparecer ou recarregue. Para validar o worker, coloque uma foto de teste com uma mão visível em dist/fixture.jpg temporariamente, por exemplo [a amostra do MediaPipe](https://storage.googleapis.com/mediapipe-assets/right_hands.jpg). Execute:

```sh
coderabbit-agent-browser eval --stdin < tests/camera.js
rm dist/fixture.jpg
```

O teste fornece um MediaStream de canvas e usa inferência real. A suíte de desktop envia Pointer Events de mouse e toque. Esses testes não medem precisão de gestos nem latência do hardware.

## Verificação no aparelho

Sirva dist por HTTPS. Em Android, teste retrato e paisagem, teclado virtual, captura e cancelamento de ponteiro, pinça rápida e prolongada, rolagem, perda de mão e troca de aba. Confira a liberação da câmera e registre FPS, aparelho, navegador e qualidade. Inclua no PR o resultado dos testes, limitações e capturas para mudanças de interface.