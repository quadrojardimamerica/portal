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
  /* Endereço/telefone conhecidos completam o que está em branco,
     igual ao espaço, sem apagar correção feita à mão. */
  if (window.CONGREGACOES_REGIAO && data.discursos.congregacoes) {
    var completou = false;
    CONGREGACOES_REGIAO.forEach(function (item) {
      if (!item.endereco && !item.telefone && !item.horario && !item.gps) return;
      data.discursos.congregacoes.forEach(function (c) {
        if (c.nome === item.nome && c.cidade === item.cidade) {
          if (item.endereco && (!c.endereco ||
              c.endereco.indexOf("R. 8, 29, Jardim Village") === 0 ||
              c.endereco.indexOf("Av. Seis A, 690") === 0 ||
              c.endereco.indexOf("R. Nove, 511") === 0 ||
              c.endereco.indexOf("R. Treze, 1714") === 0)) {
            /* Rua 8 JV (Jardim Village), não Rua 8 JA (Jardim
               América): correção de Camargo em 28/12/2026. */
            if (c.endereco !== item.endereco) {
              c.endereco = item.endereco; completou = true;
            }
          }
          if (item.telefone && !c.telefone) {
            c.telefone = item.telefone; completou = true;
          }
          if (item.horario && !c.horario) {
            c.horario = item.horario; completou = true;
          }
          if (item.gps && c.gps !== item.gps) {
            c.gps = item.gps; completou = true;
          }
        }
      });
    });
    if (completou) saveData();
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
function discSemAcento(s) {
  return String(s || "").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
/* Cor de referência de cada cidade (Camargo, 28/12/2026):
   Rio Claro azul, Araras verde, e assim por diante; as
   congregações da cidade ficam na mesma cor dela. */
var DISC_CORES_CIDADE = [
  { fundo: "#dbeafe", borda: "#2563eb", texto: "#1e3a8a" },
  { fundo: "#dcfce7", borda: "#16a34a", texto: "#14532d" },
  { fundo: "#fef9c3", borda: "#ca8a04", texto: "#713f12" },
  { fundo: "#ffe4e6", borda: "#e11d48", texto: "#881337" },
  { fundo: "#ede9fe", borda: "#7c3aed", texto: "#4c1d95" },
  { fundo: "#ffedd5", borda: "#ea580c", texto: "#7c2d12" },
  { fundo: "#cffafe", borda: "#0891b2", texto: "#164e63" },
  { fundo: "#fae8ff", borda: "#c026d3", texto: "#701a75" },
  { fundo: "#ecfccb", borda: "#65a30d", texto: "#365314" },
  { fundo: "#e0e7ff", borda: "#4f46e5", texto: "#312e81" },
  { fundo: "#fee2e2", borda: "#dc2626", texto: "#7f1d1d" },
  { fundo: "#ccfbf1", borda: "#0d9488", texto: "#134e4a" }
];
function discCorCidade(cidade, nomesCidades) {
  if (cidade === "Rio Claro") return DISC_CORES_CIDADE[0];
  if (cidade === "Araras") return DISC_CORES_CIDADE[1];
  var i = nomesCidades.indexOf(cidade);
  return DISC_CORES_CIDADE[(i + 2) % DISC_CORES_CIDADE.length];
}
function discEstiloCor(cor) {
  return ' style="background:' + cor.fundo + ";border:2px solid " +
    cor.borda + ";color:" + cor.texto + '"';
}
function discOrdenaNome(a, b) {
  return String(a.nome).localeCompare(String(b.nome), "pt-BR");
}
function renderDiscursos() {
  var d = ui.disc;
  var dados = discursosData();
  var html = "<h1>Discursos</h1>";
  if (d.notice)
    html += '<p class="notice" role="status">' + esc(d.notice) + "</p>";
  if (d.error)
    html += '<p class="errorbox" role="alert">' + esc(d.error) + "</p>";

  /* Nível 1: congregações por cidade, igualzinho ao espaço
     (Camargo, 28/12/2026): busca por nome ou cidade sem acento,
     cidades em ordem alfabética atrás de botões, uma aberta por
     vez, congregações em ordem alfabética dentro da cidade. */
  if (!d.congId) {
    var vista = d.vista === "presidentes" ? "presidentes" :
      d.vista === "agenda" ? "agenda" : "congregacoes";
    html += '<p class="dim">Congregações com quem trocamos oradores. ' +
      "Toque numa cidade para ver as congregações dela, ou busque " +
      "pelo nome.</p>";
    html += '<p class="rowflex">' +
      '<button type="button" class="btn' +
      (vista === "congregacoes" ? " primary" : "") +
      '" id="disc-vista-cong">Congregações</button>' +
      '<button type="button" class="btn' +
      (vista === "presidentes" ? " primary" : "") +
      '" id="disc-vista-pres">Presidentes</button>' +
      '<button type="button" class="btn' +
      (vista === "agenda" ? " primary" : "") +
      '" id="disc-vista-agenda">Agenda</button></p>';
    if (vista === "agenda") return html + renderAgendaDiscursos(d, dados);
    if (vista === "presidentes") {
      html += '<p class="dim">Presidentes internos, do Cadastro de ' +
        "Privilégios: anciãos e servos ministeriais da nossa " +
        "congregação.</p>";
      presidentesInternos().forEach(function (b) {
        var priv = (b.privileges || []).indexOf("anciao") >= 0
          ? "Ancião" : "Servo ministerial";
        html += '<div class="card"><strong>' + esc(b.name) +
          '</strong> <span class="dim">' + priv + "</span></div>";
      });
      return html;
    }
    var cidades = {};
    dados.congregacoes.forEach(function (c) {
      var cidade = c.cidade || "Sem cidade";
      if (!cidades[cidade]) cidades[cidade] = [];
      cidades[cidade].push(c);
    });
    var nomesCidades = Object.keys(cidades).sort(function (a, b) {
      if (a === "Sem cidade") return 1;
      if (b === "Sem cidade") return -1;
      return a.localeCompare(b, "pt-BR");
    });
    html += '<p class="dim">' + dados.congregacoes.length +
      " congregação(ões) em " + nomesCidades.length +
      " cidade(s).</p>";
    html += '<label>Buscar congregação' +
      '<input id="disc-busca" type="search" autocomplete="off" ' +
      'placeholder="Nome da congregação ou da cidade" value="' +
      esc(d.busca || "") + '"></label>';
    function linhaCong(c, mostrarCidade, cor) {
      var qtd = (c.oradores || []).length;
      var discursos = 0;
      (c.oradores || []).forEach(function (o) {
        discursos += (o.discursos || []).length;
      });
      return '<p><button type="button" class="btn block disc-cong" ' +
        (cor ? discEstiloCor(cor) : "") +
        ' data-id="' + esc(c.id) + '">' + esc(c.nome) +
        (mostrarCidade && c.cidade
          ? ' <span class="dim">— ' + esc(c.cidade) + "</span>" : "") +
        ' <span class="dim">(' + qtd +
        (qtd === 1 ? " orador" : " oradores") + " · " + discursos +
        (discursos === 1 ? " discurso" : " discursos") +
        ")</span></button></p>";
    }
    var busca = discSemAcento(d.busca || "").trim();
    if (busca) {
      var achadas = dados.congregacoes.filter(function (c) {
        return discSemAcento(c.nome + " " + (c.cidade || ""))
          .indexOf(busca) >= 0;
      }).sort(function (a, b) {
        var porCidade = String(a.cidade || "")
          .localeCompare(String(b.cidade || ""), "pt-BR");
        return porCidade || discOrdenaNome(a, b);
      });
      html += '<p class="dim">' + achadas.length +
        " congregação(ões) achada(s). " +
        '<button type="button" class="btn small" id="disc-busca-limpar">' +
        "Limpar busca</button></p>";
      if (!achadas.length)
        html += '<p class="notice">Nenhuma congregação achada para “' +
          esc(d.busca) + "”.</p>";
      achadas.forEach(function (c) { html += linhaCong(c, true); });
    } else if (d.cidadeAberta && cidades[d.cidadeAberta]) {
      /* Cidade aberta: as outras somem, fica só ela e as
         congregações dela, tudo na cor da cidade (Camargo,
         28/12/2026). Voltar mostra todas de novo. */
      var cidadeAberta = d.cidadeAberta;
      var corAberta = discCorCidade(cidadeAberta, nomesCidades);
      var listaAberta = cidades[cidadeAberta].slice().sort(discOrdenaNome);
      html += '<p><button type="button" class="btn" ' +
        'id="disc-voltar-cidades">← Todas as cidades</button></p>';
      html += '<p><button type="button" class="btn block disc-cidade" ' +
        discEstiloCor(corAberta) + ' data-cidade="' +
        esc(cidadeAberta) + '"><strong>' + esc(cidadeAberta) +
        "</strong> (" + listaAberta.length +
        (listaAberta.length === 1 ? " congregação" : " congregações") +
        ") ▾</button></p>";
      listaAberta.forEach(function (c) {
        html += linhaCong(c, false, corAberta);
      });
    } else {
      nomesCidades.forEach(function (cidade) {
        var lista = cidades[cidade].slice().sort(discOrdenaNome);
        var cor = discCorCidade(cidade, nomesCidades);
        html += '<p><button type="button" class="btn block disc-cidade" ' +
          discEstiloCor(cor) + ' data-cidade="' +
          esc(cidade) + '"><strong>' + esc(cidade) + "</strong> (" +
          lista.length +
          (lista.length === 1 ? " congregação" : " congregações") +
          ") ▸</button></p>";
      });
    }
    if (canEdit()) {
      if (d.addCong) {
        html += '<div class="card"><label>Nome da congregação' +
          '<input id="disc-cong-nome" type="text" autocomplete="off" ' +
          'placeholder="Nome da congregação"></label>' +
          '<label>Cidade (se quiser)' +
          '<input id="disc-cong-cidade" type="text" autocomplete="off" ' +
          'placeholder="Cidade"></label>' +
          '<label>Endereço do Salão do Reino (se tiver)' +
          '<input id="disc-cong-endereco" type="text" autocomplete="off" ' +
          'placeholder="Rua, número, bairro e CEP"></label>' +
          '<label>Telefone de contato (se tiver)' +
          '<input id="disc-cong-telefone" type="tel" autocomplete="off" ' +
          'placeholder="(19) 90000-0000"></label>' +
          '<label>Horário das reuniões (se tiver)' +
          '<input id="disc-cong-horario" type="text" autocomplete="off" ' +
          'placeholder="Ex.: quinta 19h30 e domingo 9h30"></label>' +
          '<p><button type="button" class="btn primary" id="disc-cong-salvar">' +
          "Salvar congregação</button> " +
          '<button type="button" class="btn" id="disc-cong-cancelar">' +
          "Cancelar</button></p></div>";
      } else {
        html += '<p><button type="button" class="btn primary" ' +
          'id="disc-cong-add">+ Adicionar congregação</button></p>';
      }
    }
    return html;
  }

  var cong = congById(d.congId);
  if (!cong) { d.congId = null; return renderDiscursos(); }
  var tituloCong = cong.cidade && cong.cidade !== cong.nome
    ? cong.nome + " — " + cong.cidade : cong.nome;
  html += '<p><button type="button" class="btn" id="disc-voltar-cong">' +
    "← Congregações</button></p><h2>" + esc(tituloCong) + "</h2>";
  if (!d.oradorId) {
    if (cong.endereco || cong.telefone || cong.horario) {
      html += '<div class="card">';
      if (cong.endereco) {
        /* GPS pelo ponto exato quando conhecido; senão pelo
           endereço completo, sem repetir a cidade (Camargo,
           28/12/2026: Jardim América fica no Jardim Village). */
        var gps = "https://www.google.com/maps/search/?api=1&query=" +
          encodeURIComponent(cong.gps || cong.endereco);
        html += "<p><strong>Endereço:</strong> " + esc(cong.endereco) +
          (cong.cidade ? ", " + esc(cong.cidade) : "") +
          ' <a href="' + gps + '" target="_blank" rel="noreferrer">' +
          "Abrir no GPS</a></p>";
      }
      if (cong.telefone)
        html += "<p><strong>Telefone:</strong> " +
          '<a href="tel:' + esc(String(cong.telefone).replace(/[^0-9+]/g, "")) +
          '">' + esc(cong.telefone) + "</a></p>";
      if (cong.horario)
        html += "<p><strong>Horário das reuniões:</strong> " +
          esc(cong.horario) + "</p>";
      html += "</div>";
    } else {
      html += '<p class="notice">Endereço, telefone e horário das ' +
        "reuniões ainda não colocados.</p>";
    }
    if (canEdit()) {
      if (d.editCong) {
        html += '<div class="card"><label>Nome da congregação' +
          '<input id="disc-edit-nome" type="text" autocomplete="off" value="' +
          esc(cong.nome) + '"></label>' +
          '<label>Cidade (se quiser)' +
          '<input id="disc-edit-cidade" type="text" autocomplete="off" value="' +
          esc(cong.cidade || "") + '"></label>' +
          '<label>Endereço do Salão do Reino (se tiver)' +
          '<input id="disc-edit-endereco" type="text" autocomplete="off" value="' +
          esc(cong.endereco || "") + '"></label>' +
          '<label>Telefone de contato (se tiver)' +
          '<input id="disc-edit-telefone" type="tel" autocomplete="off" value="' +
          esc(cong.telefone || "") + '"></label>' +
          '<label>Horário das reuniões (se tiver)' +
          '<input id="disc-edit-horario" type="text" autocomplete="off" value="' +
          esc(cong.horario || "") + '"></label>' +
          '<p><button type="button" class="btn primary" id="disc-edit-salvar">' +
          "Salvar correção</button> " +
          '<button type="button" class="btn" id="disc-edit-cancelar">' +
          "Cancelar</button></p></div>";
      } else {
        html += '<p><button type="button" class="btn" id="disc-edit-cong">' +
          "Corrigir congregação</button></p>";
      }
    }
  }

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

/* ----- Agenda de discursos (desenho aprovado para ver, 28/12/2026)
   Meses do ano, datas de domingo, quem vem, presidente, quem sai,
   e a folha do mês no modelo da foto de Camargo. */
var DISC_MESES = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho",
  "Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
function discDomingos(ano, mes) {
  var datas = [], dia = new Date(ano, mes, 1);
  while (dia.getMonth() === mes) {
    if (dia.getDay() === 0)
      datas.push(ano + "-" + String(mes + 1).padStart(2, "0") + "-" +
        String(dia.getDate()).padStart(2, "0"));
    dia.setDate(dia.getDate() + 1);
  }
  return datas;
}
function discDataBonita(iso) {
  var p = iso.split("-");
  return p[2] + "/" + p[1] + "/" + p[0];
}
function discAgendaEntrada(dados, dataIso) {
  var achada = null;
  (dados.agenda || []).forEach(function (e) {
    if (e.data === dataIso) achada = e;
  });
  return achada;
}
function discNomeCong(id) {
  var c = congById(id);
  return c ? c.nome + (c.cidade ? " — " + c.cidade : "") : "";
}
function renderAgendaDiscursos(d, dados) {
  var ano = d.agendaAno || 2027;
  var mes = d.agendaMes == null ? 0 : d.agendaMes;
  var html = '<p class="dim">Reunião de fim de semana em ' + ano +
    ": domingo às 16:30 (rodízio anual; perto do fim do ano " +
    "Camargo confirma o horário do ano seguinte). Agenda das " +
    "trocas de oradores. Escolha " +
    "o mês, toque numa data e lance quem vem, o presidente e quem " +
    "sai. A folha do mês sai pronta embaixo.</p>";
  html += '<p class="rowflex"><button type="button" class="btn" ' +
    'id="disc-agenda-ano-ant">← ' + (ano - 1) + "</button>" +
    "<strong>" + ano + "</strong>" +
    '<button type="button" class="btn" id="disc-agenda-ano-prox">' +
    (ano + 1) + " →</button></p>";
  html += '<p class="rowflex">';
  DISC_MESES.forEach(function (nome, i) {
    html += '<button type="button" class="btn disc-agenda-mes' +
      (i === mes ? " primary" : "") + '" data-mes="' + i + '">' +
      nome + "</button>";
  });
  html += "</p>";
  var datas = discDomingos(ano, mes);
  datas.forEach(function (dataIso) {
    var e = discAgendaEntrada(dados, dataIso);
    html += '<div class="card"><strong>Domingo ' +
      discDataBonita(dataIso) + " · 16:30</strong>";
    if (e && (e.vemOrador || e.saiOrador)) {
      if (e.vemOrador)
        html += "<p>Vem: <strong>" + esc(e.vemOrador) + "</strong> (" +
          esc(discNomeCong(e.vemCongId)) + ") · Discurso nº " +
          esc(e.vemNumero || "") + " — " + esc(e.vemTema || "") +
          "<br>Presidente: " + esc(e.presidente || "") + "</p>";
      if (e.saiOrador)
        html += "<p>Sai: <strong>" + esc(e.saiOrador) +
          "</strong> para " + esc(discNomeCong(e.saiCongId)) +
          " · Discurso nº " + esc(e.saiNumero || "") + "</p>";
    } else html += '<p class="dim">Nada combinado ainda.</p>';
    if (canEdit())
      html += '<p><button type="button" class="btn disc-agenda-data" ' +
        'data-data="' + dataIso + '">' +
        (e ? "Corrigir combinação" : "Combinar esta data") +
        "</button></p>";
    if (d.agendaData === dataIso && canEdit())
      html += formularioAgenda(d, dados, dataIso, e || {});
    html += "</div>";
  });
  /* Folha idêntica ao modelo da foto de Camargo (28/12/2026):
     Discursos Públicos, blocos Dia/Tema/Orador/Congregação/
     Presidente, Saída de Oradores e rodapé da congregação. */
  html += '<div class="card"><h2 style="text-align:center">' +
    "Discursos Públicos</h2>";
  datas.forEach(function (dataIso) {
    var e = discAgendaEntrada(dados, dataIso);
    var p = dataIso.split("-");
    var diaExtenso = Number(p[2]) + " de " +
      DISC_MESES[Number(p[1]) - 1].toLowerCase() + " de " + p[0];
    html += "<p>Dia: " + diaExtenso +
      (e && e.vemTema ? " &nbsp; Tema: “" + esc(e.vemTema) + "”" : "") +
      "<br>Orador: " + esc(e && e.vemOrador ? e.vemOrador : "") +
      (e && e.vemCongId ? " &nbsp; Congregação: " +
        esc(discNomeCong(e.vemCongId)) : "") +
      "<br>Presidente: " + esc(e && e.presidente ? e.presidente : "") +
      "</p>";
  });
  html += '<h2 style="text-align:center">Saída de Oradores</h2>';
  var saiu = false;
  datas.forEach(function (dataIso) {
    var e = discAgendaEntrada(dados, dataIso);
    if (e && e.saiOrador) {
      saiu = true;
      var p = dataIso.split("-");
      html += "<p>Dia: " + Number(p[2]) + " de " +
        DISC_MESES[Number(p[1]) - 1].toLowerCase() + " de " + p[0] +
        (e.saiCongId ? " &nbsp; Congregação: " +
          esc(discNomeCong(e.saiCongId)) : "") +
        "<br>Orador: " + esc(e.saiOrador) + "</p>";
    }
  });
  if (!saiu) html += '<p class="dim">Nenhuma saída combinada neste mês.</p>';
  html += '<p style="text-align:center">Congregação Jardim América - ' +
    "Salão do Reino das Testemunhas de Jeová</p>";
  html += '<p><button type="button" class="btn" ' +
    'id="disc-agenda-imprimir">Imprimir folha do mês</button></p></div>';
  return html;
}
function opcoesCongregacoes(selecionada) {
  var html = '<option value="">Escolha a congregação</option>';
  discursosData().congregacoes.slice().sort(function (a, b) {
    return String(a.cidade || "").localeCompare(String(b.cidade || ""), "pt-BR") ||
      discOrdenaNome(a, b);
  }).forEach(function (c) {
    html += '<option value="' + esc(c.id) + '"' +
      (c.id === selecionada ? " selected" : "") + ">" +
      esc(c.nome + (c.cidade ? " — " + c.cidade : "")) + "</option>";
  });
  return html;
}
function formularioAgenda(d, dados, dataIso, e) {
  var html = '<div class="card"><h3>Combinar domingo ' +
    discDataBonita(dataIso) + "</h3>";
  html += "<p><strong>Quem vem</strong></p>";
  html += '<label>Congregação de onde vem<select id="disc-ag-vem-cong">' +
    opcoesCongregacoes(d.agendaVemCong || e.vemCongId) + "</select></label>";
  var cong = congById(d.agendaVemCong || e.vemCongId);
  html += '<label>Orador que vem<select id="disc-ag-vem-orador">' +
    '<option value="">Escolha o orador</option>';
  if (cong) (cong.oradores || []).forEach(function (o) {
    html += '<option value="' + esc(o.nome) + '"' +
      (o.nome === e.vemOrador ? " selected" : "") + ">" +
      esc(o.nome) + "</option>";
  });
  html += "</select></label>";
  html += '<label>Discurso dele<select id="disc-ag-vem-discurso">' +
    '<option value="">Escolha o discurso</option>';
  if (cong) (cong.oradores || []).forEach(function (o) {
    (o.discursos || []).forEach(function (dis) {
      var valor = dis.numero + "|" + dis.tema;
      html += '<option value="' + esc(valor) + '"' +
        (String(dis.numero) === String(e.vemNumero || "") ? " selected" : "") +
        ">Nº " + esc(dis.numero) + " — " + esc(dis.tema) +
        " (" + esc(o.nome) + ")</option>";
    });
  });
  html += "</select></label>";
  html += '<label>Presidente<select id="disc-ag-presidente">' +
    '<option value="">Escolha o presidente</option>';
  presidentesInternos().forEach(function (b) {
    html += '<option value="' + esc(b.name) + '"' +
      (b.name === e.presidente ? " selected" : "") + ">" +
      esc(b.name) + "</option>";
  });
  html += "</select></label>";
  html += "<p><strong>Quem sai</strong></p>";
  html += '<label>Orador nosso<select id="disc-ag-sai-orador">' +
    '<option value="">Escolha o orador</option>';
  presidentesInternos().forEach(function (b) {
    html += '<option value="' + esc(b.name) + '"' +
      (b.name === e.saiOrador ? " selected" : "") + ">" +
      esc(b.name) + "</option>";
  });
  html += "</select></label>";
  html += '<label>Para qual congregação<select id="disc-ag-sai-cong">' +
    opcoesCongregacoes(e.saiCongId) + "</select></label>";
  html += '<label>Número do discurso dele<input id="disc-ag-sai-numero" ' +
    'type="number" inputmode="numeric" value="' +
    esc(e.saiNumero || "") + '"></label>';
  html += '<p><button type="button" class="btn primary" ' +
    'id="disc-ag-salvar">Salvar combinação</button> ' +
    '<button type="button" class="btn" id="disc-ag-cancelar">' +
    "Cancelar</button></p></div>";
  return html;
}
function wireDiscursos() {
  var d = ui.disc;
  function rerender() { render(); }
  var campoBusca = $("#disc-busca");
  if (campoBusca) campoBusca.oninput = function () {
    d.busca = campoBusca.value;
    var pos = campoBusca.selectionStart;
    rerender();
    var novo = $("#disc-busca");
    if (novo) { novo.focus(); try { novo.setSelectionRange(pos, pos); } catch (e) {} }
  };
  var limparBusca = $("#disc-busca-limpar");
  if (limparBusca) limparBusca.onclick = function () {
    d.busca = ""; rerender();
  };
  var voltarCidades = $("#disc-voltar-cidades");
  if (voltarCidades) voltarCidades.onclick = function () {
    d.cidadeAberta = null; rerender();
  };
  document.querySelectorAll(".disc-cidade").forEach(function (btn) {
    btn.onclick = function () {
      var cidade = btn.getAttribute("data-cidade");
      d.cidadeAberta = d.cidadeAberta === cidade ? null : cidade;
      rerender();
    };
  });
  var vistaCong = $("#disc-vista-cong");
  if (vistaCong) vistaCong.onclick = function () {
    d.vista = "congregacoes"; rerender();
  };
  var vistaPres = $("#disc-vista-pres");
  if (vistaPres) vistaPres.onclick = function () {
    d.vista = "presidentes"; rerender();
  };

  var vistaAgenda = $("#disc-vista-agenda");
  if (vistaAgenda) vistaAgenda.onclick = function () {
    d.vista = "agenda"; rerender();
  };
  var anoAnt = $("#disc-agenda-ano-ant");
  if (anoAnt) anoAnt.onclick = function () {
    d.agendaAno = (d.agendaAno || 2027) - 1; d.agendaData = null; rerender();
  };
  var anoProx = $("#disc-agenda-ano-prox");
  if (anoProx) anoProx.onclick = function () {
    d.agendaAno = (d.agendaAno || 2027) + 1; d.agendaData = null; rerender();
  };
  document.querySelectorAll(".disc-agenda-mes").forEach(function (btn) {
    btn.onclick = function () {
      d.agendaMes = Number(btn.getAttribute("data-mes"));
      d.agendaData = null; rerender();
    };
  });
  document.querySelectorAll(".disc-agenda-data").forEach(function (btn) {
    btn.onclick = function () {
      d.agendaData = btn.getAttribute("data-data");
      d.agendaVemCong = null; rerender();
    };
  });
  var vemCong = $("#disc-ag-vem-cong");
  if (vemCong) vemCong.onchange = function () {
    d.agendaVemCong = vemCong.value; rerender();
  };
  var agCancelar = $("#disc-ag-cancelar");
  if (agCancelar) agCancelar.onclick = function () {
    d.agendaData = null; rerender();
  };
  var agImprimir = $("#disc-agenda-imprimir");
  if (agImprimir) agImprimir.onclick = function () { window.print(); };
  var agSalvar = $("#disc-ag-salvar");
  if (agSalvar) agSalvar.onclick = function () {
    var dados = discursosData();
    if (!dados.agenda) dados.agenda = [];
    var discurso = ($("#disc-ag-vem-discurso").value || "").split("|");
    var entrada = {
      data: d.agendaData,
      vemCongId: $("#disc-ag-vem-cong").value,
      vemOrador: $("#disc-ag-vem-orador").value,
      vemNumero: discurso[0] || "", vemTema: discurso[1] || "",
      presidente: $("#disc-ag-presidente").value,
      saiOrador: $("#disc-ag-sai-orador").value,
      saiCongId: $("#disc-ag-sai-cong").value,
      saiNumero: ($("#disc-ag-sai-numero").value || "").trim()
    };
    if (entrada.vemOrador && entrada.saiOrador &&
        entrada.vemOrador === entrada.saiOrador) {
      d.error = "O mesmo irmão não pode vir e sair no mesmo dia.";
      rerender(); return;
    }
    var repetido = dados.agenda.some(function (e) {
      return e.data !== entrada.data && entrada.vemNumero &&
        String(e.vemNumero) === String(entrada.vemNumero);
    });
    dados.agenda = dados.agenda.filter(function (e) {
      return e.data !== entrada.data;
    });
    dados.agenda.push(entrada);
    d.agendaData = null; d.error = "";
    d.notice = "Combinação de " + discDataBonita(entrada.data) +
      " salva." + (repetido
        ? " Atenção: esse discurso já foi combinado em outra data."
        : "");
    saveData(); rerender();
  };
  var editCong = $("#disc-edit-cong");
  if (editCong) editCong.onclick = function () {
    d.editCong = true; rerender();
  };
  var editCancelar = $("#disc-edit-cancelar");
  if (editCancelar) editCancelar.onclick = function () {
    d.editCong = false; rerender();
  };
  var editSalvar = $("#disc-edit-salvar");
  if (editSalvar) editSalvar.onclick = function () {
    var cong = congById(d.congId);
    var nome = ($("#disc-edit-nome").value || "").trim();
    if (!nome) { d.error = "Escreva o nome da congregação."; rerender(); return; }
    cong.nome = nome;
    cong.cidade = ($("#disc-edit-cidade").value || "").trim();
    cong.endereco = ($("#disc-edit-endereco").value || "").trim();
    cong.telefone = ($("#disc-edit-telefone").value || "").trim();
    cong.horario = ($("#disc-edit-horario").value || "").trim();
    d.editCong = false; d.error = "";
    d.notice = "Congregação corrigida.";
    saveData(); rerender();
  };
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
      id: novoIdDisc("cong"), nome: nome,
      cidade: ($("#disc-cong-cidade").value || "").trim(),
      endereco: ($("#disc-cong-endereco").value || "").trim(),
      telefone: ($("#disc-cong-telefone").value || "").trim(),
      horario: ($("#disc-cong-horario").value || "").trim(),
      oradores: []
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
  if (campoNumero) campoNumero.oninput = campoNumero.onchange = function () {
    var achado = null;
    LISTA_DISCURSOS.forEach(function (item) {
      if (item.numero === parseInt(campoNumero.value, 10)) achado = item;
    });
    if (achado) $("#disc-tema").value = achado.tema;
  };
  var salvarDiscurso = $("#disc-salvar");
  if (salvarDiscurso) salvarDiscurso.onclick = function () {
    var cong = congById(d.congId);
    var orador = oradorById(cong, d.oradorId);
    var numero = String(parseInt($("#disc-numero").value, 10) || "");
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
