/* ===== Cadastro de Privilégios (arquivo próprio) =====
   Aba separada em arquivo próprio em 28/12/2026, melhoria nº 9
   (um código para cada aba, passo a passo), a pedido de Camargo,
   sem mudar a tela, os textos, as permissões nem os dados.

   Este arquivo guarda a tela do Cadastro de Privilégios dos
   Irmãos e as ajudinhas que as outras abas usam para ler o
   cadastro (privilégio, aptidão azul/vermelha e ordem dos
   irmãos). Os dados continuam em data.brothers, na mesma tabela
   de sempre, e salvar continua pelo saveData() do núcleo.

   O que continua compartilhado no index.html (núcleo): login e
   permissões (Camargo edita; Adriano só visualiza esta aba),
   PRIVILEGES, APTITUDES, data e saveData(), ui.cad, esc(), $(),
   canEdit() e render(). Este arquivo só é chamado depois que o
   núcleo carregou; nada aqui roda sozinho ao abrir a página. */

/* ----- Cadastro de Privilégios ----- */
function privilegeOf(key) {
  for (var i = 0; i < PRIVILEGES.length; i++)
    if (PRIVILEGES[i].key === key) return PRIVILEGES[i];
  return null;
}
function privilegeLabel(person, key) {
  var p = privilegeOf(key);
  if (!p) return key;
  return person.sexo === "irma" && p.labelIrma ? p.labelIrma : p.label;
}
function availablePrivileges(person) {
  return person.sexo === "irma"
    ? PRIVILEGES.filter(function (p) {
        return ["pioneiro", "publicador", "publicador-nao-batizado"].indexOf(p.key) >= 0;
      })
    : PRIVILEGES;
}
function sortedBrothers() {
  var order = {};
  PRIVILEGES.forEach(function (p, i) { order[p.key] = i; });
  return (data ? data.brothers.slice() : []).sort(function (a, b) {
    function first(p) {
      return p.privileges && p.privileges.length
        ? Math.min.apply(null, p.privileges.map(function (k) { return order[k]; }))
        : 5;
    }
    if (first(a) !== first(b)) return first(a) - first(b);
    return String(a.name).localeCompare(String(b.name), "pt-BR");
  });
}
function brotherById(id) {
  var found = null;
  (data ? data.brothers : []).forEach(function (b) { if (b.id === id) found = b; });
  return found;
}
function privChips(person) {
  if (!person.privileges || !person.privileges.length)
    return '<span class="chip none">Sem privilégio</span>';
  return person.privileges.map(function (k) {
    return '<span class="chip c-' + k + '">' + esc(privilegeLabel(person, k)) + "</span>";
  }).join(" ");
}
/* Selinho único da lista limpa (desenho de Camargo, 31/12/2026):
   só o privilégio principal, o primeiro na ordem do cadastro. */
function mainPrivChip(person) {
  var key = null;
  PRIVILEGES.forEach(function (p) {
    if (!key && person.privileges && person.privileges.indexOf(p.key) >= 0)
      key = p.key;
  });
  if (!key) return bonequinhoHtml(person) +
    '<span class="chip none">Sem privilégio</span>';
  return bonequinhoHtml(person) +
    '<span class="chip c-' + key + '">' +
    esc(privilegeLabel(person, key)) + "</span>";
}
function aptitudeTags(person) {
  var has = person.aptitudes || [];
  return APTITUDES.filter(function (a) { return has.indexOf(a.key) >= 0; })
    .map(function (a) { return '<span class="tag">' + esc(a.label) + "</span>"; })
    .join("");
}
var FILTERS_IRMAOS = [
  { key: "todos", label: "Todos" }, { key: "sem", label: "Sem privilégio" },
  { key: "anciao", label: "Anciãos" }, { key: "servo", label: "Servos ministeriais" },
  { key: "pioneiro", label: "Pioneiros" }, { key: "publicador", label: "Publicadores" },
  { key: "publicador-nao-batizado", label: "Publicadores não batizados" }
];
var FILTERS_IRMAS = [
  { key: "todos", label: "Todas" }, { key: "sem", label: "Sem privilégio" },
  { key: "pioneiro", label: "Pioneiras" }, { key: "publicador", label: "Publicadoras" },
  { key: "publicador-nao-batizado", label: "Publicadoras não batizadas" }
];
function renderCadastro() {
  var cad = ui.cad;
  var brothers = sortedBrothers();
  var selected = cad.selectedId != null ? brotherById(cad.selectedId) : null;
  if (selected) return renderPerson(selected);
  var isIrma = cad.listType === "irma";
  var inList = brothers.filter(function (b) { return b.sexo === cad.listType; });
  var countIrmaos = brothers.filter(function (b) { return b.sexo === "irmao"; }).length;
  var countIrmas = brothers.filter(function (b) { return b.sexo === "irma"; }).length;
  var sem = inList.filter(function (b) {
    return !b.privileges || b.privileges.length === 0;
  }).length;
  var q = normalizeName(cad.search);
  var visible = inList.filter(function (b) {
    if (cad.filter === "sem" && b.privileges && b.privileges.length) return false;
    if (cad.filter !== "todos" && cad.filter !== "sem" &&
        (!b.privileges || b.privileges.indexOf(cad.filter) < 0)) return false;
    if (q && normalizeName(b.name).indexOf(q) < 0) return false;
    return true;
  });
  var searchActive = cad.search.trim() !== "" || cad.filter !== "todos";
  /* Tela limpa (desenho de Camargo, aprovado em 31/12/2026): abre
     com as informações ocultas — só os botões em cima e a lista
     um por linha, nome e selinho, para passar os olhos. */
  var hideInfo = cad.hideInfo !== false;
  /* Além de ocultar as informações, Camargo pediu outro botão
     para esconder a lista inteira de nomes (31/12/2026). */
  var hidePeople = cad.hidePeople === true;
  var html = "<h1>Cadastro de Privilégios dos Irmãos</h1>";
  html += '<div class="cad-top">' +
    '<div class="toggle2" role="group" aria-label="Irmãos ou irmãs">' +
    '<button type="button" id="list-irmaos" aria-pressed="' + !isIrma +
    '">Irmãos (' + countIrmaos + ")</button>" +
    '<button type="button" id="list-irmas" aria-pressed="' + isIrma +
    '">Irmãs (' + countIrmas + ")</button></div>";
  html += "</div>";
  if (inList.length === 0) {
    html += '<p class="dim">' + (isIrma
      ? "Nenhuma irmã cadastrada ainda." : "Nenhum irmão cadastrado ainda.") + "</p>";
  }
  /* Quantidades por privilégio somando irmãos e irmãs juntos, todos
     os botãozinhos sempre à vista; tocar filtra a lista aberta.
     Na lista das irmãs entram só os privilégios delas. */
  var shortPlural = isIrma
    ? { "pioneiro": "Pioneiras", "publicador": "Publicadoras",
        "publicador-nao-batizado": "Não batizadas" }
    : { "anciao": "Anciãos", "servo": "Servos", "pioneiro": "Pioneiros",
        "publicador": "Publicadores",
        "publicador-nao-batizado": "Não batizados" };
  html += '<div class="counts" role="group" aria-label="Quantidades por privilégio">';
  PRIVILEGES.forEach(function (p) {
    if (!shortPlural[p.key]) return;
    var count = brothers.filter(function (b) {
      return b.privileges && b.privileges.indexOf(p.key) >= 0;
    }).length;
    var active = cad.filter === p.key;
    html += '<button type="button" class="countbtn c-' + p.key +
      '" data-filter="' + p.key + '" aria-pressed="' + active +
      '" aria-label="' + esc(p.plural) + ": " + count + ". " +
      (active ? "Mostrando só este privilégio; toque para ver todos."
              : "Toque para mostrar só este privilégio.") + '">' +
      bonequinhoCategoriaHtml(isIrma && p.key === "pioneiro"
        ? "pioneira"
        : isIrma && p.key === "publicador" ? "publicadora"
        : isIrma && p.key === "publicador-nao-batizado"
          ? "nao-batizada" : p.key) +
      esc(shortPlural[p.key]) + " (" + count + ")</button>";
  });
  html += '<button type="button" class="countbtn filtrar" id="search-toggle" aria-expanded="' +
    cad.showSearch + '">' + (cad.showSearch ? "Fechar filtro"
      : searchActive ? "Filtrar (ativo)" : "Filtrar") + "</button></div>";
  html += '<button type="button" class="hidebox" id="hide-toggle" role="switch" ' +
    'aria-checked="' + hideInfo + '">' +
    '<span class="hidebox-text"><b>Ocultar informações</b>' +
    '<span>Esconde as funções e aptidões de cada um</span></span>' +
    '<span class="switch' + (hideInfo ? " on" : "") + '" aria-hidden="true">' +
    '<span class="knob"></span></span></button>';
  html += '<button type="button" class="hidebox" id="hide-people-toggle" ' +
    'role="switch" aria-checked="' + hidePeople + '">' +
    '<span class="hidebox-text"><b>' +
    (isIrma ? "Ocultar as irmãs" : "Ocultar os irmãos") + "</b>" +
    '<span>Esconde a lista inteira de nomes</span></span>' +
    '<span class="switch' + (hidePeople ? " on" : "") + '" aria-hidden="true">' +
    '<span class="knob"></span></span></button>';
  if (cad.filter !== "todos" && cad.filter !== "sem") {
    html += '<p class="dim" role="status">Mostrando só ' +
      esc(privilegeOf(cad.filter).plural) + ". Toque no botão de novo para ver " +
      (isIrma ? "todas" : "todos") + ".</p>";
  }
  if (sem > 0) {
    html += '<p class="notice" role="status">' + sem + (isIrma
      ? (sem === 1 ? " irmã ainda está" : " irmãs ainda estão")
      : (sem === 1 ? " irmão ainda está" : " irmãos ainda estão")) +
      " sem privilégio definido.</p>";
  }
  if (canEdit() && cad.showAdd) html += renderAddForm(isIrma);
  if (cad.notice) html += '<p role="status" class="mt"><b>' + esc(cad.notice) + "</b></p>";
  if (cad.error) html += '<p role="alert" class="errorbox">' + esc(cad.error) + "</p>";
  if (cad.showSearch) {
    html += '<div class="panel">' +
      '<input class="searchbox" id="cad-search" type="search" aria-label="' +
      (isIrma ? "Buscar irmã pelo nome" : "Buscar irmão pelo nome") +
      '" placeholder="Buscar pelo nome…" value="' + esc(cad.search) + '">' +
      '<div class="rowflex mt" role="group" aria-label="Filtrar por privilégio">';
    (isIrma ? FILTERS_IRMAS : FILTERS_IRMAOS).forEach(function (f) {
      html += '<button type="button" class="filterbtn" data-filter2="' + f.key +
        '" aria-pressed="' + (cad.filter === f.key) + '">' + esc(f.label) + "</button>";
    });
    html += "</div>";
    if (searchActive)
      html += '<p><button type="button" class="btn small" id="clear-search">' +
        "Limpar busca e filtro</button></p>";
    html += "</div>";
  }
  if (hidePeople && inList.length) {
    html += '<p class="dim mt" role="status">Lista de nomes oculta. ' +
      "Desligue “" + (isIrma ? "Ocultar as irmãs" : "Ocultar os irmãos") +
      "” para mostrar.</p>";
  } else if (inList.length && visible.length === 0) {
    html += '<p class="dim mt">' + (isIrma
      ? "Nenhuma irmã encontrada com essa busca ou esse filtro."
      : "Nenhum irmão encontrado com essa busca ou esse filtro.") + "</p>";
  } else if (visible.length) {
    if (hideInfo) {
      /* Um por linha: bolinha colorida, nome e selinho do privilégio
         principal. Tocar na linha abre os detalhes. */
      html += '<ul class="people compact">';
      visible.forEach(function (b) {
        html += '<li><button type="button" class="person-row" data-person="' +
          esc(b.id) + '" aria-label="Abrir cadastro de ' + esc(b.name) + '">' +
          mainPrivChip(b).replace('<span class="chip', '<span class="row-name">' +
            esc(b.name) + '</span><span class="chip') +
          "</button></li>";
      });
      html += "</ul>";
    } else {
      html += '<ul class="people">';
      visible.forEach(function (b) {
        html += "<li>" +
          '<div class="person-head">' + bonequinhoHtml(b) +
          '<span class="name">' + esc(b.name) + "</span>" +
          "<span>" + privChips(b) + "</span>" +
          '<button type="button" class="btn small" data-person="' + esc(b.id) +
          '" aria-label="Abrir cadastro de ' + esc(b.name) + '">Abrir ›</button></div>' +
          ((b.aptitudes && b.aptitudes.length)
            ? '<div class="tags">' + aptitudeTags(b) + "</div>" : "") +
          "</li>";
      });
      html += "</ul>";
    }
  }
  html += legendaBonequinhosHtml();
  return html;
}
function renderAddForm(isIrma) {
  var cad = ui.cad;
  var html = '<div class="panel"><div class="rowflex" role="group" aria-label="Como adicionar">' +
    '<button type="button" class="filterbtn" id="add-mode-um" aria-pressed="' +
    (cad.addMode === "um") + '">Um de cada vez</button>' +
    '<button type="button" class="filterbtn" id="add-mode-varios" aria-pressed="' +
    (cad.addMode === "varios") + '">Vários de uma vez</button></div>';
  if (cad.addMode === "um") {
    html += '<form id="add-one" class="rowflex mt">' +
      '<input class="textinput" id="add-name" aria-label="' +
      (isIrma ? "Nome da irmã" : "Nome do irmão") + '" placeholder="' +
      (isIrma ? "Nome completo da irmã" : "Nome completo do irmão") + '">' +
      '<button type="submit" class="btn primary">Adicionar</button></form>';
  } else {
    html += '<form id="add-many" class="mt">' +
      '<label for="add-names"><b>Cole a lista de nomes, um por linha</b></label>' +
      '<textarea class="textinput" id="add-names" rows="8" placeholder="' +
      (isIrma ? "Nome da primeira irmã" : "Nome do primeiro irmão") + '"></textarea>' +
      '<p><button type="submit" class="btn primary">Adicionar todos</button></p></form>';
  }
  return html + "</div>";
}
function renderPerson(person) {
  var cad = ui.cad;
  var isIrma = person.sexo === "irma";
  var edit = canEdit();
  var privs = (person.privileges || []).map(function (k) {
    return '<span class="p-' + k + '">' + esc(privilegeLabel(person, k)) + "</span>";
  }).join(" · ");
  var html = "<h1>Cadastro de Privilégios dos Irmãos</h1>" +
    '<p><button type="button" class="btn" id="person-back">← Voltar para a lista</button></p>' +
    '<section class="detail"><div class="detail-head">' +
    bonequinhoHtml(person, "grande") +
    "<div><h2>" + esc(person.name) + "</h2>" +
    '<p class="privs">' + (privs || '<span class="dim">Sem privilégio definido</span>') + "</p></div></div>";
  if (cad.error) html += '<p role="alert" class="errorbox">' + esc(cad.error) + "</p>";
  html += "<h3>Privilégios</h3>";
  if (edit) {
    html += '<p class="dim">Toque nas etiquetinhas para marcar. Dá para marcar ' +
      "mais de um ao mesmo tempo" + (isIrma
        ? ": uma pioneira também é publicadora."
        : ": um ancião também pode ser pioneiro e também é publicador.") + "</p>" +
      '<div class="tags" role="group" aria-label="Privilégios de ' + esc(person.name) + '">';
    availablePrivileges(person).forEach(function (p) {
      var has = (person.privileges || []).indexOf(p.key) >= 0;
      html += '<button type="button" class="chip c-' + p.key + '" data-priv="' + p.key +
        '" aria-pressed="' + has + '">' + (has ? "✓ " : "") +
        esc(privilegeLabel(person, p.key)) + "</button>";
    });
    html += "</div>";
  } else {
    html += '<div class="tags">' + privChips(person) + "</div>";
  }
  html += "<h3>Aptidões</h3>" +
    '<p class="dim">Etiqueta <span class="c-blue">azul</span>: pode fazer. ' +
    'Etiqueta <span class="c-red">vermelha</span>: não pode fazer.' +
    (edit ? " Toque numa etiqueta para trocar." : "") + "</p>" +
    "<p><b>" + ((person.aptitudes || []).length === 0
      ? "Ainda não pode fazer nenhuma das 14."
      : "Pode fazer " + person.aptitudes.length + " de 14.") + "</b></p>";
  if (edit) {
    html += '<div class="tags" role="group" aria-label="Aptidões de ' + esc(person.name) + '">';
    APTITUDES.forEach(function (a) {
      var can = (person.aptitudes || []).indexOf(a.key) >= 0;
      html += '<button type="button" class="tag ' + (can ? "can" : "cannot") +
        '" data-apt="' + a.key + '" aria-pressed="' + can + '">' +
        (can ? "✓ " : "✕ ") + esc(a.label) + "</button>";
    });
    html += "</div>";
  } else {
    html += '<div class="tags">';
    APTITUDES.forEach(function (a) {
      var can = (person.aptitudes || []).indexOf(a.key) >= 0;
      html += '<span class="tag' + (can ? "" : " no") + '">' +
        (can ? "✓ " : "✕ ") + esc(a.label) + "</span>";
    });
    html += "</div>";
  }
  if (edit) {
    html += '<div class="rowflex mt">';
    if (cad.editingName) {
      html += '<form id="rename-form" class="rowflex">' +
        '<input class="textinput" id="rename-input" aria-label="Novo nome de ' +
        esc(person.name) + '" value="' + esc(person.name) + '">' +
        '<button type="submit" class="btn primary">Salvar nome</button>' +
        '<button type="button" class="btn" id="rename-cancel">Cancelar</button></form>';
    } else {
      html += '<button type="button" class="btn" id="rename-open">Corrigir nome</button>';
    }
    html += '<button type="button" class="btn" id="swap-list">' +
      (isIrma ? "Passar para a lista dos irmãos" : "Passar para a lista das irmãs") +
      "</button>";
    if (cad.confirmDelete) {
      html += '<span class="small-text"><b>Excluir ' + esc(person.name) +
        ' do cadastro?</b></span>' +
        '<button type="button" class="btn danger" id="delete-yes">Sim, excluir</button>' +
        '<button type="button" class="btn" id="delete-no">Não excluir</button>';
    } else {
      html += '<button type="button" class="btn" id="delete-open" ' +
        'style="color:var(--red)">Excluir do cadastro</button>';
    }
    html += "</div>";
  }
  return html + "</section>";
}
function nextBrotherId() {
  var max = 0;
  data.brothers.forEach(function (b) { if (b.id > max) max = b.id; });
  return max + 1;
}
function wireCadastro() {
  var cad = ui.cad;
  var back = $("#person-back");
  if (back) {
    back.onclick = function () {
      cad.selectedId = null; cad.error = ""; cad.editingName = false;
      cad.confirmDelete = false; render();
    };
    wirePerson();
    return;
  }
  var bi = $("#list-irmaos"), ba = $("#list-irmas");
  if (bi) bi.onclick = function () { cad.listType = "irmao"; cad.filter = "todos"; cad.notice = ""; render(); };
  if (ba) ba.onclick = function () { cad.listType = "irma"; cad.filter = "todos"; cad.notice = ""; render(); };
  Array.prototype.forEach.call(document.querySelectorAll("[data-filter]"),
    function (btn) {
      btn.onclick = function () {
        var f = btn.getAttribute("data-filter");
        cad.filter = cad.filter === f ? "todos" : f;
        render();
      };
    });
  Array.prototype.forEach.call(document.querySelectorAll("[data-filter2]"),
    function (btn) {
      btn.onclick = function () { cad.filter = btn.getAttribute("data-filter2"); render(); };
    });
  var hideToggle = $("#hide-toggle");
  if (hideToggle) hideToggle.onclick = function () {
    cad.hideInfo = cad.hideInfo === false; render();
  };
  var hidePeopleToggle = $("#hide-people-toggle");
  if (hidePeopleToggle) hidePeopleToggle.onclick = function () {
    cad.hidePeople = cad.hidePeople !== true; render();
  };
  var addToggle = $("#add-toggle");
  if (addToggle) addToggle.onclick = function () {
    cad.showAdd = !cad.showAdd; cad.error = ""; render();
  };
  var searchToggle = $("#search-toggle");
  if (searchToggle) searchToggle.onclick = function () {
    cad.showSearch = !cad.showSearch; render();
    var s = $("#cad-search"); if (s) s.focus();
  };
  var clearSearch = $("#clear-search");
  if (clearSearch) clearSearch.onclick = function () {
    cad.search = ""; cad.filter = "todos"; render();
  };
  var search = $("#cad-search");
  if (search) {
    search.addEventListener("input", function () {
      cad.search = search.value;
      var pos = search.selectionStart;
      render();
      var again = $("#cad-search");
      if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) {} }
    });
  }
  var modeUm = $("#add-mode-um"), modeVarios = $("#add-mode-varios");
  if (modeUm) modeUm.onclick = function () { cad.addMode = "um"; render(); };
  if (modeVarios) modeVarios.onclick = function () { cad.addMode = "varios"; render(); };
  var addOne = $("#add-one");
  if (addOne) addOne.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("#add-name").value.trim();
    var isIrma = cad.listType === "irma";
    if (!name) {
      cad.error = isIrma ? "Escreva o nome da irmã antes de adicionar."
        : "Escreva o nome do irmão antes de adicionar.";
      render(); return;
    }
    if (data.brothers.some(function (b) { return normalizeName(b.name) === normalizeName(name); })) {
      cad.error = "“" + name + "” já está no cadastro."; render(); return;
    }
    data.brothers.push({ id: nextBrotherId(), name: name, sexo: cad.listType,
      privileges: [], privilege: null, aptitudes: [] });
    cad.error = "";
    cad.notice = name + " entrou no cadastro. Agora marque os privilégios " +
      (isIrma ? "dela" : "dele") + " na lista, tocando no nome " +
      (isIrma ? "dela" : "dele") + ".";
    mutateAndSave();
  });
  var addMany = $("#add-many");
  if (addMany) addMany.addEventListener("submit", function (e) {
    e.preventDefault();
    var names = $("#add-names").value.split("\n")
      .map(function (n) { return n.trim(); }).filter(Boolean);
    if (!names.length) { cad.error = "Cole pelo menos um nome, um por linha."; render(); return; }
    var known = {};
    data.brothers.forEach(function (b) { known[normalizeName(b.name)] = true; });
    var added = 0, skipped = [];
    names.forEach(function (name) {
      var key = normalizeName(name);
      if (known[key]) { skipped.push(name); return; }
      known[key] = true;
      data.brothers.push({ id: nextBrotherId(), name: name, sexo: cad.listType,
        privileges: [], privilege: null, aptitudes: [] });
      added++;
    });
    var isIrma = cad.listType === "irma";
    cad.error = "";
    cad.notice = (isIrma
      ? (added === 1 ? "1 irmã adicionada." : added + " irmãs adicionadas.")
      : (added === 1 ? "1 irmão adicionado." : added + " irmãos adicionados.")) +
      (skipped.length ? " Já estavam no cadastro e foram pulados: " +
        skipped.join(", ") + "." : "");
    mutateAndSave();
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-person]"),
    function (btn) {
      btn.onclick = function () {
        cad.selectedId = Number(btn.getAttribute("data-person"));
        cad.error = ""; cad.editingName = false; cad.confirmDelete = false;
        render(); window.scrollTo(0, 0);
      };
    });
}
function wirePerson() {
  var cad = ui.cad;
  var person = brotherById(cad.selectedId);
  if (!person || !canEdit()) return;
  Array.prototype.forEach.call(document.querySelectorAll("[data-priv]"),
    function (btn) {
      btn.onclick = function () {
        var key = btn.getAttribute("data-priv");
        var has = (person.privileges || []).indexOf(key) >= 0;
        var set = {};
        (person.privileges || []).forEach(function (k) { set[k] = true; });
        if (has) delete set[key]; else set[key] = true;
        person.privileges = PRIVILEGES.map(function (p) { return p.key; })
          .filter(function (k) { return set[k]; });
        person.privilege = person.privileges[0] || null;
        cad.error = "";
        mutateAndSave();
      };
    });
  Array.prototype.forEach.call(document.querySelectorAll("[data-apt]"),
    function (btn) {
      btn.onclick = function () {
        var key = btn.getAttribute("data-apt");
        var can = (person.aptitudes || []).indexOf(key) >= 0;
        var set = {};
        (person.aptitudes || []).forEach(function (k) { set[k] = true; });
        if (can) delete set[key]; else set[key] = true;
        person.aptitudes = APTITUDES.map(function (a) { return a.key; })
          .filter(function (k) { return set[k]; });
        cad.error = "";
        mutateAndSave();
      };
    });
  var renameOpen = $("#rename-open");
  if (renameOpen) renameOpen.onclick = function () {
    cad.editingName = true; render();
    var input = $("#rename-input"); if (input) { input.focus(); input.select(); }
  };
  var renameCancel = $("#rename-cancel");
  if (renameCancel) renameCancel.onclick = function () {
    cad.editingName = false; cad.error = ""; render();
  };
  var renameForm = $("#rename-form");
  if (renameForm) renameForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("#rename-input").value.trim();
    if (!name) { cad.error = "O nome não pode ficar vazio."; render(); return; }
    if (data.brothers.some(function (b) {
      return b.id !== person.id && normalizeName(b.name) === normalizeName(name);
    })) {
      cad.error = "Já existe alguém chamado “" + name + "” no cadastro.";
      render(); return;
    }
    person.name = name;
    cad.editingName = false; cad.error = "";
    mutateAndSave();
  });
  var swap = $("#swap-list");
  if (swap) swap.onclick = function () {
    person.sexo = person.sexo === "irma" ? "irmao" : "irma";
    if (person.sexo === "irma") {
      person.privileges = (person.privileges || []).filter(function (k) {
        return ["pioneiro", "publicador", "publicador-nao-batizado"].indexOf(k) >= 0;
      });
      person.privilege = person.privileges[0] || null;
    }
    cad.listType = person.sexo;
    mutateAndSave();
  };
  var delOpen = $("#delete-open");
  if (delOpen) delOpen.onclick = function () { cad.confirmDelete = true; render(); };
  var delNo = $("#delete-no");
  if (delNo) delNo.onclick = function () { cad.confirmDelete = false; render(); };
  var delYes = $("#delete-yes");
  if (delYes) delYes.onclick = function () {
    var name = person.name;
    data.brothers = data.brothers.filter(function (b) { return b.id !== person.id; });
    /* As partes que estavam com essa pessoa voltam a ficar em branco. */
    var fields = ["brotherId", "brother2Id", "brotherBId", "brotherB2Id",
      "brotherCId", "brotherC2Id"];
    data.weeks.forEach(function (w) {
      w.parts.forEach(function (p) {
        fields.forEach(function (f) { if (p[f] === person.id) p[f] = null; });
      });
    });
    ensureDataShape(data);
    data.mechanical = data.mechanical.filter(function (a) {
      return a.brotherId !== person.id;
    });
    cad.selectedId = null; cad.confirmDelete = false;
    cad.notice = name + " saiu do cadastro.";
    mutateAndSave();
  };
}
