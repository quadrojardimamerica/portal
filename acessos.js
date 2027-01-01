"use strict";
/* ===== Acessos e login com Google (Camargo, 01/01/2027) =====
   O login com e-mail e senha continua funcionando durante a
   transição. O botão do Google usa o endereço oficial de
   autorização do Supabase Auth (o mesmo que a biblioteca oficial
   chama por dentro em signInWithOAuth), porque o Portal não usa
   biblioteca externa: a trava de segurança da página só libera
   arquivo próprio e o programa precisa abrir sem internet.
   Quem decide se a pessoa entra é o servidor: a tabela
   portal_acessos, com o e-mail cadastrado antes pelo Camargo.
   Adriano Carbinatto nasce BLOQUEADO (correção de Camargo em
   01/01/2027); Jamenson Lisboa fica liberado em Territórios.
   Enquanto a tabela ainda não existir no servidor, vale a trava
   local abaixo, para o Adriano não entrar nem pela tela. */

var acessoAtual = null;      /* linha de portal_acessos da pessoa */
var acessoEstado = "";       /* "" | "ativo" | "bloqueado" |
                                "nao-autorizado" | "conflito" */
var acessosLista = null;     /* lista do painel do administrador */
var acessosErro = "";
var acessosCarregando = false;

function googleLogoSvg() {
  return '<svg class="google-g" viewBox="0 0 48 48" aria-hidden="true" ' +
    'focusable="false"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 ' +
    '32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 ' +
    '3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3' +
    '-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 ' +
    '12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 ' +
    '6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C' +
    '29.2 35.1 26.6 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 ' +
    '24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 ' +
    '4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';
}
function googleButtonHtml(id) {
  return '<button type="button" class="btn google-btn block" id="' +
    esc(id || "google-btn") + '">' + googleLogoSvg() +
    '<span>Continuar com o Google</span></button>';
}
function entrarComGoogle() {
  var btn = $("#google-btn") || $("#google-outra-conta");
  if (btn) { btn.disabled = true; btn.classList.add("carregando"); }
  var voltar = location.origin + location.pathname;
  /* Só identificação básica: nenhum acesso a Gmail, Drive,
     contatos ou agenda é pedido. */
  location.href = SUPABASE_URL + "/auth/v1/authorize?provider=google" +
    "&redirect_to=" + encodeURIComponent(voltar);
}
/* Trava local de transição: enquanto a tabela portal_acessos não
   estiver criada no servidor, o Adriano continua bloqueado pela
   tela e o Jamenson continua liberado. Depois que a tabela
   existir, quem manda é ela (desbloquear é um toque do Camargo). */
function acessoBloqueadoLocal(email) {
  var r = roleOf(email);
  return !!(r && r.acessoBloqueado);
}
function papelDoAcesso(row) {
  if (!row) return null;
  if (row.papel === "administrador")
    return { name: row.nome, all: true, canEdit: true };
  var tabs = Array.isArray(row.abas) ? row.abas.filter(function (t) {
    return TABS.indexOf(t) >= 0;
  }) : [];
  return { name: row.nome, canEdit: !!row.pode_editar,
    canEditNvmc: !!row.pode_editar_nvmc, tabs: tabs,
    portalData: tabs.length === 1 && tabs[0] === "Territórios"
      ? false : undefined };
}
/* Pergunta ao servidor quem é esta pessoa. Se a tabela ainda não
   existir ou estiver sem internet, não tranca o Camargo: cai na
   regra local de hoje (com o Adriano bloqueado). */
function verificarAcesso() {
  acessoAtual = null; acessoEstado = "";
  if (!session) return Promise.resolve("sem-login");
  if (acessoBloqueadoLocal(session.email)) {
    /* Ainda assim pergunta ao servidor: se o Camargo já tiver
       desbloqueado na aba Acessos, a palavra do servidor vale. */
  }
  return ensureFresh().then(function () {
    return sbRequest("/rest/v1/rpc/portal_meu_acesso", {
      method: "POST", token: session.access_token, body: {}
    });
  }).then(function (res) {
    var r = Array.isArray(res) ? res[0] : res;
    if (!r || !r.estado) throw { semTabela: true };
    acessoEstado = r.estado;
    acessoAtual = r.acesso || null;
    return acessoEstado;
  }).catch(function (err) {
    if (err && err.authExpired) throw err;
    /* Tabela ainda não criada / sem internet: regra local. */
    if (acessoBloqueadoLocal(session.email)) {
      acessoEstado = "bloqueado"; return acessoEstado;
    }
    if (roleOf(session.email)) { acessoEstado = "ativo"; return "ativo"; }
    acessoEstado = "nao-autorizado"; return acessoEstado;
  });
}
function showAcessoNaoAutorizado() {
  var bloqueado = acessoEstado === "bloqueado";
  authShell("Acesso não autorizado",
    "<p>O e-mail utilizado ainda não está autorizado a acessar o " +
    "Portal das Designações.</p>" +
    (bloqueado
      ? "<p>O seu acesso está <b>bloqueado por enquanto</b>. " +
        "O seu cadastro e as suas designações continuam guardados.</p>"
      : "") +
    "<p>Entre em contato com o administrador para solicitar a " +
    "liberação do seu acesso.</p>" +
    (session ? '<p class="dim">Você entrou como ' +
      esc(session.email) + ".</p>" : ""),
    googleButtonHtml("google-outra-conta") +
    '<button type="button" class="btn block" id="voltar-login" ' +
    'style="margin-top:.6rem">Voltar à tela de login</button>');
  var g = $("#google-outra-conta");
  if (g) g.onclick = function () {
    var token = session && session.access_token;
    clearSession(); data = null;
    if (token) sbRequest("/auth/v1/logout",
      { method: "POST", token: token }).catch(function () {});
    entrarComGoogle();
  };
  var v = $("#voltar-login");
  if (v) v.onclick = function () { doLogout(); };
}

/* ----- aba Acessos: só o administrador (Camargo) ----- */
function situacaoInfo(s) {
  if (s === "ativo") return { cor: "verde", texto: "Acesso ativo" };
  if (s === "aguardando")
    return { cor: "amarelo", texto: "Aguardando primeiro acesso" };
  if (s === "bloqueado") return { cor: "vermelho", texto: "Acesso bloqueado" };
  return { cor: "cinza", texto: "E-mail ainda não cadastrado" };
}
function acessosLocais() {
  /* Mostrado só enquanto a tabela não existir no servidor. */
  return [
    { nome: "Camargo", email: "apctccjdr@gmail.com",
      papel: "administrador", situacao: "ativo", auth_uid: null,
      ultimo_acesso: null, local: true },
    { nome: "Adriano Carbinatto",
      email: "adrianocarbinatto2019@gmail.com",
      papel: "coordenador", situacao: "bloqueado", auth_uid: null,
      ultimo_acesso: null, local: true },
    { nome: "Jamenson Lisboa", email: "jamenson.lisboa14@gmail.com",
      papel: "coordenador", situacao: "ativo", auth_uid: null,
      ultimo_acesso: null, local: true }
  ];
}
function carregarAcessos() {
  if (acessosCarregando) return;
  acessosCarregando = true; acessosErro = "";
  ensureFresh().then(function () {
    return sbRequest("/rest/v1/portal_acessos?select=*&order=nome.asc",
      { token: session.access_token });
  }).then(function (rows) {
    acessosCarregando = false;
    acessosLista = Array.isArray(rows) ? rows : [];
    render();
  }).catch(function (err) {
    acessosCarregando = false;
    acessosLista = acessosLocais();
    acessosErro = "A tabela de acessos ainda não foi criada no " +
      "servidor. A lista abaixo é a de hoje: Camargo ativo, " +
      "Adriano bloqueado e Jamenson liberado. Para os botões " +
      "valerem no servidor, falta rodar o arquivo SQL uma vez " +
      "no Supabase (passo a passo guardado com o Timóteo).";
    render();
  });
}
function definirSituacao(email, situacao) {
  ensureFresh().then(function () {
    return sbRequest("/rest/v1/rpc/portal_admin_definir_situacao", {
      method: "POST", token: session.access_token,
      body: { p_email: email, p_situacao: situacao }
    });
  }).then(function () {
    acessosLista = null; carregarAcessos();
  }).catch(function () {
    acessosErro = "Não consegui mudar agora. Confira a internet " +
      "e tente de novo. Nada foi alterado.";
    render();
  });
}
function renderAcessos() {
  if (!canEdit())
    return '<section class="center"><h1>Acessos</h1>' +
      "<p>Só o administrador vê esta aba.</p></section>";
  if (acessosLista === null && !acessosCarregando)
    setTimeout(carregarAcessos, 0);
  var busca = normalizeName((ui.busca && ui.busca[ui.tab]) || "");
  var lista = (acessosLista || []).filter(function (a) {
    return !busca || normalizeName(a.nome + " " + a.email)
      .indexOf(busca) >= 0;
  });
  var html = "<h1>Acessos</h1>" +
    '<p class="dim">Quem pode entrar no Portal com o Google. ' +
    "Só entra quem estiver cadastrado aqui e ativo. Bloquear " +
    "não apaga cadastro nem designação.</p>";
  if (acessosErro)
    html += '<p class="notice" role="status">' + esc(acessosErro) + "</p>";
  if (acessosCarregando || acessosLista === null)
    html += '<p class="dim">Carregando…</p>';
  html += '<div class="acessos-lista">';
  lista.forEach(function (a) {
    var s = situacaoInfo(a.email ? a.situacao : "sem-email");
    var ultimo = a.ultimo_acesso
      ? new Date(a.ultimo_acesso).toLocaleString("pt-BR")
      : "ainda não entrou";
    html += '<article class="card acesso-card">' +
      '<p class="acesso-nome"><span class="ponto ' + s.cor +
      '" aria-hidden="true"></span><b>' + esc(a.nome) + "</b> " +
      '<span class="dim">' + esc(s.texto) + "</span></p>" +
      '<p class="dim">' + esc(a.email || "sem e-mail") + " · " +
      esc(a.papel || "participante") + " · Google " +
      (a.auth_uid ? "vinculado" : "ainda não vinculado") +
      " · último acesso: " + esc(ultimo) + "</p>" +
      '<p class="acesso-acoes">';
    if (!a.local) {
      if (a.situacao === "bloqueado")
        html += '<button type="button" class="btn primary small" ' +
          'data-acesso-acao="ativo" data-acesso-email="' +
          esc(a.email) + '">Reativar acesso</button> ';
      else if (a.situacao === "aguardando")
        html += '<button type="button" class="btn primary small" ' +
          'data-acesso-acao="ativo" data-acesso-email="' +
          esc(a.email) + '">Autorizar acesso</button> ';
      if (a.situacao !== "bloqueado" &&
          a.email !== session.email)
        html += '<button type="button" class="btn small" ' +
          'data-acesso-acao="bloqueado" data-acesso-email="' +
          esc(a.email) + '">Bloquear acesso</button>';
    }
    html += "</p></article>";
  });
  html += "</div>";
  html += '<section class="card"><h2>Cadastrar participante</h2>' +
    '<p class="dim">Nome e Gmail da pessoa. Ela entra depois só ' +
    "tocando em Continuar com o Google, sem senha nova.</p>" +
    '<label class="field"><span>Nome completo</span>' +
    '<input type="text" id="acesso-nome" autocomplete="off"></label>' +
    '<label class="field"><span>E-mail do Google (Gmail)</span>' +
    '<input type="email" id="acesso-email" inputmode="email" ' +
    'autocomplete="off" placeholder="Ex.: nome@gmail.com"></label>' +
    '<label class="field"><span>Perfil</span>' +
    '<select id="acesso-papel">' +
    '<option value="participante">Participante</option>' +
    '<option value="coordenador">Coordenador</option>' +
    '<option value="administrador">Administrador</option>' +
    "</select></label>" +
    '<button type="button" class="btn primary" id="acesso-cadastrar">' +
    "Cadastrar e aguardar primeiro acesso</button>" +
    '<p class="dim" id="acesso-msg" role="status"></p></section>';
  return html;
}
function wireAcessos() {
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-acesso-acao]"), function (btn) {
      btn.onclick = function () {
        definirSituacao(btn.getAttribute("data-acesso-email"),
          btn.getAttribute("data-acesso-acao"));
      };
    });
  var cad = $("#acesso-cadastrar");
  if (cad) cad.onclick = function () {
    var nome = $("#acesso-nome").value.trim();
    var email = $("#acesso-email").value.trim().toLowerCase();
    var papel = $("#acesso-papel").value;
    var msg = $("#acesso-msg");
    if (!nome || email.indexOf("@") < 0) {
      msg.textContent = "Escreva o nome completo e o Gmail certinho.";
      return;
    }
    cad.disabled = true;
    ensureFresh().then(function () {
      return sbRequest("/rest/v1/portal_acessos", {
        method: "POST", token: session.access_token,
        prefer: "return=minimal",
        body: [{ nome: nome, email: email, papel: papel,
          situacao: "aguardando", abas: [] }]
      });
    }).then(function () {
      acessosLista = null; carregarAcessos();
    }).catch(function () {
      cad.disabled = false;
      msg.textContent = "Não consegui cadastrar agora. Pode ser " +
        "e-mail repetido ou a tabela ainda não criada no servidor.";
    });
  };
}
