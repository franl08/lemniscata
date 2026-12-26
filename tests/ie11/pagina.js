/* Corre dentro do Internet Explorer 11: só JavaScript antigo. */
(function () {
  var erros = [];
  // Cada passo aparece na saída do servidor, para se saber onde parou.
  function registar(texto) {
    var pedido = new XMLHttpRequest();
    pedido.open('GET', '/registo?' + encodeURIComponent(texto), false);
    pedido.send();
  }
  window.onerror = function (mensagem, ficheiro, linha, coluna) {
    var texto = mensagem + ' @ ' + ficheiro + ':' + linha + ':' + coluna;
    erros.push(texto);
    registar(texto);
  };
  registar('pagina aberta; modo ' + document.documentMode);

  var chamadas = [];
  function intervalo() {
    return {
      text: '',
      load: function () {},
      select: function () {},
      insertOoxml: function (ooxml) { chamadas.push(ooxml); return intervalo(); },
      paragraphs: { load: function () {}, items: [{ text: '', insertParagraph: function () { return intervalo(); } }] }
    };
  }
  window.Word = { run: function (fn) { return fn({ document: { getSelection: intervalo }, sync: function () { return window.Promise.resolve(); } }); } };
  window.Office = { HostType: { Word: 'Word' }, onReady: function (cb) { cb({ host: 'Word' }); } };

  function id(x) { return document.getElementById(x); }

  function terminar(falhas) {
    var div = document.createElement('div');
    div.id = 'resultado';
    var todas = falhas.concat(erros);
    div.innerText = (todas.length ? 'FALHOU\n' + todas.join('\n') : 'OK ' + window.CASOS.length + ' casos') +
      '\nmodo do documento: ' + document.documentMode + '\nendereco: ' + location.pathname + location.search;
    document.body.appendChild(div);
  }

  window.onload = function () {
    var falhas = [];
    registar('carregada; botoes: ' + (id('palette') ? id('palette').getElementsByTagName('button').length : 'sem paleta'));
    if (!id('palette') || !id('palette').getElementsByTagName('button').length) return terminar(['o painel simples não arrancou']);
    var i = 0;

    function esperar(condicao, depois, tentativas) {
      if (condicao()) return depois(true);
      if (tentativas <= 0) return depois(false);
      window.setTimeout(function () { esperar(condicao, depois, tentativas - 1); }, 50);
    }

    function proximo() {
      if (i >= window.CASOS.length) return erroNaoInsere();
      var caso = window.CASOS[i++];
      registar('caso ' + i + ' ' + caso.name);
      chamadas = [];
      id('mode-display').checked = caso.display;
      id('latex').value = caso.latex;
      id('insert').click();
      esperar(function () { return chamadas.length === 1 && !id('insert').disabled; }, function (ok) {
        if (!ok) falhas.push(caso.name + ': não inseriu (' + id('message').textContent + ')');
        else if (chamadas[0] !== caso.expected) falhas.push(caso.name + ': XML diferente do gerado em Node\n' + chamadas[0]);
        proximo();
      }, 100);
    }

    function erroNaoInsere() {
      chamadas = [];
      id('latex').value = '\\frac{1}{';
      id('insert').click();
      if (chamadas.length || id('message').className.indexOf('error') < 0) falhas.push('um erro não foi travado');
      botaoEPreVisualizacao();
    }

    function botaoEPreVisualizacao() {
      id('latex').value = '';
      id('palette').querySelector('[aria-label="Fra\u00e7\u00e3o"]').click();
      if (id('latex').value !== '\\frac{}{}') falhas.push('o botão da fração escreveu: ' + id('latex').value);
      esperar(function () { return id('preview').querySelector('.katex') !== null; }, function (ok) {
        if (!ok) falhas.push('sem pré-visualização');
        terminar(falhas);
      }, 60);
    }

    proximo();
  };
})();
