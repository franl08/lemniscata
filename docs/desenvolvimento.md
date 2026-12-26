# Lemniscata: desenvolvimento

Para quem mexe no código. Para instalar e usar, ver o [README](../README.md).

## Publicar

A página é publicada pelo GitHub Actions a cada push para `main`.

1. Uma única vez: **Settings → Pages → Source: GitHub Actions**.
2. No separador **Actions**, confirmar que "Publicar no GitHub Pages" terminou bem (se falhou por as
   Pages ainda não estarem ligadas, usar **Re-run all jobs**).
3. Enviar à outra pessoa o [guia de instalação](guia-de-instalacao.pdf). Os ficheiros de que precisa
   estão em https://franl08.github.io/lemniscata/.

No Windows, o instalador guarda o manifesto em `%LOCALAPPDATA%\Lemniscata` e regista-o em
`HKCU\Software\Microsoft\Office\16.0\WEF\Developer`, o mecanismo que as ferramentas de desenvolvimento
da Microsoft usam. Não precisa de administrador. Se não servir num computador, resta o método oficial da
[pasta partilhada](https://learn.microsoft.com/office/dev/add-ins/testing/create-a-network-shared-folder-catalog-for-task-pane-and-content-add-ins).

As atualizações seguintes chegam sozinhas, em geral poucos minutos depois do push. Só é preciso
reenviar o manifesto se ele mudar (nome, ícones, botão ou endereço).

## Versões do Word

| Versão | Painel | Como se abre |
| --- | --- | --- |
| Microsoft 365, 2021, 2024, web, Mac | editor visual | Suplementos (Add-ins); o botão no friso pode só surgir depois |
| 2016/2019 de retalho | editor visual com o WebView2 instalado; senão, modo simples | Suplementos (Add-ins) |
| 2016/2019 de volume | modo simples | Inserir › Os Meus Suplementos |

O painel deteta o motor sozinho (`taskpane.html` passa para `classico.html`), e também se pode escolher o
modo simples numa ligação ao fundo do painel. Base: documentação da Microsoft sobre
[webviews](https://learn.microsoft.com/office/dev/add-ins/concepts/browsers-used-by-office-web-add-ins) e
[requirement sets](https://learn.microsoft.com/javascript/api/requirement-sets/common/add-in-commands-requirement-sets).
O motor do IE11 é testado no GitHub Actions; nenhuma versão do Word é testada automaticamente.

## Desenvolvimento

Precisa de Node 22.18 ou mais recente.

    npm ci
    npm run dev        # painel em http://localhost:5173/taskpane.html (sem Word não insere)
    npm test           # conversão e validação
    npm run build      # gera dist/ (BASE_URL define o endereço que vai no manifesto)
    npm run test:docx  # gera tests/out/equacoes.docx para abrir no Word
    npm run test:ui    # interface num browser com Word simulado (precisa de Playwright e do build)

## Verificar no Word (critérios de aceitação)

Funciona no Word do Microsoft 365 (testado à mão). Os pontos abaixo não foram verificados um a um, e as
outras versões não foram testadas num Word real.

- [ ] O botão "Escrever equação" aparece no separador Base e abre o painel em menos de 3 segundos.
- [ ] Inserir a fórmula resolvente: `x=\frac{-b\pm\sqrt{b^2-4ac}}{2a}`
- [ ] Inserir uma matriz 3×3: botão "Matriz 3×3" em "Matrizes".
- [ ] Inserir um integral definido: `\int_0^1 x^2\,dx=\frac{1}{3}`
- [ ] Clicar em cada equação e alterá-la com o editor do próprio Word.
- [ ] Gravar, fechar, reabrir: as equações mantêm-se.
- [ ] Inserir **duas equações em linha no mesmo parágrafo** e recarregar. Há um relato de 2020 de falhas
      no Word na web neste caso ([office-js 1448](https://github.com/OfficeDev/office-js/issues/1448)),
      sem correção confirmada.
- [ ] Inserir em destaque com o cursor no fim de uma linha com texto, e numa linha vazia.
- [ ] A outra pessoa instala seguindo apenas o guia.

Como alternativa para os testes de gravação e edição, `npm run test:docx` gera um documento com todas
as fórmulas de teste.

## Comportamento a conhecer

- Em destaque, se a linha do cursor tiver texto, a equação vai para um parágrafo novo a seguir.
- Em linha, numa linha vazia, acrescenta-se um espaço a seguir para o Word não a centrar.
- Não suportado (o painel avisa): numeração `\tag`, linhas dentro de matrizes (`|`, `\hline`),
  química `\ce`, e `\\` fora de um ambiente.
- As cores (`\color`) são ignoradas.

## Copiar como imagem

O MathLive continua a ser o editor; para a imagem, o MathJax (carregado só ao carregar no botão) desenha a
fórmula em SVG com traçados, que passa para um PNG de fundo branco num `canvas`. Se o Word não deixar escrever
na área de transferência, o painel mostra a imagem para copiar à mão. Não existe no modo simples.
