<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:9546fcb7fe919031706169ab82f5403cc129d8c5917ddfac8d09742e4ce8c647 -->

# Workspace AR · Armaos

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:cb0e9c666b60847eee3dbaf7c4c7287c0079221c756b143d957c7773200f9dbf -->

Desktop web em português com janelas, mouse, toque e controle opcional por uma mão. React 19, TypeScript e Vite. Esta edição foi revisada usando o HTML original workspace-ar (7) como referência.

### Recursos recuperados do original

- Navegador com até seis abas, histórico persistente, pesquisa na Wikipédia e favoritos editáveis.
- Arquivos com arrastar e soltar, prévias de texto, imagem, CSV e HTML isolado, além de leitor de PDF local com páginas e zoom.
- Câmera frontal ou traseira, modo só câmera, teclado virtual em campos de texto, seleção por permanência em atalhos e AR imersiva por WebXR quando suportada. A orientação desloca a paisagem sem tirar janelas da tela.
- Se as duas versões forem abertas na mesma origem HTTP(S), o app aproveita nota, atalhos, histórico e preferências compatíveis quando ainda não existir um registro no formato novo. Navegadores isolam dados entre origens e páginas locais. Em outra origem, baixe a nota como TXT no original e importe-a em Notas. Arquivos antigos só existiam na memória da sessão; importe-os novamente.
- O HTML de referência tinha uma chave de API embutida. A chave e o painel de configuração sem integração funcional não fazem parte do build. O modo WebXR usa toque e encerra a captura da câmera usada para gestos.

<!-- /coderabbit-ai-generated:v1 -->

## Executar

Use Node.js 24 e npm. Na raiz:

```sh
npm ci
npm run dev
```

Abra o endereço local exibido pelo Vite. O postinstall copia os binários WASM para public/wasm. Caso tenha desabilitado scripts de instalação, execute `node assets.mjs`.

```sh
npm test
npm run build
npm run preview
```

O build verifica os tipos e gera **dist/**. Publique o conteúdo completo dessa pasta em hospedagem estática HTTPS, incluindo os arquivos .bin, .json, .wasm e o worker. A base relativa aceita subpastas. O preview serve para conferir o build local. Abrir index.html pelo sistema de arquivos não funciona.

## Usar

- Clique em um atalho ou abra a grade de aplicativos. Na barra inferior, o aplicativo ativo minimiza ao clicar; um minimizado volta à frente. Use Janelas para listar e fechar. <!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:d275f66283050795eb0c50d2befeb0a47ea59aecb3a692111d202dc684adfcfd -->

Arraste pelo título e redimensione pelo canto inferior direito. A alça também recebe foco pelo teclado: use as setas para alterar o tamanho e Shift com as setas para passos maiores. Em celulares, restaure primeiro a janela maximizada.

<!-- /coderabbit-ai-generated:v1 -->
<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:abd7d8d9bbb0f2d298fa6ff184987fbfcc388d7c19d1d374b602ab540f2519d7 -->

- **Notas:** o seletor usa a primeira linha como título. Use + para criar e a lixeira para apagar. Importe um arquivo de texto de até 1 MB como nova nota ou exporte a nota atual em UTF-8. As alterações são locais e automáticas. Se o navegador recusar a gravação, exporte ou copie o conteúdo antes de sair.

<!-- /coderabbit-ai-generated:v1 -->
<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:8c0fbfb580facffae4290bff68f2c57cae263bbc323024a8e5c7827d2ec830a7 -->

- **Arquivos:** importe documentos do aparelho, renomeie itens locais, baixe cópias ou exclua-os. Nomes iguais são recusados, preservando os dois arquivos. A exclusão ou renomeação local não altera o original do aparelho. Abra mídias compatíveis na lista ou no reprodutor.

<!-- /coderabbit-ai-generated:v1 -->
- **Navegador:** digite um URL externo. Voltar e avançar percorrem os endereços enviados pela barra. Sites que exigem cookies, permissões, scripts privilegiados ou bloqueiam iframe podem não funcionar. Use o botão de nova aba. O app não inspeciona a navegação interna de outros sites.
- **Ajustes e Desempenho:** troque o tema, paisagem e qualidade. Para aparelhos modestos, comece em Econômico. <!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:ef35ade4d36d6ddcfc2f0e54b882bf23d36d42b6f5c660f44f5d87236055ca1f -->

O painel exibe separadamente os quadros da interface, a taxa de análise da câmera e o tempo médio por quadro. As medições da câmera desaparecem quando não há resultados recentes.

<!-- /coderabbit-ai-generated:v1 --> O sino guarda eventos da sessão.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:3f67bd55ca9f5385b3f06e529d19a12a518ace61db4bbf3ceb20e861a5c5297b -->

## Aplicativo Android

O APK de teste é compatível com Android 7.0 ou superior. A câmera pede permissão ao ser ativada; é necessário um Android System WebView atualizado. O aplicativo inclui os recursos locais do projeto, enquanto sites externos precisam de conexão. O armazenamento do APK é separado daquele do navegador: para transferir notas, exporte e importe os arquivos.

Para compilar, instale Node.js 24, JDK 21 e o Android SDK com a plataforma 36 e as ferramentas de compilação 35. Configure `ANDROID_HOME` e execute:

```sh
npm ci
npm run android:apk
```

O arquivo é gerado em `android/app/build/outputs/apk/debug/app-debug.apk`. É uma versão de teste assinada com uma chave de depuração local, não uma versão de produção para publicação na Play Store. Builds assinados com chaves diferentes não atualizam uma instalação existente; uma versão de produção exige uma chave de assinatura mantida com segurança. A disponibilidade de WebXR depende do dispositivo e do WebView.

## Câmera e Android

<!-- /coderabbit-ai-generated:v1 -->

Use um navegador atualizado com WebAssembly, Worker, Pointer Events e acesso à câmera frontal. Use HTTPS no celular: o IP de desenvolvimento via HTTP não equivale a localhost no aparelho. Se negar a permissão, reative-a nas configurações do site.

1. Abra Gestos e ative a câmera. O modelo é carregado localmente sob demanda. Mantenha a mão inteira visível e bem iluminada. Para ver a câmera atrás das janelas, marque Câmera como fundo.
2. Aponte com o indicador. Comece com os dedos separados, una indicador e polegar, mantenha brevemente e solte sobre o alvo. Para arrastar, mantenha a pinça sobre a barra ou alça e mova a mão.
3. Para rolar, levante indicador e médio, dobre o anelar e mova verticalmente. O cursor muda de cor. Ajuste a sensibilidade para alcançar as bordas.
4. Para calibrar, mantenha a pinça visível e toque em Calibrar com a outra mão. Também é possível ajustar o limiar manualmente. Desative ações individualmente ou desligue a câmera. Ocultar a aba interrompe a captura.

Os quadros permanecem no dispositivo. A câmera não reinicia automaticamente. Cliques sintéticos não concedem permissões nem controlam o interior de iframes externos; seletores de arquivos e outros controles nativos podem exigir toque. Não há sincronização remota: limpar os dados do site remove a sessão, arquivos e notas. Endereços e portas diferentes têm armazenamentos independentes.

Veja [arquitetura e módulos](docs/arquitetura.md) e [como contribuir e testar](CONTRIBUTING.md).

<!-- /coderabbit-ai-generated:v1 -->