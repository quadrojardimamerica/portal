/* ===== Discursos (arquivo próprio) =====
   Aba separada em arquivo próprio em 28/12/2026, melhoria nº 9
   (um código para cada aba, passo a passo), sem mudar a tela,
   os textos, as permissões nem os dados.

   Desenho de Camargo (27/12/2026): Congregações > Oradores >
   Discursos, tudo manual. Orador com privilégio de ancião ou
   servo ministerial, igual ao cadastro; presidente interno são
   os anciãos e servos da nossa congregação, do cadastro. A
   lista oficial dos discursos mora em lista-discursos.js e as
   congregações da região em congregacoes-regiao.js.

   O que continua compartilhado no index.html (núcleo): login e
   permissões, data e saveData() (dados em data.discursos, na
   mesma tabela de sempre), ui.disc, esc(), $(), canEdit() e
   render(). Este arquivo só é chamado depois que o núcleo
   carregou; nada aqui roda sozinho ao abrir a página. */

/* ----- Discursos (melhoria nº 5, desenho de Camargo em 27/12/2026) -----
   Organização em camadas: Congregações > Oradores > Discursos.
   Cada congregação tem vários oradores; cada orador tem vários
   discursos (número e tema). Orador registrado com privilégio de
   ancião ou servo ministerial, igual ao cadastro. Presidente é
   interno: anciãos e servos da nossa congregação, do cadastro.
   Dados em data.discursos; salvar pelo saveData() de sempre. */
function discursosData() {
  if (!data.discursos) data.discursos = { congregacoes: [], agenda: [] };
  if (!data.discursos.regiaoCadastrada && window.CONGREGACOES_REGIAO) {
    CONGREGACOES_REGIAO.forEach(function (item) {
      var existe = data.discursos.congregacoes.some(function (c) {
        return c.nome === item.nome && c.cidade === item.cidade;
      });
      if (!existe) data.discursos.congregacoes.push({
        id: novoIdDisc("cong"), nome: item.nome, cidade: item.cidade, oradores: []
      });
    });
    data.discursos.regiaoCadastrada = true;
    saveData();
  }
  if (!data.discursos.congregacoes) data.discursos.congregacoes = [];
  if (!data.discursos.agenda) data.discursos.agenda = [];
  return data.discursos;
}
function congById(id) {
  var found = null;
  discursosData().congregacoes.forEach(function (c) {
    if (c.id === id) found = c;
  });
  return found;
}
function oradorById(cong, id) {
  var found = null;
  (cong ? cong.oradores || [] : []).forEach(function (o) {
    if (o.id === id) found = o;
  });
  return found;
}
function novoIdDisc(prefixo) {
  return prefixo + "-" + Date.now().toString(36) + "-" +
    Math.random().toString(36).slice(2, 7);
}
function presidentesInternos() {
  return (data ? data.brothers : []).filter(function (b) {
    var p = b.privileges || [];
    return p.indexOf("anciao") >= 0 || p.indexOf("servo") >= 0;
  }).sort(function (a, b) {
    return String(a.name).localeCompare(String(b.name), "pt-BR");
  });
}
function renderDiscursos() {
  var d = ui.disc;
  var dados = discursosData();
  var html = "<h1>Discursos</h1>";
  if (d.notice)
    html += '<p class="notice" role="status">' + esc(d.notice) + "</p>";
  if (d.error)
    html += '<p class="errorbox" role="alert">' + esc(d.error) + "</p>";

  /* Nível 1: congregações */
  if (!d.congId) {
    html += '<p class="dim">Congregações com quem trocamos oradores. ' +
      "Toque numa congregação para ver os oradores dela.</p>";
    if (!dados.congregacoes.length)
      html += '<p class="notice">Nenhuma congregação ainda. ' +
        "Adicione a primeira no botão abaixo.</p>";
    dados.congregacoes.slice().sort(function (a, b) {
      return String(a.nome).localeCompare(String(b.nome), "pt-BR");
    }).forEach(function (c) {
      var qtd = (c.oradores || []).length;
      html += '<p><button type="button" class="btn block disc-cong" ' +
        'data-id="' + esc(c.id) + '">' + esc(c.nome) +
        ' <span class="dim">(' + qtd +
        (qtd === 1 ? " orador" : " oradores") + ")</span></button></p>";
    });
    if (canEdit()) {
      if (d.addCong) {
        html += '<div class="card"><label>Nome da congregação' +
          '<input id="disc-cong-nome" type="text" autocomplete="off" ' +
          'placeholder="Nome da congregação"></label>' +
          '<p><button type="button" class="btn primary" id="disc-cong-salvar">' +
          "Salvar congregação</button> " +
          '<button type="button" class="btn" id="disc-cong-cancelar">' +
          "Cancelar</button></p></div>";
      } else {
        html += '<p><button type="button" class="btn primary" ' +
          'id="disc-cong-add">Adicionar congregação</button></p>';
      }
    }
    return html;
  }

  var cong = congById(d.congId);
  if (!cong) { d.congId = null; return renderDiscursos(); }
  html += '<p><button type="button" class="btn" id="disc-voltar-cong">' +
    "← Congregações</button></p><h2>" + esc(cong.nome) + "</h2>";

  /* Nível 2: oradores da congregação */
  if (!d.oradorId) {
    html += '<p class="dim">Oradores desta congregação. Toque num ' +
      "orador para ver os discursos dele.</p>";
    var oradores = (cong.oradores || []).slice().sort(function (a, b) {
      return String(a.nome).localeCompare(String(b.nome), "pt-BR");
    });
    if (!oradores.length)
      html += '<p class="notice">Nenhum orador ainda nesta congregação.</p>';
    oradores.forEach(function (o) {
      var qtd = (o.discursos || []).length;
      var priv = o.privilegio === "anciao" ? "Ancião" :
        o.privilegio === "servo" ? "Servo ministerial" : "";
      html += '<p><button type="button" class="btn block disc-orador" ' +
        'data-id="' + esc(o.id) + '">' + esc(o.nome) +
        (priv ? ' <span class="chip c-' + esc(o.privilegio) + '">' +
          priv + "</span>" : "") +
        ' <span class="dim">(' + qtd +
        (qtd === 1 ? " discurso" : " discursos") + ")</span></button></p>";
    });
    if (canEdit()) {
      if (d.addOrador) {
        html += '<div class="card"><label>Nome do orador' +
          '<input id="disc-orador-nome" type="text" autocomplete="off">' +
          "</label><label>Privilégio" +
          '<select id="disc-orador-priv">' +
          '<option value="anciao">Ancião</option>' +
          '<option value="servo">Servo ministerial</option>' +
          "</select></label>" +
          '<p><button type="button" class="btn primary" id="disc-orador-salvar">' +
          "Salvar orador</button> " +
          '<button type="button" class="btn" id="disc-orador-cancelar">' +
          "Cancelar</button></p></div>";
      } else {
        html += '<p><button type="button" class="btn primary" ' +
          'id="disc-orador-add">Adicionar orador</button></p>';
      }
    }
    return html;
  }

  /* Nível 3: discursos do orador */
  var orador = oradorById(cong, d.oradorId);
  if (!orador) { d.oradorId = null; return renderDiscursos(); }
  var privLabel = orador.privilegio === "anciao" ? "Ancião" :
    orador.privilegio === "servo" ? "Servo ministerial" : "";
  html += '<p><button type="button" class="btn" id="disc-voltar-oradores">' +
    "← Oradores de " + esc(cong.nome) + "</button></p>" +
    "<h2>" + esc(orador.nome) +
    (privLabel ? ' <span class="chip c-' + esc(orador.privilegio) + '">' +
      privLabel + "</span>" : "") + "</h2>" +
    '<p class="dim">Discursos que este irmão faz.</p>';
  var lista = (orador.discursos || []).slice().sort(function (a, b) {
    return (Number(a.numero) || 0) - (Number(b.numero) || 0);
  });
  if (!lista.length)
    html += '<p class="notice">Nenhum discurso ainda para este orador.</p>';
  lista.forEach(function (dis) {
    html += '<div class="card"><strong>Nº ' + esc(dis.numero) +
      "</strong> — “" + esc(dis.tema) + "”</div>";
  });
  if (canEdit()) {
    if (d.addDiscurso) {
      html += '<div class="card"><label>Número do discurso' +
        '<input id="disc-numero" type="number" inputmode="numeric" min="1" ' +
        'list="disc-lista-numeros" placeholder="Ex.: 1"></label>' +
        '<datalist id="disc-lista-numeros">' +
        LISTA_DISCURSOS.map(function (item) {
          return '<option value="' + item.numero + '">' +
            esc(item.tema) + "</option>";
        }).join("") + "</datalist>" +
        '<label>Tema' +
        '<input id="disc-tema" type="text" autocomplete="off" ' +
        'placeholder="O tema vem sozinho pelo número"></label>' +
        '<p><button type="button" class="btn primary" id="disc-salvar">' +
        "Salvar discurso</button> " +
        '<button type="button" class="btn" id="disc-cancelar">' +
        "Cancelar</button></p></div>";
    } else {
      html += '<p><button type="button" class="btn primary" ' +
        'id="disc-add">Adicionar discurso</button></p>';
    }
  }
  return html;
}
function wireDiscursos() {
  var d = ui.disc;
  function rerender() { render(); }
  document.querySelectorAll(".disc-cong").forEach(function (btn) {
    btn.onclick = function () {
      d.congId = btn.getAttribute("data-id");
      d.oradorId = null; d.notice = ""; d.error = "";
      rerender();
    };
  });
  document.querySelectorAll(".disc-orador").forEach(function (btn) {
    btn.onclick = function () {
      d.oradorId = btn.getAttribute("data-id");
      d.notice = ""; d.error = "";
      rerender();
    };
  });
  var voltarCong = $("#disc-voltar-cong");
  if (voltarCong) voltarCong.onclick = function () {
    d.congId = null; d.oradorId = null; rerender();
  };
  var voltarOradores = $("#disc-voltar-oradores");
  if (voltarOradores) voltarOradores.onclick = function () {
    d.oradorId = null; rerender();
  };
  var addCong = $("#disc-cong-add");
  if (addCong) addCong.onclick = function () { d.addCong = true; rerender(); };
  var cancelarCong = $("#disc-cong-cancelar");
  if (cancelarCong) cancelarCong.onclick = function () {
    d.addCong = false; rerender();
  };
  var salvarCong = $("#disc-cong-salvar");
  if (salvarCong) salvarCong.onclick = function () {
    var nome = ($("#disc-cong-nome").value || "").trim();
    if (!nome) { d.error = "Escreva o nome da congregação."; rerender(); return; }
    discursosData().congregacoes.push({
      id: novoIdDisc("cong"), nome: nome, oradores: []
    });
    d.addCong = false; d.error = "";
    d.notice = "Congregação " + nome + " adicionada.";
    saveData(); rerender();
  };
  var addOrador = $("#disc-orador-add");
  if (addOrador) addOrador.onclick = function () {
    d.addOrador = true; rerender();
  };
  var cancelarOrador = $("#disc-orador-cancelar");
  if (cancelarOrador) cancelarOrador.onclick = function () {
    d.addOrador = false; rerender();
  };
  var salvarOrador = $("#disc-orador-salvar");
  if (salvarOrador) salvarOrador.onclick = function () {
    var cong = congById(d.congId);
    var nome = ($("#disc-orador-nome").value || "").trim();
    var priv = $("#disc-orador-priv").value;
    if (!nome) { d.error = "Escreva o nome do orador."; rerender(); return; }
    if (!cong.oradores) cong.oradores = [];
    cong.oradores.push({
      id: novoIdDisc("orador"), nome: nome, privilegio: priv, discursos: []
    });
    d.addOrador = false; d.error = "";
    d.notice = "Orador " + nome + " adicionado.";
    saveData(); rerender();
  };
  var addDiscurso = $("#disc-add");
  if (addDiscurso) addDiscurso.onclick = function () {
    d.addDiscurso = true; rerender();
  };
  var cancelarDiscurso = $("#disc-cancelar");
  if (cancelarDiscurso) cancelarDiscurso.onclick = function () {
    d.addDiscurso = false; rerender();
  };
  var campoNumero = $("#disc-numero");
  if (campoNumero) campoNumero.oninput = function () {
    var achado = null;
    LISTA_DISCURSOS.forEach(function (item) {
      if (String(item.numero) === campoNumero.value.trim()) achado = item;
    });
    if (achado) $("#disc-tema").value = achado.tema;
  };
  var salvarDiscurso = $("#disc-salvar");
  if (salvarDiscurso) salvarDiscurso.onclick = function () {
    var cong = congById(d.congId);
    var orador = oradorById(cong, d.oradorId);
    var numero = ($("#disc-numero").value || "").trim();
    var tema = ($("#disc-tema").value || "").trim();
    if (!numero || !tema) {
      d.error = "Escreva o número e o tema do discurso.";
      rerender(); return;
    }
    if (!orador.discursos) orador.discursos = [];
    orador.discursos.push({ numero: numero, tema: tema });
    d.addDiscurso = false; d.error = "";
    d.notice = "Discurso nº " + numero + " adicionado.";
    saveData(); rerender();
  };
}
