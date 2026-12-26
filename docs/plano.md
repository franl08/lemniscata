# Plano e decisões

## Estrutura

    src/taskpane/      painel: interface, paleta de botões, sincronização editor ↔ LaTeX
    src/math/          LaTeX → MathML → OMML e validação (não usa o Office.js)
    src/word/          pacote OOXML e insertOoxml
    public/            ícones do friso e licenças
    manifest/          modelo do manifesto (o endereço é preenchido na compilação)
    scripts/           gera o manifesto e os ícones
    tests/             conversão, documento .docx e interface num browser
    .github/workflows/ publicação no GitHub Pages

## Fases

| Fase | Conteúdo | Estado |
| --- | --- | --- |
| 1 | Conversão para OMML e validação (RF4, RF5) | feito e testado sem Word |
| 2 | Painel, editor visual, LaTeX, botão no friso (RF1–RF3) | feito e testado com um Word simulado |
| 3 | Publicação e guia de instalação | publicado em https://franl08.github.io/lemniscata/ |
| 4 | Testes no Word real (critérios de aceitação) | **por fazer** |
| 5 | Favoritos (RF7); editar equação selecionada (RF8) | por fazer |

O "limpar" do RF6 já está incluído.

## Diferença em relação à arquitetura pedida

O documento previa MathLive → MathML → `mathml2omml`. Na prática:

- **O MathML vem do `temml`**, a partir do LaTeX do MathLive. O `temml` recusa LaTeX com erros
  (o MathLive aceita-o em silêncio), o que é necessário para o RF5.
- **O conversor MathML → OMML é próprio** (`src/math/mathml2omml.ts`). Nos testes, o `mathml2omml` 0.5.0
  deixava o operando do somatório vazio e escrevia os parênteses das matrizes como texto, que não cresce.

O MathLive continua a ser o editor visual, e tudo corre no browser.
