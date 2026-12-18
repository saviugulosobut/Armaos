<!-- coderabbit-ai-generated:v1 -->

# Arquitetura

## Desktop

- **src/main.tsx** monta a raiz e importa estilos. **src/app/App.tsx** compõe o desktop, controla foco, painéis e mensagens e envia comandos aos aplicativos. Os módulos de arquivos, mídia, notas e navegador usam React.lazy; AppBoundary isola falhas de carregamento.
- **src/components** contém relógio, ícones e Frame. Um Frame captura Pointer Events no título e na alça, com identidade de ponteiro por operação. O conteúdo é memorizado durante movimentos. A ordem do array de janelas define a sobreposição. Minimizar oculta sem desmontar; fechar desmonta.
- **src/features/windows.ts** mantém a geometria normal separada do estado maximizado. fit aplica os limites medidos pelo ResizeObserver sem destruir a posição anterior após rotação. Uma instância por aplicativo.
- **src/styles** divide controles e janelas (base) e superfície, temas de paisagem, barra e responsividade (desktop). As transições respeitam redução de movimento.

## Rastreamento

useTracking gerencia a ativação explícita. services/camera prepara vídeo e canvas, transfere um ImageData por vez para tracking.worker e encerra trilhas, worker, eventos e requestAnimationFrame na limpeza. O worker carrega os modelos MediaPipe Hands Lite com TensorFlow.js/WASM em uma thread. A escolha evita depender de WebGL. O custo de cópia e a inferência variam por aparelho.

| Qualidade | Maior dimensão de análise | Intervalo mínimo |
| --- | ---: | ---: |
| Econômico | 320 px | 100 ms |
| Equilibrado | 480 px | 55 ms |
| Alto | 640 px | 33 ms |

O worker devolve coordenadas normalizadas de uma mão. features/gestures usa a distância entre polegar e indicador relativa à largura da palma, compensando a proporção do vídeo. Exige abertura prévia, 90 ms abaixo do limiar e margem de 0,16 para soltar. services/input suaviza movimento, evita clique após arraste e cancela a operação ao perder a mão. Um ponteiro manual suspende o virtual.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:73be0bd56e98a7e83d47eeecd40511bc262cf402510f08ad327aa9688a51b2b8 -->

O package.json fixa um override de rimraf para o pacote hand-pose-detection. Na versão 2.0.1, rimraf é usado no script de build do próprio pacote, não no detector distribuído. O override evita a cadeia vulnerável de glob; ao atualizar o pacote, reavalie a necessidade e a compatibilidade antes de removê-lo ou alterá-lo.

Modelos distribuídos em public/detector e public/landmark:

<!-- /coderabbit-ai-generated:v1 --> Google MediaPipe [detector Lite v1](https://tfhub.dev/mediapipe/tfjs-model/handpose_3d/detector/lite/1) e [landmarks Lite v1](https://tfhub.dev/mediapipe/tfjs-model/handpose_3d/landmark/lite/1). Conserve os pares de manifesto e pesos. Ao atualizar o detector, confira o caminho do módulo tfjs no worker e em vite.config.ts, além de testar a detecção no build.

## Dados e aplicativos

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:16b644daf9d0d9c06381a36232a7c5a76fca9599901d39f5c0b541eb0f19ae16 -->

- services/state usa Zod, prefixo ar:1: no localStorage e padrões por preferência. Dados que não puderem ser lidos são protegidos contra sobrescrita; em Ajustes é possível exportar os valores originais ou descartá-los explicitamente. Após o descarte, alterações futuras voltam a ser salvas. A lista de janelas rejeita IDs duplicados ou desconhecidos. Salvamento de geometria após 180 ms ou pagehide. Ao mudar a versão, valide a anterior antes de converter. Notes lê a chave simples nota como alternativa inicial a notas, que inclui páginas e índice. Não há esquema conhecido do HTML anterior.

<!-- /coderabbit-ai-generated:v1 -->
<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:726bcde511478075fdd2d001ffa32ece0780a1ee4c74d3808d5a1593a9131947 -->

- services/files abre IndexedDB workspace-ar na versão 1. Cria o store files no upgrade inicial, usa o nome como chave e add para evitar sobrescrita. Renomear usa uma transação de leitura e escrita: a nova chave é criada antes de a antiga ser removida e uma colisão reverte a operação. Downloads e mídia usam URLs temporários. O reprodutor depende dos codecs locais.

<!-- /coderabbit-ai-generated:v1 -->
- Browser mantém histórico em memória por janela. O iframe permite formulários e scripts em origem isolada. O botão externo usa noreferrer. Fechar encerra o histórico; o conteúdo dos sites e a mídia em reprodução não são restaurados no reload.
<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:04e9450a0a52fac1b6f550e651d20076a67ff4965aeb46213b53dbad2145dfc4 -->

- Settings aplica preferências ao desktop e ao rastreador. Performance mede FPS da interface enquanto visível e lê a taxa e a latência médias das inferências feitas pela câmera. As medições são agregadas sem atualizar a interface a cada quadro e deixam de aparecer quando ficam antigas ou a câmera é desligada.

<!-- /coderabbit-ai-generated:v1 -->

Para incluir um aplicativo, declare o ID em services/state, registre nome e ícone em components/icons, implemente o módulo em features e conecte-o à seleção de conteúdo e barra em App. Teste fechamento, minimização, reabertura e restauração de sessões anteriores.