---
title: "Equações para Word: como instalar"
lang: pt-PT
---

Recebeu um ficheiro chamado **manifest.xml**. Guarde-o e siga os passos do **seu** Word (só um dos três).
Precisa de Microsoft 365 e de ligação à Internet. Alguns nomes de menus podem variar um pouco.

## Word na web (o mais simples)

1. Abra um documento em [office.com](https://office.com).
2. Separador **Base** › **Suplementos** › **Mais Definições**.
3. Escolha **Carregar o Meu Suplemento**, procure o **manifest.xml** e carregue em **Carregar**.

Se limpar os dados do browser, ou mudar de browser ou de computador, repita estes passos.

## Word para Windows

1. Crie a pasta `C:\SuplementosWord` e copie para lá o **manifest.xml**.
2. Clique na pasta com o botão direito › **Propriedades** › **Partilha** › **Partilhar**. Confirme o seu próprio
   utilizador e carregue em **Partilhar**. Copie o caminho de rede que aparece (começa por `\\`).
3. No Word: **Ficheiro** › **Opções** › **Centro de Fidedignidade** › **Definições do Centro de Fidedignidade** ›
   **Catálogos de Suplementos Fidedignos**.
4. Cole o caminho em **URL do Catálogo**, carregue em **Adicionar catálogo**, assinale **Mostrar no Menu** e
   confirme com **OK**. Feche e volte a abrir o Word.
5. **Base** › **Suplementos** › **Avançadas** › **PASTA PARTILHADA** › **Equações** › **Adicionar**.

## Word para Mac

1. No **Finder**, carregue em **Cmd + Shift + G** e cole:
   `~/Library/Containers/com.microsoft.Word/Data/Documents/`
2. Abra a pasta **wef** (se não existir, crie-a com esse nome) e copie para lá o **manifest.xml**.
3. Feche o Word por completo, volte a abri-lo e abra um documento.
4. **Base** › **Suplementos** › **Equações**.

## Como usar

1. Clique no documento, onde quer a equação.
2. Separador **Base** › **Escrever equação**.
3. Escreva a fórmula no editor, use os botões, ou cole LaTeX.
4. Escolha **Em linha** ou **Em destaque** e carregue em **Inserir no documento** (ou Ctrl+Enter).

A equação é uma equação normal do Word: pode clicar nela e alterá-la.
As fórmulas ficam no seu computador e não são enviadas para nenhum servidor.

**Se algo falhar:** feche e reabra o Word e confirme a ligação à Internet. Para remover o suplemento, no Mac
apague o ficheiro da pasta **wef**; no Windows retire o catálogo (passo 3) e apague o conteúdo de
`%LOCALAPPDATA%\Microsoft\Office\16.0\Wef`; na web limpe os dados do browser.
