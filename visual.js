/* ===== Padrão visual de todas as abas (31/12/2026) =====
   Desenho aprovado por Camargo na prévia dos bonequinhos 3D
   modernos: mesma barra de topo verde, mesma busca, mesmo botão
   verde de adicionar com bonequinho, modo claro e modo escuro
   com os ícones 3D do sol e da lua do aplicativo Territórios
   (os mesmos arquivos, sem recriar), cornetinha do Territórios
   na barra e bonequinhos 3D por categoria nas cores certas.
   A preferência de tema usa a mesma chave do Territórios
   (territorios-tema-v1): quem escolhe claro ou escuro num
   aplicativo vale para o outro, no mesmo aparelho. */

/* Bonequinho 3D de cada categoria (o mesmo por categoria, não um
   avatar por irmão), com figurinha de irmão e de irmã em todas
   as categorias que têm os dois (pioneiro/pioneira, publicador/
   publicadora e não batizado/não batizada), para não dar a
   impressão de que só existe homem — reparo de Camargo em
   31/12/2026, valendo em todos os campos, não só no Cadastro. */
var BONEQUINHOS = {
  "anciao": "assets/bonequinhos/anciao.png",
  "servo": "assets/bonequinhos/servo.png",
  "pioneiro": "assets/bonequinhos/pioneiro.png",
  "pioneira": "assets/bonequinhos/pioneira.png",
  "publicador": "assets/bonequinhos/publicador.png",
  "publicadora": "assets/bonequinhos/publicadora.png",
  "publicador-nao-batizado": "assets/bonequinhos/nao-batizado.png",
  "nao-batizada": "assets/bonequinhos/nao-batizada.png"
};
function bonequinhoKey(person) {
  var key = null;
  PRIVILEGES.forEach(function (p) {
    if (!key && person && person.privileges &&
        person.privileges.indexOf(p.key) >= 0)
      key = p.key;
  });
  if (person && person.sexo === "irma") {
    if (key === "pioneiro") return "pioneira";
    if (key === "publicador") return "publicadora";
    if (key === "publicador-nao-batizado") return "nao-batizada";
  }
  return key;
}
/* Bonequinho pequenininho, em círculo colorido da categoria,
   mostrando o busto para enxergar melhor (como na prévia). */
function bonequinhoCor(key) {
  if (key === "pioneira") return "pioneiro";
  if (key === "publicadora") return "publicador";
  if (key === "nao-batizada") return "publicador-nao-batizado";
  return key;
}
function bonequinhoHtml(person, cls) {
  var key = bonequinhoKey(person);
  if (!key) return '<span class="bonequinho none ' + (cls || "") +
    '" aria-hidden="true"></span>';
  var cor = bonequinhoCor(key);
  return '<span class="bonequinho c-' + cor + " " + (cls || "") +
    '" aria-hidden="true"><img src="' + BONEQUINHOS[key] +
    '" alt="" loading="lazy" ' +
    'onerror="this.parentNode.style.display=\'none\'"></span>';
}
function bonequinhoCategoriaHtml(key, cls) {
  var cor = bonequinhoCor(key);
  return '<span class="bonequinho c-' + cor + " " + (cls || "") +
    '" aria-hidden="true"><img src="' + BONEQUINHOS[key] +
    '" alt="" loading="lazy" ' +
    'onerror="this.parentNode.style.display=\'none\'"></span>';
}
/* Ícone 3D do Territórios, do mesmo jeito que lá: caixinha
   arredondada, imagem escondida se não carregar. */
function iconeTerritoriosHtml(arquivo, cls) {
  return '<span class="appicon ' + (cls || "") +
    '" aria-hidden="true"><img src="assets/icones/' + arquivo +
    '" alt="" loading="lazy" ' +
    'onerror="this.parentNode.style.display=\'none\'"></span>';
}

/* ----- modo claro / escuro (mesma chave do Territórios) ----- */
var TEMA_KEY = "territorios-tema-v1";
function temaPref() {
  try {
    var p = localStorage.getItem(TEMA_KEY);
    if (p === "light" || p === "dark" || p === "auto") return p;
  } catch (e) {}
  return "auto";
}
function temaEfetivo() {
  var p = temaPref();
  if (p === "dark") return "dark";
  if (p === "light") return "light";
  return (window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches)
    ? "dark" : "light";
}
function aplicarTema() {
  document.documentElement.setAttribute("data-theme", temaEfetivo());
  document.documentElement.setAttribute("data-theme-pref", temaPref());
}
/* Botãozinho à parte no topo (Camargo, 31/12/2026): abre só
   as configurações de cores e claro/escuro, sem precisar abrir
   o menu Abas — o menu fica só com a lista de abas. */
function configCoresBtnHtml() {
  var aberto = !!(typeof ui !== "undefined" && ui.configOpen);
  return '<button type="button" class="topo-config" ' +
    'id="config-cores-btn" aria-expanded="' + aberto + '" ' +
    'aria-controls="painel-config-cores" ' +
    'aria-label="Configurações de cores" ' +
    'title="Configurações de cores">' +
    iconeTerritoriosHtml("icone-ajustes.png") +
    "<span>" + (aberto ? "Fechar" : "Cores") + "</span></button>";
}

/* ----- barra de topo, busca e adicionar: iguais em cada aba ----- */
/* Ícone de cada aba reaproveitado do Territórios (publicadores,
   programação com cornetinha, ajustes, relatórios, grupos,
   painel, pedidos e territórios). */
var TAB_VISUAL = {
  "Acessos": {
    titulo: "Acessos",
    sub: "Quem pode entrar no Portal",
    icone: "icone-ajustes.png",
    busca: "Buscar por nome ou e-mail…",
    filtro: ".acesso-card",
    addLabel: "Adicionar" },
  "Cadastro de Privilégios dos Irmãos": {
    titulo: "Cadastro de Privilégios",
    sub: "Congregação Jardim América",
    icone: "icone-publicadores.png",
    busca: "Buscar irmão ou irmã…",
    filtro: ".people li",
    addLabel: "Adicionar" },
  "Calendário de Eventos Especiais": {
    titulo: "Calendário de Eventos",
    sub: "Datas especiais do ano",
    icone: "icone-programacao.png",
    busca: "Buscar evento…",
    filtro: ".calbtn, .panel li, .card",
    addLabel: "Adicionar" },
  "Designação Mecânica": {
    titulo: "Designação Mecânica",
    sub: "Funções de cada reunião",
    icone: "icone-ajustes.png",
    busca: "Buscar irmão…",
    filtro: ".mech-row",
    addLabel: "Preencher" },
  "Discursos": {
    titulo: "Discursos",
    sub: "Congregações, oradores e agenda",
    icone: "icone-relatorios.png",
    busca: "Buscar orador ou tema…",
    filtro: ".card, .pickperson",
    addLabel: "Adicionar" },
  "Limpeza": {
    titulo: "Limpeza",
    sub: "Um grupo de campo por semana",
    icone: "icone-grupos.png",
    busca: "Buscar grupo…",
    filtro: ".clean-box",
    addLabel: "Mensagem" },
  "Nossa Vida e Ministério Cristão": {
    titulo: "Nossa Vida e Ministério",
    sub: "Designações das reuniões",
    icone: "icone-painel.png",
    busca: "Buscar irmão…",
    filtro: ".part, .meetingbtn",
    addLabel: "Adicionar" },
  "Pedidos e Entregas de Publicações": {
    titulo: "Publicações",
    sub: "Pedidos e entregas",
    icone: "icone-pedidos.png",
    busca: "Buscar irmão ou publicação…",
    filtro: ".pub-fam, .pub-linha, .pub-entregue, .pub-quad",
    addLabel: "Adicionar" },
  "Recortar Quadras": {
    titulo: "Recortar Quadras",
    sub: "Mapinhas dos territórios",
    icone: "icone-territorios.png",
    busca: "Buscar território…",
    filtro: ".rec-terr, .rec-card",
    addLabel: "Nova quadra" },
  "Som": {
    titulo: "Som",
    sub: "Equipe e escala das reuniões",
    icone: "icone-campo.png",
    busca: "Buscar irmão da equipe…",
    filtro: ".sound-row",
    addLabel: "Adicionar" },
  "Territórios": {
    titulo: "Territórios",
    sub: "Congregação Jardim América — Rio Claro, SP",
    icone: "icone-territorios.png",
    busca: "Buscar território ou irmão…",
    filtro: "",
    addLabel: "Adicionar" }
};
function tabVisual() {
  return TAB_VISUAL[ui.tab] || { titulo: ui.tab, sub: "",
    icone: "icone-painel.png", busca: "Buscar…", filtro: "",
    addLabel: "Adicionar" };
}
/* Barra verde igual em todas as abas: ☰ Abas, ícone e nome da
   aba, cornetinha do Territórios e o botãozinho Cores à parte,
   que abre claro/escuro e as 20 cores metálicas. */
function barraTopoHtml() {
  var v = tabVisual();
  return '<header class="portal-topo">' +
    '<button type="button" class="topo-abas" id="menu-btn" ' +
    'aria-expanded="' + ui.menuOpen + '" aria-controls="menu-de-abas">' +
    (ui.menuOpen ? "✕ Fechar" : "☰ Abas") + "</button>" +
    iconeTerritoriosHtml(v.icone, "title") +
    '<div class="topo-titulo"><h1>' + esc(v.titulo) + "</h1>" +
    (v.sub ? "<p>" + esc(v.sub) + "</p>" : "") + "</div>" +
    '<span class="topo-corneta" aria-hidden="true">' +
    '<img src="assets/icones/icone-campo.png" alt="" ' +
    'onerror="this.parentNode.style.display=\'none\'"></span>' +
    configCoresBtnHtml() +
    "</header>";
}
/* Busca e botão verde de adicionar com bonequinho, em cada aba.
   Na aba Territórios o aplicativo embutido já tem a busca e o
   adicionar dele, com os ícones de lá: aqui fica só a barra. */
function barraBuscaHtml() {
  if (ui.tab === "Territórios") return "";
  var v = tabVisual();
  var valor = (ui.busca && ui.busca[ui.tab]) || "";
  return '<div class="barra-busca no-print">' +
    '<label class="busca-caixa"><span aria-hidden="true">🔍</span>' +
    '<input id="busca-aba" type="search" autocomplete="off" ' +
    'aria-label="' + esc(v.busca) + '" placeholder="' + esc(v.busca) +
    '" value="' + esc(valor) + '"></label>' +
    (canEdit() || ui.tab === "Nossa Vida e Ministério Cristão"
      ? '<button type="button" class="btn-adicionar" id="add-aba">' +
        bonequinhoCategoriaHtml(ui.tab === "Cadastro de Privilégios dos Irmãos" &&
          ui.cad && ui.cad.listType === "irma"
          ? "publicadora" : "publicador", "no-botao") +
        "<span>+ " + esc(v.addLabel) + "</span></button>"
      : "") +
    "</div>" +
    '<p class="busca-status dim" id="busca-status" role="status" hidden></p>';
}
/* A busca filtra o que já está na tela da aba (linhas, cartões e
   caixinhas dela), sem mexer nos dados nem nas regras. */
function aplicarBuscaAba() {
  var v = tabVisual();
  var q = normalizeName((ui.busca && ui.busca[ui.tab]) || "");
  var status = $("#busca-status");
  if (!v.filtro) return;
  var itens = document.querySelectorAll("#content " + v.filtro);
  var achados = 0;
  Array.prototype.forEach.call(itens, function (el) {
    var mostra = !q || normalizeName(el.textContent).indexOf(q) >= 0;
    el.style.display = mostra ? "" : "none";
    if (mostra) achados++;
  });
  if (status) {
    if (q && itens.length) {
      status.hidden = false;
      status.textContent = achados
        ? achados + (achados === 1 ? " resultado" : " resultados") +
          " para essa busca."
        : "Nada encontrado com essa busca nesta aba.";
    } else {
      status.hidden = true;
      status.textContent = "";
    }
  }
}
function clicarSeExistir(seletores) {
  for (var i = 0; i < seletores.length; i++) {
    var el = $(seletores[i]);
    if (el) { el.click(); return true; }
  }
  return false;
}
function rolarPara(seletor) {
  var el = $(seletor);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  return !!el;
}
/* O botão verde faz a ação de adicionar da própria aba, a mesma
   dos botões que já existiam dentro dela. */
function acaoAdicionarAba() {
  if (ui.tab === "Cadastro de Privilégios dos Irmãos") {
    if (!canEdit()) return;
    ui.cad.selectedId = null;
    ui.cad.showAdd = !ui.cad.showAdd;
    ui.cad.error = "";
    render();
    var nome = $("#add-name");
    if (nome) nome.focus();
    return;
  }
  if (ui.tab === "Calendário de Eventos Especiais") {
    if (clicarSeExistir(["#cal-form-btn"]))
      rolarPara("#cal-form, #cal-form-btn");
    return;
  }
  if (ui.tab === "Designação Mecânica") {
    if (!clicarSeExistir(["#mech-fill-month-btn"]))
      rolarPara(".mechsheet");
    return;
  }
  if (ui.tab === "Discursos") {
    clicarSeExistir(["#disc-add", "#disc-orador-add", "#disc-cong-add"]);
    return;
  }
  if (ui.tab === "Limpeza") {
    if (!rolarPara("#clean-message"))
      rolarPara(".clean-grid");
    return;
  }
  if (ui.tab === "Nossa Vida e Ministério Cristão") {
    if (clicarSeExistir(["#manual-btn"]))
      rolarPara("#manual-btn");
    return;
  }
  if (ui.tab === "Pedidos e Entregas de Publicações") {
    if (!clicarSeExistir(["#pub-add-fam", "#pub-add-pub",
        "#pub-add-irmao", "#pub-add-grupo"])) {
      var campo = $("#pub-nova-fam, #pub-nova-pub, #pub-novo-irmao");
      if (campo) { campo.focus(); campo.scrollIntoView(); }
    }
    return;
  }
  if (ui.tab === "Recortar Quadras") {
    if (!rolarPara("#rec-mapa, .rec-mapa-wrap"))
      rolarPara(".rec-grid");
    return;
  }
  if (ui.tab === "Acessos") {
    var campoAcesso = $("#acesso-nome");
    if (campoAcesso) { campoAcesso.focus(); campoAcesso.scrollIntoView(); }
    return;
  }
  if (ui.tab === "Som") {
    if (!canEdit()) return;
    ui.som.showAdd = !ui.som.showAdd;
    render();
    rolarPara("#sound-add-btn, .picker");
    return;
  }
}
function wireVisual() {
  var config = $("#config-cores-btn");
  if (config) config.onclick = function () {
    ui.configOpen = !ui.configOpen;
    if (ui.configOpen) ui.menuOpen = false;
    render();
  };
  var busca = $("#busca-aba");
  if (busca) {
    busca.addEventListener("input", function () {
      if (!ui.busca) ui.busca = {};
      ui.busca[ui.tab] = busca.value;
      /* No Cadastro a busca da barra é a mesma busca de lá. */
      if (ui.tab === "Cadastro de Privilégios dos Irmãos")
        ui.cad.search = busca.value;
      aplicarBuscaAba();
    });
  }
  var add = $("#add-aba");
  if (add) add.onclick = acaoAdicionarAba;
  aplicarBuscaAba();
}
/* Legenda dos bonequinhos, como na prévia aprovada. */
function legendaBonequinhosHtml() {
  var itens = [
    ["anciao", "Ancião", "gravatinha + pastinha"],
    ["servo", "Servo ministerial", "gravatinha, sem pastinha"],
    ["pioneiro", "Pioneiro", "bolsinha e publicação"],
    ["pioneira", "Pioneira", "bolsinha e publicação"],
    ["publicador", "Publicador", "publicação na mão"],
    ["publicadora", "Publicadora", "publicação na mão"],
    ["publicador-nao-batizado", "Não batizado", "sem gravata"],
    ["nao-batizada", "Não batizada", "sem gravata"]
  ];
  var html = '<section class="legenda-bonequinhos" ' +
    'aria-label="Bonequinhos de cada categoria">' +
    "<h2>Os bonequinhos de cada categoria</h2><div class=\"legenda-grade\">";
  itens.forEach(function (item) {
    html += '<div class="legenda-item">' +
      bonequinhoCategoriaHtml(item[0], "grande") +
      "<b>" + esc(item[1]) + "</b><span>" + esc(item[2]) +
      "</span></div>";
  });
  return html + "</div></section>";
}

/* ----- cor do programa: escolha de cada irmão -----
   Coluninha com 20 cores: se o irmão quer rosa, o programa
   inteiro dele fica rosa; azul, tudo azul; cinza escuro ou
   cinza claro, do mesmo jeito. Vale para todas as abas que ele
   pode ver e fica guardada só no aparelho dele, na mesma chave
   do Territórios (territorios-paleta-v1), para a aba Territórios
   embutida acompanhar a mesma cor. */
var PALETA_KEY = "territorios-paleta-v1";
var CORES_PROGRAMA = [
  { id: "verde", nome: "Verde", c1: "#00c853", c2: "#72e0a0", c3: "#005422" },
  { id: "azul", nome: "Azul", c1: "#006eff", c2: "#72afff", c3: "#002e6b" },
  { id: "azul-marinho", nome: "Azul-marinho", c1: "#0037aa", c2: "#7291d0", c3: "#001747" },
  { id: "ciano", nome: "Ciano", c1: "#00c8ff", c2: "#72e0ff", c3: "#00536b" },
  { id: "turquesa", nome: "Turquesa", c1: "#00dcbe", c2: "#72ebdb", c3: "#005c4f" },
  { id: "roxo", nome: "Roxo", c1: "#9600ff", c2: "#c572ff", c3: "#3e006b" },
  { id: "violeta", nome: "Violeta", c1: "#6e3cff", c2: "#af93ff", c3: "#27106b" },
  { id: "rosa", nome: "Rosa", c1: "#ff008c", c2: "#ff72bf", c3: "#6b003a" },
  { id: "rosa-claro", nome: "Rosa claro", c1: "#ff6ebe", c2: "#ffafdb", c3: "#6b254b" },
  { id: "vermelho", nome: "Vermelho", c1: "#ff192d", c2: "#ff808b", c3: "#6b010b" },
  { id: "vinho", nome: "Vinho", c1: "#b40037", c2: "#d57291", c3: "#4b0017" },
  { id: "laranja", nome: "Laranja", c1: "#ff6e00", c2: "#ffaf72", c3: "#6b2e00" },
  { id: "ambar", nome: "Âmbar", c1: "#ffaa00", c2: "#ffd072", c3: "#6b4700" },
  { id: "mostarda", nome: "Mostarda", c1: "#e6b400", c2: "#f1d572", c3: "#604b00" },
  { id: "marrom", nome: "Marrom", c1: "#a5551e", c2: "#cda183", c3: "#452007" },
  { id: "cinza-claro", nome: "Cinza claro", c1: "#b9c8d7", c2: "#d8e0e9", c3: "#46505a" },
  { id: "cinza-escuro", nome: "Cinza escuro", c1: "#556473", c2: "#a1a9b2", c3: "#1f2830" },
  { id: "preto-suave", nome: "Preto suave", c1: "#232a34", c2: "#86898f", c3: "#0c1015" },
  { id: "ardosia", nome: "Ardósia", c1: "#5578a0", c2: "#a1b4ca", c3: "#1e2f43" },
  { id: "indigo", nome: "Índigo", c1: "#3c46eb", c2: "#9399f4", c3: "#111562" }
];
var CORES_ANTIGAS = {
  "rosa-escuro": "vinho",
  "amarelo": "mostarda",
  "lima": "verde",
  "verde-agua": "turquesa",
  "azul-claro": "ciano",
  "azul-degrade": "azul",
  "azul-escuro": "azul-marinho",
  "roxo-degrade": "roxo",
  "roxo-escuro": "violeta",
  "grafite": "cinza-escuro"
};
function corPrograma() {
  var id = null;
  try { id = localStorage.getItem(PALETA_KEY); } catch (e) {}
  if (CORES_ANTIGAS[id]) id = CORES_ANTIGAS[id];
  for (var i = 0; i < CORES_PROGRAMA.length; i++)
    if (CORES_PROGRAMA[i].id === id) return id;
  return "verde";
}
function aplicarCorPrograma() {
  document.documentElement.setAttribute("data-palette", corPrograma());
}
function escolherCorPrograma(id) {
  try { localStorage.setItem(PALETA_KEY, id); } catch (e) {}
  aplicarCorPrograma();
  render();
}
function escolherTemaConfig(pref) {
  try { localStorage.setItem(TEMA_KEY, pref); } catch (e) {}
  aplicarTema();
  render();
}
/* Painel das configurações de cores, aberto pelo botãozinho
   Cores no topo: a pessoa coloca claro ou escuro e já decide
   a cor que quer — uma cor só, o programa inteiro nela, em
   todas as abas. O menu Abas fica só com a lista de abas. */
function painelConfiguracaoHtml() {
  var atual = corPrograma();
  var escuro = temaEfetivo() === "dark";
  var html = '<section class="painel-config painel-config-topo" ' +
    'id="painel-config-cores" ' +
    'aria-label="Configurações de cores">' +
    "<h2>Configurações de cores</h2>" +
    "<p>Claro ou escuro e a cor do programa inteiro — " +
    "uma cor só, em todas as abas. Fica guardado só " +
    "neste aparelho.</p>" +
    '<div class="config-tema" role="group" ' +
    'aria-label="Claro ou escuro">' +
    '<button type="button" data-tema-config="light" ' +
    'aria-pressed="' + !escuro + '">' +
    iconeTerritoriosHtml("icone-sol.png") +
    "<span>Claro</span></button>" +
    '<button type="button" data-tema-config="dark" ' +
    'aria-pressed="' + escuro + '">' +
    iconeTerritoriosHtml("icone-lua.png") +
    "<span>Escuro</span></button></div>" +
    '<div class="cores-lista" role="group" ' +
    'aria-label="Escolher a cor do programa">';
  CORES_PROGRAMA.forEach(function (c) {
    var on = c.id === atual;
    html += '<button type="button" class="cor-opcao" ' +
      'data-cor-programa="' + c.id + '" aria-pressed="' + on +
      '" aria-label="Cor ' + esc(c.nome) + '">' +
      '<span class="amostra" aria-hidden="true" ' +
      'style="background:linear-gradient(115deg,' +
      'rgba(255,255,255,.5),rgba(255,255,255,0) 45%),' +
      "linear-gradient(180deg," + c.c3 + "," + c.c2 +
      " 20%," + c.c1 + " 48%," + c.c3 + ')"></span>' +
      esc(c.nome) +
      '<span class="check" aria-hidden="true">' +
      (on ? "✓" : "") + "</span></button>";
  });
  return html + "</div></section>";
}
function wirePainelConfiguracao() {
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-tema-config]"),
    function (btn) {
      btn.onclick = function () {
        escolherTemaConfig(btn.getAttribute("data-tema-config"));
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-cor-programa]"),
    function (btn) {
      btn.onclick = function () {
        escolherCorPrograma(btn.getAttribute("data-cor-programa"));
      };
    });
}
