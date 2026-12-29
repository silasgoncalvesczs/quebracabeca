# Quebra-cabeça

Quebra-cabeça para o navegador, em português, sem dependências e sem etapa de build. Funciona no computador e no celular.

- 4 imagens próprias, desenhadas em código, e a opção de usar uma foto sua (ela não sai do aparelho)
- 12, 24, 54 ou 96 peças, com ou sem peças viradas
- Corrida opcional contra um robô em três ritmos
- Dicas, pausa, zoom, som, progresso salvo e recordes
- Histórico das partidas terminadas, com data, tempo e resultado contra o robô
- Barra lateral com novo jogo, partidas em andamento, histórico, recordes e ajuda; durante a partida, ela mostra as ações do jogo
- Tema claro ou escuro
- Instala como aplicativo (PWA) e funciona sem internet
- Em telas pequenas, as peças ficam em uma bandeja
- Dá para jogar só com o teclado

## Como rodar

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```
npm start
```

Abra <http://localhost:8080>. Para usar outra porta, defina a variável `PORT`.

Abrir o `index.html` com dois cliques não funciona, porque o navegador bloqueia módulos JavaScript em `file://`.

## Publicar no GitHub Pages

O site é só de arquivos estáticos, com endereços relativos, então funciona em `https://usuario.github.io/repositorio/` sem build.

1. Envie a pasta a um repositório no GitHub, na branch `main`.
2. No repositório, abra **Settings → Pages**.
3. Em **Source**, escolha **Deploy from a branch**, depois `main` e `/ (root)`, e salve.

O `servidor.js` só serve para rodar no computador. O GitHub Pages não o usa.

## Aplicativo (PWA)

- **Android, Chrome e Edge:** o botão "Instalar aplicativo" aparece quando o navegador permite.
- **iPhone e iPad:** o mesmo botão mostra o caminho pelo Safari (Compartilhar → Adicionar à Tela de Início).
- A instalação exige HTTPS, que o GitHub Pages já tem, ou `localhost`.
- Com internet, o jogo busca sempre a versão publicada. Sem internet, ou com a rede lenta, usa a cópia guardada.
- A cópia é trocada só quando o site inteiro chega, e cada página usa uma única versão, sem misturar arquivos.
- Ao criar ou remover um arquivo do site, atualize a lista em `arquivos.json`. O `npm test` avisa se ela estiver errada.

## Barra lateral

- Janelas largas: aberta, com ícones e nomes.
- Tablets, janelas médias e celular deitado: só ícones.
- Celular em pé: gaveta que abre pelo botão de menu. Na partida, as ações ficam embaixo, ao alcance do polegar.
- Celular deitado: na partida, cada ícone mostra o nome da ação.

Em "Novo jogo", o botão Começar fica sempre à vista no celular. Em pé e com pouca altura, as imagens viram uma fila que desliza.

A partida é um passo no histórico do navegador, então o botão Voltar do aparelho sai dela e volta ao menu.

A largura fica na variável `--lat`, no começo de `css/estilo.css`, e as páginas são escolhidas pelo endereço (`#jogar`, `#andamento`, `#historico`, `#recordes`, `#como-jogar`).

## Testes

```
npm test
```

Cobrem o corte das peças, as regras de encaixe, as dicas, o salvamento, o robô, o clique em peças empilhadas e o modo offline.

## Organização

| Arquivo | O que faz |
|---|---|
| `js/corte.js` | Geometria: corta a imagem em peças |
| `js/jogo.js` | Regras: posição, giro, encaixe, dica, salvar e restaurar |
| `js/robo.js` | O adversário simulado |
| `js/cenas.js` | As imagens e o preparo da foto |
| `js/desenho.js` | Figura, relevo e sombra de cada peça |
| `js/partida.js` | Câmera, bandeja, animação e relógio |
| `js/entrada.js` | Mouse, toque e teclado |
| `js/main.js` | Barra lateral, páginas, placar, diálogos e salvamento |
| `js/pwa.js`, `sw.js`, `arquivos.json`, `manifest.webmanifest` | Instalação e uso sem internet |
| `js/armazenamento.js`, `js/sons.js`, `js/util.js` | Apoio |

`corte.js`, `jogo.js` e `robo.js` não dependem do navegador, por isso são testados direto no Node.

Para criar uma imagem, escreva em `js/cenas.js` uma função que desenhe em 1600 × 1000 e inclua-a na lista `CENAS`.

## Bom saber

- O robô é uma simulação de ritmo. Ele não monta o quebra-cabeça de verdade.
- Partidas com dica não valem como vitória nem como recorde.
- Partidas com foto não ficam salvas para continuar depois, mas entram no histórico quando terminadas.
- O histórico guarda as 500 partidas mais novas. Recordes anteriores a ele aparecem como "Sem data".
- Com `?depurar` no endereço, o estado do jogo fica em `window.__qc`.
