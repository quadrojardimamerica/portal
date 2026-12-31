/* ===== Recortar Quadras (arquivo próprio, 31/12/2026) =====
   Camargo autorizou subir o Recortar Quadras inteiro do espaço
   para o Portal publicado, com todos os mapinhas prontos e as
   mesmas cores das molduras do programa Territórios (20 cores,
   nenhuma repetida). Aba só do dono: Adriano e Jamenson não a
   veem na tela e a tabela recortar_quadras_estado no Supabase
   só aceita o e-mail do Camargo (RLS) — a trava é do servidor,
   não só da tela. Nenhum dado de recorte vai em arquivo público:
   as 113 quadras moram na tabela, atrás do login. Os mapas-base
   (assets/recortar/cartao-NN.jpg) são os mesmos cartões já
   publicados no programa Territórios.

   Desenho combinado com Camargo:
   - No mapa completo é só recorte: tocar nos cantinhos da quadra,
     com "Fazer curva" e "Não fechar os pontos (só a linha)".
   - Edição fina só no cartãozinho: balõezinhos arrastáveis e
     giráveis, A−/A+ em %, endereço amarrado aos balõezinhos,
     borrachinha só na ruazinha.
   - O cartãozinho editado é o que baixa e imprime.
   - Cartão pronto vindo do programa Territórios aparece como
     imagem pronta; ao recortar/editar aqui, o desenho novo
     passa a valer e fica guardado na tabela. */
"use strict";

var REC_TABLE = "recortar_quadras_estado";
var REC_ROW = "recortar";
var REC_CACHE_KEY = "portal-recortar-dados-v1:";
var REC_PENDING_KEY = "portal-recortar-pendente-v1:";
/* As 20 cores das molduras, iguais às do programa Territórios,
   nenhuma repetida (conferidas nos dados em 31/12/2026). */
var REC_CORES = {
  1: "#16a34a", 2: "#2563eb", 3: "#f97316", 4: "#dc2626",
  5: "#ca8a04", 6: "#9333ea", 7: "#db2777", 8: "#0891b2",
  9: "#91461c", 10: "#455467", 11: "#4f46e5", 12: "#65a30d",
  13: "#c026d3", 14: "#0d9488", 15: "#9f1239", 16: "#1e3a8a",
  17: "#059669", 18: "#7c3aed", 19: "#0284c7", 20: "#d97706"
};
var REC_COR_NOMES = {
  1: "verde", 2: "azul", 3: "laranja", 4: "vermelho",
  5: "mostarda", 6: "roxo", 7: "rosa", 8: "ciano",
  9: "marrom", 10: "ardósia", 11: "índigo", 12: "lima",
  13: "magenta", 14: "turquesa", 15: "vinho", 16: "azul-marinho",
  17: "esmeralda", 18: "violeta", 19: "azul-céu", 20: "âmbar"
};
var REC_BAIRROS = {
  1: "Jardim América", 2: "Jardim América", 3: "Jardim América",
  4: "Jardim América", 5: "Jardim América", 6: "Arco-Íris",
  7: "Arco-Íris", 8: "Arco-Íris", 9: "Arco-Íris", 10: "Arco-Íris",
  11: "Arco-Íris", 12: "Vila Cristina", 13: "Vila Cristina",
  14: "Vila Cristina", 15: "São Miguel", 16: "São Miguel",
  17: "São Miguel", 18: "Vila Cristina", 19: "Vila Cristina",
  20: "Vila Cristina"
};

var recS = null;          /* {quadras: [...]} */
var recLoading = false;
var recError = "";        /* "" | "vazio" | "rede" | "carga" */
var recSaveState = "";    /* "" | "saving" | "saved" | "offline" | "error" */
var recSaving = false, recSaveAgain = false, recSaveTimer = null;
var recUi = {
  territorio: 0,          /* 0 = lista dos 20 */
  editando: null,         /* id da quadra aberta no cartãozinho */
  recortando: false,      /* marcando cantinhos no mapa completo */
  pontosNovos: [],
  curva: false,
  naoFechar: false,
  numeroNovo: "",
  balaoSel: -1,
  borracha: false,
  notice: "", error: ""
};
var recImgCache = {};

function recReset() {
  recS = null; recLoading = false; recError = ""; recSaveState = "";
  recUi.territorio = 0; recUi.editando = null; recUi.recortando = false;
  recUi.pontosNovos = []; recUi.balaoSel = -1; recUi.borracha = false;
  recUi.notice = ""; recUi.error = "";
}
function recClone(x) { return JSON.parse(JSON.stringify(x)); }
function recPad(n) { return (n < 10 ? "0" : "") + n; }
function recMapaUrl(t) { return "assets/recortar/cartao-" + recPad(t) + ".jpg"; }
function recQuadrasDe(t) {
  return (recS ? recS.quadras : []).filter(function (q) {
    return q.territorio === t;
  }).sort(function (a, b) { return a.numero - b.numero; });
}
function recQuadra(id) {
  return (recS ? recS.quadras : []).filter(function (q) {
    return q.id === id;
  })[0] || null;
}

/* ----- formato dos dados (o mesmo do espaço) ----- */
function recEnsureShape(d) {
  if (!d || typeof d !== "object" || !Array.isArray(d.quadras))
    return null;
  d.quadras = d.quadras.filter(function (q) {
    return q && q.territorio >= 1 && q.territorio <= 20 && q.numero >= 1;
  }).map(function (q) {
    q.id = q.id || ("q-t" + recPad(q.territorio) + "-" + recPad(q.numero));
    q.cor = REC_CORES[q.territorio];
    if (!Array.isArray(q.pontos)) q.pontos = [];
    if (!Array.isArray(q.baloezinhos)) q.baloezinhos = [];
    if (!Array.isArray(q.borrachadas)) q.borrachadas = [];
    if (!q.ruas || typeof q.ruas !== "object") q.ruas = {};
    ["cima", "baixo", "direita", "esquerda"].forEach(function (k) {
      if (typeof q.ruas[k] !== "string") q.ruas[k] = "";
    });
    if (typeof q.larguraRua !== "number" || !(q.larguraRua > 0))
      q.larguraRua = 104;
    q.aberto = !!q.aberto;
    if (typeof q.imagemPronta !== "string") q.imagemPronta = "";
    return q;
  });
  return d;
}

/* ----- ler e gravar na tabela só do dono ----- */
function recCacheOffline() {
  if (!recS || !session) return;
  try {
    localStorage.setItem(REC_CACHE_KEY + session.email,
      JSON.stringify({ savedAt: new Date().toISOString(), data: recS }));
  } catch (e) {}
}
function recLoadCached() {
  try {
    var raw = JSON.parse(localStorage.getItem(
      REC_CACHE_KEY + (session ? session.email : "")) || "null");
    if (raw) return recEnsureShape(raw.data);
  } catch (e) {}
  return null;
}
function recFetch() {
  if (recLoading || recS) return;
  recLoading = true; recError = "";
  ensureFresh().then(function () {
    return sbRequest("/rest/v1/" + REC_TABLE +
      "?id=eq." + REC_ROW + "&select=dados",
      { token: session.access_token });
  }).then(function (rows) {
    var dados = rows && rows[0] ? recEnsureShape(rows[0].dados) : null;
    recLoading = false;
    if (dados && dados.quadras.length) {
      var pending = null;
      try {
        pending = JSON.parse(localStorage.getItem(
          REC_PENDING_KEY + session.email) || "null");
      } catch (e) {}
      if (pending && recEnsureShape(pending.data)) {
        recS = pending.data; recSaveState = "offline";
        render(); recFlushSave(); return;
      }
      recS = dados; recCacheOffline(); render(); return;
    }
    recError = "vazio"; render();
  }).catch(function (err) {
    recLoading = false;
    if (err && err.authExpired) {
      clearSession(); data = null; recReset();
      showLogin("Sua entrada venceu. Entre de novo com seu e-mail e senha. Nada foi apagado.");
      return;
    }
    var cached = recLoadCached();
    if (cached && cached.quadras.length) {
      recS = cached; recError = ""; render(); return;
    }
    recError = (err && err.network) ? "rede" : "carga";
    render();
  });
}
function recSave() {
  if (!recS || !canEdit()) return;
  recSaveState = "saving"; updateSaveBadge();
  try {
    localStorage.setItem(REC_PENDING_KEY + session.email,
      JSON.stringify({ savedAt: new Date().toISOString(), data: recS }));
  } catch (e) {}
  recCacheOffline();
  if (recSaveTimer) clearTimeout(recSaveTimer);
  recSaveTimer = setTimeout(recFlushSave, 600);
}
function recFlushSave() {
  if (!recS || !canEdit()) return;
  if (recSaving) { recSaveAgain = true; return; }
  recSaving = true;
  ensureFresh().then(function () {
    return sbRequest("/rest/v1/" + REC_TABLE, {
      method: "POST", token: session.access_token,
      prefer: "resolution=merge-duplicates,return=minimal",
      body: [{ id: REC_ROW, dados: recS,
        atualizado_em: new Date().toISOString() }]
    });
  }).then(function () {
    recSaving = false; recSaveState = "saved";
    try {
      localStorage.removeItem(REC_PENDING_KEY + session.email);
    } catch (e) {}
    updateSaveBadge();
    if (recSaveAgain) { recSaveAgain = false; recFlushSave(); }
  }).catch(function (err) {
    recSaving = false;
    recSaveState = (err && err.network) ? "offline" : "error";
    updateSaveBadge();
  });
}

/* ----- desenho: mapa, ruazinha e balõezinhos ----- */
function recImg(url, cb) {
  if (recImgCache[url]) { cb(recImgCache[url]); return; }
  var img = new Image();
  img.onload = function () { recImgCache[url] = img; cb(img); };
  img.onerror = function () { cb(null); };
  img.src = url;
}
function recPath(ctx, pts, W, H, fechar) {
  ctx.beginPath();
  pts.forEach(function (p, i) {
    if (i === 0) ctx.moveTo(p[0] * W, p[1] * H);
    else ctx.lineTo(p[0] * W, p[1] * H);
  });
  if (fechar && pts.length > 2) ctx.closePath();
}
/* Ruazinha no padrão gravado: mesma largura, bordas, tracejadinho
   no meio e nome amarelo grande, sem transparência. */
function recDesenhaRuazinha(ctx, q, W, H) {
  if (!q.pontos || q.pontos.length < 2) return;
  var largura = Math.max(10, q.larguraRua * (W / 1600));
  ctx.save();
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  recPath(ctx, q.pontos, W, H, !q.aberto);
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = largura + 6;
  ctx.stroke();
  recPath(ctx, q.pontos, W, H, !q.aberto);
  ctx.strokeStyle = "#f3f4f6"; ctx.lineWidth = largura;
  ctx.stroke();
  recPath(ctx, q.pontos, W, H, !q.aberto);
  ctx.strokeStyle = "#9ca3af"; ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]); ctx.stroke(); ctx.setLineDash([]);
  /* Borrachinha: apaga só a ruazinha onde ela passa, nunca o mapa
     (aqui pinta da cor do fundo do cartão por cima da faixa). */
  (q.borrachadas || []).forEach(function (b) {
    ctx.beginPath();
    ctx.arc(b[0] * W, b[1] * H, (b[2] || 0.03) * W, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill();
  });
  ctx.restore();
}
function recDesenhaBaloes(ctx, q, W, H, sel) {
  (q.baloezinhos || []).forEach(function (b, i) {
    var x = (b.fx != null ? b.fx : b.x) * W;
    var y = (b.fy != null ? b.fy : b.y) * H;
    var tam = Math.max(13, 34 * (b.tamanho || 0.7) * (W / 900));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((b.angulo || 0) * Math.PI / 180);
    ctx.font = "bold " + tam + "px Arial, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = Math.max(3, tam / 6);
    ctx.strokeStyle = "rgba(0,0,0,.55)";
    ctx.strokeText(b.texto || "", 0, 0);
    ctx.fillStyle = "#facc15";
    ctx.fillText(b.texto || "", 0, 0);
    if (i === sel) {
      var w = ctx.measureText(b.texto || "").width + 18;
      ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(-w / 2, -tam * 0.75, w, tam * 1.5);
      ctx.setLineDash([]);
    }
    ctx.restore();
  });
}
/* Cartãozinho inteiro num canvas: moldura na cor do território,
   recorte do mapa, ruazinha, balõezinhos e coluninha Endereço
   amarrada aos balõezinhos. É este desenho que baixa/imprime. */
function recDesenhaCartao(canvas, q, img, sel) {
  var W = canvas.width, H = canvas.height;
  var ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
  var mold = Math.round(W * 0.018);
  ctx.strokeStyle = q.cor; ctx.lineWidth = mold * 2;
  ctx.strokeRect(mold, mold, W - mold * 2, H - mold * 2);
  var areaW = Math.round(W * 0.74), areaH = H - mold * 4;
  var ox = mold * 2, oy = mold * 2;
  ctx.save();
  ctx.beginPath(); ctx.rect(ox, oy, areaW, areaH); ctx.clip();
  ctx.translate(ox, oy);
  if (img && q.pontos.length >= 3) {
    var xs = q.pontos.map(function (p) { return p[0]; });
    var ys = q.pontos.map(function (p) { return p[1]; });
    var pad = 0.09;
    var x0 = Math.max(0, Math.min.apply(null, xs) - pad);
    var x1 = Math.min(1, Math.max.apply(null, xs) + pad);
    var y0 = Math.max(0, Math.min.apply(null, ys) - pad);
    var y1 = Math.min(1, Math.max.apply(null, ys) + pad);
    var esc = Math.min(areaW / (x1 - x0), areaH / (y1 - y0));
    var dw = esc, dh = esc * (img.height / img.width);
    var dx = (areaW - (x1 - x0) * esc) / 2 - x0 * esc;
    var dy = (areaH - (y1 - y0) * esc) / 2 - y0 * esc;
    ctx.drawImage(img, dx, dy, dw, dh * (img.width / img.height) *
      (img.height / img.width));
    ctx.save();
    ctx.translate(dx, dy); ctx.scale(esc, esc);
    ctx.lineJoin = "round";
    var largura = Math.max(0.012, q.larguraRua / 1600);
    recPath(ctx, q.pontos, 1, 1, !q.aberto);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = largura + 0.008;
    ctx.stroke();
    recPath(ctx, q.pontos, 1, 1, !q.aberto);
    ctx.strokeStyle = "#f3f4f6"; ctx.lineWidth = largura; ctx.stroke();
    recPath(ctx, q.pontos, 1, 1, !q.aberto);
    ctx.strokeStyle = "#9ca3af"; ctx.lineWidth = 0.003;
    ctx.setLineDash([0.012, 0.01]); ctx.stroke(); ctx.setLineDash([]);
    (q.borrachadas || []).forEach(function (b) {
      ctx.beginPath();
      ctx.arc(b[0], b[1], b[2] || 0.03, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff"; ctx.fill();
    });
    ctx.restore();
    ctx.save();
    ctx.translate(dx, dy);
    recDesenhaBaloes(ctx, q, esc, esc, sel);
    ctx.restore();
  } else if (img) {
    ctx.drawImage(img, 0, 0, areaW, areaH);
  }
  ctx.restore();
  /* Coluninha Endereço, amarrada aos balõezinhos. */
  var cx = ox + areaW + mold * 2, cw = W - cx - mold * 2;
  ctx.fillStyle = q.cor;
  ctx.font = "bold " + Math.round(W * 0.032) + "px Arial, sans-serif";
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillText("Território " + recPad(q.territorio), cx, oy);
  ctx.fillStyle = "#111827";
  ctx.font = "bold " + Math.round(W * 0.042) + "px Arial, sans-serif";
  ctx.fillText("Quadra " + q.numero, cx, oy + W * 0.045);
  ctx.font = "bold " + Math.round(W * 0.026) + "px Arial, sans-serif";
  var ly = oy + W * 0.115;
  ctx.fillText("Endereço", cx, ly); ly += W * 0.04;
  ctx.font = Math.round(W * 0.024) + "px Arial, sans-serif";
  var linhas = recEnderecoLinhas(q);
  linhas.forEach(function (l) {
    ctx.fillStyle = "#111827";
    ctx.fillText(l.nome, cx, ly, cw);
    ly += W * 0.032;
    ctx.fillStyle = "#6b7280";
    ctx.font = Math.round(W * 0.02) + "px Arial, sans-serif";
    ctx.fillText(l.posicao, cx, ly, cw);
    ly += W * 0.038;
    ctx.font = Math.round(W * 0.024) + "px Arial, sans-serif";
  });
  return canvas;
}
function recEnderecoLinhas(q) {
  var linhas = [];
  var vistos = {};
  (q.baloezinhos || []).forEach(function (b) {
    var nome = String(b.texto || "").trim();
    if (!nome || vistos[nome]) return;
    vistos[nome] = true;
    var fy = b.fy != null ? b.fy : b.y;
    var fx = b.fx != null ? b.fx : b.x;
    var pos = fy < 0.38 ? "Superior" : fy > 0.68 ? "Inferior"
      : fx < 0.38 ? "Esquerda" : fx > 0.68 ? "Direita" : "Centro";
    linhas.push({ nome: nome, posicao: pos });
  });
  if (!linhas.length) {
    [["cima", "Superior"], ["baixo", "Inferior"],
     ["esquerda", "Esquerda"], ["direita", "Direita"]].forEach(function (p) {
      if (q.ruas[p[0]])
        linhas.push({ nome: q.ruas[p[0]], posicao: p[1] });
    });
  }
  return linhas;
}

/* ----- telas ----- */
function recSaveBadge() {
  if (recSaveState === "saving") return "Guardando…";
  if (recSaveState === "saved") return "Guardado ✓";
  if (recSaveState === "offline")
    return "Guardado neste aparelho — sobe quando a internet voltar";
  if (recSaveState === "error") return "Não consegui guardar agora";
  return "";
}
function renderRecortarQuadras() {
  if (!canEdit())
    return '<section class="center"><h1>Recortar Quadras</h1>' +
      "<p>Esta aba é só do Camargo.</p></section>";
  if (!recS && !recLoading && !recError) recFetch();
  var html = "<h1>Recortar Quadras</h1>" +
    '<p class="dim">Só você vê esta aba, Camargo. Os recortes ' +
    "ficam guardados com a trava do dono. " +
    esc(recSaveBadge()) + "</p>";
  if (recUi.notice)
    html += '<p class="okbox" role="status">' + esc(recUi.notice) + "</p>";
  if (recUi.error)
    html += '<p class="errorbox" role="alert">' + esc(recUi.error) + "</p>";
  if (recLoading)
    return html + '<p class="dim">Carregando os mapinhas…</p>';
  if (recError === "vazio")
    return html + '<p class="notice" role="status">Os mapinhas ' +
      "ainda não foram trazidos para a tabela nova. Assim que a " +
      "migração rodar, os 20 territórios aparecem aqui, prontinhos.</p>";
  if (recError)
    return html + '<p class="errorbox" role="alert">' +
      (recError === "rede"
        ? "Sem internet agora, não consegui trazer os mapinhas."
        : "Não consegui carregar os mapinhas agora.") +
      '</p><p><button type="button" class="btn primary" ' +
      'id="rec-retry">Tentar de novo</button></p>';
  if (!recS) return html;
  if (recUi.editando) return html + recRenderEdicao();
  if (recUi.territorio) return html + recRenderTerritorio();
  html += '<div class="rec-grid">';
  for (var t = 1; t <= 20; t++) {
    var qs = recQuadrasDe(t);
    html += '<button type="button" class="rec-terr" data-rec-terr="' + t +
      '" style="border-color:' + REC_CORES[t] + '">' +
      '<span class="rec-terr-num" style="background:' + REC_CORES[t] +
      '">Território ' + recPad(t) + "</span>" +
      '<span class="dim">' + esc(REC_BAIRROS[t]) + " · " +
      esc(REC_COR_NOMES[t]) + "</span>" +
      "<strong>" + qs.length + " quadras</strong></button>";
  }
  html += "</div><p class=\"dim\">Total: " + recS.quadras.length +
    " quadras nos 20 territórios.</p>";
  return html;
}
function recRenderTerritorio() {
  var t = recUi.territorio;
  var qs = recQuadrasDe(t);
  var html = '<p><button type="button" class="btn small" ' +
    'id="rec-voltar">← Todos os territórios</button></p>' +
    "<h2>Território " + recPad(t) + " — " + esc(REC_BAIRROS[t]) +
    ' <span class="chip" style="background:' + REC_CORES[t] +
    ';color:#fff">' + esc(REC_COR_NOMES[t]) + "</span></h2>";
  html += '<div class="rec-mapa-wrap"><canvas id="rec-mapa" ' +
    'width="1200" height="900"></canvas></div>';
  if (recUi.recortando) {
    html += '<div class="panel"><strong>Recortando:</strong> toque ' +
      "nos cantinhos da quadra, na linha dela. Pontos marcados: " +
      recUi.pontosNovos.length + "<br>" +
      '<label><input type="checkbox" id="rec-curva"' +
      (recUi.curva ? " checked" : "") + "> Fazer curva</label> " +
      '<label><input type="checkbox" id="rec-nao-fechar"' +
      (recUi.naoFechar ? " checked" : "") +
      "> Não fechar os pontos (só a linha)</label><br>" +
      '<label>Número da quadra <input id="rec-numero" ' +
      'inputmode="numeric" size="4" value="' +
      esc(recUi.numeroNovo) + '"></label> ' +
      '<button type="button" class="btn primary" id="rec-salvar-nova">' +
      "Salvar quadra</button> " +
      '<button type="button" class="btn" id="rec-desfazer-ponto">' +
      "Desfazer ponto</button> " +
      '<button type="button" class="btn" id="rec-cancelar-recorte">' +
      "Cancelar</button></div>";
  } else {
    html += '<p><button type="button" class="btn primary" ' +
      'id="rec-nova">Recortar quadra nova neste mapa</button></p>';
  }
  html += '<div class="rec-cards">';
  qs.forEach(function (q) {
    html += '<div class="rec-card" style="border-color:' + q.cor + '">' +
      '<div class="rec-card-head" style="background:' + q.cor + '">' +
      "Quadra " + q.numero + "</div>";
    if (q.pontos.length >= 3)
      html += '<canvas class="rec-thumb" data-rec-thumb="' + esc(q.id) +
        '" width="720" height="540"></canvas>';
    else if (q.imagemPronta)
      html += '<img class="rec-thumb-img" alt="Quadra ' + q.numero +
        ' pronta" src="' + esc(q.imagemPronta) + '">';
    else
      html += '<p class="dim">Sem desenho ainda — toque em Editar ' +
        "para recortar.</p>";
    html += '<div class="rec-card-btns">' +
      '<button type="button" class="btn small" data-rec-editar="' +
      esc(q.id) + '">Editar</button>' +
      '<button type="button" class="btn small" data-rec-baixar="' +
      esc(q.id) + '">Baixar</button>' +
      '<button type="button" class="btn small" data-rec-apagar="' +
      esc(q.id) + '">Apagar</button></div></div>';
  });
  html += "</div>";
  return html;
}
function recRenderEdicao() {
  var q = recQuadra(recUi.editando);
  if (!q) { recUi.editando = null; return recRenderTerritorio(); }
  var html = '<p><button type="button" class="btn small" ' +
    'id="rec-voltar-terr">← Território ' + recPad(q.territorio) +
    "</button></p><h2>Quadra " + q.numero + " — Território " +
    recPad(q.territorio) + "</h2>" +
    '<p class="dim">Arraste os cantinhos numerados e os ' +
    "balõezinhos. O que você deixar aqui é o cartãozinho que " +
    "baixa e imprime.</p>" +
    '<div class="rec-mapa-wrap"><canvas id="rec-edicao" ' +
    'width="1200" height="900"></canvas></div>' +
    '<div class="panel">' +
    '<label>Largura da rua <input type="range" id="rec-largura" ' +
    'min="40" max="220" step="2" value="' + q.larguraRua + '"> ' +
    '<span id="rec-largura-val">' + q.larguraRua + "</span></label><br>" +
    '<label><input type="checkbox" id="rec-aberto"' +
    (q.aberto ? " checked" : "") +
    "> Não fechar os pontos (só a linha)</label> " +
    '<button type="button" class="btn small" id="rec-borracha">' +
    (recUi.borracha ? "Borrachinha ligada — toque na ruazinha"
      : "Borrachinha (só na ruazinha)") + "</button> " +
    '<button type="button" class="btn small" id="rec-limpar-borracha">' +
    "Limpar borrachadas</button></div>";
  html += '<div class="panel"><strong>Balõezinhos (nomes das ruas)</strong>';
  (q.baloezinhos || []).forEach(function (b, i) {
    html += '<div class="rec-balao' +
      (i === recUi.balaoSel ? " sel" : "") + '">' +
      '<button type="button" class="btn small" data-rec-balao="' + i +
      '">' + esc(b.texto || "(sem nome)") + "</button> " +
      '<input data-rec-balao-texto="' + i + '" value="' +
      esc(b.texto || "") + '" size="16"> ' +
      '<button type="button" class="btn small" data-rec-balao-menos="' +
      i + '">A−</button>' +
      '<input data-rec-balao-tam="' + i + '" size="4" value="' +
      Math.round((b.tamanho || 0.7) * 100) + '">%' +
      '<button type="button" class="btn small" data-rec-balao-mais="' +
      i + '">A+</button> ' +
      '<label>girar <input type="range" min="-90" max="90" step="5" ' +
      'data-rec-balao-ang="' + i + '" value="' + (b.angulo || 0) +
      '"></label> ' +
      '<button type="button" class="btn small" data-rec-balao-apagar="' +
      i + '">Apagar</button></div>';
  });
  html += '<p><input id="rec-balao-novo" placeholder="Nome da rua" ' +
    'size="20"> <button type="button" class="btn small" ' +
    'id="rec-balao-add">Adicionar rua</button></p></div>';
  html += '<p><button type="button" class="btn primary" ' +
    'id="rec-edicao-salvar">Guardar edição</button> ' +
    '<button type="button" class="btn" data-rec-baixar="' + esc(q.id) +
    '">Baixar cartãozinho</button></p>';
  return html;
}

/* ----- ligar os botões e o toque nos canvas ----- */
function recPintaMapa() {
  var canvas = document.getElementById("rec-mapa");
  if (!canvas) return;
  var t = recUi.territorio;
  recImg(recMapaUrl(t), function (img) {
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (img) ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    recQuadrasDe(t).forEach(function (q) {
      if (q.pontos.length < 2) return;
      recPath(ctx, q.pontos, canvas.width, canvas.height, !q.aberto);
      ctx.strokeStyle = q.cor; ctx.lineWidth = 5; ctx.stroke();
      var cx = q.pontos.reduce(function (s, p) { return s + p[0]; }, 0) /
        q.pontos.length * canvas.width;
      var cy = q.pontos.reduce(function (s, p) { return s + p[1]; }, 0) /
        q.pontos.length * canvas.height;
      ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.fillStyle = q.cor; ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 30px Arial, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(q.numero), cx, cy);
    });
    if (recUi.recortando && recUi.pontosNovos.length) {
      recPath(ctx, recUi.pontosNovos, canvas.width, canvas.height,
        !recUi.naoFechar && recUi.pontosNovos.length > 2);
      ctx.strokeStyle = REC_CORES[t]; ctx.lineWidth = 6; ctx.stroke();
      recUi.pontosNovos.forEach(function (p, i) {
        ctx.beginPath();
        ctx.arc(p[0] * canvas.width, p[1] * canvas.height, 13, 0,
          Math.PI * 2);
        ctx.fillStyle = "#fff"; ctx.fill();
        ctx.strokeStyle = REC_CORES[t]; ctx.lineWidth = 4; ctx.stroke();
        ctx.fillStyle = "#111827";
        ctx.font = "bold 16px Arial, sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), p[0] * canvas.width,
          p[1] * canvas.height);
      });
    }
  });
}
function recPintaThumbs() {
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-thumb]"), function (canvas) {
      var q = recQuadra(canvas.getAttribute("data-rec-thumb"));
      if (!q) return;
      recImg(recMapaUrl(q.territorio), function (img) {
        recDesenhaCartao(canvas, q, img, -1);
      });
    });
}
function recPintaEdicao() {
  var canvas = document.getElementById("rec-edicao");
  if (!canvas) return;
  var q = recQuadra(recUi.editando);
  if (!q) return;
  recImg(recMapaUrl(q.territorio), function (img) {
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (img) ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    recDesenhaRuazinha(ctx, q, canvas.width, canvas.height);
    recPath(ctx, q.pontos, canvas.width, canvas.height, !q.aberto);
    ctx.strokeStyle = q.cor; ctx.lineWidth = 4; ctx.stroke();
    q.pontos.forEach(function (p, i) {
      ctx.beginPath();
      ctx.arc(p[0] * canvas.width, p[1] * canvas.height, 14, 0,
        Math.PI * 2);
      ctx.fillStyle = "#fff"; ctx.fill();
      ctx.strokeStyle = q.cor; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = "#111827";
      ctx.font = "bold 16px Arial, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), p[0] * canvas.width,
        p[1] * canvas.height);
    });
    recDesenhaBaloes(ctx, q, canvas.width, canvas.height, recUi.balaoSel);
  });
}
function recPosicao(canvas, ev) {
  var r = canvas.getBoundingClientRect();
  var t = (ev.touches && ev.touches[0]) || ev;
  return [Math.min(1, Math.max(0, (t.clientX - r.left) / r.width)),
          Math.min(1, Math.max(0, (t.clientY - r.top) / r.height))];
}
function recBaixar(q) {
  if (q.pontos.length >= 3) {
    var canvas = document.createElement("canvas");
    canvas.width = 1440; canvas.height = 1080;
    recImg(recMapaUrl(q.territorio), function (img) {
      recDesenhaCartao(canvas, q, img, -1);
      var a = document.createElement("a");
      a.download = "territorio-" + recPad(q.territorio) +
        "-quadra-" + recPad(q.numero) + ".png";
      a.href = canvas.toDataURL("image/png");
      a.click();
    });
  } else if (q.imagemPronta) {
    window.open(q.imagemPronta, "_blank", "noreferrer");
  }
}
function wireRecortarQuadras() {
  var retry = document.getElementById("rec-retry");
  if (retry) retry.onclick = function () {
    recError = ""; recFetch(); render();
  };
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-terr]"), function (btn) {
      btn.onclick = function () {
        recUi.territorio = Number(btn.getAttribute("data-rec-terr"));
        recUi.notice = ""; recUi.error = ""; render();
        window.scrollTo(0, 0);
      };
    });
  var voltar = document.getElementById("rec-voltar");
  if (voltar) voltar.onclick = function () {
    recUi.territorio = 0; render();
  };
  var voltarTerr = document.getElementById("rec-voltar-terr");
  if (voltarTerr) voltarTerr.onclick = function () {
    recUi.editando = null; recUi.balaoSel = -1; render();
  };
  recPintaMapa(); recPintaThumbs(); recPintaEdicao();

  var mapa = document.getElementById("rec-mapa");
  if (mapa) mapa.onclick = function (ev) {
    if (!recUi.recortando) return;
    recUi.pontosNovos.push(recPosicao(mapa, ev));
    render();
  };
  var nova = document.getElementById("rec-nova");
  if (nova) nova.onclick = function () {
    recUi.recortando = true; recUi.pontosNovos = [];
    var usados = recQuadrasDe(recUi.territorio).map(function (q) {
      return q.numero;
    });
    var n = 1; while (usados.indexOf(n) >= 0) n++;
    recUi.numeroNovo = String(n);
    render();
  };
  var cancelar = document.getElementById("rec-cancelar-recorte");
  if (cancelar) cancelar.onclick = function () {
    recUi.recortando = false; recUi.pontosNovos = []; render();
  };
  var desfazer = document.getElementById("rec-desfazer-ponto");
  if (desfazer) desfazer.onclick = function () {
    recUi.pontosNovos.pop(); render();
  };
  var curva = document.getElementById("rec-curva");
  if (curva) curva.onchange = function () {
    recUi.curva = curva.checked;
  };
  var naoFechar = document.getElementById("rec-nao-fechar");
  if (naoFechar) naoFechar.onchange = function () {
    recUi.naoFechar = naoFechar.checked; recPintaMapa();
  };
  var salvarNova = document.getElementById("rec-salvar-nova");
  if (salvarNova) salvarNova.onclick = function () {
    var numero = Number(document.getElementById("rec-numero").value);
    recUi.error = "";
    if (!numero || numero < 1) {
      recUi.error = "Coloque o número da quadra."; render(); return;
    }
    if (recUi.pontosNovos.length < 3) {
      recUi.error = "Marque pelo menos 3 cantinhos da quadra.";
      render(); return;
    }
    var existente = recQuadrasDe(recUi.territorio).filter(function (q) {
      return q.numero === numero;
    })[0];
    if (existente &&
        !window.confirm("A Quadra " + numero + " já existe neste " +
          "território. Trocar o recorte dela por este novo?"))
      return;
    var q = existente || {
      id: "q-t" + recPad(recUi.territorio) + "-" + recPad(numero) +
        "-" + Date.now(),
      territorio: recUi.territorio, numero: numero,
      baloezinhos: [], borrachadas: [], ruas: {},
      larguraRua: 104, imagemPronta: ""
    };
    q.pontos = recClone(recUi.pontosNovos);
    q.aberto = recUi.naoFechar;
    q.cor = REC_CORES[recUi.territorio];
    if (!existente) recS.quadras.push(q);
    recUi.recortando = false; recUi.pontosNovos = [];
    recUi.notice = "Quadra " + numero + " guardada. Toque em " +
      "Editar para colocar os nomes das ruas.";
    recSave(); render();
  };

  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-editar]"), function (btn) {
      btn.onclick = function () {
        recUi.editando = btn.getAttribute("data-rec-editar");
        recUi.balaoSel = -1; recUi.borracha = false;
        recUi.notice = ""; recUi.error = ""; render();
        window.scrollTo(0, 0);
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-baixar]"), function (btn) {
      btn.onclick = function () {
        var q = recQuadra(btn.getAttribute("data-rec-baixar"));
        if (q) recBaixar(q);
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-apagar]"), function (btn) {
      btn.onclick = function () {
        var q = recQuadra(btn.getAttribute("data-rec-apagar"));
        if (!q) return;
        if (!window.confirm("Apagar a Quadra " + q.numero +
            " do Território " + recPad(q.territorio) +
            "? Não tem volta."))
          return;
        recS.quadras = recS.quadras.filter(function (x) {
          return x.id !== q.id;
        });
        recUi.notice = "Quadra " + q.numero + " apagada.";
        recSave(); render();
      };
    });

  /* Edição fina no cartãozinho. */
  var ed = document.getElementById("rec-edicao");
  var qEd = recUi.editando ? recQuadra(recUi.editando) : null;
  if (ed && qEd) {
    var arrastando = null;
    function perto(p, lista, raio) {
      var melhor = -1, dist = raio;
      lista.forEach(function (item, i) {
        var x = item.fx != null ? item.fx : (item.x != null ? item.x : item[0]);
        var y = item.fy != null ? item.fy : (item.y != null ? item.y : item[1]);
        var d = Math.hypot(x - p[0], (y - p[1]) * 1.33);
        if (d < dist) { dist = d; melhor = i; }
      });
      return melhor;
    }
    function comecar(ev) {
      var p = recPosicao(ed, ev);
      if (recUi.borracha) {
        qEd.borrachadas.push([p[0], p[1], 0.035]);
        recPintaEdicao(); return;
      }
      var bi = perto(p, qEd.baloezinhos, 0.09);
      if (bi >= 0) {
        recUi.balaoSel = bi;
        arrastando = { tipo: "balao", i: bi };
        recPintaEdicao(); return;
      }
      var pi = perto(p, qEd.pontos, 0.05);
      if (pi >= 0) arrastando = { tipo: "ponto", i: pi };
    }
    function mover(ev) {
      if (!arrastando) return;
      ev.preventDefault();
      var p = recPosicao(ed, ev);
      if (arrastando.tipo === "ponto") qEd.pontos[arrastando.i] = p;
      else {
        var b = qEd.baloezinhos[arrastando.i];
        b.fx = p[0]; b.fy = p[1]; b.x = p[0]; b.y = p[1];
      }
      recPintaEdicao();
    }
    function terminar() {
      if (arrastando) { arrastando = null; recSave(); }
    }
    ed.addEventListener("mousedown", comecar);
    ed.addEventListener("mousemove", mover);
    ed.addEventListener("mouseup", terminar);
    ed.addEventListener("touchstart", comecar, { passive: true });
    ed.addEventListener("touchmove", mover, { passive: false });
    ed.addEventListener("touchend", terminar);
  }
  var largura = document.getElementById("rec-largura");
  if (largura && qEd) largura.oninput = function () {
    qEd.larguraRua = Number(largura.value);
    document.getElementById("rec-largura-val").textContent =
      largura.value;
    recPintaEdicao();
  };
  if (largura && qEd) largura.onchange = function () { recSave(); };
  var aberto = document.getElementById("rec-aberto");
  if (aberto && qEd) aberto.onchange = function () {
    qEd.aberto = aberto.checked; recPintaEdicao(); recSave();
  };
  var borracha = document.getElementById("rec-borracha");
  if (borracha) borracha.onclick = function () {
    recUi.borracha = !recUi.borracha; render();
  };
  var limparBorracha = document.getElementById("rec-limpar-borracha");
  if (limparBorracha && qEd) limparBorracha.onclick = function () {
    qEd.borrachadas = []; recPintaEdicao(); recSave();
  };
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-balao]"), function (btn) {
      btn.onclick = function () {
        recUi.balaoSel = Number(btn.getAttribute("data-rec-balao"));
        render();
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-balao-texto]"), function (inp) {
      inp.onchange = function () {
        var b = qEd.baloezinhos[Number(
          inp.getAttribute("data-rec-balao-texto"))];
        if (b) { b.texto = inp.value; recPintaEdicao(); recSave(); }
      };
    });
  function recBalaoTam(i, fator) {
    var b = qEd.baloezinhos[i];
    if (!b) return;
    b.tamanho = Math.min(2, Math.max(0.2,
      Math.round((b.tamanho || 0.7) * fator * 100) / 100));
    recSave(); render();
  }
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-balao-mais]"), function (btn) {
      btn.onclick = function () {
        recBalaoTam(Number(btn.getAttribute("data-rec-balao-mais")), 1.1);
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-balao-menos]"), function (btn) {
      btn.onclick = function () {
        recBalaoTam(Number(btn.getAttribute("data-rec-balao-menos")), 0.9);
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-balao-tam]"), function (inp) {
      inp.onchange = function () {
        var b = qEd.baloezinhos[Number(
          inp.getAttribute("data-rec-balao-tam"))];
        var v = Number(inp.value);
        if (b && v >= 20 && v <= 200) {
          b.tamanho = v / 100; recPintaEdicao(); recSave();
        }
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-balao-ang]"), function (inp) {
      inp.oninput = function () {
        var b = qEd.baloezinhos[Number(
          inp.getAttribute("data-rec-balao-ang"))];
        if (b) { b.angulo = Number(inp.value); recPintaEdicao(); }
      };
      inp.onchange = function () { recSave(); };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-balao-apagar]"), function (btn) {
      btn.onclick = function () {
        qEd.baloezinhos.splice(Number(
          btn.getAttribute("data-rec-balao-apagar")), 1);
        recUi.balaoSel = -1; recSave(); render();
      };
    });
  var balaoAdd = document.getElementById("rec-balao-add");
  if (balaoAdd && qEd) balaoAdd.onclick = function () {
    var nome = document.getElementById("rec-balao-novo").value.trim();
    if (!nome) return;
    qEd.baloezinhos.push({
      texto: nome, x: 0.5, y: 0.5, fx: 0.5, fy: 0.5,
      angulo: 0, tamanho: 0.7
    });
    recUi.balaoSel = qEd.baloezinhos.length - 1;
    recSave(); render();
  };
  var guardar = document.getElementById("rec-edicao-salvar");
  if (guardar) guardar.onclick = function () {
    recSave();
    recUi.notice = "Edição guardada.";
    render();
  };
}
