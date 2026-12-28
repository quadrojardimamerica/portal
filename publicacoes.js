/* ===== Pedidos e Entregas de Publicações (arquivo próprio) =====
   Aba separada em arquivo próprio a pedido de Camargo em 28/12/2026
   ("já vai pôr ele como aba de códigos separado já também"), no
   espírito da melhoria nº 9: um código para cada aba, passo a passo,
   sem mudar a tela dos irmãos.

   Os dados continuam na tabela publicacoes_estado do Supabase, linha
   id "publicacoes", coluna dados, só do Camargo — a mesma tabela do
   aplicativo separado, que continua funcionando e não é apagado.
   Dentro do Portal não pede senha de novo: usa a sessão já aberta.

   Formato dos dados (o mesmo do aplicativo separado):
     families: [[nome, "homem"|"mulher"], ...]
     publications: [{name, color, margin}, ...]
     quantities: {família: {publicação: quantidade}}
     deliveries: {família: {publicação: true/false}}
     brothers: [[nome, grupo, chaveDaFamília], ...]
     groups: [{name, leader, assistant, schedule, location}, ...]
     suggestions: [nome, ...]  (listinha pronta)
     orderDate, deliveryDate
     archivedOrders: [{savedAt, orderDate, deliveryDate,
       publications, quantities, deliveries, ...}, ...]

   Acréscimos de 28/12/2026, dentro do mesmo dado, sem tabela nova:
     enviados: {família: true} — quem já foi enviado para "Já pediu"
       pelo botão Enviar pedido. Preencher quantidade não move o
       nome sozinho; só o Enviar pedido move.
     naoQuer: {família: true} — quem não quer / não utiliza.
     Em cada lista guardada também vão families, enviados e
       naoQuer, para a fotografia ficar inteira.
   O aplicativo separado ignora esses campos novos e os preserva ao
   salvar, porque ele grava o dado inteiro de volta. */
"use strict";

var PUB_TABLE = "publicacoes_estado";
var PUB_ROW = "publicacoes";
var PUB_CACHE_KEY = "portal-publicacoes-dados-v1:";
var PUB_PENDING_KEY = "portal-publicacoes-pendente-v1:";
var PUB_CORES = ["#b45309", "#b91c1c", "#be185d", "#7c3aed", "#1d4ed8",
  "#0369a1", "#0f766e", "#15803d", "#4d7c0f", "#92400e", "#475569",
  "#111827"];
/* Listinha pronta padrão, os 8 nomes combinados em 22/12/2026 e
   que aparecem no espaço. Nome de publicação pode ir no código
   público; nome de irmão, nunca. */
var PUB_LISTINHA_PADRAO = ["A Sentinela", "A Sentinela letra grande",
  "Apostila", "Examine", "Examine letra grande", "Bíblia Pequena",
  "Bíblia Média", "Bíblia Grande"];

var pubS = null;            /* dados das publicações */
var pubLoading = false;
var pubError = "";
var pubSaveState = "";      /* "" | "saving" | "saved" | "offline" | "error" */
var pubSaving = false, pubSaveAgain = false, pubSaveTimer = null;

var pubUi = {
  parte: "pedido",          /* pedido | entrega | irmaos | grupos */
  lista: "faltando",        /* faltando | ja | naoquer */
  busca: "", filtro: "todos", ordemGrupos: "familia",
  soFalta: false,
  showGuardadas: false, guardadaAberta: null,
  editFam: false, editPubs: false, editIrmaos: false, editGrupos: false,
  corSel: PUB_CORES[0],
  confirm: null,            /* {texto, sim, acao, campoValor, local} */
  notice: "", error: ""
};

function pubReset() {
  pubS = null; pubLoading = false; pubError = ""; pubSaveState = "";
  pubUi.parte = "pedido"; pubUi.lista = "faltando"; pubUi.busca = "";
  pubUi.showGuardadas = false; pubUi.guardadaAberta = null;
  pubUi.confirm = null; pubUi.notice = ""; pubUi.error = "";
}
function pubNorm(s) { return normalizeName(s); }
function pubCorSegura(c) {
  return PUB_CORES.indexOf(c) >= 0 ? c : PUB_CORES[0];
}
function pubSexoSeguro(f) { return f[1] === "mulher" ? "mulher" : "homem"; }
function pubClone(x) { return JSON.parse(JSON.stringify(x)); }

/* ----- formato e compatibilidade ----- */
function pubEnsureShape(d) {
  if (!d || typeof d !== "object") return null;
  if (!Array.isArray(d.families)) return null;
  ["publications", "brothers", "groups", "suggestions",
   "archivedOrders"].forEach(function (k) {
    if (!Array.isArray(d[k])) d[k] = [];
  });
  ["quantities", "deliveries", "enviados", "naoQuer"].forEach(
    function (k) {
      if (!d[k] || typeof d[k] !== "object" || Array.isArray(d[k]))
        d[k] = {};
    });
  if (typeof d.orderDate !== "string") d.orderDate = "";
  if (typeof d.deliveryDate !== "string") d.deliveryDate = "";
  /* Listinha pronta: na tabela ela tinha só "A Sentinela", por isso
     a sugestão no Git só mostrava ela (Camargo reparou em
     28/12/2026). Junta os 8 nomes padrão uma única vez, sem apagar
     nenhum nome que já esteja na listinha dele; a marca
     listinhaPadrao impede que nome removido depois volte sozinho
     na próxima abertura. O aplicativo separado ignora a marca e a
     preserva ao salvar, porque grava o dado inteiro. */
  /* Listinha vazia também junta de novo: na conferência da v42 ela
     apareceu vazia ao vivo, e listinha vazia é tela quebrada para o
     Camargo, nunca escolha dele. */
  if (!d.listinhaPadrao || !d.suggestions.length) {
    var extras = d.suggestions.filter(function (n) {
      return !PUB_LISTINHA_PADRAO.some(function (nome) {
        return pubNorm(nome) === pubNorm(n);
      });
    });
    d.suggestions = PUB_LISTINHA_PADRAO.concat(extras);
    d.listinhaPadrao = true;
  }
  /* Quem já tinha quantidade antes do botão Enviar pedido existir
     continua em Já pediu: na primeira leitura sem o campo enviados,
     ele nasce de quem já tem quantidade. */
  if (!Object.keys(d.enviados).length) {
    d.families.forEach(function (f) {
      if (pubTemQuantidade(d, f[0])) d.enviados[f[0]] = true;
    });
  }
  return d;
}
function pubQtd(d, fam, pub) {
  return Number(((d.quantities || {})[fam] || {})[pub]) || 0;
}
function pubEntregue(d, fam, pub) {
  return !!(((d.deliveries || {})[fam] || {})[pub]);
}
function pubTemQuantidade(d, fam) {
  return (d.publications || []).some(function (p) {
    return pubQtd(d, fam, p.name) > 0;
  });
}
/* Em qual das três listas a família está agora. Já pediu ganha de
   Não quer; enviado sem quantidade nenhuma volta para Faltando. */
function pubListaDe(d, fam) {
  if (d.enviados && d.enviados[fam] && pubTemQuantidade(d, fam))
    return "ja";
  if (d.naoQuer && d.naoQuer[fam]) return "naoquer";
  return "faltando";
}
function pubContadores(d) {
  var c = { faltando: 0, ja: 0, naoquer: 0 };
  d.families.forEach(function (f) { c[pubListaDe(d, f[0])]++; });
  return c;
}
function pubResumoPedido(d, fam) {
  return d.publications.filter(function (p) {
    return pubQtd(d, fam, p.name) > 0;
  }).map(function (p) {
    return p.name + " ×" + pubQtd(d, fam, p.name);
  }).join(" · ");
}
/* Total de uma publicação contando só quem está em Já pediu:
   preenchido sem enviar ainda não conta nos totais, não entra na
   Entrega nem no PDF. */
function pubTotal(d, pubNome) {
  return d.families.reduce(function (a, f) {
    return a + (pubListaDe(d, f[0]) === "ja"
      ? pubQtd(d, f[0], pubNome) : 0);
  }, 0);
}

/* ----- ler e gravar na tabela, com a sessão do Portal ----- */
function pubCacheKey(prefix) {
  return prefix + (session ? session.email : "sem-login");
}
function pubCacheOffline() {
  if (!pubS || !session) return;
  try {
    localStorage.setItem(pubCacheKey(PUB_CACHE_KEY),
      JSON.stringify({ savedAt: new Date().toISOString(), data: pubS }));
  } catch (e) {}
}
function pubLoadCached() {
  try {
    var raw = JSON.parse(localStorage.getItem(
      pubCacheKey(PUB_CACHE_KEY)) || "null");
    if (raw && raw.data) return pubEnsureShape(raw.data);
  } catch (e) {}
  return null;
}
function pubStorePending() {
  if (!pubS || !session) return;
  try {
    localStorage.setItem(pubCacheKey(PUB_PENDING_KEY),
      JSON.stringify({ savedAt: new Date().toISOString(), data: pubS }));
  } catch (e) {}
  pubCacheOffline();
}
function pubClearPending() {
  try { localStorage.removeItem(pubCacheKey(PUB_PENDING_KEY)); }
  catch (e) {}
}
function pubHasPending() {
  try { return !!localStorage.getItem(pubCacheKey(PUB_PENDING_KEY)); }
  catch (e) { return false; }
}
function pubFetch() {
  if (pubLoading || pubS) return;
  pubLoading = true; pubError = "";
  ensureFresh().then(function () {
    return sbRequest("/rest/v1/" + PUB_TABLE +
      "?id=eq." + PUB_ROW + "&select=dados,atualizado_em",
      { token: session.access_token });
  }).then(function (rows) {
    pubLoading = false;
    var dados = rows && rows[0] ? rows[0].dados : null;
    var shaped = pubEnsureShape(dados);
    if (!shaped) {
      /* Tabela vazia ou incompleta é erro, nunca sobrescreve nada. */
      pubError = "Os dados das publicações ainda não estão na tabela. " +
        "Nada foi alterado.";
      render(); return;
    }
    var pending = null;
    try {
      pending = JSON.parse(localStorage.getItem(
        pubCacheKey(PUB_PENDING_KEY)) || "null");
    } catch (e) {}
    var pendingShaped = pending ? pubEnsureShape(pending.data) : null;
    /* Pendente velho nunca sobrescreve o servidor: se a tabela foi
       atualizada depois que o pendente foi guardado neste aparelho,
       o pendente é descartado e vale o dado do servidor. Sem esta
       trava, abrir a aba podia gravar dado antigo ou vazio por cima
       do real (risco achado na investigação da v42, 28/12/2026). */
    var servidorEm = rows && rows[0] ? rows[0].atualizado_em : null;
    if (pendingShaped && servidorEm && pending.savedAt &&
        pending.savedAt <= servidorEm) {
      pubClearPending();
      pendingShaped = null;
    }
    if (pendingShaped && canEdit()) {
      /* Mudança guardada neste aparelho sem subir não se perde. */
      pubS = pendingShaped;
      pubSaveState = "offline";
      render(); pubSaveNow();
      return;
    }
    pubS = shaped;
    pubCacheOffline();
    render();
  }).catch(function (err) {
    pubLoading = false;
    if (err && err.authExpired) {
      pubError = "Sua entrada venceu. Saia e entre de novo no Portal.";
      render(); return;
    }
    var cached = (err && err.network) ? pubLoadCached() : null;
    if (cached) {
      pubS = cached;
      pubSaveState = pubHasPending() ? "offline" : "";
      render(); return;
    }
    pubError = (err && err.network)
      ? "Sem internet agora, não consegui trazer as publicações."
      : "Não consegui carregar as publicações agora. " +
        "Tente de novo daqui a pouco.";
    render();
  });
}
function pubSave() {
  if (!canEdit() || !pubS) return;
  pubSaveState = "saving";
  if (pubSaveTimer) clearTimeout(pubSaveTimer);
  pubSaveTimer = setTimeout(pubSaveNow, 500);
}
function pubSaveNow() {
  if (!canEdit() || !pubS) return;
  if (pubSaving) { pubSaveAgain = true; return; }
  pubSaving = true;
  var payload = pubClone(pubS);
  ensureFresh().then(function () {
    return sbRequest("/rest/v1/" + PUB_TABLE + "?id=eq." + PUB_ROW, {
      method: "PATCH", token: session.access_token,
      prefer: "return=representation",
      body: { dados: payload, atualizado_em: new Date().toISOString() }
    });
  }).then(function (rows) {
    /* PATCH que não alcança nenhuma linha não dá erro no servidor;
       sem esta conferência a tela diria "Salvo" sem salvar. */
    if (!rows || !rows.length)
      throw { semPermissao: true };
    pubSaving = false;
    pubClearPending();
    pubCacheOffline();
    pubSaveState = pubSaveAgain ? "saving" : "saved";
    if (pubSaveAgain) { pubSaveAgain = false; pubSaveNow(); }
    else render();
  }).catch(function (err) {
    pubSaving = false; pubSaveAgain = false;
    pubStorePending();
    pubSaveState = (err && err.network) ? "offline" : "error";
    pubUi.error = (err && err.network)
      ? "Sem internet: a mudança ficou guardada neste aparelho e " +
        "sobe quando a internet voltar."
      : "Não consegui salvar agora. A mudança ficou guardada neste " +
        "aparelho; tente de novo daqui a pouco.";
    render();
  });
}
window.addEventListener("online", function () {
  if (pubS && canEdit() && pubHasPending()) pubSaveNow();
});

/* ----- tela da aba ----- */
function pubSaveBadge() {
  if (pubSaveState === "saving") return "Salvando…";
  if (pubSaveState === "saved") return "Salvo ✓";
  if (pubSaveState === "offline") return "Guardado neste aparelho";
  if (pubSaveState === "error") return "Não salvou — guardado aqui";
  return "";
}
function renderPublicacoes() {
  var html = "<h1>Pedidos e Entregas de Publicações</h1>";
  if (!canEdit()) {
    return html + '<p class="notice">Esta aba é só do Camargo.</p>';
  }
  if (pubUi.notice)
    html += '<p class="notice" role="status">' + esc(pubUi.notice) + "</p>";
  if (pubUi.error)
    html += '<p class="errorbox" role="alert">' + esc(pubUi.error) + "</p>";
  if (!pubS) {
    if (pubError)
      return html + '<p class="errorbox" role="alert">' + esc(pubError) +
        '</p><p><button type="button" class="btn primary" ' +
        'id="pub-retry">Tentar de novo</button></p>';
    return html + '<p class="dim">Carregando…</p>';
  }
  var badge = pubSaveBadge();
  if (badge)
    html += '<p class="dim" role="status">' + esc(badge) + "</p>";
  var partes = [
    ["pedido", "Pedido"], ["entrega", "Entrega"],
    ["irmaos", "Irmãos"], ["grupos", "Grupos"]
  ];
  html += '<div class="pub-tabs" role="group" ' +
    'aria-label="Partes de publicações">';
  partes.forEach(function (p) {
    html += '<button type="button" data-pub-parte="' + p[0] +
      '" aria-pressed="' + (pubUi.parte === p[0]) + '">' +
      p[1] + "</button>";
  });
  html += "</div>";
  if (pubUi.parte === "pedido") html += pubRenderPedido();
  else if (pubUi.parte === "entrega") html += pubRenderEntrega();
  else if (pubUi.parte === "irmaos") html += pubRenderIrmaos();
  else html += pubRenderGrupos();
  return html;
}
function pubBuscaHtml(rotulo) {
  return '<div class="card"><label>' + esc(rotulo) +
    '<input id="pub-busca" type="search" value="' + esc(pubUi.busca) +
    '" placeholder="Nome" autocomplete="off"></label></div>';
}
function pubFiltroHtml() {
  function bt(v, t) {
    return '<button type="button" class="btn small" data-pub-filtro="' +
      v + '" aria-pressed="' + (pubUi.filtro === v) + '">' + t +
      "</button>";
  }
  return '<div class="rowflex" role="group" aria-label="Filtrar">' +
    bt("todos", "Todos") + bt("homem", "♂ Masculino") +
    bt("mulher", "♀ Feminino") + "</div>";
}
function pubFamsFiltradas() {
  var q = pubNorm(pubUi.busca);
  return pubS.families.filter(function (f) {
    if (pubUi.filtro !== "todos" && pubSexoSeguro(f) !== pubUi.filtro)
      return false;
    if (q && pubNorm(f[0]).indexOf(q) < 0) return false;
    return true;
  });
}
/* A confirmação aparece perto do botão que a pessoa tocou, no
   lugar indicado por "local" — nunca longe, fora da vista, como
   acontecia ao remover publicação no fim da página (Camargo,
   28/12/2026). Sem local, aparece no topo da parte, como antes. */
function pubConfirmHtml(local) {
  var c = pubUi.confirm;
  if (!c) return "";
  if ((c.local || null) !== (local || null)) return "";
  return '<div class="card pub-confirm" role="alertdialog">' +
    "<p><strong>" + esc(c.texto) + "</strong></p>" +
    (c.campoValor == null ? ""
      : '<p><input id="pub-confirm-campo" value="' +
        esc(c.campoValor) + '" autocomplete="off"></p>') +
    '<div class="rowflex">' +
    '<button type="button" class="btn primary" id="pub-confirm-sim">' +
    esc(c.sim || "Sim") + "</button>" +
    '<button type="button" class="btn" id="pub-confirm-nao">' +
    "Não</button></div></div>";
}
function pubGuardadasHtml() {
  var lista = pubS.archivedOrders || [];
  var html = '<div class="card"><div class="rowflex">' +
    '<button type="button" class="btn" id="pub-guardadas-toggle" ' +
    'aria-expanded="' + pubUi.showGuardadas + '">Listas guardadas (' +
    lista.length + ")</button>" +
    '<button type="button" class="btn primary" id="pub-fechar-lista">' +
    "Fechar esta lista e guardar</button></div>" +
    pubConfirmHtml("fechar-lista");
  if (!pubUi.showGuardadas) return html + "</div>";
  if (!lista.length)
    return html + '<p class="dim">Nenhuma lista guardada ainda. ' +
      "Ao fechar a lista atual, ela fica guardada aqui pela data.</p></div>";
  html += '<div class="rowflex mt" role="group" ' +
    'aria-label="Listas guardadas por data">';
  lista.forEach(function (o, i) {
    html += '<button type="button" class="btn small" ' +
      'data-pub-guardada="' + i + '" aria-pressed="' +
      (pubUi.guardadaAberta === i) + '">' +
      esc(pubRotuloGuardada(o)) + "</button>";
  });
  html += "</div>";
  if (pubUi.guardadaAberta != null && lista[pubUi.guardadaAberta])
    html += pubGuardadaAbertaHtml(lista[pubUi.guardadaAberta],
      pubUi.guardadaAberta);
  return html + "</div>";
}
function pubRotuloGuardada(o) {
  var data = o.orderDate || (o.savedAt || "").slice(0, 10);
  var partes = String(data).split("-");
  if (partes.length === 3)
    return "Lista de " + partes[2] + "/" + partes[1] + "/" + partes[0];
  return "Lista guardada";
}
function pubGuardadaDados(o) {
  /* Listas guardadas pelo aplicativo separado não trazem families,
     enviados nem naoQuer: monta do que existe, sem inventar. */
  var d = {
    families: Array.isArray(o.families) ? o.families
      : Object.keys(o.quantities || {}).map(function (n) {
          return [n, "homem"];
        }),
    publications: o.publications || [],
    quantities: o.quantities || {},
    deliveries: o.deliveries || {},
    enviados: o.enviados || {},
    naoQuer: o.naoQuer || {}
  };
  if (!Object.keys(d.enviados).length) {
    d.families.forEach(function (f) {
      if (pubTemQuantidade(d, f[0])) d.enviados[f[0]] = true;
    });
  }
  return d;
}
function pubGuardadaAbertaHtml(o, indice) {
  var d = pubGuardadaDados(o);
  var pediram = d.families.filter(function (f) {
    return pubListaDe(d, f[0]) === "ja";
  });
  var faltandoEntregar = 0, entregues = 0;
  pediram.forEach(function (f) {
    d.publications.forEach(function (p) {
      if (pubQtd(d, f[0], p.name) > 0) {
        if (pubEntregue(d, f[0], p.name)) entregues++;
        else faltandoEntregar++;
      }
    });
  });
  var html = "<h3>" + esc(pubRotuloGuardada(o)) + "</h3>" +
    '<p class="dim">' + pediram.length +
    (pediram.length === 1 ? " família pediu" : " famílias pediram") +
    " · entregues: " + entregues +
    " · faltando entregar: " + faltandoEntregar + "</p>";
  d.publications.forEach(function (p) {
    html += '<p class="dim"><strong>' + esc(p.name) +
      "</strong> — pedidos: " + pubTotal(d, p.name) +
      " · margem: " + (p.margin || 0) +
      " · pedir: " + (pubTotal(d, p.name) + (p.margin || 0)) + "</p>";
  });
  if (!pediram.length)
    html += '<p class="dim">Ninguém pediu nesta lista.</p>';
  pediram.forEach(function (f) {
    html += '<div class="pub-fam"><h3 class="pub-' +
      pubSexoSeguro(f) + '">' + esc(f[0]) + "</h3>" +
      pubQuadrinhosEntrega(d, f[0], indice) + "</div>";
  });
  html += '<p class="mt"><button type="button" class="btn danger" ' +
    'data-pub-apagar-guardada="' + indice + '">' +
    "Apagar esta lista guardada</button></p>" +
    pubConfirmHtml("guardada:" + indice);
  return html;
}
/* Quadrinho grande de entregue, por irmão e publicação: tocou,
   fica verde com OK e "Entregue ✓"; tocou de novo, desmarca. */
function pubQuadrinhosEntrega(d, fam, guardadaIndice) {
  return d.publications.filter(function (p) {
    return pubQtd(d, fam, p.name) > 0;
  }).map(function (p) {
    var ok = pubEntregue(d, fam, p.name);
    return '<button type="button" class="pub-entregue' +
      (ok ? " feito" : "") + '" data-pub-entregue="' + esc(fam) +
      '" data-pub-entregue-pub="' + esc(p.name) + '"' +
      (guardadaIndice == null ? ""
        : ' data-pub-entregue-guardada="' + guardadaIndice + '"') +
      ' aria-pressed="' + ok + '">' +
      '<span class="pub-quadrinho">' + (ok ? "✓" : "") + "</span>" +
      "<span>" + esc(p.name) + " — " + pubQtd(d, fam, p.name) +
      " exemplares" + (ok ? " · Entregue ✓" : " · Entregue") +
      "</span></button>";
  }).join("");
}

/* ----- Pedido: três listas atrás de botões ----- */
function pubRenderPedido() {
  var d = pubS;
  var cont = pubContadores(d);
  var html = '<div class="card"><h2>Pedido de publicação</h2>' +
    '<div class="rowflex">' +
    '<label>Data do pedido<input id="pub-data-pedido" type="date" ' +
    'value="' + esc(d.orderDate) + '"></label>' +
    '<label>Data da entrega<input id="pub-data-entrega" type="date" ' +
    'value="' + esc(d.deliveryDate) + '"></label></div>' +
    '<div class="rowflex mt">' +
    '<button type="button" class="btn primary" id="pub-pdf">' +
    "Gerar PDF</button>" +
    '<button type="button" class="btn" id="pub-zap">' +
    "Enviar por WhatsApp</button></div>" +
    '<p class="dim">No PDF só aparecem os irmãos que querem as ' +
    "publicações, quem está em Já pediu.</p></div>";
  if (d.publications.length) {
    html += '<div class="card"><h3>Totais</h3>';
    d.publications.forEach(function (p) {
      var t = pubTotal(d, p.name);
      html += '<div class="rowflex"><span><strong>' + esc(p.name) +
        "</strong> — pedidos: " + t + " · pedir: " +
        (t + (p.margin || 0)) + "</span>" +
        '<span>margem <button type="button" class="btn small" ' +
        'data-pub-margem="' + esc(p.name) + '" data-pub-delta="-1" ' +
        'aria-label="Diminuir margem de ' + esc(p.name) + '">−</button> ' +
        "<strong>" + (p.margin || 0) + "</strong> " +
        '<button type="button" class="btn small" data-pub-margem="' +
        esc(p.name) + '" data-pub-delta="1" aria-label="Aumentar ' +
        "margem de " + esc(p.name) + '">+</button></span></div>';
    });
    html += "</div>";
  }
  html += pubConfirmHtml();
  html += pubGuardadasHtml();
  var listas = [
    ["faltando", "Faltando pedir", cont.faltando],
    ["ja", "Já pediu", cont.ja],
    ["naoquer", "Não quer", cont.naoquer]
  ];
  html += '<div class="pub-listas" role="group" ' +
    'aria-label="Listas do pedido">';
  listas.forEach(function (l) {
    html += '<button type="button" data-pub-lista="' + l[0] +
      '" aria-pressed="' + (pubUi.lista === l[0]) + '">' + l[1] +
      " (" + l[2] + ")</button>";
  });
  html += "</div>";
  html += pubBuscaHtml("Buscar pelo nome") + pubFiltroHtml();
  html += '<div class="card"><div class="rowflex">' +
    "<h2 style=\"margin:0\">Por família</h2>" +
    '<button type="button" class="btn small" id="pub-edit-fam" ' +
    'aria-expanded="' + pubUi.editFam + '">' +
    (pubUi.editFam ? "Terminar edição ✓" : "Editar famílias") +
    "</button></div>" +
    '<p class="dim">' + d.families.length + " famílias · " +
    d.families.filter(function (f) {
      return pubSexoSeguro(f) === "homem";
    }).length + " homens · " +
    d.families.filter(function (f) {
      return pubSexoSeguro(f) === "mulher";
    }).length + " mulheres</p>";
  if (pubUi.editFam) {
    html += '<div class="rowflex"><input id="pub-nova-fam" ' +
      'placeholder="Nome da família" autocomplete="off">' +
      '<select id="pub-nova-fam-g" aria-label="Homem ou mulher">' +
      '<option value="homem">Homem</option>' +
      '<option value="mulher">Mulher</option></select>' +
      '<button type="button" class="btn primary" id="pub-add-fam">' +
      "Adicionar família</button></div>";
  }
  var visiveis = pubFamsFiltradas().filter(function (f) {
    return pubListaDe(d, f[0]) === pubUi.lista;
  });
  if (!visiveis.length) {
    html += '<p class="dim">' + (pubUi.lista === "faltando"
      ? "Ninguém faltando pedir. Todo mundo já está nas outras listas."
      : pubUi.lista === "ja"
        ? "Ninguém em Já pediu ainda."
        : "Ninguém marcado como não quer.") + "</p>";
  }
  visiveis.forEach(function (f) { html += pubFamiliaPedidoHtml(f); });
  html += "</div>";
  html += pubEditarPublicacoesHtml();
  return html;
}
function pubFamiliaPedidoHtml(f) {
  var d = pubS, nome = f[0], lista = pubListaDe(d, nome);
  var html = '<div class="pub-fam"><h3 class="pub-' +
    pubSexoSeguro(f) + '">' +
    (pubSexoSeguro(f) === "homem" ? "♂ " : "♀ ") + esc(nome) + "</h3>";
  if (pubUi.editFam) {
    html += '<div class="rowflex">' +
      '<button type="button" class="btn small" data-pub-ren-fam="' +
      esc(nome) + '">Editar nome</button>' +
      '<button type="button" class="btn small danger" ' +
      'data-pub-del-fam="' + esc(nome) + '">Deletar</button></div>' +
      '<div class="rowflex mt"><label>Juntar esta família dentro de' +
      '<select data-pub-juntar-select="' + esc(nome) + '">' +
      d.families.filter(function (x) { return x[0] !== nome; })
        .map(function (x) {
          return '<option value="' + esc(x[0]) + '">' + esc(x[0]) +
            "</option>";
        }).join("") + "</select></label>" +
      '<button type="button" class="btn small" data-pub-juntar="' +
      esc(nome) + '">Juntar</button></div>';
  }
  html += pubConfirmHtml("familia:" + nome);
  if (!d.publications.length) {
    html += '<p class="dim">Nenhuma publicação no pedido. Adicione em ' +
      "Editar publicações aqui embaixo.</p>";
  } else if (lista !== "naoquer") {
    html += '<div class="pub-quads">';
    d.publications.forEach(function (p) {
      var q = pubQtd(d, nome, p.name);
      html += '<div class="pub-quad" style="border-color:' +
        pubCorSegura(p.color) + '"><div class="pub-quad-nome">' +
        esc(p.name) + '</div><div class="pub-quad-ctl">' +
        '<button type="button" class="pub-round minus" ' +
        'data-pub-qtd="' + esc(nome) + '" data-pub-qtd-pub="' +
        esc(p.name) + '" data-pub-delta="-1" aria-label="Tirar um ' +
        esc(p.name) + " de " + esc(nome) + '">−</button>' +
        '<span class="pub-q">' + q + "</span>" +
        '<button type="button" class="pub-round" style="background:' +
        pubCorSegura(p.color) + '" data-pub-qtd="' + esc(nome) +
        '" data-pub-qtd-pub="' + esc(p.name) + '" data-pub-delta="1" ' +
        'aria-label="Adicionar um ' + esc(p.name) + " para " +
        esc(nome) + '">+</button></div></div>';
    });
    html += "</div>";
  }
  var resumo = pubResumoPedido(d, nome);
  if (lista === "faltando") {
    if (resumo)
      html += '<p class="dim">Preenchendo: ' + esc(resumo) + "</p>";
    html += '<div class="rowflex mt">';
    if (resumo)
      html += '<button type="button" class="btn primary" ' +
        'data-pub-enviar="' + esc(nome) + '">Enviar pedido</button>';
    html += '<button type="button" class="btn" data-pub-naoquer="' +
      esc(nome) + '">Não quer / não utiliza</button></div>';
  } else if (lista === "ja") {
    html += '<p class="dim">Pediu: ' + esc(resumo) + "</p>" +
      '<div class="rowflex mt"><button type="button" class="btn" ' +
      'data-pub-voltar="' + esc(nome) + '">' +
      "Voltar para Faltando pedir</button></div>";
  } else {
    html += '<p class="dim">Não quer / não utiliza.</p>' +
      '<div class="rowflex mt"><button type="button" class="btn" ' +
      'data-pub-voltar-naoquer="' + esc(nome) + '">' +
      "Voltar para Faltando pedir</button></div>";
  }
  return html + "</div>";
}
function pubEditarPublicacoesHtml() {
  var d = pubS;
  var html = '<div class="card"><button type="button" class="btn" ' +
    'id="pub-edit-pubs" aria-expanded="' + pubUi.editPubs + '">' +
    (pubUi.editPubs ? "Fechar edição de publicações"
      : "Editar publicações") + "</button>";
  if (!pubUi.editPubs) return html + "</div>";
  d.publications.forEach(function (p) {
    html += '<div class="rowflex mt"><input value="' + esc(p.name) +
      '" data-pub-ren-pub="' + esc(p.name) +
      '" aria-label="Nome da publicação">' +
      PUB_CORES.map(function (c) {
        return '<button type="button" class="pub-cor' +
          (p.color === c ? " on" : "") + '" style="background:' + c +
          '" data-pub-cor="' + esc(p.name) + '" data-pub-cor-valor="' +
          c + '" aria-label="Cor do botão de ' + esc(p.name) +
          '"></button>';
      }).join("") +
      '<button type="button" class="btn small danger" ' +
      'data-pub-del-pub="' + esc(p.name) + '">Remover ' +
      esc(p.name) + "</button></div>" +
      pubConfirmHtml("publicacao:" + p.name);
  });
  html += "<h3>Adicionar nova publicação</h3>" +
    '<p class="dim">Toque no campo e escolha da listinha, ou escreva ' +
    "o nome. Ela vira um quadradinho novo para todas as famílias — " +
    "sem limite.</p>" +
    '<input id="pub-nova-pub" placeholder="Nome da publicação" ' +
    'autocomplete="off"><div id="pub-sugs"></div>' +
    '<p class="dim">Cor do botão +:</p><div class="rowflex">' +
    PUB_CORES.map(function (c) {
      return '<button type="button" class="pub-cor' +
        (pubUi.corSel === c ? " on" : "") + '" style="background:' + c +
        '" data-pub-cor-sel="' + c + '" aria-label="Escolher cor">' +
        "</button>";
    }).join("") + "</div>" +
    '<p><button type="button" class="btn primary block" ' +
    'id="pub-add-pub">Adicionar publicação</button></p>' +
    "<h3>Listinha pronta</h3>";
  d.suggestions.forEach(function (n, i) {
    html += '<div class="rowflex mt"><input value="' + esc(n) +
      '" data-pub-ren-sug="' + i + '" aria-label="Nome da listinha">' +
      '<button type="button" class="btn small danger" ' +
      'data-pub-del-sug="' + i + '">Remover</button></div>' +
      pubConfirmHtml("listinha:" + i);
  });
  html += '<div class="rowflex mt"><input id="pub-nova-sug" ' +
    'placeholder="Nome novo para a listinha" autocomplete="off">' +
    '<button type="button" class="btn" id="pub-add-sug">' +
    "Adicionar à listinha</button></div>";
  return html + "</div>";
}

/* ----- Entrega ----- */
function pubRenderEntrega() {
  var d = pubS;
  var pend = d.families.filter(function (f) {
    return pubListaDe(d, f[0]) === "ja" && d.publications.some(
      function (p) {
        return pubQtd(d, f[0], p.name) > 0 &&
          !pubEntregue(d, f[0], p.name);
      });
  });
  var html = '<div class="card"><h2>Entrega</h2>' +
    '<p class="dim">Quem enviou o pedido aparece aqui sozinho. ' +
    "Toque no quadrinho para marcar que já entregou.</p>" +
    '<label class="pub-check"><input type="checkbox" ' +
    'id="pub-so-falta"' + (pubUi.soFalta ? " checked" : "") +
    "> Só quem falta entregar (" + pend.length + " famílias)</label>" +
    "</div>";
  html += pubConfirmHtml();
  html += pubGuardadasHtml();
  html += pubBuscaHtml("Buscar pelo nome") + pubFiltroHtml();
  html += '<div class="card">';
  var lista = pubFamsFiltradas().filter(function (f) {
    if (pubListaDe(d, f[0]) !== "ja") return false;
    if (pubUi.soFalta && pend.indexOf(f) < 0) return false;
    return true;
  });
  if (!lista.length)
    html += '<p class="dim">Ninguém para mostrar aqui.</p>';
  lista.forEach(function (f) {
    html += '<div class="pub-fam"><h3 class="pub-' +
      pubSexoSeguro(f) + '">' + esc(f[0]) + "</h3>" +
      pubQuadrinhosEntrega(d, f[0], null) + "</div>";
  });
  return html + "</div>";
}

/* ----- Irmãos ----- */
function pubGrupoDe(b) { return pubS.groups[b[1] - 1] || null; }
function pubRenderIrmaos() {
  var d = pubS;
  var html = '<div class="card"><h2>Todos os irmãos</h2>' +
    '<p class="dim">' + d.brothers.length + " irmãos</p>" +
    '<div class="rowflex">' +
    '<button type="button" class="btn" id="pub-pdf-irmaos">' +
    "Imprimir</button>" +
    '<button type="button" class="btn" id="pub-zap-irmaos">' +
    "Enviar por WhatsApp</button>" +
    '<button type="button" class="btn" id="pub-edit-irmaos" ' +
    'aria-expanded="' + pubUi.editIrmaos + '">' +
    (pubUi.editIrmaos ? "Terminar edição ✓" : "Editar irmãos") +
    "</button></div></div>";
  html += pubConfirmHtml();
  html += pubBuscaHtml("Buscar pelo nome");
  html += '<div class="card">';
  if (pubUi.editIrmaos) {
    html += '<div class="rowflex"><input id="pub-novo-irmao" ' +
      'placeholder="Nome completo" autocomplete="off">' +
      '<select id="pub-novo-irmao-g" aria-label="Grupo">' +
      '<option value="0">Sem grupo</option>' +
      d.groups.map(function (g, i) {
        return '<option value="' + (i + 1) + '">' + esc(g.name) +
          "</option>";
      }).join("") + "</select>" +
      '<button type="button" class="btn primary" id="pub-add-irmao">' +
      "Adicionar</button></div>";
  }
  var q = pubNorm(pubUi.busca);
  var lista = d.brothers.filter(function (b) {
    return !q || pubNorm(b[0]).indexOf(q) >= 0;
  }).slice().sort(function (a, b) {
    return String(a[0]).localeCompare(String(b[0]), "pt-BR");
  });
  if (!lista.length)
    html += '<p class="dim">Nenhum irmão para mostrar aqui.</p>';
  lista.forEach(function (b) {
    var g = pubGrupoDe(b);
    html += '<div class="pub-linha"><strong>' + esc(b[0]) +
      '</strong> <span class="dim">' +
      (g ? esc(g.name) : "Sem grupo") + "</span>";
    if (pubUi.editIrmaos) {
      html += ' <span class="rowflex mt">' +
        '<button type="button" class="btn small" ' +
        'data-pub-ren-irmao="' + esc(b[0]) + '">Editar</button>' +
        '<select data-pub-grupo-irmao="' + esc(b[0]) +
        '" aria-label="Grupo de ' + esc(b[0]) + '">' +
        '<option value="0"' + (!g ? " selected" : "") +
        ">Sem grupo</option>" +
        d.groups.map(function (x, i) {
          return '<option value="' + (i + 1) + '"' +
            (b[1] === i + 1 ? " selected" : "") + ">" + esc(x.name) +
            "</option>";
        }).join("") + "</select>" +
        '<button type="button" class="btn small danger" ' +
        'data-pub-del-irmao="' + esc(b[0]) + '">Remover</button>' +
        "</span>";
    }
    html += pubConfirmHtml("irmao:" + b[0]) + "</div>";
  });
  return html + "</div>";
}

/* ----- Grupos ----- */
function pubSobrenome(n) {
  var p = String(n).replace(/\./g, "").split(" ");
  return p[p.length - 1];
}
function pubCaixasFamilia(membros) {
  var caixas = [], usados = {};
  membros.forEach(function (b) {
    if (usados[b[0]]) return;
    var caixa = [b]; usados[b[0]] = 1;
    membros.forEach(function (x) {
      if (usados[x[0]]) return;
      var junto = (b[2] && x[2] === b[2]) ||
        (!b[2] && !x[2] &&
          pubNorm(pubSobrenome(x[0])) === pubNorm(pubSobrenome(b[0])));
      if (junto) { caixa.push(x); usados[x[0]] = 1; }
    });
    caixas.push(caixa);
  });
  caixas.sort(function (a, b) {
    return String(a[0][0]).localeCompare(String(b[0][0]), "pt-BR");
  });
  return caixas.map(function (c) {
    return '<span class="pub-fambox">' + c.map(function (b) {
      return "<span>" + esc(b[0]) + "</span>";
    }).join("") + "</span>";
  }).join("");
}
function pubSexoIrmao(b) {
  var achado = null;
  pubS.families.forEach(function (f) {
    if (pubNorm(f[0]) === pubNorm(b[0])) achado = f;
  });
  return achado ? pubSexoSeguro(achado) : "homem";
}
function pubRenderGrupos() {
  var d = pubS;
  function bt(v, t) {
    return '<button type="button" class="btn small" ' +
      'data-pub-ordem-grupos="' + v + '" aria-pressed="' +
      (pubUi.ordemGrupos === v) + '">' + t + "</button>";
  }
  var html = '<div class="card"><h2>Todos os grupos</h2>' +
    '<p class="dim">' + d.groups.length + " grupos · " +
    d.brothers.length + " irmãos</p>" +
    '<div class="rowflex">' + bt("familia", "Por família") +
    bt("alfa", "Ordem alfabética") +
    bt("hm", "Homens e mulheres") + "</div>" +
    '<div class="rowflex mt">' +
    '<button type="button" class="btn" id="pub-pdf-grupos">' +
    "Imprimir</button>" +
    '<button type="button" class="btn" id="pub-zap-grupos">' +
    "Enviar por WhatsApp</button>" +
    '<button type="button" class="btn" id="pub-edit-grupos" ' +
    'aria-expanded="' + pubUi.editGrupos + '">' +
    (pubUi.editGrupos ? "Terminar edição ✓" : "Editar grupos") +
    "</button></div></div>";
  html += pubConfirmHtml();
  html += pubBuscaHtml("Buscar pelo nome");
  var q = pubNorm(pubUi.busca);
  d.groups.forEach(function (g, i) {
    var membros = d.brothers.filter(function (b) {
      return b[1] === i + 1 && (!q || pubNorm(b[0]).indexOf(q) >= 0);
    });
    html += '<div class="card"><div class="pub-grupo-head pub-g' +
      ((i % 5) + 1) + '"><h2>' + esc(g.name) +
      ' <span class="pub-grupo-qtd">' + membros.length +
      " irmãos</span></h2>" +
      "<p>Dirigente: " + esc(g.leader || "a definir") +
      " · Ajudante: " + esc(g.assistant || "a definir") + "</p>" +
      "<p>Horário: " + esc(g.schedule || "") + "</p>" +
      "<p>Local: " + esc(g.location || "") + "</p></div>";
    if (pubUi.editGrupos) {
      [["name", "Nome do grupo"], ["leader", "Dirigente"],
       ["assistant", "Ajudante"], ["schedule", "Horário"],
       ["location", "Local"]].forEach(function (campo) {
        html += "<label>" + campo[1] +
          '<input value="' + esc(g[campo[0]] || "") +
          '" data-pub-ed-grupo="' + i + '" data-pub-ed-campo="' +
          campo[0] + '"></label>';
      });
      html += '<p><button type="button" class="btn danger" ' +
        'data-pub-del-grupo="' + i + '">Remover grupo</button></p>' +
        pubConfirmHtml("grupo:" + i);
    }
    if (pubUi.ordemGrupos === "familia") {
      html += pubCaixasFamilia(membros);
    } else if (pubUi.ordemGrupos === "alfa") {
      html += membros.slice().sort(function (a, b) {
        return String(a[0]).localeCompare(String(b[0]), "pt-BR");
      }).map(function (b) {
        return '<div class="pub-linha">' + esc(b[0]) + "</div>";
      }).join("");
    } else {
      var hs = membros.filter(function (b) {
        return pubSexoIrmao(b) === "homem";
      });
      var ms = membros.filter(function (b) {
        return pubSexoIrmao(b) === "mulher";
      });
      html += "<h3>♂ Homens (" + hs.length + ")</h3>" +
        hs.map(function (b) {
          return '<div class="pub-linha">' + esc(b[0]) + "</div>";
        }).join("") +
        "<h3>♀ Mulheres (" + ms.length + ")</h3>" +
        ms.map(function (b) {
          return '<div class="pub-linha">' + esc(b[0]) + "</div>";
        }).join("");
    }
    html += "</div>";
  });
  if (pubUi.editGrupos)
    html += '<div class="card"><button type="button" class="btn" ' +
      'id="pub-add-grupo">Adicionar grupo</button></div>';
  return html;
}

/* ----- ações ----- */
function pubAviso(texto) {
  pubUi.notice = texto; pubUi.error = ""; render();
}
function pubMudaQtd(fam, pub, delta) {
  if (!pubS.quantities[fam]) pubS.quantities[fam] = {};
  pubS.quantities[fam][pub] = Math.max(0,
    (Number(pubS.quantities[fam][pub]) || 0) + delta);
  pubUi.notice = ""; pubUi.error = "";
  pubSave(); render();
}
function pubEnviarPedido(fam) {
  if (!pubTemQuantidade(pubS, fam)) return;
  pubS.enviados[fam] = true;
  delete pubS.naoQuer[fam];
  var cont = pubContadores(pubS);
  pubSave();
  pubAviso(fam + " está em Já pediu (" + cont.ja + ").");
}
function pubMarcarNaoQuer(fam) {
  pubS.naoQuer[fam] = true;
  delete pubS.enviados[fam];
  pubSave();
  pubAviso(fam + " foi para Não quer.");
}
function pubVoltarNaoQuer(fam) {
  delete pubS.naoQuer[fam];
  pubSave();
  pubAviso(fam + " voltou para Faltando pedir.");
}
function pubVoltarJaPediu(fam) {
  /* Volta para Faltando pedir mantendo as quantidades preenchidas:
     nada é apagado; só sai de Já pediu até enviar de novo. */
  delete pubS.enviados[fam];
  pubSave();
  pubAviso(fam + " voltou para Faltando pedir, com as quantidades " +
    "preenchidas. Toque em Enviar pedido para mandar de novo.");
}
function pubMarcaEntrega(fam, pub, guardadaIndice) {
  if (guardadaIndice == null) {
    if (!pubS.deliveries[fam]) pubS.deliveries[fam] = {};
    pubS.deliveries[fam][pub] = !pubS.deliveries[fam][pub];
  } else {
    var o = pubS.archivedOrders[guardadaIndice];
    if (!o) return;
    if (!o.deliveries || typeof o.deliveries !== "object")
      o.deliveries = {};
    if (!o.deliveries[fam]) o.deliveries[fam] = {};
    o.deliveries[fam][pub] = !o.deliveries[fam][pub];
  }
  pubUi.notice = ""; pubUi.error = "";
  pubSave(); render();
}
function pubFecharLista() {
  var d = pubS;
  var cont = pubContadores(d);
  d.archivedOrders.unshift({
    savedAt: new Date().toISOString(),
    orderDate: d.orderDate,
    deliveryDate: d.deliveryDate,
    publications: pubClone(d.publications),
    quantities: pubClone(d.quantities),
    deliveries: pubClone(d.deliveries),
    families: pubClone(d.families),
    enviados: pubClone(d.enviados),
    naoQuer: pubClone(d.naoQuer)
  });
  /* Tela limpa para a próxima lista, sem apagar a anterior. Quem
     não quer continua marcado, porque não utiliza; dá para voltar
     para Faltando pedir a qualquer hora. */
  d.quantities = {};
  d.deliveries = {};
  d.enviados = {};
  d.publications.forEach(function (p) { p.margin = 0; });
  pubUi.lista = "faltando";
  pubUi.showGuardadas = true;
  pubUi.guardadaAberta = 0;
  pubSave();
  pubAviso("Lista guardada com a data: " + cont.ja + " em Já pediu, " +
    cont.faltando + " faltando pedir e " + cont.naoquer +
    " não quer. A tela limpou para a próxima lista.");
}
function pubApagarGuardada(indice) {
  pubS.archivedOrders.splice(indice, 1);
  pubUi.guardadaAberta = null;
  pubSave();
  pubAviso("Lista guardada apagada.");
}
function pubJuntarFamilia(origem, destino) {
  /* Junta uma família dentro de outra, somando quantidades e
     marcas de entregue, e tira a origem como família separada.
     Ninguém é apagado da lista de irmãos. */
  if (!origem || !destino || origem === destino) return;
  ["quantities", "deliveries"].forEach(function (campo) {
    var de = pubS[campo][origem] || {};
    if (!pubS[campo][destino]) pubS[campo][destino] = {};
    Object.keys(de).forEach(function (pub) {
      if (campo === "quantities")
        pubS[campo][destino][pub] =
          (Number(pubS[campo][destino][pub]) || 0) +
          (Number(de[pub]) || 0);
      else if (de[pub]) pubS[campo][destino][pub] = true;
    });
    delete pubS[campo][origem];
  });
  if (pubS.enviados[origem]) pubS.enviados[destino] = true;
  if (pubS.naoQuer[origem] && !pubS.enviados[destino])
    pubS.naoQuer[destino] = true;
  delete pubS.enviados[origem];
  delete pubS.naoQuer[origem];
  pubS.families = pubS.families.filter(function (f) {
    return f[0] !== origem;
  });
  pubSave();
  pubAviso(origem + " entrou na família de " + destino +
    " e saiu como família separada.");
}
function pubRenomearFamilia(velho, novo) {
  novo = String(novo || "").trim();
  if (!novo || novo === velho) { render(); return; }
  if (pubS.families.some(function (f) {
    return f[0] !== velho && pubNorm(f[0]) === pubNorm(novo);
  })) {
    pubUi.error = "Já tem essa família registrada.";
    render(); return;
  }
  pubS.families.forEach(function (f) { if (f[0] === velho) f[0] = novo; });
  ["quantities", "deliveries", "enviados", "naoQuer"].forEach(
    function (campo) {
      if (pubS[campo][velho] !== undefined) {
        pubS[campo][novo] = pubS[campo][velho];
        delete pubS[campo][velho];
      }
    });
  pubSave();
  pubAviso("Família renomeada para " + novo + ".");
}

/* ----- PDF: só quem está em Já pediu ----- */
function pubLinhasPedido() {
  var d = pubS;
  var L = ["Pedido de publicação",
    "Data do pedido: " + (d.orderDate || "—") +
    "   Data da entrega: " + (d.deliveryDate || "—"), ""];
  d.publications.forEach(function (p) {
    var t = pubTotal(d, p.name);
    L.push(p.name + " — pedidos: " + t + " · margem: " +
      (p.margin || 0) + " · pedir: " + (t + (p.margin || 0)));
  });
  L.push("");
  d.families.forEach(function (f) {
    if (pubListaDe(d, f[0]) !== "ja") return;
    L.push(f[0] + " — " + pubResumoPedido(d, f[0]));
  });
  return L;
}
function pubLinhasIrmaos() {
  var L = ["Lista completa de irmãos — " + pubS.brothers.length +
    " irmãos", ""];
  pubS.brothers.slice().sort(function (a, b) {
    return String(a[0]).localeCompare(String(b[0]), "pt-BR");
  }).forEach(function (b) {
    var g = pubGrupoDe(b);
    L.push(b[0] + " — " + (g ? g.name : "Sem grupo"));
  });
  return L;
}
function pubLinhasGrupos() {
  var L = ["Grupos da congregação", ""];
  pubS.groups.forEach(function (g, i) {
    var m = pubS.brothers.filter(function (b) { return b[1] === i + 1; });
    L.push(g.name + " (" + m.length + " irmãos) — Dirigente: " +
      (g.leader || "") + " · Ajudante: " + (g.assistant || ""));
    L.push("Horário: " + (g.schedule || "") +
      " · Local: " + (g.location || ""));
    if (pubUi.ordemGrupos === "hm") {
      L.push("Homens: " + m.filter(function (b) {
        return pubSexoIrmao(b) === "homem";
      }).map(function (b) { return b[0]; }).join(", "));
      L.push("Mulheres: " + m.filter(function (b) {
        return pubSexoIrmao(b) === "mulher";
      }).map(function (b) { return b[0]; }).join(", "));
    } else {
      L.push(m.map(function (b) { return b[0]; }).join(", "));
    }
    L.push("");
  });
  return L;
}
/* PDF no mesmo caminho das outras folhas do Portal, sem biblioteca
   de fora: texto simples em páginas A4. */
function pubPdfBytes(linhas) {
  var margem = 42, largura = A4_WIDTH - margem * 2;
  var paginas = [], ops = [], y = 52;
  function novaPagina() {
    if (ops.length) paginas.push(ops);
    ops = []; y = 52;
  }
  function linha(texto, tamanho, negrito) {
    var palavras = String(texto).split(" ");
    var atual = "";
    function empurra(t) {
      if (y > A4_HEIGHT - 48) novaPagina();
      ops.push({ text: t, x: margem, baseline: y, size: tamanho,
        bold: !!negrito, color: "#16232c", letterSpacing: 0 });
      y += tamanho + 5;
    }
    palavras.forEach(function (w) {
      var teste = atual ? atual + " " + w : w;
      if (textWidth(teste, tamanho, negrito) > largura && atual) {
        empurra(atual); atual = w;
      } else atual = teste;
    });
    empurra(atual);
  }
  linhas.forEach(function (l, i) {
    if (l === "") { y += 8; return; }
    linha(l, i === 0 ? 16 : 11.5, i === 0);
  });
  novaPagina();
  return pdfBytesFromPages(paginas);
}
function pubBaixarPdf(linhas, nome) {
  downloadPdfBytes(pubPdfBytes(linhas), nome);
}
function pubZapPdf(linhas, nome) {
  var bytes = pubPdfBytes(linhas);
  var file = null;
  try {
    file = new File([bytes], nome, { type: "application/pdf" });
  } catch (e) {}
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: nome }).catch(function () {});
  } else {
    downloadPdfBytes(bytes, nome);
    pubAviso("O PDF foi baixado. Anexe ele na conversa do WhatsApp.");
  }
}

/* ----- ligar os botões da tela ----- */
function pubOn(selector, fn) {
  Array.prototype.forEach.call(document.querySelectorAll(selector),
    function (el) { fn(el); });
}
function pubClickId(id, fn) {
  var el = document.getElementById(id);
  if (el) el.onclick = fn;
}
function pubPedirConfirmacao(texto, sim, acao, campoValor, local) {
  pubUi.confirm = { texto: texto, sim: sim, acao: acao,
    campoValor: campoValor == null ? null : campoValor,
    local: local || null };
  pubUi.notice = ""; pubUi.error = "";
  render();
  var caixa = document.querySelector(".pub-confirm");
  if (caixa && caixa.scrollIntoView)
    caixa.scrollIntoView({ block: "nearest" });
  var campo = document.getElementById("pub-confirm-campo");
  if (campo) { campo.focus(); campo.select(); }
}
function wirePublicacoes() {
  if (!canEdit()) return;
  if (!pubS && !pubLoading && !pubError) pubFetch();
  pubClickId("pub-retry", function () {
    pubError = ""; render(); pubFetch();
  });
  if (!pubS) return;
  pubOn("[data-pub-parte]", function (btn) {
    btn.onclick = function () {
      pubUi.parte = btn.getAttribute("data-pub-parte");
      pubUi.busca = ""; pubUi.confirm = null;
      pubUi.notice = ""; pubUi.error = "";
      render(); window.scrollTo(0, 0);
    };
  });
  pubOn("[data-pub-lista]", function (btn) {
    btn.onclick = function () {
      pubUi.lista = btn.getAttribute("data-pub-lista");
      pubUi.confirm = null; render();
    };
  });
  pubOn("[data-pub-filtro]", function (btn) {
    btn.onclick = function () {
      pubUi.filtro = btn.getAttribute("data-pub-filtro");
      render();
    };
  });
  var busca = document.getElementById("pub-busca");
  if (busca) busca.oninput = function () {
    pubUi.busca = busca.value;
    var pos = busca.selectionStart;
    render();
    var novo = document.getElementById("pub-busca");
    if (novo) { novo.focus(); novo.setSelectionRange(pos, pos); }
  };
  var dataPedido = document.getElementById("pub-data-pedido");
  if (dataPedido) dataPedido.onchange = function () {
    pubS.orderDate = dataPedido.value; pubSave();
  };
  var dataEntrega = document.getElementById("pub-data-entrega");
  if (dataEntrega) dataEntrega.onchange = function () {
    pubS.deliveryDate = dataEntrega.value; pubSave();
  };
  pubClickId("pub-pdf", function () {
    pubBaixarPdf(pubLinhasPedido(), "pedido-publicacoes.pdf");
  });
  pubClickId("pub-zap", function () {
    pubZapPdf(pubLinhasPedido(), "pedido-publicacoes.pdf");
  });
  pubClickId("pub-pdf-irmaos", function () {
    pubBaixarPdf(pubLinhasIrmaos(), "lista-irmaos.pdf");
  });
  pubClickId("pub-zap-irmaos", function () {
    pubZapPdf(pubLinhasIrmaos(), "lista-irmaos.pdf");
  });
  pubClickId("pub-pdf-grupos", function () {
    pubBaixarPdf(pubLinhasGrupos(), "grupos.pdf");
  });
  pubClickId("pub-zap-grupos", function () {
    pubZapPdf(pubLinhasGrupos(), "grupos.pdf");
  });
  pubOn("[data-pub-margem]", function (btn) {
    btn.onclick = function () {
      var nome = btn.getAttribute("data-pub-margem");
      var delta = Number(btn.getAttribute("data-pub-delta")) || 0;
      pubS.publications.forEach(function (p) {
        if (p.name === nome)
          p.margin = Math.max(0, (p.margin || 0) + delta);
      });
      pubSave(); render();
    };
  });
  pubOn("[data-pub-qtd]", function (btn) {
    btn.onclick = function () {
      pubMudaQtd(btn.getAttribute("data-pub-qtd"),
        btn.getAttribute("data-pub-qtd-pub"),
        Number(btn.getAttribute("data-pub-delta")) || 0);
    };
  });
  pubOn("[data-pub-enviar]", function (btn) {
    btn.onclick = function () {
      pubEnviarPedido(btn.getAttribute("data-pub-enviar"));
    };
  });
  pubOn("[data-pub-naoquer]", function (btn) {
    btn.onclick = function () {
      pubMarcarNaoQuer(btn.getAttribute("data-pub-naoquer"));
    };
  });
  pubOn("[data-pub-voltar-naoquer]", function (btn) {
    btn.onclick = function () {
      pubVoltarNaoQuer(btn.getAttribute("data-pub-voltar-naoquer"));
    };
  });
  pubOn("[data-pub-voltar]", function (btn) {
    btn.onclick = function () {
      var fam = btn.getAttribute("data-pub-voltar");
      pubPedirConfirmacao(
        fam + " pediu: " + pubResumoPedido(pubS, fam) +
        ". Voltar para Faltando pedir? As quantidades ficam " +
        "preenchidas e nada é apagado.",
        "Voltar", function () { pubVoltarJaPediu(fam); },
        null, "familia:" + fam);
    };
  });
  pubOn("[data-pub-entregue]", function (btn) {
    btn.onclick = function () {
      var g = btn.getAttribute("data-pub-entregue-guardada");
      pubMarcaEntrega(btn.getAttribute("data-pub-entregue"),
        btn.getAttribute("data-pub-entregue-pub"),
        g == null ? null : Number(g));
    };
  });
  var soFalta = document.getElementById("pub-so-falta");
  if (soFalta) soFalta.onchange = function () {
    pubUi.soFalta = soFalta.checked; render();
  };
  pubClickId("pub-guardadas-toggle", function () {
    pubUi.showGuardadas = !pubUi.showGuardadas; render();
  });
  pubOn("[data-pub-guardada]", function (btn) {
    btn.onclick = function () {
      var i = Number(btn.getAttribute("data-pub-guardada"));
      pubUi.guardadaAberta = pubUi.guardadaAberta === i ? null : i;
      render();
    };
  });
  pubClickId("pub-fechar-lista", function () {
    var cont = pubContadores(pubS);
    pubPedirConfirmacao(
      "Fechar esta lista e guardar? Ficam guardados " + cont.ja +
      " em Já pediu, " + cont.faltando + " faltando pedir e " +
      cont.naoquer + " não quer, com pedido e entrega do jeito " +
      "que estão. A tela limpa para a próxima lista e a anterior " +
      "não é apagada.",
      "Fechar e guardar", function () { pubFecharLista(); },
      null, "fechar-lista");
  });
  pubOn("[data-pub-apagar-guardada]", function (btn) {
    btn.onclick = function () {
      var i = Number(btn.getAttribute("data-pub-apagar-guardada"));
      var o = pubS.archivedOrders[i];
      pubPedirConfirmacao(
        "Apagar a " + pubRotuloGuardada(o).toLowerCase() +
        "? Não tem volta.",
        "Apagar", function () { pubApagarGuardada(i); },
        null, "guardada:" + i);
    };
  });
  pubClickId("pub-confirm-sim", function () {
    var c = pubUi.confirm;
    if (!c) return;
    var campo = document.getElementById("pub-confirm-campo");
    var valor = campo ? campo.value : null;
    pubUi.confirm = null;
    if (c.acao) c.acao(valor);
  });
  pubClickId("pub-confirm-nao", function () {
    pubUi.confirm = null; render();
  });
  wirePublicacoesEdicao();
}
function wirePublicacoesEdicao() {
  pubClickId("pub-edit-fam", function () {
    pubUi.editFam = !pubUi.editFam; render();
  });
  pubClickId("pub-edit-pubs", function () {
    pubUi.editPubs = !pubUi.editPubs; render();
  });
  pubClickId("pub-edit-irmaos", function () {
    pubUi.editIrmaos = !pubUi.editIrmaos; render();
  });
  pubClickId("pub-edit-grupos", function () {
    pubUi.editGrupos = !pubUi.editGrupos; render();
  });
  pubClickId("pub-add-fam", function () {
    var nome = (document.getElementById("pub-nova-fam").value || "")
      .trim();
    if (!nome) return;
    if (pubS.families.some(function (f) {
      return pubNorm(f[0]) === pubNorm(nome);
    })) {
      pubUi.error = "Já tem essa família registrada."; render(); return;
    }
    pubS.families.push([nome,
      document.getElementById("pub-nova-fam-g").value]);
    pubS.families.sort(function (a, b) {
      return String(a[0]).localeCompare(String(b[0]), "pt-BR");
    });
    pubSave();
    pubAviso("Família " + nome + " adicionada.");
  });
  pubOn("[data-pub-ren-fam]", function (btn) {
    btn.onclick = function () {
      var nome = btn.getAttribute("data-pub-ren-fam");
      pubPedirConfirmacao("Nome da família", "Salvar",
        function (novo) { pubRenomearFamilia(nome, novo); }, nome,
        "familia:" + nome);
    };
  });
  pubOn("[data-pub-del-fam]", function (btn) {
    btn.onclick = function () {
      var nome = btn.getAttribute("data-pub-del-fam");
      pubPedirConfirmacao("Deletar a família " + nome + "?",
        "Deletar", function () {
          pubS.families = pubS.families.filter(function (f) {
            return f[0] !== nome;
          });
          delete pubS.quantities[nome];
          delete pubS.deliveries[nome];
          delete pubS.enviados[nome];
          delete pubS.naoQuer[nome];
          pubSave();
          pubAviso("Família " + nome + " deletada.");
        }, null, "familia:" + nome);
    };
  });
  pubOn("[data-pub-juntar]", function (btn) {
    btn.onclick = function () {
      var origem = btn.getAttribute("data-pub-juntar");
      var sel = document.querySelector(
        '[data-pub-juntar-select="' + origem + '"]');
      var destino = sel ? sel.value : "";
      if (!destino) return;
      pubPedirConfirmacao(
        "Juntar " + origem + " dentro da família de " + destino +
        "? As quantidades somam e " + origem +
        " sai como família separada. Ninguém sai da lista de irmãos.",
        "Juntar", function () { pubJuntarFamilia(origem, destino); },
        null, "familia:" + origem);
    };
  });
  pubOn("[data-pub-ren-pub]", function (input) {
    input.onchange = function () {
      var velho = input.getAttribute("data-pub-ren-pub");
      var novo = input.value.trim();
      if (!novo || novo === velho) { render(); return; }
      if (pubS.publications.some(function (p) {
        return p.name !== velho && pubNorm(p.name) === pubNorm(novo);
      })) {
        pubUi.error = "Já tem essa publicação no pedido.";
        render(); return;
      }
      pubS.publications.forEach(function (p) {
        if (p.name === velho) p.name = novo;
      });
      [pubS.quantities, pubS.deliveries].forEach(function (m) {
        Object.keys(m).forEach(function (fam) {
          if (m[fam][velho] !== undefined) {
            m[fam][novo] = m[fam][velho];
            delete m[fam][velho];
          }
        });
      });
      pubSave(); render();
    };
  });
  pubOn("[data-pub-cor]", function (btn) {
    btn.onclick = function () {
      var nome = btn.getAttribute("data-pub-cor");
      pubS.publications.forEach(function (p) {
        if (p.name === nome)
          p.color = btn.getAttribute("data-pub-cor-valor");
      });
      pubSave(); render();
    };
  });
  pubOn("[data-pub-cor-sel]", function (btn) {
    btn.onclick = function () {
      pubUi.corSel = btn.getAttribute("data-pub-cor-sel");
      render();
    };
  });
  pubOn("[data-pub-del-pub]", function (btn) {
    btn.onclick = function () {
      var nome = btn.getAttribute("data-pub-del-pub");
      var total = pubS.families.reduce(function (a, f) {
        return a + pubQtd(pubS, f[0], nome);
      }, 0);
      pubPedirConfirmacao(
        "Remover " + nome + " do pedido?" +
        (total > 0
          ? " Tem " + total + " exemplares pedidos dela."
          : ""),
        "Remover", function () {
          pubS.publications = pubS.publications.filter(function (p) {
            return p.name !== nome;
          });
          [pubS.quantities, pubS.deliveries].forEach(function (m) {
            Object.keys(m).forEach(function (fam) {
              delete m[fam][nome];
            });
          });
          pubSave(); render();
        }, null, "publicacao:" + nome);
    };
  });
  var novaPub = document.getElementById("pub-nova-pub");
  if (novaPub) {
    var mostraSug = function () {
      var v = pubNorm(novaPub.value);
      var caixa = document.getElementById("pub-sugs");
      if (!caixa) return;
      caixa.innerHTML = pubS.suggestions.filter(function (n) {
        return !v || pubNorm(n).indexOf(v) >= 0;
      }).map(function (n) {
        return '<button type="button" class="btn small pub-sug" ' +
          'data-pub-sug="' + esc(n) + '">' + esc(n) + "</button>";
      }).join("");
      pubOn("[data-pub-sug]", function (btn) {
        btn.onclick = function () {
          novaPub.value = btn.getAttribute("data-pub-sug");
          caixa.innerHTML = "";
          novaPub.focus();
        };
      });
    };
    novaPub.onfocus = mostraSug;
    novaPub.oninput = mostraSug;
  }
  pubClickId("pub-add-pub", function () {
    var nome = (document.getElementById("pub-nova-pub").value || "")
      .trim();
    if (!nome) return;
    if (pubS.publications.some(function (p) {
      return pubNorm(p.name) === pubNorm(nome);
    })) {
      pubUi.error = "Já tem essa publicação no pedido.";
      render(); return;
    }
    pubS.publications.push({ name: nome, color: pubUi.corSel,
      margin: 0 });
    pubSave(); render();
  });
  pubOn("[data-pub-ren-sug]", function (input) {
    input.onchange = function () {
      var i = Number(input.getAttribute("data-pub-ren-sug"));
      var novo = input.value.trim();
      if (!novo || novo === pubS.suggestions[i]) { render(); return; }
      if (pubS.suggestions.some(function (n, j) {
        return j !== i && pubNorm(n) === pubNorm(novo);
      })) {
        pubUi.error = "Já tem esse nome na listinha.";
        render(); return;
      }
      pubS.suggestions[i] = novo;
      pubSave(); render();
    };
  });
  pubOn("[data-pub-del-sug]", function (btn) {
    btn.onclick = function () {
      var i = Number(btn.getAttribute("data-pub-del-sug"));
      var nome = pubS.suggestions[i];
      pubPedirConfirmacao(
        "Remover " + nome + " da listinha pronta? " +
        "O pedido não muda, só a sugestão sai da listinha.",
        "Remover", function () {
          pubS.suggestions.splice(i, 1);
          pubSave(); render();
        }, null, "listinha:" + i);
    };
  });
  pubClickId("pub-add-sug", function () {
    var nome = (document.getElementById("pub-nova-sug").value || "")
      .trim();
    if (!nome) return;
    if (pubS.suggestions.some(function (n) {
      return pubNorm(n) === pubNorm(nome);
    })) {
      pubUi.error = "Já tem esse nome na listinha.";
      render(); return;
    }
    pubS.suggestions.push(nome);
    pubSave(); render();
  });
  pubClickId("pub-add-irmao", function () {
    var nome = (document.getElementById("pub-novo-irmao").value || "")
      .trim();
    if (!nome) return;
    if (pubS.brothers.some(function (b) {
      return pubNorm(b[0]) === pubNorm(nome);
    })) {
      pubUi.error = "Já tem esse irmão registrado."; render(); return;
    }
    var g = parseInt(
      document.getElementById("pub-novo-irmao-g").value, 10) || 0;
    pubS.brothers.push([nome, g, ""]);
    pubSave();
    pubAviso(nome + " adicionado à lista de irmãos.");
  });
  pubOn("[data-pub-ren-irmao]", function (btn) {
    btn.onclick = function () {
      var nome = btn.getAttribute("data-pub-ren-irmao");
      pubPedirConfirmacao("Nome do irmão", "Salvar", function (novo) {
        novo = String(novo || "").trim();
        if (!novo || novo === nome) { render(); return; }
        if (pubS.brothers.some(function (b) {
          return b[0] !== nome && pubNorm(b[0]) === pubNorm(novo);
        })) {
          pubUi.error = "Já tem esse irmão registrado.";
          render(); return;
        }
        pubS.brothers.forEach(function (b) {
          if (b[0] === nome) b[0] = novo;
        });
        pubS.groups.forEach(function (g) {
          if (g.leader === nome) g.leader = novo;
          if (g.assistant === nome) g.assistant = novo;
        });
        pubSave(); render();
      }, nome, "irmao:" + nome);
    };
  });
  pubOn("[data-pub-grupo-irmao]", function (sel) {
    sel.onchange = function () {
      var nome = sel.getAttribute("data-pub-grupo-irmao");
      pubS.brothers.forEach(function (b) {
        if (b[0] === nome) b[1] = parseInt(sel.value, 10) || 0;
      });
      pubSave(); render();
    };
  });
  pubOn("[data-pub-del-irmao]", function (btn) {
    btn.onclick = function () {
      var nome = btn.getAttribute("data-pub-del-irmao");
      pubPedirConfirmacao(
        "Remover " + nome + " da lista de irmãos?", "Remover",
        function () {
          pubS.brothers = pubS.brothers.filter(function (b) {
            return b[0] !== nome;
          });
          pubSave(); render();
        }, null, "irmao:" + nome);
    };
  });
  pubOn("[data-pub-ordem-grupos]", function (btn) {
    btn.onclick = function () {
      pubUi.ordemGrupos = btn.getAttribute("data-pub-ordem-grupos");
      render();
    };
  });
  pubOn("[data-pub-ed-grupo]", function (input) {
    input.onchange = function () {
      var i = Number(input.getAttribute("data-pub-ed-grupo"));
      var campo = input.getAttribute("data-pub-ed-campo");
      if (pubS.groups[i]) pubS.groups[i][campo] = input.value;
      pubSave(); render();
    };
  });
  pubOn("[data-pub-del-grupo]", function (btn) {
    btn.onclick = function () {
      var i = Number(btn.getAttribute("data-pub-del-grupo"));
      var g = pubS.groups[i];
      pubPedirConfirmacao(
        "Remover " + (g ? g.name : "o grupo") +
        "? Os irmãos ficam sem grupo, ninguém é apagado.",
        "Remover", function () {
          pubS.brothers.forEach(function (b) {
            if (b[1] === i + 1) b[1] = 0;
            else if (b[1] > i + 1) b[1]--;
          });
          pubS.groups.splice(i, 1);
          pubSave(); render();
        }, null, "grupo:" + i);
    };
  });
  pubClickId("pub-add-grupo", function () {
    pubS.groups.push({ name: "Grupo " + (pubS.groups.length + 1),
      leader: "", assistant: "", schedule: "", location: "" });
    pubSave(); render();
  });
}
