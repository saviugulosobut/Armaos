<!-- coderabbit-ai-generated:v1 -->

# Migração de workspace-ar (7)

| Sistema | Implementação nova |
|---|---|
| Interface | React e TypeScript; janela, dock, favoritos e central de notificações separados. |
| Navegador | Abas independentes, histórico local, pesquisa na Wikipédia, favoritos e abertura externa. A navegação dentro do iframe não é observável pelo app. Trocar de aba monta novamente o conteúdo da página. |
| Arquivos | IndexedDB; importação, arrastar e soltar, renomeação atômica, exclusão e download. Previews leem dados locais; HTML roda sem scripts e com política restritiva de recursos. |
| PDF | PDF.js e worker local carregados sob demanda. O script assets.mjs copia worker, fontes, mapas e WASM. Limite de leitura: 50 MB; o zoom mantém o canvas dentro de um orçamento de pixels. |
| Entrada | Toque, mouse, teclado e pinça. Seleção por permanência é opcional e limitada a atalhos. Pinça em campos compatíveis abre teclado virtual. |
| Câmera | Escolha entre frontal e traseira, relativa à disponibilidade. Rastreamento em worker pode ser desligado sem fechar o vídeo. |
| AR | WebXR com sobreposição DOM quando disponível. A orientação move o fundo; janelas permanecem dentro da área de trabalho. |

## Armazenamento

A versão antiga usa as chaves wsar.s, wsar.note, wsar.sc e wsar.h. Se estiverem na mesma origem, a versão nova recorre aos valores antigos validados quando ainda não existe uma entrada nova. Notas formatadas, listas de atalhos e ajustes modernos preexistentes têm prioridade. A nota também pode ser exportada como TXT no original e importada em Notas.

O histórico de janelas, PDFs e outros arquivos da versão antiga era temporário. Os arquivos precisam ser importados outra vez. A chave de API embutida no anexo não é lida nem copiada.

## Limites

O modo AR imersivo exige hardware e navegador com suporte à sobreposição WebXR e usa toque no lugar do rastreamento de mãos. O movimento livre do espaço por punho, a distância virtual das janelas e o deslocamento de todas elas pelo giroscópio não foram reproduzidos; o novo gerenciador mantém as janelas acessíveis na tela. Precisão em mãos em movimento, consumo de energia e suporte de WebXR em Android físico precisam de teste no aparelho.