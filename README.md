# Lemniscata

**Equações para o Word, sem dores de cabeça.** Escreva a fórmula num painel ao lado do documento e insira-a
como uma equação do Word, que pode continuar a editar. É gratuito, não pede conta e as fórmulas não saem do
seu computador.

**➜ [Instalar a Lemniscata](https://franl08.github.io/lemniscata/)**

<img src="docs/img/painel.png" alt="O painel da Lemniscata com a fórmula resolvente" width="340">

## O que faz

- **Editor visual:** frações, raízes, expoentes, somatórios, integrais, limites, matrizes e letras gregas.
- **LaTeX:** pode escrever ou colar, e o editor visual acompanha.
- **Inserir no Word:** em linha, no meio do texto, ou em destaque, numa linha própria.
- **Copiar como imagem:** para colar em apresentações, mensagens ou onde quiser.
- **Aviso de erros:** se a fórmula estiver incompleta, diz o que falta em vez de inserir.

## Instalar

### Windows

1. Descarregue o [**Instalar-Lemniscata.cmd**](https://franl08.github.io/lemniscata/Instalar-Lemniscata.cmd)
   e faça duplo clique. Se o browser ou o Windows avisarem, escolha **Manter**, depois **Mais informações** e
   **Executar mesmo assim**. Não precisa de ser administrador.
2. Feche o Word, volte a abri-lo e abra um documento.
3. **Abra os Suplementos (Add-ins) e escolha Lemniscata.** O painel não aparece sozinho.
   - Microsoft 365: **Base** › **Suplementos**
   - Office 2016 a 2024: **Inserir** › **Os Meus Suplementos**

### Word na web e Mac

Descarregue o [manifest.xml](https://franl08.github.io/lemniscata/manifest.xml) e siga o
[guia de instalação](docs/guia-de-instalacao.pdf) (uma página).

## Usar

1. Clique no documento, onde quer a equação.
2. Abra o painel da Lemniscata.
3. Escreva a fórmula, use os botões ou cole LaTeX.
4. Escolha **Em linha** ou **Em destaque** e carregue em **Inserir no documento** (ou Ctrl+Enter).

Para mudar uma equação já inserida, clique nela: é uma equação normal do Word.

## Versões do Word

Testada no Word do **Microsoft 365**. Foi feita para funcionar também na web, no Mac e no Office 2016 a 2024,
mas essas versões ainda não foram experimentadas. No Office 2016 e 2019 pode aparecer um **modo simples**, com
botões, LaTeX e pré-visualização, sem editor visual nem cópia como imagem.

É preciso ligação à Internet para abrir o painel.

## Se algo falhar

- **Não encontro a Lemniscata:** procure em "Suplementos de programador" e confirme que fechou mesmo o Word
  depois de instalar.
- **Aparece uma versão antiga:** feche o Word, apague o conteúdo de `%LOCALAPPDATA%\Microsoft\Office\16.0\Wef`
  e volte a abrir.
- **A imagem não se copia:** o painel mostra-a; clique nela com o botão direito e escolha **Copiar imagem**.
- **Uma fórmula não é aceite:** a numeração (`\tag`), as linhas dentro de matrizes (`|`, `\hline`) e a química
  (`\ce`) não são suportadas. As cores são ignoradas.

## Privacidade

As fórmulas são tratadas no seu computador e não são enviadas para nenhum servidor. O painel é uma página
alojada no GitHub Pages e carrega o Office.js da Microsoft.

## Remover

No Windows, corra o [Remover-Lemniscata.cmd](https://franl08.github.io/lemniscata/Remover-Lemniscata.cmd).

---

[Para quem quer mexer no código](docs/desenvolvimento.md) · [Licenças](public/licencas.txt)
