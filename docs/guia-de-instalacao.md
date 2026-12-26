---
title: "Lemniscata, equações para Word: como instalar"
lang: pt-PT
---

Siga os passos do **seu** Word (só um dos três). Os ficheiros estão em
<https://franl08.github.io/lemniscata/>. Funciona com Microsoft 365 e com o Office 2016, 2019, 2021 ou 2024.
É preciso ligação à Internet. Alguns nomes de menus podem variar um pouco.

## Word para Windows

1. Descarregue o **Instalar-Lemniscata.cmd** (ou use o ficheiro que recebeu). Se o browser o bloquear, escolha **Manter**.
2. Faça duplo clique no ficheiro. Se o Windows mostrar um aviso, escolha **Executar**
   (ou **Mais informações** › **Executar mesmo assim**).
3. Feche o Word, se estiver aberto, volte a abri-lo e abra um documento.
4. **Abra os Suplementos (Add-ins) e escolha Lemniscata.** O painel não aparece sozinho.
    - Microsoft 365: separador **Base** › **Suplementos** › **Lemniscata**.
    - Office 2016 a 2024: separador **Inserir** › **Os Meus Suplementos** › **Lemniscata**.

Se não vir **Lemniscata**, procure em "Suplementos de programador".

## Word na web

1. Abra um documento em [office.com](https://office.com).
2. Separador **Base** › **Suplementos** › **Mais Definições**.
3. Escolha **Carregar o Meu Suplemento**, procure o ficheiro **manifest.xml** descarregado e carregue em **Carregar**.

Se limpar os dados do browser, ou mudar de browser ou de computador, repita estes passos.

## Word para Mac

1. No **Finder**, carregue em **Cmd + Shift + G** e cole:
   `~/Library/Containers/com.microsoft.Word/Data/Documents/`
2. Abra a pasta **wef** (se não existir, crie-a com esse nome) e copie para lá o **manifest.xml**.
3. Feche o Word por completo, volte a abri-lo e abra um documento.
4. **Base** › **Suplementos** › **Lemniscata**.

## Como usar

1. Clique no documento, onde quer a equação.
2. Abra o painel nos **Suplementos** (como no passo da instalação) ou, se já aparecer, no botão
   **Escrever equação** do separador **Base**.
3. Escreva a fórmula no editor, use os botões, ou cole LaTeX. Em versões antigas do Office aparece o **modo
   simples**: botões e LaTeX, com pré-visualização por baixo.
4. Escolha **Em linha** ou **Em destaque** e carregue em **Inserir no documento** (ou Ctrl+Enter).

A equação é uma equação normal do Word: pode clicar nela e alterá-la. Para a usar noutro programa, carregue em
**Copiar como imagem** (não existe no modo simples).
As fórmulas ficam no seu computador e não são enviadas para nenhum servidor.

**Se algo falhar:** feche e reabra o Word e confirme a ligação à Internet. **Para remover:** no Windows, execute o
**Remover-Lemniscata.cmd** (se o botão continuar, apague o conteúdo de `%LOCALAPPDATA%\Microsoft\Office\16.0\Wef`);
no Mac, apague o ficheiro da pasta **wef**; na web, limpe os dados do browser.
