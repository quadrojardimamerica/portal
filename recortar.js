/* ===== Recortar Quadras (arquivo próprio) =====
   Igualzinho ao espaço Recortar Quadras, a pedido de Camargo em
   31/12/2026: TODAS as funções lá dentro do Portal publicado.
   - Mapa completo é só recorte: riscar com o dedo em volta da
     quadra (o risco tremido endireita sozinho) ou tocar nos
     cantos; modos Riscar / Tocar nos cantos / Mover e ampliar,
     zoom − / Mapa inteiro / +, padrão da ruazinha (Território 2
     gravado, Estreitinha, Larguinha), Fazer curva (bolinha
     amarela) e Não fechar os pontos (só a linha). Ao circular/
     fechar, a ruazinha já aparece em volta, no padrão escolhido.
   - Cartãozinho igual ao do Território 1, só mudando a cor da
     moldura: 2400x1350, "Mapa de Território" + bairro,
     quadradinhos MAPA N.º / QUADRA, mapa recortado no formato
     exato, anel de ruas cinza seguindo cada lado inclusive na
     diagonal (canto externo arredondado no biquinho, interno
     sem arredondar além do raio do padrão), tracejadinho branco
     no meio, nomes amarelos paralelos à rua e Endereço com
     pinos vermelhos amarrado aos balõezinhos.
   - Edição fina só no cartãozinho: balõezinhos arrastáveis e
     giráveis (↺ ↻ e controle), A−/A+ em %, cantinhos
     arrastáveis, Rua mais estreita / Rua mais larga, Não fechar
     os pontos, borrachinha em traço só na ruazinha (onde a rua
     termina sem saída), borracha menor/maior, desfazer
     borrachinha, salvar, enviar e baixar o cartãozinho editado.
   - Aba só do dono: a tabela recortar_quadras_estado no
     Supabase só aceita o e-mail do Camargo (RLS). Nenhum dado
     de recorte vai em arquivo público. */
"use strict";

var REC_TABLE = "recortar_quadras_estado";
var REC_ROW = "recortar";
var REC_CACHE_KEY = "portal-recortar-dados-v1:";
var REC_PENDING_KEY = "portal-recortar-pendente-v1:";
var REC_PADRAO_KEY = "recortar-quadras-padrao-rua";
var REC_MAPA_W = 1399, REC_MAPA_H = 710;
var REC_CARTAO_W = 2400, REC_CARTAO_H = 1350;
/* As 20 cores das molduras, iguais às do programa Territórios. */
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
/* Padrões da ruazinha, os mesmos do espaço: o do Território 2 é
   o gravado; Estreitinha e Larguinha são o mesmo desenho. */
var REC_DESENHO_RUA = {
  cinza: "#474749", amareloNome: "#ffd400",
  tracejadoLargura: 7, tracejadoTraco: 30, tracejadoFalha: 24,
  nomeFonteMaxima: 0.8, contornoFinoLargura: 4,
  contornoFinoCor: "#2b2b2b"
};
function recPadraoRua(largura, raioFora, raioDentro, nome) {
  var p = { nome: nome, largura: largura,
    raioCantoFora: raioFora, raioCantoDentro: raioDentro };
  Object.keys(REC_DESENHO_RUA).forEach(function (k) {
    p[k] = REC_DESENHO_RUA[k];
  });
  return p;
}
var REC_PADROES_RUA = {
  territorio2: recPadraoRua(104, 38, 20, "Território 2"),
  estreitinha: recPadraoRua(72, 26, 14, "Estreitinha"),
  larguinha: recPadraoRua(136, 48, 26, "Larguinha")
};
function recLerPadraoRua() {
  try {
    var g = localStorage.getItem(REC_PADRAO_KEY);
    if (g && REC_PADROES_RUA[g]) return g;
  } catch (e) {}
  return "territorio2";
}

var recS = null;
var recLoading = false;
var recError = "";
var recSaveState = "";
var recSaving = false, recSaveAgain = false, recSaveTimer = null;
var recUi = {
  territorio: 0, editando: null,
  modo: "riscar",            /* riscar | cantos | mover */
  padraoRuaId: recLerPadraoRua(),
  pontosNovos: [],           /* cantos tocados / rascunho fechado */
  curvas: [],                /* ponto de curva por canto */
  fechado: false,            /* rascunho pronto, ruazinha à mostra */
  tracoAtual: null,          /* risco com o dedo em andamento */
  curva: false, naoFechar: false, numeroNovo: 1,
  zoom: 1, panX: 0, panY: 0, /* ampliar/mover o mapa completo */
  balaoSel: -1, borracha: false, tamanhoBorracha: 0.024,
  tracoBorracha: null, ocultas: {},
  notice: "", error: ""
};
var recImgCache = {};

function recReset() {
  recS = null; recLoading = false; recError = ""; recSaveState = "";
  recUi.territorio = 0; recUi.editando = null;
  recUi.pontosNovos = []; recUi.curvas = []; recUi.fechado = false;
  recUi.tracoAtual = null; recUi.balaoSel = -1;
  recUi.borracha = false; recUi.tracoBorracha = null;
  recUi.zoom = 1; recUi.panX = 0; recUi.panY = 0;
  recUi.notice = ""; recUi.error = "";
}
function recClone(x) { return JSON.parse(JSON.stringify(x)); }
function recPad(n) { return (n < 10 ? "0" : "") + n; }
/* Cartões com código secreto no nome (segurança, 01/01/2027):
   nome previsível cartao-01..20 saiu do endereço público. */
var REC_CARTOES = ["cartao-c1ddae5f1498c288.jpg", "cartao-0a6092cfaed3bc51.jpg", "cartao-1718ff4a766fdd09.jpg", "cartao-70a927287bec71de.jpg", "cartao-a71302510bb6bf0b.jpg", "cartao-19ce11e1c26849d2.jpg", "cartao-815597087082a0f8.jpg", "cartao-b473d46fcac99411.jpg", "cartao-73b623705d0001cc.jpg", "cartao-80d1e6857a8c02bc.jpg", "cartao-79a1f8d73eece3d7.jpg", "cartao-bf24018b6e34307c.jpg", "cartao-8fd87474b03d208d.jpg", "cartao-83735eef4afded80.jpg", "cartao-8cbf8b0ca3093902.jpg", "cartao-e561f11de0fb8157.jpg", "cartao-cf4791b9f1b00009.jpg", "cartao-a0c1b72cd058a02b.jpg", "cartao-58a50973ac3de552.jpg", "cartao-e04e7c4c2874ef21.jpg"];
function recMapaUrl(t) {
  return "assets/recortar/" + (REC_CARTOES[t - 1] || REC_CARTOES[0]);
}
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
function recPadraoAtual() { return REC_PADROES_RUA[recUi.padraoRuaId]; }
function recPadraoDaQuadra(q) {
  var base = recPadraoAtual(), p = {};
  Object.keys(base).forEach(function (k) { p[k] = base[k]; });
  if (q && q.larguraRua > 0) p.largura = q.larguraRua;
  return p;
}

/* ----- formato dos dados (o mesmo do espaço) ----- */
function recBorrachadaOk(b) {
  /* Espaço: {pontos:[{fx,fy}], raio}. Formato antigo do pacote:
     [x, y, raio] vira uma passadinha de um ponto só. */
  if (Array.isArray(b) && b.length >= 2)
    return { pontos: [{ fx: b[0], fy: b[1] }], raio: b[2] || 0.024 };
  if (b && Array.isArray(b.pontos) && b.pontos.length)
    return { pontos: b.pontos.filter(function (p) {
        return p && typeof p.fx === "number" && typeof p.fy === "number";
      }), raio: b.raio > 0 ? b.raio : 0.024 };
  return null;
}
function recEnsureShape(d) {
  if (!d || typeof d !== "object" || !Array.isArray(d.quadras))
    return null;
  d.quadras = d.quadras.filter(function (q) {
    return q && q.territorio >= 1 && q.territorio <= 20 && q.numero >= 1;
  }).map(function (q) {
    q.id = q.id || ("q-t" + recPad(q.territorio) + "-" + recPad(q.numero));
    q.cor = REC_CORES[q.territorio];
    if (!Array.isArray(q.pontos)) q.pontos = [];
    q.pontos = q.pontos.filter(function (p) {
      return Array.isArray(p) && typeof p[0] === "number" &&
        typeof p[1] === "number";
    }).map(function (p) {
      return p[2] === 1 ? [p[0], p[1], 1] : [p[0], p[1]];
    });
    if (!Array.isArray(q.baloezinhos)) q.baloezinhos = [];
    q.baloezinhos = q.baloezinhos.filter(function (b) {
      return b && typeof b.texto === "string";
    }).map(function (b) {
      b.x = typeof b.x === "number" ? b.x : (b.fx || 0.5);
      b.y = typeof b.y === "number" ? b.y : (b.fy || 0.5);
      b.angulo = typeof b.angulo === "number" ? b.angulo : 0;
      if (!(b.tamanho > 0)) delete b.tamanho;
      return b;
    });
    if (!Array.isArray(q.borrachadas)) q.borrachadas = [];
    q.borrachadas = q.borrachadas.map(recBorrachadaOk)
      .filter(function (b) { return b && b.pontos.length; });
    if (!q.ruas || typeof q.ruas !== "object") q.ruas = {};
    ["cima", "baixo", "direita", "esquerda"].forEach(function (k) {
      if (typeof q.ruas[k] !== "string")
        q.ruas[k] = q["rua" + k.charAt(0).toUpperCase() + k.slice(1)] || "";
    });
    if (typeof q.larguraRua !== "number" || q.larguraRua < 0)
      q.larguraRua = 0;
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

/* ===== Contorno: endireitar o risco e fazer curva =====
   O risco com o dedo sai tremido; a quadra de verdade tem lados
   retos entre os cantos. Ponto com terceiro número 1 é ponto de
   curva: o lado passa suave por ele (bolinha amarela). */
function recEhCurva(p) { return p[2] === 1; }
function recTemCurva(pts) { return pts.some(recEhCurva); }
function recPontosComCurva(pontos, aberto) {
  if (!recTemCurva(pontos) || pontos.length < 3) return pontos;
  var n = pontos.length, resultado = [];
  var lados = aberto ? n - 1 : n;
  for (var i = 0; i < lados; i++) {
    var p1 = pontos[i], p2 = pontos[(i + 1) % n];
    resultado.push([p1[0], p1[1]]);
    if (!recEhCurva(p1) && !recEhCurva(p2)) continue;
    var antes = aberto && i === 0 ? p1 : pontos[(i + n - 1) % n];
    var depois = aberto && i + 2 >= n ? p2 : pontos[(i + 2) % n];
    var p0 = recEhCurva(p1) ? antes : p1;
    var p3 = recEhCurva(p2) ? depois : p2;
    for (var j = 1; j < 10; j++) {
      var t = j / 10, t2 = t * t, t3 = t2 * t;
      var coord = function (a, b, c, d) {
        return 0.5 * (2 * b + (-a + c) * t +
          (2 * a - 5 * b + 4 * c - d) * t2 +
          (-a + 3 * b - 3 * c + d) * t3);
      };
      resultado.push([
        Math.min(1, Math.max(0, coord(p0[0], p1[0], p2[0], p3[0]))),
        Math.min(1, Math.max(0, coord(p0[1], p1[1], p2[1], p3[1])))]);
    }
  }
  if (aberto) resultado.push([pontos[n - 1][0], pontos[n - 1][1]]);
  return resultado;
}
function recParaPx(p) { return [p[0] * REC_MAPA_W, p[1] * REC_MAPA_H]; }
function recDistPx(a, b) {
  var pa = recParaPx(a), pb = recParaPx(b);
  return Math.hypot(pa[0] - pb[0], pa[1] - pb[1]);
}
function recDistSegPx(p, a, b) {
  var pp = recParaPx(p), pa = recParaPx(a), pb = recParaPx(b);
  var dx = pb[0] - pa[0], dy = pb[1] - pa[1];
  var c2 = dx * dx + dy * dy;
  if (c2 === 0) return Math.hypot(pp[0] - pa[0], pp[1] - pa[1]);
  var t = Math.min(1, Math.max(0,
    ((pp[0] - pa[0]) * dx + (pp[1] - pa[1]) * dy) / c2));
  return Math.hypot(pp[0] - (pa[0] + t * dx), pp[1] - (pa[1] + t * dy));
}
function recTirarRepetidos(pontos, minimoPx, aberto) {
  var resultado = [];
  pontos.forEach(function (p) {
    var ultimo = resultado[resultado.length - 1];
    if (!ultimo || recDistPx(p, ultimo) >= minimoPx) resultado.push(p);
  });
  while (!aberto && resultado.length > 3 &&
      recDistPx(resultado[resultado.length - 1], resultado[0]) < minimoPx)
    resultado.pop();
  return resultado;
}
function recSuavizar(pontos, passadas) {
  var atual = pontos;
  for (var passada = 0; passada < passadas; passada++) {
    var n = atual.length;
    atual = atual.map(function (_, i) {
      var sx = 0, sy = 0, qtd = 0;
      for (var j = i - 2; j <= i + 2; j++) {
        var q = atual[(j + n) % n];
        if (q) { sx += q[0]; sy += q[1]; qtd++; }
      }
      return [sx / qtd, sy / qtd];
    });
  }
  return atual;
}
function recSimplificarTrecho(pontos, toleranciaPx) {
  if (pontos.length <= 2) return pontos;
  var inicio = pontos[0], fim = pontos[pontos.length - 1];
  var maior = 0, indice = -1;
  for (var i = 1; i < pontos.length - 1; i++) {
    var d = recDistSegPx(pontos[i], inicio, fim);
    if (d > maior) { maior = d; indice = i; }
  }
  if (indice === -1 || maior <= toleranciaPx) return [inicio, fim];
  var esq = recSimplificarTrecho(pontos.slice(0, indice + 1), toleranciaPx);
  var dir = recSimplificarTrecho(pontos.slice(indice), toleranciaPx);
  return esq.slice(0, -1).concat(dir);
}
function recSimplificarAnel(pontos, toleranciaPx) {
  var inicio = pontos[0], indiceLonge = 0, maior = 0;
  pontos.forEach(function (p, i) {
    var d = recDistPx(p, inicio);
    if (d > maior) { maior = d; indiceLonge = i; }
  });
  if (indiceLonge === 0) return pontos;
  var ladoA = recSimplificarTrecho(
    pontos.slice(0, indiceLonge + 1), toleranciaPx);
  var ladoB = recSimplificarTrecho(
    pontos.slice(indiceLonge).concat([inicio]), toleranciaPx);
  return ladoA.slice(0, -1).concat(ladoB.slice(0, -1));
}
function recTirarCantosColados(pontos, minimoPx) {
  var resultado = pontos.slice();
  while (resultado.length > 4) {
    var menor = Infinity, indiceMenor = -1;
    for (var i = 0; i < resultado.length; i++) {
      var d = recDistPx(resultado[i],
        resultado[(i + 1) % resultado.length]);
      if (d < menor) { menor = d; indiceMenor = i; }
    }
    if (menor >= minimoPx || indiceMenor === -1) break;
    var a = indiceMenor, b = (indiceMenor + 1) % resultado.length;
    var antesA = resultado[(a - 1 + resultado.length) % resultado.length];
    var depoisB = resultado[(b + 1) % resultado.length];
    var desvioA = recDistSegPx(resultado[a], antesA, resultado[b]);
    var desvioB = recDistSegPx(resultado[b], resultado[a], depoisB);
    resultado.splice(desvioA <= desvioB ? a : b, 1);
  }
  return resultado;
}
function recTirarChanfros(pontos) {
  var resultado = pontos.slice();
  while (resultado.length > 4) {
    var indiceRemover = -1, menorDesvio = Infinity;
    for (var i = 0; i < resultado.length; i++) {
      var antes = resultado[(i - 1 + resultado.length) % resultado.length];
      var atual = resultado[i];
      var depois = resultado[(i + 1) % resultado.length];
      var ladoCurto = Math.min(recDistPx(antes, atual),
        recDistPx(atual, depois));
      if (ladoCurto >= 75) continue;
      var pa = recParaPx(antes), pc = recParaPx(atual),
        pd = recParaPx(depois);
      var v1 = [pa[0] - pc[0], pa[1] - pc[1]];
      var v2 = [pd[0] - pc[0], pd[1] - pc[1]];
      var cos = (v1[0] * v2[0] + v1[1] * v2[1]) /
        ((Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1])) || 1);
      var angulo = Math.acos(Math.min(1, Math.max(-1, cos))) *
        180 / Math.PI;
      if (angulo < 118) continue;
      var desvio = recDistSegPx(atual, antes, depois);
      if (desvio < 32 && desvio < menorDesvio) {
        menorDesvio = desvio; indiceRemover = i;
      }
    }
    if (indiceRemover === -1) break;
    resultado.splice(indiceRemover, 1);
  }
  return resultado;
}
function recAprumarLados(pontos, aberto) {
  var resultado = pontos.map(function (p) { return p.slice(); });
  var limite = 6 * Math.PI / 180;
  var lados = aberto ? resultado.length - 1 : resultado.length;
  for (var i = 0; i < lados; i++) {
    var a = resultado[i], b = resultado[(i + 1) % resultado.length];
    var dx = (b[0] - a[0]) * REC_MAPA_W;
    var dy = (b[1] - a[1]) * REC_MAPA_H;
    if (Math.hypot(dx, dy) < 50) continue;
    if (Math.abs(Math.atan2(Math.abs(dy), Math.abs(dx))) < limite) {
      var y = (a[1] + b[1]) / 2; a[1] = y; b[1] = y;
    } else if (Math.abs(Math.atan2(Math.abs(dx), Math.abs(dy))) < limite) {
      var x = (a[0] + b[0]) / 2; a[0] = x; b[0] = x;
    }
  }
  return resultado;
}
function recLimparCantosTocados(pontos, aberto) {
  var resultado = recTirarRepetidos(pontos, 14, aberto);
  var mudou = true;
  while (mudou && resultado.length > 3) {
    mudou = false;
    var ini = aberto ? 1 : 0;
    var fim = aberto ? resultado.length - 1 : resultado.length;
    for (var i = ini; i < fim; i++) {
      var antes = resultado[(i - 1 + resultado.length) % resultado.length];
      var depois = resultado[(i + 1) % resultado.length];
      if (recDistSegPx(resultado[i], antes, depois) < 5) {
        resultado = resultado.filter(function (_, j) { return j !== i; });
        mudou = true; break;
      }
    }
  }
  return recAprumarLados(resultado, aberto);
}
function recEndireitarContorno(pontos, aberto) {
  if (recTemCurva(pontos)) return recTirarRepetidos(pontos, 6, aberto);
  var sem = recTirarRepetidos(pontos, 6, aberto);
  if (sem.length < 3) return sem;
  if (aberto) {
    if (sem.length <= 12) return recLimparCantosTocados(sem, true);
    var tol = 20, res = recSimplificarTrecho(sem, tol);
    while (res.length > 12 && tol < 72) {
      tol *= 1.35; res = recSimplificarTrecho(sem, tol);
    }
    return recAprumarLados(res, true);
  }
  if (sem.length <= 12) return recLimparCantosTocados(sem, false);
  var suavizados = recTirarRepetidos(recSuavizar(sem, 1), 8, false);
  if (suavizados.length < 3) return recLimparCantosTocados(sem, false);
  var tolerancia = 20;
  var resultado = recSimplificarAnel(suavizados, tolerancia);
  while (resultado.length > 12 && tolerancia < 72) {
    tolerancia *= 1.35;
    resultado = recSimplificarAnel(suavizados, tolerancia);
  }
  if (resultado.length < 3) resultado = recSimplificarAnel(suavizados, 8);
  if (resultado.length < 3) return recLimparCantosTocados(sem, false);
  resultado = recTirarChanfros(recTirarCantosColados(resultado, 34));
  return recAprumarLados(resultado, false);
}
function recContornoDesenho(pontos, aberto) {
  return recPontosComCurva(
    recEndireitarContorno(pontos, aberto), aberto);
}

/* ===== Desenho do cartãozinho (igual ao do Território 1) ===== */
function recImg(url, cb) {
  if (recImgCache[url]) { cb(recImgCache[url]); return; }
  var img = new Image();
  img.onload = function () { recImgCache[url] = img; cb(img); };
  img.onerror = function () { cb(null); };
  img.src = url;
}
function recFonte(tamanho) {
  return "700 " + Math.round(tamanho) +
    "px Arial, Helvetica, sans-serif";
}
function recFonteQueCabe(ctx, texto, alvo, larguraMaxima, minima) {
  var fonte = alvo;
  minima = minima || 26;
  ctx.font = recFonte(fonte);
  while (ctx.measureText(texto).width > larguraMaxima &&
      fonte > minima) {
    fonte -= 2; ctx.font = recFonte(fonte);
  }
  return fonte;
}
function recSubcaminhoArredondado(ctx, pontosPx, raio) {
  var n = pontosPx.length;
  for (var i = 0; i < n; i++) {
    var atual = pontosPx[i], proximo = pontosPx[(i + 1) % n];
    var meio = [(atual[0] + proximo[0]) / 2,
      (atual[1] + proximo[1]) / 2];
    if (i === 0) ctx.moveTo(meio[0], meio[1]);
    else ctx.lineTo(meio[0], meio[1]);
    var depois = pontosPx[(i + 2) % n];
    var ladoA = Math.hypot(proximo[0] - atual[0],
      proximo[1] - atual[1]);
    var ladoB = Math.hypot(depois[0] - proximo[0],
      depois[1] - proximo[1]);
    var r = Math.max(0, Math.min(raio, ladoA / 2, ladoB / 2));
    var meioSeg = [(proximo[0] + depois[0]) / 2,
      (proximo[1] + depois[1]) / 2];
    if (r > 1)
      ctx.arcTo(proximo[0], proximo[1], meioSeg[0], meioSeg[1], r);
    else ctx.lineTo(proximo[0], proximo[1]);
  }
}
function recCaminhoArredondado(ctx, pontosPx, raio) {
  ctx.beginPath();
  recSubcaminhoArredondado(ctx, pontosPx, raio);
  ctx.closePath();
}
function recSinalArea(pontosPx) {
  var area2 = 0;
  for (var i = 0; i < pontosPx.length; i++) {
    var a = pontosPx[i], b = pontosPx[(i + 1) % pontosPx.length];
    area2 += a[0] * b[1] - b[0] * a[1];
  }
  return area2 >= 0 ? 1 : -1;
}
function recLadosDaQuadra(pontosPx) {
  var sinal = recSinalArea(pontosPx), lados = [];
  for (var i = 0; i < pontosPx.length; i++) {
    var a = pontosPx[i], b = pontosPx[(i + 1) % pontosPx.length];
    var dx = b[0] - a[0], dy = b[1] - a[1];
    var comprimento = Math.hypot(dx, dy);
    if (comprimento < 8) continue;
    var fora = [sinal * dy / comprimento, -sinal * dx / comprimento];
    var lado = Math.abs(fora[1]) > Math.abs(fora[0])
      ? (fora[1] < 0 ? "cima" : "baixo")
      : (fora[0] < 0 ? "esquerda" : "direita");
    lados.push({ a: a, b: b, comprimento: comprimento,
      fora: fora, lado: lado });
  }
  return lados;
}
/* Borda de fora do anel: lados afastados pela largura da rua,
   canto externo arredondado no biquinho (arco a uma largura do
   canto), interno sem arredondar. */
function recPontosAfastados(pontosPx, lados, larguraRua) {
  var sinal = recSinalArea(pontosPx), afastados = [];
  for (var i = 0; i < lados.length; i++) {
    var anterior = lados[(i + lados.length - 1) % lados.length];
    var atual = lados[i], canto = pontosPx[i];
    if (!anterior || !atual || !canto) continue;
    var p1 = [anterior.a[0] + anterior.fora[0] * larguraRua,
      anterior.a[1] + anterior.fora[1] * larguraRua];
    var d1 = [anterior.b[0] - anterior.a[0],
      anterior.b[1] - anterior.a[1]];
    var p2 = [atual.a[0] + atual.fora[0] * larguraRua,
      atual.a[1] + atual.fora[1] * larguraRua];
    var d2 = [atual.b[0] - atual.a[0], atual.b[1] - atual.a[1]];
    var denominador = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(denominador) < 0.001) {
      afastados.push([canto[0] + atual.fora[0] * larguraRua,
        canto[1] + atual.fora[1] * larguraRua]);
      continue;
    }
    var t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) /
      denominador;
    var encontro = [p1[0] + d1[0] * t, p1[1] + d1[1] * t];
    var distancia = Math.hypot(encontro[0] - canto[0],
      encontro[1] - canto[1]);
    if (distancia > larguraRua * 1.45) {
      var cruzamento = d1[0] * d2[1] - d1[1] * d2[0];
      if (cruzamento * sinal > 0) {
        var angA = Math.atan2(anterior.fora[1], anterior.fora[0]);
        var angB = Math.atan2(atual.fora[1], atual.fora[0]);
        var delta = angB - angA;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        var passos = Math.max(4,
          Math.ceil(Math.abs(delta) / (Math.PI / 36)));
        for (var passo = 0; passo <= passos; passo++) {
          var angulo = angA + delta * passo / passos;
          afastados.push([canto[0] + Math.cos(angulo) * larguraRua,
            canto[1] + Math.sin(angulo) * larguraRua]);
        }
      } else {
        afastados.push(
          [canto[0] + anterior.fora[0] * larguraRua,
           canto[1] + anterior.fora[1] * larguraRua],
          [canto[0] + atual.fora[0] * larguraRua,
           canto[1] + atual.fora[1] * larguraRua]);
      }
    } else afastados.push(encontro);
  }
  return afastados;
}
function recDesenhaAnel(ctx, pontosPx, lados, padrao, aberto) {
  if (aberto) {
    var sinal = recSinalArea(pontosPx), fora = [];
    pontosPx.forEach(function (canto, i) {
      var anterior = lados[i - 1], atual = lados[i];
      if (!anterior && atual) {
        fora.push({ ponto: [canto[0] + atual.fora[0] * padrao.largura,
          canto[1] + atual.fora[1] * padrao.largura], arco: false });
        return;
      }
      if (anterior && !atual) {
        fora.push({ ponto: [canto[0] + anterior.fora[0] * padrao.largura,
          canto[1] + anterior.fora[1] * padrao.largura], arco: false });
        return;
      }
      if (anterior && atual) {
        var fx = anterior.fora[0] + atual.fora[0];
        var fy = anterior.fora[1] + atual.fora[1];
        var norma = Math.hypot(fx, fy) || 1;
        var mx = fx / norma, my = fy / norma;
        var cosMeio = mx * atual.fora[0] + my * atual.fora[1];
        var cruzamento =
          (anterior.b[0] - anterior.a[0]) *
            (atual.b[1] - atual.a[1]) -
          (anterior.b[1] - anterior.a[1]) *
            (atual.b[0] - atual.a[0]);
        if (cruzamento * sinal > 0 && cosMeio < 1 / 1.45) {
          var angA = Math.atan2(anterior.fora[1], anterior.fora[0]);
          var angB = Math.atan2(atual.fora[1], atual.fora[0]);
          var delta = angB - angA;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          var passos = Math.max(4,
            Math.ceil(Math.abs(delta) / (Math.PI / 36)));
          for (var passo = 0; passo <= passos; passo++) {
            var angulo = angA + delta * passo / passos;
            fora.push({ ponto: [
              canto[0] + Math.cos(angulo) * padrao.largura,
              canto[1] + Math.sin(angulo) * padrao.largura],
              arco: true });
          }
          return;
        }
        var distancia = padrao.largura / Math.max(0.55, cosMeio);
        fora.push({ ponto: [canto[0] + mx * distancia,
          canto[1] + my * distancia], arco: false });
        return;
      }
      fora.push({ ponto: canto, arco: false });
    });
    if (!pontosPx[0] || !fora.length) return;
    ctx.save(); ctx.beginPath();
    ctx.moveTo(pontosPx[0][0], pontosPx[0][1]);
    for (var i = 1; i < pontosPx.length; i++)
      ctx.lineTo(pontosPx[i][0], pontosPx[i][1]);
    var ultimoFora = fora[fora.length - 1].ponto;
    ctx.lineTo(ultimoFora[0], ultimoFora[1]);
    for (var j = fora.length - 2; j >= 1; j--) {
      var atualFora = fora[j];
      var anteriorFora = fora[j - 1].ponto;
      var seguinteFora = fora[j + 1].ponto;
      var cantoFora = atualFora.ponto;
      if (atualFora.arco) ctx.lineTo(cantoFora[0], cantoFora[1]);
      else {
        var raio = Math.min(padrao.raioCantoFora,
          Math.hypot(cantoFora[0] - anteriorFora[0],
            cantoFora[1] - anteriorFora[1]) / 2,
          Math.hypot(cantoFora[0] - seguinteFora[0],
            cantoFora[1] - seguinteFora[1]) / 2);
        ctx.arcTo(cantoFora[0], cantoFora[1],
          anteriorFora[0], anteriorFora[1], raio);
      }
    }
    ctx.lineTo(fora[0].ponto[0], fora[0].ponto[1]);
    ctx.closePath();
    ctx.fillStyle = padrao.cinza; ctx.fill();
    ctx.restore();
    return;
  }
  recCaminhoArredondado(ctx,
    recPontosAfastados(pontosPx, lados, padrao.largura),
    padrao.raioCantoFora);
  ctx.fillStyle = padrao.cinza; ctx.fill();
}
function recDesenhaTracejado(ctx, lados, padrao) {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineWidth = padrao.tracejadoLargura;
  ctx.setLineDash([padrao.tracejadoTraco, padrao.tracejadoFalha]);
  lados.forEach(function (lado) {
    var recuo = Math.min(padrao.largura * 0.85,
      Math.max(0, (lado.comprimento - 56) / 2));
    if (lado.comprimento - recuo * 2 < 30) return;
    var ux = (lado.b[0] - lado.a[0]) / lado.comprimento;
    var uy = (lado.b[1] - lado.a[1]) / lado.comprimento;
    var meio = padrao.largura / 2;
    ctx.beginPath();
    ctx.moveTo(lado.a[0] + lado.fora[0] * meio + ux * recuo,
      lado.a[1] + lado.fora[1] * meio + uy * recuo);
    ctx.lineTo(lado.b[0] + lado.fora[0] * meio - ux * recuo,
      lado.b[1] + lado.fora[1] * meio - uy * recuo);
    ctx.stroke();
  });
  ctx.restore();
}
/* Nome amarelo paralelo à rua, inclusive na diagonal, sempre
   no sentido de leitura; letra diminui para caber. */
function recDesenhaNomesNasRuas(ctx, lados, ruas, padrao) {
  var fonteMaxima = padrao.largura * padrao.nomeFonteMaxima;
  var desenhos = [];
  ["cima", "baixo", "esquerda", "direita"].forEach(function (rumo) {
    var nome = String(ruas[rumo] || "").trim();
    if (!nome) return;
    var candidatos = lados.filter(function (l) {
      return l.lado === rumo &&
        l.comprimento - padrao.largura * 1.1 >= 60;
    }).map(function (lado) {
      return { lado: lado, fonte: recFonteQueCabe(ctx, nome,
        fonteMaxima, lado.comprimento - padrao.largura * 1.1) };
    }).sort(function (a, b) {
      return b.lado.comprimento - a.lado.comprimento;
    });
    if (!candidatos.length) return;
    var principal = candidatos[0];
    desenhos.push({ nome: nome, lado: principal.lado,
      fonte: principal.fonte });
    var angPrincipal = Math.atan2(
      principal.lado.b[1] - principal.lado.a[1],
      principal.lado.b[0] - principal.lado.a[0]);
    candidatos.slice(1).forEach(function (cand) {
      var angulo = Math.atan2(cand.lado.b[1] - cand.lado.a[1],
        cand.lado.b[0] - cand.lado.a[0]);
      var diferenca = Math.abs(angulo - angPrincipal) % Math.PI;
      if (diferenca > Math.PI / 2) diferenca = Math.PI - diferenca;
      if (diferenca > Math.PI / 7 &&
          cand.lado.comprimento >= principal.lado.comprimento * 0.55)
        desenhos.push({ nome: nome, lado: cand.lado,
          fonte: cand.fonte });
    });
  });
  desenhos.forEach(function (d) {
    var lado = d.lado;
    var centroX = (lado.a[0] + lado.b[0]) / 2 +
      lado.fora[0] * (padrao.largura / 2 - 6);
    var centroY = (lado.a[1] + lado.b[1]) / 2 +
      lado.fora[1] * (padrao.largura / 2 - 6);
    var angulo = Math.atan2(lado.b[1] - lado.a[1],
      lado.b[0] - lado.a[0]);
    if (angulo > Math.PI / 2) angulo -= Math.PI;
    if (angulo <= -Math.PI / 2) angulo += Math.PI;
    ctx.save();
    ctx.translate(centroX, centroY); ctx.rotate(angulo);
    ctx.font = recFonte(d.fonte);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(20,20,20,0.85)";
    ctx.lineWidth = Math.max(3, d.fonte * 0.14);
    ctx.strokeText(d.nome, 0, 0);
    ctx.fillStyle = padrao.amareloNome;
    ctx.fillText(d.nome, 0, 0);
    ctx.restore();
  });
}
function recDesenhaQuadradinho(ctx, x, largura, rotulo, numero, cor) {
  var y = 62, altura = 176;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, largura, altura, 28);
  else ctx.rect(x, y, largura, altura);
  ctx.fillStyle = cor; ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = recFonte(42);
  ctx.fillText(rotulo, x + largura / 2, y + 58);
  ctx.font = recFonte(recFonteQueCabe(ctx, String(numero), 124,
    largura - 36));
  ctx.fillText(String(numero), x + largura / 2, y + 162);
}
function recDesenhaPino(ctx, centroX, topo) {
  var raio = 23, centroY = topo + raio;
  ctx.beginPath();
  ctx.arc(centroX, centroY, raio, Math.PI * 0.85, Math.PI * 0.15,
    false);
  ctx.lineTo(centroX, topo + 58);
  ctx.closePath();
  ctx.fillStyle = "#d92323"; ctx.fill();
  ctx.beginPath();
  ctx.arc(centroX, centroY, 9.5, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff"; ctx.fill();
}
function recEnderecoLinhas(q) {
  var baloes = (q.baloezinhos || []).filter(function (b) {
    return b.texto.trim();
  });
  if (baloes.length) {
    var vistos = {}, linhas = [];
    baloes.forEach(function (b) {
      var nome = b.texto.trim();
      if (vistos[nome]) return;
      vistos[nome] = true;
      linhas.push({ rotulo: "Rua", nome: nome });
    });
    return linhas;
  }
  return [
    { rotulo: "Avenida de cima", nome: q.ruas.cima },
    { rotulo: "Avenida de baixo", nome: q.ruas.baixo },
    { rotulo: "Rua esquerda", nome: q.ruas.esquerda },
    { rotulo: "Rua direita", nome: q.ruas.direita }
  ];
}
function recDesenhaEndereco(ctx, caixa, q, cor) {
  var margem = 52;
  var xTexto = caixa.x + margem + 54;
  var larguraTexto = caixa.x + caixa.largura - margem - xTexto;
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = cor; ctx.font = recFonte(74);
  ctx.fillText("Endereço", caixa.x + margem, caixa.y + 104);
  var linhas = recEnderecoLinhas(q);
  var topoPrimeira = caixa.y + 156;
  var disponivel = caixa.y + caixa.altura - 36 - topoPrimeira;
  var passo = Math.min(205, disponivel / Math.max(1, linhas.length));
  var fonteRotulo = Math.min(40, passo * 0.21);
  var fonteNome = Math.min(60, passo * 0.32);
  linhas.forEach(function (linha, i) {
    var topo = topoPrimeira + i * passo;
    recDesenhaPino(ctx, caixa.x + margem + 22, topo);
    ctx.fillStyle = "#5a5a5a"; ctx.font = recFonte(fonteRotulo);
    ctx.fillText(linha.rotulo, xTexto, topo + passo * 0.23);
    var nome = String(linha.nome || "").trim();
    ctx.fillStyle = nome ? "#111111" : "#8a8a8a";
    ctx.font = recFonte(recFonteQueCabe(ctx, nome || "—",
      fonteNome, larguraTexto, 24));
    ctx.fillText(nome || "—", xTexto, topo + passo * 0.58);
  });
}

/* Posição do contorno dentro do cartãozinho 2400x1350 e o
   caminho de volta (mapa <-> cartão), para a edição fina ser
   já no cartãozinho pronto, igual à foto que baixa. */
function recPosicaoCartao(q) {
  var padrao = recPadraoDaQuadra(q);
  var W = REC_MAPA_W, H = REC_MAPA_H;
  var pontos = recContornoDesenho(q.pontos, q.aberto);
  if (pontos.length < 3) return null;
  var xs = pontos.map(function (p) { return p[0] * W; });
  var ys = pontos.map(function (p) { return p[1] * H; });
  var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
  var minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
  var caixaW = Math.max(40, maxX - minX);
  var caixaH = Math.max(40, maxY - minY);
  var quadro = { x: 80, y: 288, largura: 1500, altura: 942 };
  var respiro = 48;
  /* Sem zoom exagerado em quadra menor/diagonal. */
  var escala = Math.min(4.9,
    (quadro.largura - respiro * 2 - padrao.largura * 2) / caixaW,
    (quadro.altura - respiro * 2 - padrao.largura * 2) / caixaH);
  var centroQuadroX = quadro.x + quadro.largura / 2;
  var centroQuadroY = quadro.y + quadro.altura / 2;
  var centroCaixaX = (minX + maxX) / 2;
  var centroCaixaY = (minY + maxY) / 2;
  var pontosPx = pontos.map(function (p) {
    return [centroQuadroX + (p[0] * W - centroCaixaX) * escala,
      centroQuadroY + (p[1] * H - centroCaixaY) * escala];
  });
  var afastados = recPontosAfastados(pontosPx,
    recLadosDaQuadra(pontosPx), padrao.largura);
  var afXs = afastados.map(function (p) { return p[0]; });
  var afYs = afastados.map(function (p) { return p[1]; });
  var fator = Math.min(1,
    (quadro.largura - 48) /
      Math.max(1, Math.max.apply(null, afXs) - Math.min.apply(null, afXs)),
    (quadro.altura - 48) /
      Math.max(1, Math.max.apply(null, afYs) - Math.min.apply(null, afYs)));
  var escalaMapa = escala;
  if (fator < 1) {
    escalaMapa = escala * fator;
    pontosPx = pontosPx.map(function (p) {
      return [centroQuadroX + (p[0] - centroQuadroX) * fator,
        centroQuadroY + (p[1] - centroQuadroY) * fator];
    });
  }
  var afastadosFinais = recPontosAfastados(pontosPx,
    recLadosDaQuadra(pontosPx), padrao.largura);
  var afFXs = afastadosFinais.map(function (p) { return p[0]; });
  var afFYs = afastadosFinais.map(function (p) { return p[1]; });
  var deslocX = centroQuadroX -
    (Math.min.apply(null, afFXs) + Math.max.apply(null, afFXs)) / 2;
  var deslocY = centroQuadroY -
    (Math.min.apply(null, afFYs) + Math.max.apply(null, afFYs)) / 2;
  return {
    padrao: padrao, pontos: pontos, pontosPx: pontosPx,
    escalaMapa: escalaMapa, deslocX: deslocX, deslocY: deslocY,
    centroQuadroX: centroQuadroX, centroQuadroY: centroQuadroY,
    centroCaixaX: centroCaixaX, centroCaixaY: centroCaixaY,
    minX: minX, maxX: maxX, minY: minY, maxY: maxY,
    paraCartao: function (x, y) {
      return {
        fx: (centroQuadroX + deslocX +
          (x * W - centroCaixaX) * escalaMapa) / REC_CARTAO_W,
        fy: (centroQuadroY + deslocY +
          (y * H - centroCaixaY) * escalaMapa) / REC_CARTAO_H
      };
    },
    paraMapa: function (fx, fy) {
      return {
        x: Math.min(1, Math.max(0, (centroCaixaX +
          (fx * REC_CARTAO_W - centroQuadroX - deslocX) /
          escalaMapa) / W)),
        y: Math.min(1, Math.max(0, (centroCaixaY +
          (fy * REC_CARTAO_H - centroQuadroY - deslocY) /
          escalaMapa) / H))
      };
    }
  };
}
/* Balõezinhos nascem no meio de cada ruazinha, paralelos à rua,
   a partir dos nomes dos quatro lados. */
function recBaloesDasRuas(q) {
  var pos = recPosicaoCartao(q);
  if (!pos) return [];
  var lados = recLadosDaQuadra(pos.pontosPx);
  if (q.aberto) lados = lados.slice(0, -1);
  var baloes = [], usados = {};
  ["cima", "baixo", "esquerda", "direita"].forEach(function (rumo) {
    var nome = String(q.ruas[rumo] || "").trim();
    if (!nome || usados[nome]) return;
    var candidatos = lados.filter(function (l) {
      return l.lado === rumo;
    }).sort(function (a, b) { return b.comprimento - a.comprimento; });
    if (!candidatos.length) return;
    var lado = candidatos[0];
    usados[nome] = true;
    var cx = (lado.a[0] + lado.b[0]) / 2 +
      lado.fora[0] * (pos.padrao.largura / 2 - 6) + pos.deslocX;
    var cy = (lado.a[1] + lado.b[1]) / 2 +
      lado.fora[1] * (pos.padrao.largura / 2 - 6) + pos.deslocY;
    var angulo = Math.atan2(lado.b[1] - lado.a[1],
      lado.b[0] - lado.a[0]) * 180 / Math.PI;
    if (angulo > 90) angulo -= 180;
    if (angulo <= -90) angulo += 180;
    var mapa = pos.paraMapa(cx / REC_CARTAO_W, cy / REC_CARTAO_H);
    baloes.push({ texto: nome, x: mapa.x, y: mapa.y,
      fx: cx / REC_CARTAO_W, fy: cy / REC_CARTAO_H,
      angulo: Math.round(angulo) });
  });
  return baloes;
}
function recGarantirBaloes(q) {
  if ((!q.baloezinhos || !q.baloezinhos.length) &&
      q.pontos.length >= 3)
    q.baloezinhos = recBaloesDasRuas(q);
  return q.baloezinhos || [];
}
/* Cartãozinho inteiro. opts: {ocultarNomes, sel, tracoBorracha,
   tamanhoBorracha} — na edição o fundo vai sem nomes e os
   balõezinhos são desenhados por cima, selecionável. */
function recDesenhaCartao(canvas, q, img, opts) {
  opts = opts || {};
  var ctx = canvas.getContext("2d");
  ctx.setTransform(canvas.width / REC_CARTAO_W, 0, 0,
    canvas.height / REC_CARTAO_H, 0, 0);
  var cor = q.cor;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, REC_CARTAO_W, REC_CARTAO_H);
  ctx.beginPath();
  if (ctx.roundRect)
    ctx.roundRect(30, 30, REC_CARTAO_W - 60, REC_CARTAO_H - 60, 48);
  else ctx.rect(30, 30, REC_CARTAO_W - 60, REC_CARTAO_H - 60);
  ctx.strokeStyle = cor; ctx.lineWidth = 6; ctx.stroke();
  recDesenhaQuadradinho(ctx, 80, 380, "MAPA N.º", q.territorio, cor);
  recDesenhaQuadradinho(ctx, 2100, 220, "QUADRA", q.numero, cor);
  ctx.fillStyle = "#111111"; ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = recFonte(recFonteQueCabe(ctx, "Mapa de Território",
    92, 1420));
  ctx.fillText("Mapa de Território", REC_CARTAO_W / 2, 130);
  var bairro = REC_BAIRROS[q.territorio] || "";
  ctx.font = "italic " + recFonte(
    recFonteQueCabe(ctx, bairro, 64, 1420));
  ctx.fillText(bairro, REC_CARTAO_W / 2, 200);
  var quadroMapa = { x: 80, y: 288, largura: 1500, altura: 942 };
  var quadroEndereco = { x: 1662, y: 288, largura: 658, altura: 942 };
  [quadroMapa, quadroEndereco].forEach(function (quadro) {
    ctx.beginPath();
    if (ctx.roundRect)
      ctx.roundRect(quadro.x, quadro.y, quadro.largura,
        quadro.altura, 36);
    else ctx.rect(quadro.x, quadro.y, quadro.largura, quadro.altura);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.strokeStyle = cor; ctx.lineWidth = 5; ctx.stroke();
  });
  var pos = recPosicaoCartao(q);
  if (pos && img) {
    var padrao = pos.padrao;
    var pontosPx = pos.pontosPx.map(function (p) {
      return [p[0] + pos.deslocX, p[1] + pos.deslocY];
    });
    var lados = recLadosDaQuadra(pontosPx);
    if (q.aberto) lados = lados.slice(0, -1);
    /* Aberto: o recorte abraça o pedaço entre o último ponto e
       o 1 com um cantinho a mais, para as casinhas aparecerem. */
    var pontosMapa = pontosPx;
    if (q.aberto && pontosPx.length >= 2) {
      var primeiro = pontosPx[0];
      var ultimo = pontosPx[pontosPx.length - 1];
      var area = function (pts) {
        var soma = 0;
        for (var i = 0; i < pts.length; i++) {
          var a = pts[i], b = pts[(i + 1) % pts.length];
          soma += a[0] * b[1] - b[0] * a[1];
        }
        return Math.abs(soma / 2);
      };
      var comA = pontosPx.concat([[ultimo[0], primeiro[1]]]);
      var comB = pontosPx.concat([[primeiro[0], ultimo[1]]]);
      pontosMapa = area(comA) >= area(comB) ? comA : comB;
    }
    if (!q.aberto)
      recDesenhaAnel(ctx, pontosPx, lados, padrao, false);
    ctx.save();
    recCaminhoArredondado(ctx, pontosMapa, padrao.raioCantoDentro);
    ctx.clip();
    ctx.drawImage(img,
      pos.centroQuadroX + pos.deslocX -
        pos.centroCaixaX * pos.escalaMapa,
      pos.centroQuadroY + pos.deslocY -
        pos.centroCaixaY * pos.escalaMapa,
      REC_MAPA_W * pos.escalaMapa, REC_MAPA_H * pos.escalaMapa);
    /* Apagar a escrita impressa "Rua 12C" do mapa do Território
       6, como no espaço, para o balãozinho dele cobrir. */
    if (q.territorio === 6 &&
        pos.minX / REC_MAPA_W < 0.178 && pos.maxX / REC_MAPA_W > 0.178 &&
        pos.minY / REC_MAPA_H < 0.545 && pos.maxY / REC_MAPA_H > 0.545) {
      var paraCartao = function (nx, ny) {
        return [pos.centroQuadroX + pos.deslocX +
            (nx * REC_MAPA_W - pos.centroCaixaX) * pos.escalaMapa,
          pos.centroQuadroY + pos.deslocY +
            (ny * REC_MAPA_H - pos.centroCaixaY) * pos.escalaMapa];
      };
      var pA = paraCartao(0.116, 0.428), pB = paraCartao(0.24, 0.662);
      ctx.beginPath();
      ctx.moveTo(pA[0], pA[1]); ctx.lineTo(pB[0], pB[1]);
      ctx.strokeStyle = "#43464a";
      ctx.lineWidth = 38 * pos.escalaMapa;
      ctx.lineCap = "round"; ctx.stroke();
    }
    ctx.restore();
    if (q.aberto)
      recDesenhaAnel(ctx, pontosPx, lados, padrao, true);
    recDesenhaTracejado(ctx, lados, padrao);
    /* Borrachinha: apaga SÓ a ruazinha (recortado no anel), o
       mapa por baixo fica inteiro. */
    var borrachadas = (q.borrachadas || []).slice();
    if (opts.tracoBorracha && opts.tracoBorracha.length)
      borrachadas.push({ pontos: opts.tracoBorracha,
        raio: opts.tamanhoBorracha || 0.024 });
    if (borrachadas.length) {
      ctx.save();
      ctx.beginPath();
      recSubcaminhoArredondado(ctx,
        recPontosAfastados(pontosPx, recLadosDaQuadra(pontosPx),
          padrao.largura),
        padrao.raioCantoFora);
      ctx.closePath();
      recSubcaminhoArredondado(ctx, pontosMapa,
        padrao.raioCantoDentro);
      ctx.closePath();
      ctx.clip("evenodd");
      ctx.strokeStyle = "#ffffff"; ctx.fillStyle = "#ffffff";
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      borrachadas.forEach(function (borrachada) {
        if (!borrachada.pontos.length) return;
        ctx.lineWidth = borrachada.raio * 2 * REC_CARTAO_W;
        ctx.beginPath();
        borrachada.pontos.forEach(function (ponto, i) {
          var x = ponto.fx * REC_CARTAO_W;
          var y = ponto.fy * REC_CARTAO_H;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      });
      ctx.restore();
    }
    /* Contorno fino entre a quadra e a rua. */
    if (q.aberto) {
      ctx.beginPath();
      pontosPx.forEach(function (ponto, i) {
        if (i === 0) ctx.moveTo(ponto[0], ponto[1]);
        else ctx.lineTo(ponto[0], ponto[1]);
      });
    } else {
      recCaminhoArredondado(ctx, pontosPx, padrao.raioCantoDentro);
    }
    ctx.strokeStyle = padrao.contornoFinoCor;
    ctx.lineWidth = padrao.contornoFinoLargura;
    ctx.lineJoin = "round"; ctx.stroke();
    var baloes = (q.baloezinhos || []).filter(function (b) {
      return b.texto.trim();
    });
    if (!opts.ocultarNomes) {
      if (baloes.length) {
        baloes.forEach(function (balao) {
          var c = balao.fx != null
            ? { fx: balao.fx, fy: balao.fy }
            : pos.paraCartao(balao.x, balao.y);
          var fonte = recFonteQueCabe(ctx, balao.texto.trim(),
            padrao.largura * padrao.nomeFonteMaxima, 760) *
            (balao.tamanho || 1);
          ctx.save();
          ctx.translate(c.fx * REC_CARTAO_W, c.fy * REC_CARTAO_H);
          ctx.rotate((balao.angulo || 0) * Math.PI / 180);
          ctx.font = recFonte(fonte);
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.lineJoin = "round";
          ctx.strokeStyle = "rgba(20,20,20,0.85)";
          ctx.lineWidth = Math.max(3, fonte * 0.14);
          ctx.strokeText(balao.texto.trim(), 0, 0);
          ctx.fillStyle = padrao.amareloNome;
          ctx.fillText(balao.texto.trim(), 0, 0);
          ctx.restore();
        });
      } else {
        recDesenhaNomesNasRuas(ctx, lados, q.ruas, padrao);
      }
    }
    if (opts.edicao) {
      /* Balõezinhos por cima, arrastáveis; selecionado com
         moldurinha tracejada. Cantinhos numerados do corte. */
      (q.baloezinhos || []).forEach(function (balao, i) {
        var c = balao.fx != null
          ? { fx: balao.fx, fy: balao.fy }
          : pos.paraCartao(balao.x, balao.y);
        var fonte = recFonteQueCabe(ctx, balao.texto.trim() || "Rua",
          padrao.largura * padrao.nomeFonteMaxima, 760) *
          (balao.tamanho || 1);
        ctx.save();
        ctx.translate(c.fx * REC_CARTAO_W, c.fy * REC_CARTAO_H);
        ctx.rotate((balao.angulo || 0) * Math.PI / 180);
        ctx.font = recFonte(fonte);
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(20,20,20,0.85)";
        ctx.lineWidth = Math.max(3, fonte * 0.14);
        ctx.strokeText(balao.texto, 0, 0);
        ctx.fillStyle = padrao.amareloNome;
        ctx.fillText(balao.texto, 0, 0);
        if (i === opts.sel) {
          var w = ctx.measureText(balao.texto).width + 36;
          ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 5;
          ctx.setLineDash([14, 10]);
          ctx.strokeRect(-w / 2, -fonte * 0.75, w, fonte * 1.5);
          ctx.setLineDash([]);
        }
        ctx.restore();
      });
      q.pontos.forEach(function (p, i) {
        var c = pos.paraCartao(p[0], p[1]);
        var x = c.fx * REC_CARTAO_W, y = c.fy * REC_CARTAO_H;
        ctx.beginPath();
        ctx.arc(x, y, 30, 0, Math.PI * 2);
        ctx.fillStyle = recEhCurva(p) ? "#ffd400" : "#ffffff";
        ctx.fill();
        ctx.strokeStyle = cor; ctx.lineWidth = 6; ctx.stroke();
        ctx.fillStyle = "#111827";
        ctx.font = recFonte(34);
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), x, y + 2);
      });
    }
  } else if (img) {
    ctx.drawImage(img, quadroMapa.x, quadroMapa.y,
      quadroMapa.largura, quadroMapa.altura);
  }
  recDesenhaEndereco(ctx, quadroEndereco, q, cor);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return canvas;
}

/* ===== Telas ===== */
function recSaveBadge() {
  if (recSaveState === "saving") return "Guardando…";
  if (recSaveState === "saved") return "Guardado ✓";
  if (recSaveState === "offline")
    return "Guardado neste aparelho — sobe quando a internet voltar";
  if (recSaveState === "error") return "Não consegui guardar agora";
  return "";
}
function recPadraoBotoesHtml() {
  var html = '<p class="rec-rotulo">Padrão da ruazinha:</p>' +
    '<div class="rec-linha-btns" role="group" ' +
    'aria-label="Padrão da ruazinha">';
  Object.keys(REC_PADROES_RUA).forEach(function (id) {
    html += '<button type="button" class="btn rec-btn-grande' +
      (recUi.padraoRuaId === id ? " primary" : "") +
      '" data-rec-padrao="' + id + '" aria-pressed="' +
      (recUi.padraoRuaId === id) + '">' +
      esc(REC_PADROES_RUA[id].nome) + "</button>";
  });
  return html + "</div>";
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
      "ainda não foram trazidos para a tabela nova.</p>";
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
    " quadras nos 20 territórios.</p>" +
    '<div class="panel"><strong>Trazer os contornos do espaço</strong>' +
    '<p class="dim">Se tiver o arquivo com as quadras do espaço ' +
    "Recortar Quadras (contornos e balõezinhos já desenhados), " +
    "traga aqui: eles entram nas quadras certas, sem apagar as " +
    "imagens prontas.</p>" +
    '<input type="file" id="rec-importar" accept=".json,application/json">' +
    "</div>";
  return html;
}

/* ===== QR Code da quadra (prévia Território 1, Quadra 1) =====
   Pedido de Camargo em 31/12/2026: botão "Gerar QR Code" na
   quadra; ao tocar, o mapa se esconde e aparece só o QR Code
   grande na tela, para o irmão ler. Nada de QR junto com o mapa.
   O QR abre direto a imagem do cartãozinho, sem login e sem
   passar pelo Portal: a imagem fica numa pastinha pública só de
   mapas (quadras/), com nome com código secreto para ninguém
   adivinhar o vizinho. Nesta prévia só a Quadra 1 do Território
   1 tem QR; as outras 112 só depois do aval dele. */
var REC_QR_PREVIA = {
  "1-1": "https://quadrojardimamerica.github.io/portal/quadras/" +
    "q-4c6dd6aa75443f50.jpg"
};
function recQrUrlDaQuadra(q) {
  return REC_QR_PREVIA[q.territorio + "-" + q.numero] || "";
}
var REC_QR_M_TABLE={
  1:{ec:10,blocks:[[1,16]],align:[]},
  2:{ec:16,blocks:[[1,28]],align:[6,18]},
  3:{ec:26,blocks:[[1,44]],align:[6,22]},
  4:{ec:18,blocks:[[2,32]],align:[6,26]},
  5:{ec:24,blocks:[[2,43]],align:[6,30]},
  6:{ec:16,blocks:[[4,27]],align:[6,34]}};
var REC_QR_GF_EXP=[],REC_QR_GF_LOG=[];
(function(){var x=1;for(var i=0;i<255;i++){REC_QR_GF_EXP[i]=x;REC_QR_GF_LOG[x]=i;
  x<<=1;if(x&0x100)x^=0x11d}for(var j=255;j<512;j++)REC_QR_GF_EXP[j]=REC_QR_GF_EXP[j-255]})();
function recQrGfMul(a,b){return(a&&b)?REC_QR_GF_EXP[REC_QR_GF_LOG[a]+REC_QR_GF_LOG[b]]:0}
function recQrRsDivisor(degree){
  var result=[];for(var i=0;i<degree-1;i++)result.push(0);result.push(1);
  var root=1;
  for(var i=0;i<degree;i++){
    for(var j=0;j<result.length;j++){
      result[j]=recQrGfMul(result[j],root);
      if(j+1<result.length)result[j]^=result[j+1]}
    root=recQrGfMul(root,0x02)}
  return result}
function recQrRsRemainder(data,divisor){
  var result=divisor.map(function(){return 0});
  data.forEach(function(b){
    var factor=b^result.shift();result.push(0);
    divisor.forEach(function(coef,i){result[i]^=recQrGfMul(coef,factor)})});
  return result}
function recQrUtf8Bytes(text){
  var out=[],enc=encodeURIComponent(text);
  for(var i=0;i<enc.length;i++){
    if(enc[i]==="%"){out.push(parseInt(enc.substr(i+1,2),16));i+=2}
    else out.push(enc.charCodeAt(i))}
  return out}
function recQrDataCodewords(bytes,version){
  var spec=REC_QR_M_TABLE[version];
  var dataTotal=spec.blocks.reduce(function(n,b){return n+b[0]*b[1]},0);
  var bits=[];
  function pushBits(val,len){for(var i=len-1;i>=0;i--)bits.push((val>>>i)&1)}
  pushBits(0x4,4);pushBits(bytes.length,8);
  bytes.forEach(function(b){pushBits(b,8)});
  var cap=dataTotal*8;
  var term=Math.min(4,cap-bits.length);
  for(var i=0;i<term;i++)bits.push(0);
  while(bits.length%8)bits.push(0);
  var pad=[0xec,0x11],pi=0;
  while(bits.length<cap){pushBits(pad[pi%2],8);pi++}
  var cw=[];
  for(var k=0;k<bits.length;k+=8){
    var v=0;for(var j=0;j<8;j++)v=(v<<1)|bits[k+j];cw.push(v)}
  return cw}
function recQrInterleave(dataCw,version){
  var spec=REC_QR_M_TABLE[version],divisor=recQrRsDivisor(spec.ec);
  var blocks=[],pos=0;
  spec.blocks.forEach(function(bg){
    for(var n=0;n<bg[0];n++){
      var block=dataCw.slice(pos,pos+bg[1]);pos+=bg[1];
      blocks.push({data:block,ec:recQrRsRemainder(block,divisor)})}});
  var out=[],maxData=Math.max.apply(null,blocks.map(function(b){return b.data.length}));
  for(var i=0;i<maxData;i++)blocks.forEach(function(b){
    if(i<b.data.length)out.push(b.data[i])});
  for(var e=0;e<spec.ec;e++)blocks.forEach(function(b){out.push(b.ec[e])});
  return out}
function recQrMatrix(text){
  var bytes=recQrUtf8Bytes(text),version=0;
  for(var v=1;v<=6;v++){
    var dataTotal=REC_QR_M_TABLE[v].blocks.reduce(function(n,b){return n+b[0]*b[1]},0);
    if(bytes.length<=dataTotal-2){version=v;break}}
  if(!version)return null;
  var size=version*4+17;
  var mod=[],func=[];
  for(var y=0;y<size;y++){mod.push([]);func.push([]);
    for(var x=0;x<size;x++){mod[y].push(false);func[y].push(false)}}
  function setF(x,y,val){
    if(x>=0&&x<size&&y>=0&&y<size){mod[y][x]=!!val;func[y][x]=true}}
  /* padrões de localização (3 cantos) + separadores */
  function finder(cx,cy){
    for(var dy=-4;dy<=4;dy++)for(var dx=-4;dx<=4;dx++){
      var d=Math.max(Math.abs(dx),Math.abs(dy));
      setF(cx+dx,cy+dy,d!==2&&d!==4)}}
  finder(3,3);finder(size-4,3);finder(3,size-4);
  /* alinhamento */
  var centers=REC_QR_M_TABLE[version].align;
  centers.forEach(function(cy){centers.forEach(function(cx){
    if((cx===centers[0]&&cy===centers[0])
      ||(cx===centers[0]&&cy===centers[centers.length-1])
      ||(cx===centers[centers.length-1]&&cy===centers[0]))return;
    for(var dy=-2;dy<=2;dy++)for(var dx=-2;dx<=2;dx++)
      setF(cx+dx,cy+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)})});
  /* temporização */
  for(var i=0;i<size;i++){
    if(!func[6][i])setF(i,6,i%2===0);
    if(!func[i][6])setF(6,i,i%2===0)}
  /* reserva da informação de formato + módulo escuro
     (sem tocar nos módulos de temporização (8,6) e (6,8)) */
  for(var f=0;f<=5;f++)setF(8,f,false);
  setF(8,7,false);setF(8,8,false);setF(7,8,false);
  for(var f2=0;f2<=5;f2++)setF(f2,8,false);
  for(var g=0;g<8;g++)setF(size-1-g,8,false);
  for(var g2=0;g2<7;g2++)setF(8,size-1-g2,false);
  setF(8,size-8,true);
  /* dados */
  var allCw=recQrInterleave(recQrDataCodewords(bytes,version),version);
  var bits=[];
  allCw.forEach(function(cw){for(var i=7;i>=0;i--)bits.push((cw>>>i)&1)});
  var remainder={1:0,2:7,3:7,4:7,5:7,6:7}[version];
  for(var r=0;r<remainder;r++)bits.push(0);
  var bitIdx=0;
  for(var right=size-1;right>=1;right-=2){
    if(right===6)right=5;
    for(var vert=0;vert<size;vert++){
      for(var j=0;j<2;j++){
        var x=right-j;
        var upward=((right+1)&2)===0;
        var y=upward?size-1-vert:vert;
        if(!func[y][x]&&bitIdx<bits.length){mod[y][x]=bits[bitIdx++]===1}}}}
  function maskBit(mask,x,y){
    switch(mask){
      case 0:return (x+y)%2===0;
      case 1:return y%2===0;
      case 2:return x%3===0;
      case 3:return (x+y)%3===0;
      case 4:return (Math.floor(y/2)+Math.floor(x/3))%2===0;
      case 5:return (x*y)%2+(x*y)%3===0;
      case 6:return ((x*y)%2+(x*y)%3)%2===0;
      case 7:return ((x+y)%2+(x*y)%3)%2===0}
    return false}
  function formatBits(mask){
    var data=(0<<3)|mask; /* M = 00 */
    var rem=data;
    for(var i=0;i<10;i++)rem=(rem<<1)^(((rem>>>9)&1)?0x537:0);
    return ((data<<10)|rem)^0x5412}
  function placeFormat(m,mask){
    var bitsF=formatBits(mask);
    function gb(i){return ((bitsF>>>i)&1)!==0}
    function sf(x,y,val){m[y][x]=!!val}
    for(var i=0;i<=5;i++)sf(8,i,gb(i));
    sf(8,7,gb(6));sf(8,8,gb(7));sf(7,8,gb(8));
    for(var k=9;k<15;k++)sf(14-k,8,gb(k));
    for(var a=0;a<8;a++)sf(size-1-a,8,gb(a));
    for(var b=8;b<15;b++)sf(8,size-15+b,gb(b));
    sf(8,size-8,true)}
  function penalty(m){
    var score=0;
    function runPenalty(line){
      var pen=0,runColor=line[0],runLen=1;
      for(var i=1;i<line.length;i++){
        if(line[i]===runColor)runLen++;
        else{if(runLen>=5)pen+=(runLen-5)+3;runColor=line[i];runLen=1}}
      if(runLen>=5)pen+=(runLen-5)+3;
      return pen}
    var x,y;
    for(y=0;y<size;y++){score+=runPenalty(m[y]);
      score+=runPenalty(m.map(function(row){return row[y]}))}
    for(y=0;y<size-1;y++)for(x=0;x<size-1;x++)
      if(m[y][x]===m[y][x+1]&&m[y][x]===m[y+1][x]&&m[y][x]===m[y+1][x+1])score+=3;
    function patternPenalty(line){
      var pen=0;
      for(var i=0;i+6<line.length;i++){
        if(line[i]&&!line[i+1]&&line[i+2]&&line[i+3]&&line[i+4]&&!line[i+5]&&line[i+6]){
          var before=i>=4&&!line[i-1]&&!line[i-2]&&!line[i-3]&&!line[i-4];
          var after=i+10<line.length&&!line[i+7]&&!line[i+8]&&!line[i+9]&&!line[i+10];
          var edgeBefore=i<4,edgeAfter=i+10>=line.length;
          if(before||after||(edgeBefore&&after)||(edgeAfter&&before)
            ||(i===0&&after)||(i+7===line.length&&before))pen+=40;
          else if((i>=1&&!line[i-1]&&i<4)||(i+7<line.length&&!line[i+7]&&i+10>=line.length))pen+=40}}
      return pen}
    for(y=0;y<size;y++){score+=patternPenalty(m[y]);
      score+=patternPenalty(m.map(function(row){return row[y]}))}
    var dark=0;for(y=0;y<size;y++)for(x=0;x<size;x++)if(m[y][x])dark++;
    var total=size*size;
    var k=Math.floor((Math.abs(dark*20-total*10)+total-1)/total)-1;
    if(k>0)score+=k*10;
    return score}
  var best=null,bestScore=Infinity;
  for(var mask=0;mask<8;mask++){
    var trial=mod.map(function(row){return row.slice()});
    for(var yy=0;yy<size;yy++)for(var xx=0;xx<size;xx++)
      if(!func[yy][xx]&&maskBit(mask,xx,yy))trial[yy][xx]=!trial[yy][xx];
    placeFormat(trial,mask);
    var sc=penalty(trial);
    if(sc<bestScore){bestScore=sc;best=trial}}
  return best}
function recQrSvg(text,px){
  var m=recQrMatrix(text);
  if(!m)return "";
  var size=m.length,quiet=4,total=size+quiet*2;
  var rects="";
  for(var y=0;y<size;y++){
    var runStart=-1;
    for(var x=0;x<=size;x++){
      var dark=x<size&&m[y][x];
      if(dark&&runStart<0)runStart=x;
      if(!dark&&runStart>=0){
        rects+='<rect x="'+(runStart+quiet)+'" y="'+(y+quiet)
          +'" width="'+(x-runStart)+'" height="1"/>';
        runStart=-1}}}
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+px+'" height="'+px
    +'" viewBox="0 0 '+total+" "+total+'" role="img" aria-label="QR code">'
    +'<rect width="'+total+'" height="'+total+'" fill="#fff"/>'
    +'<g fill="#000">'+rects+"</g></svg>"}

function recMostrarQr(q) {
  var url = recQrUrlDaQuadra(q);
  if (!url) return;
  var antigo = document.getElementById("rec-qr-tela");
  if (antigo) antigo.remove();
  var tela = document.createElement("div");
  tela.id = "rec-qr-tela";
  tela.className = "rec-qr-tela";
  tela.innerHTML =
    '<p class="rec-qr-titulo">Território ' + q.territorio +
    " · Quadra " + q.numero + "</p>" +
    '<p class="rec-qr-bairro">' + esc(REC_BAIRROS[q.territorio]) + "</p>" +
    '<div class="rec-qr-grande">' + recQrSvg(url, 900) + "</div>" +
    '<p class="rec-qr-instrucao">Aponte a câmera do celular ' +
    "para ler o código.</p>" +
    '<button type="button" class="btn rec-btn-largo" ' +
    'id="rec-qr-voltar">Voltar</button>';
  document.body.appendChild(tela);
  document.getElementById("rec-qr-voltar").onclick = function () {
    tela.remove();
  };
}


/* ===== Três jeitos de entregar a quadra (prévia T1 Q1) =====
   Pedido de Camargo em 31/12/2026: testar, um passo de cada vez
   e só no Território 1 (Jardim América), Quadra 1:
   1) QR Code grande sozinho (acima);
   2) WhatsApp: tocar no irmão na lista e abrir a conversa dele
      com a mensagem e o link do cartãozinho prontos;
   3) aviso pop-up no celular do irmão: tocar no nome e o aviso
      chega pelo aplicativo Territórios; ao tocar, abre só o
      cartãozinho, sem login no Portal.
   A lista mostra todos os irmãos do Cadastro do Portal; o
   WhatsApp, o grupo e o e-mail de acesso vêm do cadastro único
   de Publicadores do aplicativo Territórios (app_state), casados
   pelo nome e lidos com a sessão do dono.
   Nome, grupo, WhatsApp e e-mail ficam só na memória desta tela:
   nada disso entra em arquivo público. Como recQrUrlDaQuadra só
   responde para "1-1", nenhuma outra quadra ganha estes botões. */
var recEnvioIrmaos = null;
var recEnvioCarregando = false;

function recTelefoneDigitos(telefone) {
  var n = String(telefone || "").replace(/\D/g, "");
  if (n.length > 11 && n.slice(0, 2) === "55") n = n.slice(2);
  return n;
}
function recTelefoneValido(telefone) {
  var n = recTelefoneDigitos(telefone);
  return n.length === 10 || n.length === 11;
}
function recTelefoneWhats(telefone) {
  return "55" + recTelefoneDigitos(telefone);
}
function recPrimeiroNome(nome) {
  return String(nome || "").trim().split(/\s+/)[0] || "irmão";
}
function recMensagemQuadra(q, irmao) {
  return "Olá, " + recPrimeiroNome(irmao && irmao.name) +
    "! Segue o mapa da Quadra " + q.numero +
    " do Território " + q.territorio + " (" +
    REC_BAIRROS[q.territorio] + ") para o serviço de campo: " +
    recQrUrlDaQuadra(q) + " Toque no link para ver o mapinha. " +
    "Bom serviço!";
}
function recLinkWhats(q, irmao, telefone) {
  return "https://wa.me/" + recTelefoneWhats(telefone) +
    "?text=" + encodeURIComponent(recMensagemQuadra(q, irmao));
}
function recCarregarIrmaosEnvio(pronto) {
  if (recEnvioIrmaos) { pronto(null, recEnvioIrmaos); return; }
  if (recEnvioCarregando) {
    setTimeout(function () { recCarregarIrmaosEnvio(pronto); }, 250);
    return;
  }
  recEnvioCarregando = true;
  ensureFresh().then(function () {
    return sbRequest("/rest/v1/app_state?id=eq.territorios&select=data",
      { token: session.access_token });
  }).then(function (rows) {
    var estado = rows && rows[0] ? rows[0].data : null;
    var lista = estado && Array.isArray(estado.publishers)
      ? estado.publishers : [];
    var publicadores = lista.filter(function (irmao) {
      return irmao && String(irmao.name || "").trim();
    }).map(function (irmao) {
      return {
        id: String(irmao.id || ""),
        name: String(irmao.name || "").trim(),
        group: String(irmao.group || "").trim(),
        phone: String(irmao.phone || "").trim(),
        email: String(irmao.email || "").trim().toLowerCase()
      };
    });
    var contatoPorNome = {};
    publicadores.forEach(function (irmao) {
      var chave = normalizeName(irmao.name);
      if (!contatoPorNome[chave]) contatoPorNome[chave] = irmao;
    });
    var todos = (typeof data !== "undefined" && data &&
      Array.isArray(data.brothers)) ? data.brothers : [];
    if (todos.length) {
      var usados = {};
      recEnvioIrmaos = todos.filter(function (irmao) {
        return irmao && String(irmao.name || "").trim();
      }).map(function (irmao) {
        var nome = String(irmao.name || "").trim();
        var contato = contatoPorNome[normalizeName(nome)] || {};
        if (contato.id) usados[contato.id] = true;
        return {
          id: contato.id || String(irmao.id || ""),
          name: nome,
          group: contato.group || "",
          phone: contato.phone || "",
          email: contato.email || ""
        };
      });
      publicadores.forEach(function (irmao) {
        if (!usados[irmao.id]) recEnvioIrmaos.push(irmao);
      });
    } else {
      recEnvioIrmaos = publicadores;
    }
    recEnvioIrmaos.sort(function (a, b) {
      return a.name.localeCompare(b.name, "pt-BR");
    });
    recEnvioCarregando = false;
    pronto(null, recEnvioIrmaos);
  }).catch(function (erro) {
    recEnvioCarregando = false;
    pronto(erro, []);
  });
}

function recMostrarEnvio(q, modo) {
  if (!recQrUrlDaQuadra(q)) return;
  var antigo = document.getElementById("rec-envio-tela");
  if (antigo) antigo.remove();
  var tela = document.createElement("div");
  tela.id = "rec-envio-tela";
  tela.className = "rec-envio-tela";
  var titulo = modo === "whatsapp"
    ? "Enviar pelo WhatsApp" : "Avisar no celular";
  var explicacao = modo === "whatsapp"
    ? "Toque no irmão: o WhatsApp abre na conversa dele, com a " +
      "mensagem e o link do mapinha prontos. É só tocar em enviar."
    : "Toque no irmão: o aviso chega no celular dele pelo " +
      "aplicativo Territórios. Ao tocar no aviso, abre só o " +
      "mapinha da quadra, sem login no Portal.";
  tela.innerHTML =
    '<div class="rec-envio-caixa">' +
    '<p class="rec-qr-titulo">' + titulo + "</p>" +
    '<p class="rec-qr-bairro">Território ' + q.territorio +
    " · Quadra " + q.numero + " · " +
    esc(REC_BAIRROS[q.territorio]) + "</p>" +
    '<p class="rec-envio-explicacao">' + explicacao + "</p>" +
    (modo === "popup"
      ? '<div class="rec-envio-teste">' +
        "<strong>Primeiro, teste neste aparelho</strong>" +
        "<p>Veja como o aviso aparece e toque nele para abrir " +
        "só o mapinha.</p>" +
        '<button type="button" class="btn primary rec-btn-largo" ' +
        'id="rec-popup-teste">Testar aviso neste aparelho</button>' +
        "</div>"
      : "") +
    '<label class="rec-envio-busca-rotulo" for="rec-envio-busca">' +
    "Buscar irmão</label>" +
    '<input id="rec-envio-busca" class="rec-envio-busca" ' +
    'type="search" autocomplete="off" placeholder="Digite o nome">' +
    '<p class="rec-envio-status" id="rec-envio-status" ' +
    'role="status" aria-live="polite">Carregando a lista de irmãos…</p>' +
    '<div class="rec-envio-extra" id="rec-envio-extra"></div>' +
    '<div class="rec-envio-lista" id="rec-envio-lista"></div>' +
    '<button type="button" class="btn rec-btn-largo" ' +
    'id="rec-envio-voltar">Voltar</button></div>';
  document.body.appendChild(tela);

  var busca = document.getElementById("rec-envio-busca");
  var status = document.getElementById("rec-envio-status");
  var listaEl = document.getElementById("rec-envio-lista");
  var extra = document.getElementById("rec-envio-extra");
  var irmaos = [];

  function dizer(texto, erro) {
    status.textContent = texto;
    status.className = "rec-envio-status" + (erro ? " erro" : "");
  }
  function fechar() { tela.remove(); }
  document.getElementById("rec-envio-voltar").onclick = fechar;

  function abrirWhats(irmao, telefone) {
    if (!recTelefoneValido(telefone)) {
      dizer("Confira o número: precisa ter DDD e 10 ou 11 números.", true);
      return;
    }
    dizer("Abrindo o WhatsApp na conversa de " + irmao.name + "…");
    window.open(recLinkWhats(q, irmao, telefone), "_blank", "noopener");
  }
  function pedirNumeroTeste(irmao) {
    extra.innerHTML =
      '<div class="rec-envio-teste">' +
      "<strong>" + esc(irmao.name) +
      " ainda não tem WhatsApp cadastrado</strong>" +
      "<p>Para testar agora, digite um número com DDD. Ele fica " +
      "só nesta tela e não é gravado no cadastro.</p>" +
      '<label for="rec-whats-numero">WhatsApp para o teste</label>' +
      '<input id="rec-whats-numero" class="rec-envio-busca" ' +
      'type="tel" inputmode="tel" autocomplete="off" ' +
      'placeholder="(19) 99999-9999">' +
      '<button type="button" class="btn primary rec-btn-largo" ' +
      'id="rec-whats-abrir-teste">Abrir WhatsApp de teste</button>' +
      "</div>";
    var campo = document.getElementById("rec-whats-numero");
    campo.focus();
    document.getElementById("rec-whats-abrir-teste").onclick =
      function () { abrirWhats(irmao, campo.value); };
  }
  function avisarIrmao(irmao, botao) {
    if (!irmao.email) return;
    if (!window.confirm("Enviar o aviso da Quadra 1 para " +
        irmao.name + " agora?")) return;
    botao.disabled = true;
    botao.textContent = "Enviando…";
    dizer("Enviando o aviso para " + irmao.name + "…");
    ensureFresh().then(function () {
      return sbRequest("/functions/v1/lembretes-territorios", {
        method: "POST",
        token: session.access_token,
        body: {
          acao: "avisar-quadra-previa",
          emailDestino: irmao.email,
          territorio: 1,
          quadra: 1,
          chave: "t1q1-" + Date.now() + "-" +
            Math.random().toString(36).slice(2, 10)
        }
      });
    }).then(function (resposta) {
      botao.disabled = false;
      botao.textContent = "Avisar";
      if (resposta && resposta.aparelhos > 0) {
        dizer("Aviso enviado para " + irmao.name + " ✓ " +
          "Peça para ele tocar no aviso e conferir o mapinha.");
      } else {
        dizer(irmao.name + " ainda não ativou os avisos no " +
          "aplicativo Territórios neste celular. Ele precisa " +
          "instalar o aplicativo, entrar com o e-mail ligado ao " +
          "cadastro e permitir as notificações.", true);
      }
    }).catch(function (erro) {
      botao.disabled = false;
      botao.textContent = "Avisar";
      if (erro && erro.status === 401) {
        dizer("O envio direto ainda não foi ativado no servidor. " +
          "Nada foi enviado. Use o teste neste aparelho por " +
          "enquanto.", true);
      } else if (erro && erro.network) {
        dizer("Sem internet agora. Nada foi enviado; tente de novo.", true);
      } else {
        dizer("Não consegui enviar o aviso agora. Nada foi " +
          "confirmado; tente de novo daqui a pouco.", true);
      }
    });
  }
  function desenharLista() {
    var termo = normalizeName(busca.value || "");
    var visiveis = irmaos.filter(function (irmao) {
      return !termo || normalizeName(irmao.name).indexOf(termo) >= 0;
    });
    if (!visiveis.length) {
      listaEl.innerHTML = '<p class="rec-envio-vazio">' +
        "Nenhum irmão encontrado com esse nome.</p>";
      return;
    }
    listaEl.innerHTML = visiveis.map(function (irmao, indice) {
      var detalhe = irmao.group ? esc(irmao.group) : "Sem grupo";
      var acao;
      if (modo === "whatsapp") {
        detalhe += recTelefoneValido(irmao.phone)
          ? " · WhatsApp cadastrado"
          : " · WhatsApp ainda não cadastrado";
        acao = '<button type="button" class="btn rec-envio-acao whats" ' +
          'data-rec-envio-indice="' + indice + '">' +
          (recTelefoneValido(irmao.phone)
            ? "Abrir WhatsApp" : "Testar número") + "</button>";
      } else {
        detalhe += irmao.email
          ? " · e-mail de acesso ligado"
          : " · sem e-mail de acesso ligado";
        acao = '<button type="button" class="btn rec-envio-acao primary" ' +
          'data-rec-envio-indice="' + indice + '"' +
          (irmao.email ? "" : " disabled") + ">Avisar</button>";
      }
      return '<div class="rec-envio-irmao">' +
        '<span class="rec-envio-nome"><strong>' + esc(irmao.name) +
        "</strong><small>" + detalhe + "</small></span>" +
        acao + "</div>";
    }).join("");
    Array.prototype.forEach.call(
      listaEl.querySelectorAll("[data-rec-envio-indice]"),
      function (botao) {
        botao.onclick = function () {
          var irmao = visiveis[Number(
            botao.getAttribute("data-rec-envio-indice"))];
          if (!irmao) return;
          if (modo === "whatsapp") {
            if (recTelefoneValido(irmao.phone))
              abrirWhats(irmao, irmao.phone);
            else pedirNumeroTeste(irmao);
          } else avisarIrmao(irmao, botao);
        };
      });
  }

  busca.oninput = desenharLista;
  var teste = document.getElementById("rec-popup-teste");
  if (teste) teste.onclick = function () {
    if (!("Notification" in window) ||
        !("serviceWorker" in navigator)) {
      dizer("Este aparelho ou navegador não aceita aviso pop-up. " +
        "Use o aplicativo instalado no celular.", true);
      return;
    }
    teste.disabled = true;
    teste.textContent = "Preparando o aviso…";
    Notification.requestPermission().then(function (permissao) {
      if (permissao !== "granted") {
        throw { permissao: permissao };
      }
      return navigator.serviceWorker.ready;
    }).then(function (registro) {
      return registro.showNotification(
        "Você recebeu uma quadra", {
          body: "Território 1 · Quadra 1 · Jardim América. " +
            "Toque para ver o mapinha.",
          icon: "assets/pwa/icone-192.png",
          badge: "assets/pwa/icone-192.png",
          tag: "quadra-previa-t1q1",
          renotify: true,
          data: { url: recQrUrlDaQuadra(q) }
        });
    }).then(function () {
      teste.disabled = false;
      teste.textContent = "Testar aviso neste aparelho";
      dizer("Aviso de teste enviado ✓ Olhe a tela do aparelho " +
        "e toque no aviso para abrir só o mapinha.");
    }).catch(function (erro) {
      teste.disabled = false;
      teste.textContent = "Testar aviso neste aparelho";
      if (erro && erro.permissao === "denied") {
        dizer("As notificações estão bloqueadas neste aparelho. " +
          "Libere nas configurações do aplicativo e tente de novo.", true);
      } else {
        dizer("Não consegui mostrar o aviso de teste neste " +
          "aparelho agora.", true);
      }
    });
  };

  recCarregarIrmaosEnvio(function (erro, lista) {
    if (!document.body.contains(tela)) return;
    if (erro) {
      dizer("Não consegui carregar a lista de irmãos agora. " +
        "Confira a internet e tente de novo.", true);
      return;
    }
    irmaos = lista;
    if (!irmaos.length) {
      dizer("Ainda não há irmãos no cadastro para mostrar.", true);
    } else if (modo === "whatsapp") {
      var comWhats = irmaos.filter(function (irmao) {
        return recTelefoneValido(irmao.phone);
      }).length;
      dizer(comWhats
        ? "Escolha o irmão. " + comWhats + " com WhatsApp cadastrado."
        : "Escolha o irmão. Ainda ninguém tem WhatsApp cadastrado; " +
          "para testar, use um número só nesta tela.");
    } else {
      var comEmail = irmaos.filter(function (irmao) {
        return !!irmao.email;
      }).length;
      dizer(comEmail
        ? "Escolha o irmão. " + comEmail +
          " com e-mail de acesso ligado."
        : "Ainda ninguém tem e-mail de acesso ligado ao cadastro. " +
          "Por enquanto, faça o teste neste aparelho.");
    }
    desenharLista();
  });
}

function recRenderTerritorio() {
  var t = recUi.territorio;
  var qs = recQuadrasDe(t);
  var jaExiste = qs.some(function (q) {
    return q.numero === recUi.numeroNovo;
  });
  var html = '<p><button type="button" class="btn small" ' +
    'id="rec-voltar">← Territórios</button></p>' +
    "<h2>Território " + recPad(t) + " — " + esc(REC_BAIRROS[t]) +
    ' <span class="chip" style="background:' + REC_CORES[t] +
    ';color:#fff">' + esc(REC_COR_NOMES[t]) + "</span></h2>";
  html += '<div class="rec-linha-btns" role="group" ' +
    'aria-label="Modo do mapa">' +
    [["riscar", "Riscar com o dedo"],
     ["cantos", "Tocar nos cantos"],
     ["mover", "Mover e ampliar"]].map(function (m) {
      return '<button type="button" class="btn rec-btn-grande' +
        (recUi.modo === m[0] ? " primary" : "") +
        '" data-rec-modo="' + m[0] + '" aria-pressed="' +
        (recUi.modo === m[0]) + '">' + m[1] + "</button>";
    }).join("") + "</div>";
  html += recPadraoBotoesHtml();
  html += '<div class="rec-linha-btns">' +
    '<button type="button" class="btn rec-btn-grande' +
    (recUi.curva ? " primary" : "") + '" id="rec-curva" ' +
    'aria-pressed="' + recUi.curva + '">' +
    (recUi.curva ? "Fazendo curva (toque para desligar)"
      : "Fazer curva") + "</button>" +
    '<button type="button" class="btn rec-btn-grande' +
    (recUi.naoFechar ? " primary" : "") + '" id="rec-nao-fechar" ' +
    'aria-pressed="' + recUi.naoFechar + '">' +
    (recUi.naoFechar ? "Sem fechar: só a linha (toque para fechar)"
      : "Não fechar os pontos (só a linha)") + "</button></div>";
  html += '<p class="rec-instrucao" aria-live="polite">' +
    esc(recInstrucaoMapa()) + "</p>";
  html += '<div class="rec-mapa-wrap"><canvas id="rec-mapa" ' +
    'width="1399" height="710"></canvas>' +
    '<div class="rec-zoom">' +
    '<button type="button" class="btn rec-zoom-btn" ' +
    'id="rec-zoom-menos" aria-label="Diminuir o mapa">−</button>' +
    '<button type="button" class="btn" id="rec-zoom-inteiro">' +
    "Mapa inteiro</button>" +
    '<button type="button" class="btn rec-zoom-btn" ' +
    'id="rec-zoom-mais" aria-label="Ampliar o mapa">+</button>' +
    "</div></div>";
  html += '<div class="rec-numero"><strong>Número da quadra:</strong> ' +
    '<button type="button" class="btn rec-num-btn" id="rec-num-menos" ' +
    'aria-label="Diminuir o número da quadra">−</button>' +
    '<span class="rec-num-circulo" style="background:' + REC_CORES[t] +
    '">' + recUi.numeroNovo + "</span>" +
    '<button type="button" class="btn rec-num-btn" id="rec-num-mais" ' +
    'aria-label="Aumentar o número da quadra">+</button>' +
    (jaExiste ? ' <span class="dim">já recortada</span>' : "") +
    "</div>";
  html += '<p class="dim">Aqui é só o recorte. Os nomes das ruas ' +
    "você põe no cartãozinho da quadra, logo abaixo, depois de " +
    "salvar — lá é a edição, com salvar, enviar e baixar.</p>";
  if (!recUi.fechado && recUi.pontosNovos.length >= 3)
    html += '<p><button type="button" class="btn primary rec-btn-largo" ' +
      'id="rec-fechar-cantos">' +
      (recUi.naoFechar
        ? "Fazer a linha (" + recUi.pontosNovos.length +
          " pontos, sem fechar)"
        : "Fechar a quadra (" + recUi.pontosNovos.length + " cantos)") +
      "</button></p>";
  html += '<p><button type="button" class="btn primary rec-btn-largo" ' +
    'id="rec-salvar-nova"' +
    (recUi.fechado ? "" : " disabled") + ">Salvar quadra " +
    recUi.numeroNovo + "</button> " +
    '<button type="button" class="btn rec-btn-largo" id="rec-desfazer"' +
    (recUi.pontosNovos.length || recUi.tracoAtual ? "" : " disabled") +
    ">" + (recUi.pontosNovos.length && !recUi.fechado
      ? "Desfazer canto" : "Desfazer") + "</button></p>";
  html += '<p><button type="button" class="btn" id="rec-mapa-total">' +
    "Baixar mapa total (" + qs.length + " quadras)</button></p>";
  html += "<h3>Quadras já recortadas</h3>" +
    '<p class="dim">Cada cartãozinho já aparece certinho aqui. ' +
    "O que você vê é o real, é o que baixa.</p>" +
    '<div class="rec-cards">';
  qs.forEach(function (q) {
    var oculta = !!recUi.ocultas[q.id];
    html += '<div class="rec-card" style="border-color:' + q.cor + '">' +
      '<div class="rec-card-head" style="background:' + q.cor + '">' +
      "Quadra " + q.numero + "</div>";
    if (oculta)
      html += '<p class="dim rec-oculta">Quadra ' + q.numero +
        " oculta. Toque em Mostrar para ver o cartãozinho dela.</p>";
    else if (q.pontos.length >= 3)
      html += '<canvas class="rec-thumb" data-rec-thumb="' + esc(q.id) +
        '" width="960" height="540"></canvas>';
    else if (q.imagemPronta)
      html += '<img class="rec-thumb-img" alt="Quadra ' + q.numero +
        ' pronta" src="' + esc(q.imagemPronta) + '">';
    else
      html += '<p class="dim">Sem desenho ainda — recorte no mapa ' +
        "acima com o número " + q.numero + ".</p>";
    html += '<div class="rec-card-btns">' +
      '<button type="button" class="btn small" data-rec-editar="' +
      esc(q.id) + '">Editar</button>' +
      '<button type="button" class="btn small" data-rec-baixar="' +
      esc(q.id) + '">Baixar</button>' +
      (recQrUrlDaQuadra(q)
        ? '<button type="button" class="btn small primary" ' +
          'data-rec-qr="' + esc(q.id) + '">Gerar QR Code</button>' +
          '<button type="button" class="btn small" ' +
          'data-rec-whatsapp="' + esc(q.id) +
          '">Enviar pelo WhatsApp</button>' +
          '<button type="button" class="btn small" ' +
          'data-rec-popup="' + esc(q.id) +
          '">Avisar no celular</button>'
        : "") +
      '<button type="button" class="btn small" data-rec-ocultar="' +
      esc(q.id) + '">' + (oculta ? "Mostrar" : "Ocultar") + "</button>" +
      '<button type="button" class="btn small" data-rec-apagar="' +
      esc(q.id) + '">Apagar</button></div></div>';
  });
  html += "</div>";
  return html;
}
function recInstrucaoMapa() {
  if (recUi.fechado)
    return recUi.naoFechar
      ? "Linha feita, sem fechar: a ruazinha só vai pelos lados " +
        "marcados. Arraste as bolinhas para ajustar, ou salve a " +
        "quadra " + recUi.numeroNovo + "."
      : "Quadra " + recUi.numeroNovo + " fechada, com a ruazinha " +
        "em volta no padrão " + recPadraoAtual().nome +
        ". Arraste as bolinhas para ajustar e salve.";
  if (recUi.modo === "mover")
    return "Arraste o mapa para mover e use − e + para ampliar. " +
      "Depois volte para Riscar ou Tocar nos cantos.";
  if (recUi.modo === "cantos")
    return recUi.pontosNovos.length
      ? "Cantos marcados: " + recUi.pontosNovos.length +
        ". Toque nos outros cantos da quadra " + recUi.numeroNovo +
        (recUi.curva ? " — os próximos viram curva (bolinha amarela)."
          : ".")
      : "Toque nos cantos da quadra " + recUi.numeroNovo +
        ", na linha dela, um por um.";
  return "Risque com o dedo em volta da quadra " +
    recUi.numeroNovo + ", fazendo a volta inteira" +
    (recUi.curva ? ", com a curva arredondada do seu jeito." : ".") +
    " Ao fechar, a ruazinha aparece em volta.";
}
function recRenderEdicao() {
  var q = recQuadra(recUi.editando);
  if (!q) { recUi.editando = null; return recRenderTerritorio(); }
  recGarantirBaloes(q);
  var html = '<p><button type="button" class="btn small" ' +
    'id="rec-voltar-terr">← Território ' + recPad(q.territorio) +
    "</button> " +
    '<button type="button" class="btn small" id="rec-editar-corte">' +
    "Editar a quadra</button></p>" +
    "<h2>Quadra " + q.numero + " — Território " +
    recPad(q.territorio) + "</h2>" +
    '<p class="dim">Arraste cada balãozinho no cartãozinho para ' +
    "o lugar certo. Se estiver torto, vire com ↺ e ↻. O que " +
    "você deixar aqui é o cartãozinho que baixa e imprime.</p>";
  if (q.pontos.length < 3 && q.imagemPronta)
    html += '<img class="rec-thumb-img" alt="Quadra ' + q.numero +
      ' pronta" src="' + esc(q.imagemPronta) + '">' +
      '<p class="dim">Este cartãozinho ainda é a imagem pronta. ' +
      "Recorte a quadra no mapa do território para editar aqui " +
      "com todas as funções.</p>";
  else
    html += '<div class="rec-mapa-wrap"><canvas id="rec-edicao" ' +
      'width="1200" height="675"></canvas></div>';
  html += recPadraoBotoesHtml();
  html += '<div class="panel">' +
    '<div class="rec-linha-btns">' +
    '<button type="button" class="btn rec-btn-grande" ' +
    'id="rec-rua-estreita">Rua mais estreita</button>' +
    '<button type="button" class="btn rec-btn-grande" ' +
    'id="rec-rua-larga">Rua mais larga</button></div>' +
    '<p><label>Largura da rua <input type="range" id="rec-largura" ' +
    'min="40" max="220" step="2" value="' +
    (q.larguraRua > 0 ? q.larguraRua : recPadraoAtual().largura) +
    '"> <span id="rec-largura-val">' +
    (q.larguraRua > 0 ? q.larguraRua : recPadraoAtual().largura) +
    "</span></label></p>" +
    '<div class="rec-linha-btns">' +
    '<button type="button" class="btn rec-btn-grande' +
    (q.aberto ? " primary" : "") + '" id="rec-aberto" ' +
    'aria-pressed="' + !!q.aberto + '">' +
    (q.aberto ? "Sem fechar: só a linha (toque para fechar)"
      : "Não fechar os pontos (só a linha)") + "</button>" +
    '<button type="button" class="btn rec-btn-grande' +
    (recUi.borracha ? " primary" : "") + '" id="rec-borracha" ' +
    'aria-pressed="' + recUi.borracha + '">' +
    (recUi.borracha
      ? "Borrachinha ligada — passe o dedo onde a rua termina"
      : "Borrachinha da rua (onde ela termina sem saída)") +
    "</button></div>";
  if (recUi.borracha)
    html += '<div class="rec-linha-btns">' +
      '<button type="button" class="btn" id="rec-borracha-menor">' +
      "Borracha menor</button>" +
      '<button type="button" class="btn" id="rec-borracha-maior">' +
      "Borracha maior</button></div>" +
      '<p class="dim">Ela apaga só a ruazinha, sem tocar na ' +
      "imagem do mapa por baixo.</p>";
  if ((q.borrachadas || []).length)
    html += '<div class="rec-linha-btns">' +
      '<button type="button" class="btn" id="rec-desfazer-borracha">' +
      "Desfazer borrachinha</button>" +
      '<button type="button" class="btn" id="rec-limpar-borracha">' +
      "Trazer a ruazinha inteira de volta</button></div>";
  html += "</div>";
  html += '<div class="panel"><strong>Balõezinhos ' +
    "(nomes das ruas)</strong>";
  (q.baloezinhos || []).forEach(function (b, i) {
    html += '<div class="rec-balao' +
      (i === recUi.balaoSel ? " sel" : "") + '">' +
      '<button type="button" class="btn small" data-rec-balao="' + i +
      '">' + esc(b.texto || "(sem nome)") + "</button> " +
      '<input data-rec-balao-texto="' + i + '" value="' +
      esc(b.texto || "") + '" size="16" aria-label="Nome da rua"> ' +
      '<button type="button" class="btn small" ' +
      'data-rec-balao-girar-esq="' + i + '">↺ Girar</button>' +
      '<button type="button" class="btn small" ' +
      'data-rec-balao-girar-dir="' + i + '">↻ Girar</button> ' +
      '<button type="button" class="btn small" data-rec-balao-menos="' +
      i + '">A−</button>' +
      '<input data-rec-balao-tam="' + i + '" size="4" value="' +
      Math.round((b.tamanho || 1) * 100) +
      '" aria-label="Tamanho da letra em porcentagem">%' +
      '<button type="button" class="btn small" data-rec-balao-mais="' +
      i + '">A+</button> ' +
      '<label>girar <input type="range" min="-90" max="90" step="1" ' +
      'data-rec-balao-ang="' + i + '" value="' + (b.angulo || 0) +
      '"></label> ' +
      '<button type="button" class="btn small" data-rec-balao-apagar="' +
      i + '">Apagar</button></div>';
  });
  html += '<p><input id="rec-balao-novo" placeholder="Nome da rua" ' +
    'size="20"> <button type="button" class="btn small" ' +
    'id="rec-balao-add">Adicionar rua</button></p></div>';
  html += '<p><button type="button" class="btn primary rec-btn-largo" ' +
    'id="rec-edicao-salvar">Salvar o cartãozinho</button> ' +
    '<button type="button" class="btn rec-btn-largo" ' +
    'id="rec-edicao-enviar">Enviar</button> ' +
    '<button type="button" class="btn rec-btn-largo" data-rec-baixar="' +
    esc(q.id) + '">Baixar cartãozinho</button></p>';
  return html;
}

/* ===== Pintura do mapa completo e do cartãozinho ===== */
function recPath(ctx, pts, W, H, fechar) {
  ctx.beginPath();
  pts.forEach(function (p, i) {
    if (i === 0) ctx.moveTo(p[0] * W, p[1] * H);
    else ctx.lineTo(p[0] * W, p[1] * H);
  });
  if (fechar && pts.length > 2) ctx.closePath();
}
/* Ruazinha em volta na prévia do mapa completo: anel cinza no
   padrão escolhido, tracejadinho branco no meio. */
function recDesenhaRuazinhaPrevia(ctx, pontos, aberto) {
  if (pontos.length < 3) return;
  var desenho = recContornoDesenho(pontos, aberto);
  var pontosPx = desenho.map(function (p) {
    return [p[0] * REC_MAPA_W, p[1] * REC_MAPA_H];
  });
  var padrao = {};
  Object.keys(recPadraoAtual()).forEach(function (k) {
    padrao[k] = recPadraoAtual()[k];
  });
  padrao.largura = padrao.largura / 4;
  padrao.raioCantoFora = padrao.raioCantoFora / 4;
  padrao.tracejadoLargura = 2;
  padrao.tracejadoTraco = 8;
  padrao.tracejadoFalha = 6;
  var lados = recLadosDaQuadra(pontosPx);
  if (aberto) lados = lados.slice(0, -1);
  if (aberto) {
    recDesenhaAnel(ctx, pontosPx, lados, padrao, true);
  } else {
    ctx.save();
    ctx.beginPath();
    recSubcaminhoArredondado(ctx,
      recPontosAfastados(pontosPx, lados, padrao.largura),
      padrao.raioCantoFora);
    ctx.closePath();
    recSubcaminhoArredondado(ctx, pontosPx, 5);
    ctx.closePath();
    ctx.fillStyle = padrao.cinza;
    ctx.fill("evenodd");
    ctx.restore();
  }
  recDesenhaTracejado(ctx, lados, padrao);
}
function recPintaMapa() {
  var canvas = document.getElementById("rec-mapa");
  if (!canvas) return;
  var t = recUi.territorio;
  recImg(recMapaUrl(t), function (img) {
    var ctx = canvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#2b2b2b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(recUi.zoom, 0, 0, recUi.zoom,
      recUi.panX, recUi.panY);
    if (img) ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    recQuadrasDe(t).forEach(function (q) {
      if (q.pontos.length < 3) return;
      if ((recUi.fechado || recUi.pontosNovos.length) &&
          q.numero === recUi.numeroNovo) return;
      var desenho = recContornoDesenho(q.pontos, q.aberto);
      recPath(ctx, desenho, canvas.width, canvas.height, true);
      ctx.fillStyle = q.cor + "47"; ctx.fill();
      recPath(ctx, desenho, canvas.width, canvas.height, !q.aberto);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 13 / recUi.zoom; ctx.lineJoin = "round";
      ctx.stroke();
      recPath(ctx, desenho, canvas.width, canvas.height, !q.aberto);
      ctx.strokeStyle = q.cor;
      ctx.lineWidth = 7 / recUi.zoom; ctx.stroke();
      var cx = desenho.reduce(function (s, p) { return s + p[0]; }, 0) /
        desenho.length * canvas.width;
      var cy = desenho.reduce(function (s, p) { return s + p[1]; }, 0) /
        desenho.length * canvas.height;
      ctx.beginPath();
      ctx.arc(cx, cy, 42 / recUi.zoom, 0, Math.PI * 2);
      ctx.fillStyle = q.cor; ctx.fill();
      ctx.lineWidth = 6 / recUi.zoom;
      ctx.strokeStyle = "#ffffff"; ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = recFonte(52 / recUi.zoom);
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(q.numero), cx, cy + 3 / recUi.zoom);
    });
    if (recUi.fechado && recUi.pontosNovos.length >= 3) {
      recDesenhaRuazinhaPrevia(ctx, recUi.pontosNovos, recUi.naoFechar);
      var desenhoNovo = recContornoDesenho(recUi.pontosNovos,
        recUi.naoFechar);
      recPath(ctx, desenhoNovo, canvas.width, canvas.height,
        !recUi.naoFechar);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 12 / recUi.zoom; ctx.lineJoin = "round";
      ctx.stroke();
      recPath(ctx, desenhoNovo, canvas.width, canvas.height,
        !recUi.naoFechar);
      ctx.strokeStyle = REC_CORES[t];
      ctx.lineWidth = 6.5 / recUi.zoom; ctx.stroke();
    }
    if (recUi.tracoAtual && recUi.tracoAtual.length > 1) {
      recPath(ctx, recUi.tracoAtual, canvas.width, canvas.height,
        !recUi.naoFechar);
      ctx.fillStyle = REC_CORES[t] + "2e"; ctx.fill();
      recPath(ctx, recUi.tracoAtual, canvas.width, canvas.height,
        recUi.naoFechar ? false : true);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 13 / recUi.zoom; ctx.lineJoin = "round";
      ctx.lineCap = "round"; ctx.stroke();
      recPath(ctx, recUi.tracoAtual, canvas.width, canvas.height,
        recUi.naoFechar ? false : true);
      ctx.strokeStyle = REC_CORES[t];
      ctx.lineWidth = 7 / recUi.zoom; ctx.stroke();
    }
    recUi.pontosNovos.forEach(function (p, i) {
      var x = p[0] * canvas.width, y = p[1] * canvas.height;
      ctx.beginPath();
      ctx.arc(x, y, (i === 0 ? 12 : 10) / recUi.zoom, 0, Math.PI * 2);
      ctx.fillStyle = recUi.curvas[i] ? "#ffd400"
        : i === 0 ? "#ffffff" : REC_CORES[t];
      ctx.fill();
      ctx.strokeStyle = i === 0 || recUi.curvas[i]
        ? REC_CORES[t] : "#ffffff";
      ctx.lineWidth = 3.5 / recUi.zoom; ctx.stroke();
      ctx.fillStyle = i === 0 || recUi.curvas[i]
        ? REC_CORES[t] : "#ffffff";
      ctx.font = recFonte(13 / recUi.zoom);
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), x, y);
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  });
}
function recPintaThumbs() {
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-thumb]"), function (canvas) {
      var q = recQuadra(canvas.getAttribute("data-rec-thumb"));
      if (!q) return;
      recGarantirBaloes(q);
      recImg(recMapaUrl(q.territorio), function (img) {
        recDesenhaCartao(canvas, q, img, {});
      });
    });
}
function recPintaEdicao() {
  var canvas = document.getElementById("rec-edicao");
  if (!canvas) return;
  var q = recQuadra(recUi.editando);
  if (!q) return;
  recGarantirBaloes(q);
  recImg(recMapaUrl(q.territorio), function (img) {
    recDesenhaCartao(canvas, q, img, {
      ocultarNomes: true, edicao: true, sel: recUi.balaoSel,
      tracoBorracha: recUi.tracoBorracha,
      tamanhoBorracha: recUi.tamanhoBorracha
    });
  });
}
function recPosicaoCanvas(canvas, ev) {
  var r = canvas.getBoundingClientRect();
  var t = (ev.touches && ev.touches[0]) ||
    (ev.changedTouches && ev.changedTouches[0]) || ev;
  return [(t.clientX - r.left) / r.width,
    (t.clientY - r.top) / r.height, t.clientX, t.clientY];
}
function recPosicaoMapa(canvas, ev) {
  var bruto = recPosicaoCanvas(canvas, ev);
  var x = (bruto[0] * canvas.width - recUi.panX) /
    recUi.zoom / canvas.width;
  var y = (bruto[1] * canvas.height - recUi.panY) /
    recUi.zoom / canvas.height;
  return [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))];
}
function recBaixarCanvas(canvas, nome) {
  canvas.toBlob(function (blob) {
    if (!blob) return;
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }, "image/jpeg", 0.92);
}
function recCanvasCartao(q, cb) {
  recGarantirBaloes(q);
  var canvas = document.createElement("canvas");
  canvas.width = REC_CARTAO_W; canvas.height = REC_CARTAO_H;
  recImg(recMapaUrl(q.territorio), function (img) {
    recDesenhaCartao(canvas, q, img, {});
    cb(canvas);
  });
}
function recBaixar(q) {
  if (q.pontos.length >= 3) {
    recCanvasCartao(q, function (canvas) {
      recBaixarCanvas(canvas, "territorio-" + recPad(q.territorio) +
        "-quadra-" + recPad(q.numero) + ".jpg");
    });
  } else if (q.imagemPronta) {
    window.open(q.imagemPronta, "_blank", "noreferrer");
  }
}
function recEnviar(q) {
  if (q.pontos.length < 3) { recBaixar(q); return; }
  recCanvasCartao(q, function (canvas) {
    canvas.toBlob(function (blob) {
      if (!blob) return;
      var nome = "territorio-" + recPad(q.territorio) +
        "-quadra-" + recPad(q.numero) + ".jpg";
      var arquivo = new File([blob], nome, { type: "image/jpeg" });
      if (navigator.canShare && navigator.canShare({ files: [arquivo] }) &&
          navigator.share) {
        navigator.share({ files: [arquivo],
          title: "Território " + q.territorio +
            " — Quadra " + q.numero }).catch(function () {});
      } else {
        recBaixarCanvas(canvas, nome);
        recUi.notice = "Baixei a imagem no aparelho, do jeitinho " +
          "que está aqui.";
        render();
      }
    }, "image/jpeg", 0.92);
  });
}
function recBaixarMapaTotal(t) {
  var qs = recQuadrasDe(t);
  recImg(recMapaUrl(t), function (img) {
    if (!img) return;
    var largura = 1920, escala = largura / REC_MAPA_W;
    var alturaMapa = Math.round(REC_MAPA_H * escala);
    var cab = Math.round(128 * 1.35);
    var canvas = document.createElement("canvas");
    canvas.width = largura; canvas.height = alturaMapa + cab;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = REC_CORES[t];
    ctx.fillRect(0, 0, canvas.width, cab);
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
    ctx.font = recFonte(64);
    ctx.fillText("Território " + recPad(t) + " — mapa total",
      largura / 2, 78);
    ctx.font = recFonte(42);
    ctx.fillText(REC_BAIRROS[t] + " · " + qs.length +
      (qs.length === 1 ? " quadra" : " quadras"), largura / 2, 140);
    ctx.drawImage(img, 0, cab, largura, alturaMapa);
    qs.forEach(function (q) {
      if (q.pontos.length < 3) return;
      var desenho = recContornoDesenho(q.pontos, q.aberto);
      ctx.save(); ctx.translate(0, cab);
      recPath(ctx, desenho, largura, alturaMapa, true);
      ctx.fillStyle = q.cor + "47"; ctx.fill();
      recPath(ctx, desenho, largura, alturaMapa, !q.aberto);
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 13 * escala;
      ctx.lineJoin = "round"; ctx.stroke();
      recPath(ctx, desenho, largura, alturaMapa, !q.aberto);
      ctx.strokeStyle = q.cor; ctx.lineWidth = 7 * escala;
      ctx.stroke();
      var cx = desenho.reduce(function (s, p) { return s + p[0]; }, 0) /
        desenho.length * largura;
      var cy = desenho.reduce(function (s, p) { return s + p[1]; }, 0) /
        desenho.length * alturaMapa;
      ctx.beginPath();
      ctx.arc(cx, cy, 46 * escala, 0, Math.PI * 2);
      ctx.fillStyle = q.cor; ctx.fill();
      ctx.lineWidth = 6 * escala; ctx.strokeStyle = "#ffffff";
      ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = recFonte(56 * escala);
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(q.numero), cx, cy + 3 * escala);
      ctx.restore();
    });
    recBaixarCanvas(canvas,
      "territorio-" + recPad(t) + "-mapa-total.jpg");
  });
}
/* Trazer contornos/balõezinhos do espaço (arquivo JSON da lista
   de quadras): entra por território+número, sem apagar imagem
   pronta nem quadra que não veio no arquivo. */
function recImportarContornos(dados) {
  var lista = Array.isArray(dados) ? dados
    : dados && Array.isArray(dados.quadras) ? dados.quadras : null;
  if (!lista) return { erro: "Não reconheci esse arquivo." };
  var trazidas = 0, comContorno = 0, comBaloes = 0;
  lista.forEach(function (origem) {
    var t = Number(origem.territorio), n = Number(origem.numero);
    if (!(t >= 1 && t <= 20 && n >= 1)) return;
    var q = recQuadrasDe(t).filter(function (x) {
      return x.numero === n;
    })[0];
    if (!q) {
      q = { id: "q-t" + recPad(t) + "-" + recPad(n),
        territorio: t, numero: n, cor: REC_CORES[t],
        pontos: [], baloezinhos: [], borrachadas: [],
        ruas: {}, larguraRua: 0, aberto: false, imagemPronta: "" };
      recS.quadras.push(q);
    }
    var copia = recEnsureShape({ quadras: [Object.assign({}, origem,
      { territorio: t, numero: n })] }).quadras[0];
    if (copia.pontos.length >= 3) {
      q.pontos = copia.pontos; comContorno++;
    }
    if (copia.baloezinhos.length) {
      q.baloezinhos = copia.baloezinhos; comBaloes++;
    }
    if (copia.borrachadas.length) q.borrachadas = copia.borrachadas;
    ["cima", "baixo", "direita", "esquerda"].forEach(function (k) {
      if (copia.ruas[k]) q.ruas[k] = copia.ruas[k];
    });
    if (copia.larguraRua > 0) q.larguraRua = copia.larguraRua;
    q.aberto = copia.aberto;
    trazidas++;
  });
  return { trazidas: trazidas, comContorno: comContorno,
    comBaloes: comBaloes };
}

/* ===== Ligar botões e toque ===== */
function recLimparRascunho() {
  recUi.pontosNovos = []; recUi.curvas = [];
  recUi.fechado = false; recUi.tracoAtual = null;
}
function recNumeroLivre(t) {
  var usados = recQuadrasDe(t).map(function (q) { return q.numero; });
  var n = 1; while (usados.indexOf(n) >= 0) n++;
  return n;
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
        recUi.numeroNovo = recNumeroLivre(recUi.territorio);
        recLimparRascunho();
        recUi.zoom = 1; recUi.panX = 0; recUi.panY = 0;
        recUi.notice = ""; recUi.error = ""; render();
        window.scrollTo(0, 0);
      };
    });
  var importar = document.getElementById("rec-importar");
  if (importar) importar.onchange = function () {
    var arquivo = importar.files && importar.files[0];
    if (!arquivo) return;
    arquivo.text().then(function (texto) {
      var resultado;
      try {
        resultado = recImportarContornos(JSON.parse(texto));
      } catch (e) {
        resultado = { erro: "Não consegui ler esse arquivo." };
      }
      if (resultado.erro) {
        recUi.error = resultado.erro;
      } else {
        recUi.error = "";
        recUi.notice = "Trouxe " + resultado.trazidas +
          " quadras do espaço: " + resultado.comContorno +
          " com contorno e " + resultado.comBaloes +
          " com balõezinhos.";
        recSave();
      }
      render();
    });
  };
  var voltar = document.getElementById("rec-voltar");
  if (voltar) voltar.onclick = function () {
    recUi.territorio = 0; recLimparRascunho(); render();
  };
  var voltarTerr = document.getElementById("rec-voltar-terr");
  if (voltarTerr) voltarTerr.onclick = function () {
    recUi.editando = null; recUi.balaoSel = -1;
    recUi.borracha = false; render();
  };
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-padrao]"), function (btn) {
      btn.onclick = function () {
        recUi.padraoRuaId = btn.getAttribute("data-rec-padrao");
        try {
          localStorage.setItem(REC_PADRAO_KEY, recUi.padraoRuaId);
        } catch (e) {}
        var q = recUi.editando ? recQuadra(recUi.editando) : null;
        if (q) { q.larguraRua = recPadraoAtual().largura; recSave(); }
        recUi.notice = "Padrão da ruazinha: " +
          recPadraoAtual().nome +
          ". Circule a quadra que ela já aparece com a ruazinha " +
          "em volta, nesse padrão.";
        render();
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-modo]"), function (btn) {
      btn.onclick = function () {
        recUi.modo = btn.getAttribute("data-rec-modo");
        render();
      };
    });
  var curvaBtn = document.getElementById("rec-curva");
  if (curvaBtn) curvaBtn.onclick = function () {
    recUi.curva = !recUi.curva; render();
  };
  var naoFecharBtn = document.getElementById("rec-nao-fechar");
  if (naoFecharBtn) naoFecharBtn.onclick = function () {
    recUi.naoFechar = !recUi.naoFechar; render();
  };
  function recZoom(fator) {
    var novo = Math.min(6, Math.max(1, recUi.zoom * fator));
    var cx = REC_MAPA_W / 2, cy = REC_MAPA_H / 2;
    recUi.panX = cx - (cx - recUi.panX) * novo / recUi.zoom;
    recUi.panY = cy - (cy - recUi.panY) * novo / recUi.zoom;
    recUi.zoom = novo;
    if (novo === 1) { recUi.panX = 0; recUi.panY = 0; }
    recPintaMapa();
  }
  var zoomMais = document.getElementById("rec-zoom-mais");
  if (zoomMais) zoomMais.onclick = function () { recZoom(1.4); };
  var zoomMenos = document.getElementById("rec-zoom-menos");
  if (zoomMenos) zoomMenos.onclick = function () { recZoom(1 / 1.4); };
  var zoomInteiro = document.getElementById("rec-zoom-inteiro");
  if (zoomInteiro) zoomInteiro.onclick = function () {
    recUi.zoom = 1; recUi.panX = 0; recUi.panY = 0; recPintaMapa();
  };
  var numMais = document.getElementById("rec-num-mais");
  if (numMais) numMais.onclick = function () {
    recUi.numeroNovo++; recLimparRascunho(); render();
  };
  var numMenos = document.getElementById("rec-num-menos");
  if (numMenos) numMenos.onclick = function () {
    if (recUi.numeroNovo > 1) recUi.numeroNovo--;
    recLimparRascunho(); render();
  };
  var fecharCantos = document.getElementById("rec-fechar-cantos");
  if (fecharCantos) fecharCantos.onclick = function () {
    recUi.pontosNovos = recUi.pontosNovos.map(function (p, i) {
      return recUi.curvas[i] ? [p[0], p[1], 1] : [p[0], p[1]];
    });
    recUi.fechado = true; render();
  };
  var desfazer = document.getElementById("rec-desfazer");
  if (desfazer) desfazer.onclick = function () {
    if (recUi.pontosNovos.length && !recUi.fechado) {
      recUi.pontosNovos.pop(); recUi.curvas.pop();
    } else recLimparRascunho();
    render();
  };
  var salvarNova = document.getElementById("rec-salvar-nova");
  if (salvarNova) salvarNova.onclick = function () {
    if (!recUi.fechado || recUi.pontosNovos.length < 3) return;
    var t = recUi.territorio, numero = recUi.numeroNovo;
    var existente = recQuadrasDe(t).filter(function (q) {
      return q.numero === numero;
    })[0];
    if (existente && existente.pontos.length >= 3 &&
        !window.confirm("A Quadra " + numero + " já está recortada " +
          "neste território. Trocar o recorte dela por este novo?"))
      return;
    var q = existente || {
      id: "q-t" + recPad(t) + "-" + recPad(numero),
      territorio: t, numero: numero, baloezinhos: [],
      borrachadas: [], ruas: {}, imagemPronta: ""
    };
    q.pontos = recEndireitarContorno(
      recClone(recUi.pontosNovos), recUi.naoFechar);
    q.aberto = recUi.naoFechar;
    q.cor = REC_CORES[t];
    q.larguraRua = recPadraoAtual().largura;
    if (!existente) recS.quadras.push(q);
    recLimparRascunho();
    recUi.numeroNovo = recNumeroLivre(t);
    recUi.notice = "Quadra " + numero + " salva! O cartãozinho " +
      "dela está logo abaixo: toque em Editar para pôr os nomes " +
      "das ruas.";
    recSave(); render();
  };
  var mapaTotal = document.getElementById("rec-mapa-total");
  if (mapaTotal) mapaTotal.onclick = function () {
    recBaixarMapaTotal(recUi.territorio);
  };

  recPintaMapa(); recPintaThumbs(); recPintaEdicao();

  /* Toque no mapa completo: riscar, tocar cantos, mover. */
  var mapa = document.getElementById("rec-mapa");
  if (mapa) {
    var arrastandoPonto = -1, movendo = null, riscando = false;
    function pertoPonto(p) {
      var melhor = -1, dist = 0.045 / recUi.zoom;
      recUi.pontosNovos.forEach(function (item, i) {
        var d = Math.hypot(item[0] - p[0], (item[1] - p[1]) * 1.97);
        if (d < dist) { dist = d; melhor = i; }
      });
      return melhor;
    }
    function comecar(ev) {
      var p = recPosicaoMapa(mapa, ev);
      if (recUi.modo === "mover") {
        var bruto = recPosicaoCanvas(mapa, ev);
        movendo = { x: bruto[2], y: bruto[3],
          panX: recUi.panX, panY: recUi.panY,
          largura: mapa.getBoundingClientRect().width };
        return;
      }
      var pi = pertoPonto(p);
      if (pi >= 0 && (recUi.fechado || recUi.modo === "cantos")) {
        arrastandoPonto = pi; return;
      }
      if (recUi.modo === "cantos" && !recUi.fechado) {
        recUi.pontosNovos.push(p);
        recUi.curvas.push(recUi.curva);
        render(); return;
      }
      if (recUi.modo === "riscar" && !recUi.fechado) {
        riscando = true;
        recUi.tracoAtual = [p];
        recPintaMapa();
      }
    }
    function mover(ev) {
      if (movendo) {
        ev.preventDefault();
        var bruto = recPosicaoCanvas(mapa, ev);
        var escala = mapa.width / movendo.largura;
        recUi.panX = movendo.panX + (bruto[2] - movendo.x) * escala;
        recUi.panY = movendo.panY + (bruto[3] - movendo.y) * escala;
        recPintaMapa(); return;
      }
      if (arrastandoPonto >= 0) {
        ev.preventDefault();
        var p = recPosicaoMapa(mapa, ev);
        var antigo = recUi.pontosNovos[arrastandoPonto];
        recUi.pontosNovos[arrastandoPonto] = antigo[2] === 1
          ? [p[0], p[1], 1] : p;
        recPintaMapa(); return;
      }
      if (riscando) {
        ev.preventDefault();
        var ponto = recPosicaoMapa(mapa, ev);
        var ultimo = recUi.tracoAtual[recUi.tracoAtual.length - 1];
        if (!ultimo || recDistPx(ponto, ultimo) > 4) {
          recUi.tracoAtual.push(ponto);
          recPintaMapa();
        }
      }
    }
    function terminar() {
      if (movendo) { movendo = null; return; }
      if (arrastandoPonto >= 0) {
        arrastandoPonto = -1;
        if (recUi.fechado) recPintaMapa();
        return;
      }
      if (riscando) {
        riscando = false;
        var traco = recUi.tracoAtual || [];
        recUi.tracoAtual = null;
        if (traco.length >= 3) {
          var pontos = recEndireitarContorno(traco, recUi.naoFechar);
          if (recUi.curva)
            pontos = pontos.map(function (p) {
              return [p[0], p[1], 1];
            });
          recUi.pontosNovos = pontos;
          recUi.curvas = pontos.map(function (p) {
            return recEhCurva(p);
          });
          recUi.fechado = pontos.length >= 3;
        }
        render();
      }
    }
    mapa.addEventListener("mousedown", comecar);
    mapa.addEventListener("mousemove", mover);
    mapa.addEventListener("mouseup", terminar);
    mapa.addEventListener("touchstart", comecar, { passive: true });
    mapa.addEventListener("touchmove", mover, { passive: false });
    mapa.addEventListener("touchend", terminar);
  }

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
    document.querySelectorAll("[data-rec-qr]"), function (btn) {
      btn.onclick = function () {
        var q = recQuadra(btn.getAttribute("data-rec-qr"));
        if (q) recMostrarQr(q);
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-whatsapp]"), function (btn) {
      btn.onclick = function () {
        var q = recQuadra(btn.getAttribute("data-rec-whatsapp"));
        if (q) recMostrarEnvio(q, "whatsapp");
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-popup]"), function (btn) {
      btn.onclick = function () {
        var q = recQuadra(btn.getAttribute("data-rec-popup"));
        if (q) recMostrarEnvio(q, "popup");
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-ocultar]"), function (btn) {
      btn.onclick = function () {
        var id = btn.getAttribute("data-rec-ocultar");
        if (recUi.ocultas[id]) {
          /* Mostrar uma esconde as outras: só ela em evidência. */
          recUi.ocultas = {};
          recQuadrasDe(recUi.territorio).forEach(function (q) {
            if (q.id !== id) recUi.ocultas[q.id] = true;
          });
        } else recUi.ocultas[id] = true;
        render();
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
  var qEd = recUi.editando ? recQuadra(recUi.editando) : null;
  var editarCorte = document.getElementById("rec-editar-corte");
  if (editarCorte && qEd) editarCorte.onclick = function () {
    recUi.territorio = qEd.territorio;
    recUi.numeroNovo = qEd.numero;
    recUi.editando = null;
    recLimparRascunho();
    render(); window.scrollTo(0, 0);
  };
  var ed = document.getElementById("rec-edicao");
  if (ed && qEd) {
    var arrastando = null;
    function posicaoEd(ev) {
      var bruto = recPosicaoCanvas(ed, ev);
      return { fx: Math.min(1, Math.max(0, bruto[0])),
        fy: Math.min(1, Math.max(0, bruto[1])) };
    }
    function comecarEd(ev) {
      var p = posicaoEd(ev);
      if (recUi.borracha) {
        recUi.tracoBorracha = [p];
        recPintaEdicao(); return;
      }
      var pos = recPosicaoCartao(qEd);
      if (!pos) return;
      var melhorBalao = -1, distBalao = 0.09;
      (qEd.baloezinhos || []).forEach(function (b, i) {
        var c = b.fx != null ? { fx: b.fx, fy: b.fy }
          : pos.paraCartao(b.x, b.y);
        var d = Math.hypot(c.fx - p.fx, (c.fy - p.fy) * 1.78);
        if (d < distBalao) { distBalao = d; melhorBalao = i; }
      });
      if (melhorBalao >= 0) {
        recUi.balaoSel = melhorBalao;
        arrastando = { tipo: "balao", i: melhorBalao };
        recPintaEdicao(); return;
      }
      var melhorPonto = -1, distPonto = 0.045;
      qEd.pontos.forEach(function (ponto, i) {
        var c = pos.paraCartao(ponto[0], ponto[1]);
        var d = Math.hypot(c.fx - p.fx, (c.fy - p.fy) * 1.78);
        if (d < distPonto) { distPonto = d; melhorPonto = i; }
      });
      if (melhorPonto >= 0)
        arrastando = { tipo: "ponto", i: melhorPonto };
    }
    function moverEd(ev) {
      var p = posicaoEd(ev);
      if (recUi.borracha && recUi.tracoBorracha) {
        ev.preventDefault();
        recUi.tracoBorracha.push(p);
        recPintaEdicao(); return;
      }
      if (!arrastando) return;
      ev.preventDefault();
      var pos = recPosicaoCartao(qEd);
      if (!pos) return;
      if (arrastando.tipo === "ponto") {
        var mapaP = pos.paraMapa(p.fx, p.fy);
        var antigo = qEd.pontos[arrastando.i];
        qEd.pontos[arrastando.i] = antigo[2] === 1
          ? [mapaP.x, mapaP.y, 1] : [mapaP.x, mapaP.y];
      } else {
        var b = qEd.baloezinhos[arrastando.i];
        var mapaB = pos.paraMapa(p.fx, p.fy);
        b.fx = p.fx; b.fy = p.fy; b.x = mapaB.x; b.y = mapaB.y;
      }
      recPintaEdicao();
    }
    function terminarEd() {
      if (recUi.borracha && recUi.tracoBorracha) {
        qEd.borrachadas.push({ pontos: recUi.tracoBorracha,
          raio: recUi.tamanhoBorracha });
        qEd.borrachadas = qEd.borrachadas.slice(-80);
        recUi.tracoBorracha = null;
        recUi.notice = "Apaguei esse pedaço da ruazinha: a rua " +
          "termina aí, sem atravessar.";
        recSave(); render(); return;
      }
      if (arrastando) { arrastando = null; recSave(); }
    }
    ed.addEventListener("mousedown", comecarEd);
    ed.addEventListener("mousemove", moverEd);
    ed.addEventListener("mouseup", terminarEd);
    ed.addEventListener("touchstart", comecarEd, { passive: true });
    ed.addEventListener("touchmove", moverEd, { passive: false });
    ed.addEventListener("touchend", terminarEd);
  }
  function recMudarLargura(delta) {
    if (!qEd) return;
    var atual = qEd.larguraRua > 0
      ? qEd.larguraRua : recPadraoAtual().largura;
    qEd.larguraRua = Math.min(220, Math.max(40, atual + delta));
    recUi.notice = delta > 0
      ? "Ruazinha um pouquinho mais larga. Toque de novo se quiser mais."
      : "Ruazinha um pouquinho mais estreita. Toque de novo se quiser mais.";
    recSave(); render();
  }
  var ruaLarga = document.getElementById("rec-rua-larga");
  if (ruaLarga) ruaLarga.onclick = function () { recMudarLargura(8); };
  var ruaEstreita = document.getElementById("rec-rua-estreita");
  if (ruaEstreita) ruaEstreita.onclick = function () {
    recMudarLargura(-8);
  };
  var largura = document.getElementById("rec-largura");
  if (largura && qEd) {
    largura.oninput = function () {
      qEd.larguraRua = Number(largura.value);
      document.getElementById("rec-largura-val").textContent =
        largura.value;
      recPintaEdicao();
    };
    largura.onchange = function () { recSave(); };
  }
  var abertoBtn = document.getElementById("rec-aberto");
  if (abertoBtn && qEd) abertoBtn.onclick = function () {
    qEd.aberto = !qEd.aberto;
    recUi.notice = qEd.aberto
      ? "Sem fechar: a ruazinha fica só nos lados marcados, em " +
        "linha, sem voltar no ponto 1 e sem atravessar."
      : "Fechando os pontos: a ruazinha volta a fechar de volta " +
        "no ponto 1.";
    recSave(); render();
  };
  var borrachaBtn = document.getElementById("rec-borracha");
  if (borrachaBtn) borrachaBtn.onclick = function () {
    recUi.borracha = !recUi.borracha; render();
  };
  var borrachaMenor = document.getElementById("rec-borracha-menor");
  if (borrachaMenor) borrachaMenor.onclick = function () {
    recUi.tamanhoBorracha = Math.max(0.012,
      Math.round((recUi.tamanhoBorracha - 0.006) * 1000) / 1000);
    render();
  };
  var borrachaMaior = document.getElementById("rec-borracha-maior");
  if (borrachaMaior) borrachaMaior.onclick = function () {
    recUi.tamanhoBorracha = Math.min(0.045,
      Math.round((recUi.tamanhoBorracha + 0.006) * 1000) / 1000);
    render();
  };
  var desfazerBorracha = document.getElementById("rec-desfazer-borracha");
  if (desfazerBorracha && qEd) desfazerBorracha.onclick = function () {
    qEd.borrachadas = qEd.borrachadas.slice(0, -1);
    recUi.notice = "Desfiz a última passada da borrachinha: " +
      "aquele pedaço da rua voltou.";
    recSave(); render();
  };
  var limparBorracha = document.getElementById("rec-limpar-borracha");
  if (limparBorracha && qEd) limparBorracha.onclick = function () {
    qEd.borrachadas = [];
    recUi.notice = "Trouxe a ruazinha inteira de volta, sem " +
      "nenhum pedaço apagado.";
    recSave(); render();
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
        if (b) { b.texto = inp.value; recSave(); render(); }
      };
    });
  function recBalaoTam(i, fator) {
    var b = qEd.baloezinhos[i];
    if (!b) return;
    b.tamanho = Math.min(2, Math.max(0.2,
      Math.round((b.tamanho || 1) * fator * 100) / 100));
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
          b.tamanho = v / 100; recSave(); render();
        }
      };
    });
  function recBalaoGirar(i, delta) {
    var b = qEd.baloezinhos[i];
    if (!b) return;
    b.angulo = Math.max(-90, Math.min(90, (b.angulo || 0) + delta));
    recSave(); render();
  }
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-balao-girar-esq]"),
    function (btn) {
      btn.onclick = function () {
        recBalaoGirar(Number(
          btn.getAttribute("data-rec-balao-girar-esq")), -5);
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-rec-balao-girar-dir]"),
    function (btn) {
      btn.onclick = function () {
        recBalaoGirar(Number(
          btn.getAttribute("data-rec-balao-girar-dir")), 5);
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
    var pos = recPosicaoCartao(qEd);
    var centro = pos ? pos.paraMapa(0.31, 0.5) : { x: 0.5, y: 0.5 };
    qEd.baloezinhos.push({
      texto: nome, x: centro.x, y: centro.y,
      fx: 0.31, fy: 0.5, angulo: 0
    });
    recUi.balaoSel = qEd.baloezinhos.length - 1;
    recSave(); render();
  };
  var guardar = document.getElementById("rec-edicao-salvar");
  if (guardar && qEd) guardar.onclick = function () {
    qEd.baloezinhos = (qEd.baloezinhos || []).filter(function (b) {
      return b.texto.trim();
    });
    recSave();
    recUi.notice = "Cartãozinho da quadra " + qEd.numero +
      " salvo do seu jeito! Pode voltar ou continuar ajeitando.";
    render();
  };
  var enviar = document.getElementById("rec-edicao-enviar");
  if (enviar && qEd) enviar.onclick = function () { recEnviar(qEd); };
}
