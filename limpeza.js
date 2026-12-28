/* ===== Limpeza (arquivo próprio) =====
   Aba separada em arquivo próprio em 28/12/2026, melhoria nº 9
   (um código para cada aba, passo a passo), a pedido de Camargo,
   sem mudar a tela, os textos, as permissões nem os dados.

   Este arquivo guarda a escala de limpeza por grupo de campo:
   um grupo por semana no rodízio dos 5, quinta-feira e domingo,
   assembleia e congresso sem limpeza sem o grupo perder a vez,
   folha em caixinhas e PDF de dois meses. Troca manual continua
   em data.cleaningOverrides, na mesma tabela de sempre,
   salvando pelo saveData() do núcleo. As datas de assembleia e
   congresso vêm do Calendário (calendario.js).

   O que continua compartilhado no index.html (núcleo): login e
   permissões, data e saveData(), ui.clean, esc(), $(),
   canEdit(), render() e as ajudinhas de PDF. Este arquivo só é
   chamado depois que o núcleo carregou; nada aqui roda sozinho
   ao abrir a página. */

/* ----- Limpeza -----
   Desenho de Camargo (26/12/2026): limpeza por grupo de campo, um
   grupo por semana, rodízio entre os 5 grupos. O grupo da semana
   limpa duas vezes, depois da reunião do meio de semana
   (quinta-feira em 2027) e depois da do fim de semana (domingo).
   Semana de assembleia ou congresso não tem
   limpeza e o grupo da vez não perde a vez: passa para a semana
   seguinte e a sequência continua, ligado no Calendário de
   Eventos Especiais. A Celebração não entra na regra da
   Limpeza (Camargo, 26/12/2026): na semana dela a limpeza é
   normal, quinta-feira e domingo, só com as datas, sem aviso
   de Celebração nem de sem reunião do meio de semana — essa
   regra é só da Designação Mecânica. Troca manual de grupo
   fica guardada em
   data.cleaningOverrides, dentro do mesmo dados, e o botão
   Voltar ao rodízio desfaz a troca daquela semana. A folha do mês
   segue o modelo da foto de Camargo (CONGREGAÇÃO JARDIM AMÉRICA -
   ESCALA LIMPEZA CONGREGACIONAL, caixinhas em duas colunas com
   título só Semana 1, Semana 2... sem datas (os dias da
   limpeza já vão embaixo, quinta e domingo) e o GRUPO bem
   grande, rodapé do Salão do Reino), no formato arredondado da
   Designação Mecânica.
   Correção de Camargo (26/12/2026): a escala da nossa
   congregação vale em todos os meses, janeiro Grupo 2 na semana
   de 4 a 10/01/2027, depois 3, 4, 5, rodízio contínuo dos 5
   grupos o ano inteiro. A escala entre congregações entra só
   como informação adicional quando é a Jardim América: limpeza
   semanal em fevereiro, junho e outubro de 2027, com aviso em
   vermelho no quadrinho e a frase "O superintendente do grupo
   avisará a data.", e limpeza trimestral de abril a junho
   de 2027, com aviso no início do mês só com a frase "Limpeza
   trimestral — Jardim América neste trimestre", sem data e sem
   aguardando ninguém (o dia quem decide é o irmão Adriano).
   Nenhum mês fica sem grupo e nome de
   outra congregação não aparece. Folha e mensagem de WhatsApp
   acompanham os avisos. Na tela, na folha e no PDF, semana de
   assembleia ou congresso mostra só o nome certo e a data em
   vermelho — "Assembleia de circuito" ou "Congresso
   regional", com a data do evento — sem "sem limpeza nesta
   semana" nem texto explicativo (Camargo, 26/12/2026). A tela continua mês a
   mês; botões manuais visualizam e baixam a folha de dois
   meses juntos, no par do mês escolhido (janeiro e fevereiro,
   março e abril e assim por diante), numa página A4 só. */
var CLEAN_WEEKLY_OURS_2027 = {
  "2027-02": true, "2027-06": true, "2027-10": true
};
var CLEAN_QUARTERLY_OURS_2027 = {
  "2027-04": true, "2027-05": true, "2027-06": true
};
var CLEAN_WEEKLY_DATE_NOTE =
  "O superintendente do grupo avisará a data.";
function cleanWeeklyNote(monthKey) {
  return CLEAN_WEEKLY_OURS_2027[monthKey]
    ? "Limpeza semanal — Jardim América"
    : null;
}
function cleanQuarterlyNote(monthKey) {
  return CLEAN_QUARTERLY_OURS_2027[monthKey]
    ? "Limpeza trimestral — Jardim América neste trimestre"
    : null;
}
var CLEAN_SUPERINTENDENTS = {
  1: "Guerino Bastelli",
  2: "Rogério Balista",
  3: "Adriano Carbinatto",
  4: "Marcel Silvério",
  5: "Laércio Paulino"
};
function cleanDateOf(key) { return new Date(key + "T00:00:00"); }
function cleanKeyOf(date) {
  return date.getFullYear() + "-" +
    ("0" + (date.getMonth() + 1)).slice(-2) + "-" +
    ("0" + date.getDate()).slice(-2);
}
function cleanAddDays(key, days) {
  var d = cleanDateOf(key);
  d.setDate(d.getDate() + days);
  return cleanKeyOf(d);
}
function cleanFmt(key, withYear) {
  var bits = String(key).split("-");
  return bits[2] + "/" + bits[1] + (withYear ? "/" + bits[0] : "");
}
function cleanGroupLabel(group) {
  return "GRUPO " + ("0" + group).slice(-2);
}
/* Todas as semanas de 2027, segunda a domingo, com o grupo do
   rodízio. O mês da semana é o da segunda-feira, mesmo critério
   das outras abas. Assembleia/congresso não consome o grupo. */
function cleaningEntries() {
  ensureDataShape(data);
  var events = allSpecialEvents();
  var overrides = data ? data.cleaningOverrides : {};
  var entries = [];
  /* Janeiro de 2027 começa no Grupo 2, na semana de 4 a
     10/01/2027; depois 3, 4, 5, 1, 2... o ano inteiro. */
  var nextGroup = 2;
  for (var monday = "2027-01-04"; monday <= "2027-12-27";
       monday = cleanAddDays(monday, 7)) {
    var event = specialEventForWeek(events, monday);
    var wholeWeek = !!(event &&
      event.mechanicalScope === "semana-toda");
    var monthKey = monthKeyOfWeek(monday);
    var weeklyNote = cleanWeeklyNote(monthKey);
    var autoGroup = nextGroup;
    var group = wholeWeek ? null : autoGroup;
    if (!wholeWeek) nextGroup = nextGroup % 5 + 1;
    var manual = false;
    if (group !== null && overrides[monday] >= 1 &&
        overrides[monday] <= 5) {
      group = overrides[monday];
      manual = group !== autoGroup;
    }
    entries.push({
      weekKey: monday,
      sundayKey: cleanAddDays(monday, 6),
      thursdayKey: cleanAddDays(monday, 3),
      monthKey: monthKey,
      weeklyNote: weeklyNote,
      quarterlyNote: cleanQuarterlyNote(monthKey),
      event: event,
      wholeWeek: wholeWeek,
      autoGroup: autoGroup,
      group: group,
      manual: manual,
      superintendent: group ? CLEAN_SUPERINTENDENTS[group] : null
    });
  }
  return entries;
}
function cleaningMonthEntries(monthKey) {
  return cleaningEntries().filter(function (e) {
    return e.monthKey === monthKey;
  });
}
function cleanLongDate(key) {
  var bits = String(key).split("-");
  return Number(bits[2]) + " de " +
    MONTH_NAMES[Number(bits[1]) - 1].toLowerCase();
}
function cleanEventName(entry) {
  return entry.event.mechanicalLabel === "Congresso"
    ? "Congresso regional" : "Assembleia de circuito";
}
function cleaningDaysText(entry) {
  if (entry.wholeWeek)
    return cleanEventName(entry) + ", " + entry.event.dateLabel;
  return "Quinta-feira, " + cleanLongDate(entry.thursdayKey) +
    ", e domingo, " + cleanLongDate(entry.sundayKey);
}
function cleaningMessage(entry) {
  var when = "na quinta-feira, " +
    cleanFmt(entry.thursdayKey, true) +
    ", e no domingo, " + cleanFmt(entry.sundayKey, true) +
    ", depois das reuniões";
  return "Olá, irmão " + entry.superintendent + ". Na semana de " +
    cleanFmt(entry.weekKey) + " a " + cleanFmt(entry.sundayKey, true) +
    ", o " + cleanGroupLabel(entry.group).toLowerCase() +
    " está responsável pela limpeza do Salão do Reino, " +
    when + "." +
    (entry.weeklyNote
      ? " Neste mês também é a limpeza semanal da " +
        "Congregação Jardim América."
      : "") +
    (entry.quarterlyNote
      ? " Lembrando: " + entry.quarterlyNote.toLowerCase() + "."
      : "") +
    " Obrigado!";
}
function renderCleaningRules() {
  if (!ui.clean.showRules) return "";
  return '<div class="rules"><h2>Regras da Limpeza</h2><ul>' +
    "<li><strong>Um grupo por semana:</strong> a limpeza é por " +
    "grupo de campo, rodízio entre os 5 grupos. O grupo da semana " +
    "limpa duas vezes: depois da reunião do meio de semana " +
    "(quinta-feira) e depois da reunião do fim de semana " +
    "(domingo).</li>" +
    "<li><strong>Rodízio o ano inteiro:</strong> janeiro de " +
    "2027 começa com o <strong>Grupo 2</strong> na semana de 4 " +
    "a 10 de janeiro, depois Grupo 3, Grupo 4, Grupo 5, " +
    "Grupo 1, Grupo 2 e assim por diante, em todos os meses. " +
    "Nenhum mês fica sem grupo.</li>" +
    "<li><strong>Informação adicional:</strong> em " +
    "<strong>fevereiro, junho e outubro de 2027</strong>, o " +
    'quadrinho também avisa <strong class="event-red">Limpeza ' +
    "semanal — Jardim América</strong>, em vermelho, com a " +
    "frase <strong>O superintendente do grupo avisará a " +
    "data.</strong> De " +
    "<strong>abril a junho de 2027</strong>, " +
    "o início do mês avisa a <strong>limpeza trimestral</strong> " +
    "da Jardim América. Esses avisos não mudam o grupo da " +
    "semana.</li>" +
    "<li><strong>Mês da semana:</strong> a semana conta como do " +
    "mês em que ela começa, na segunda-feira, mesmo terminando " +
    "no mês seguinte. A tela é mês a mês; a folha de dois " +
    "meses junta o par numa página só.</li>" +
    '<li><strong>Semana de <span class="event-red">assembleia' +
    '</span> ou de <span class="event-red">congresso</span>:' +
    "</strong> como não tem reunião, não tem limpeza — e o grupo " +
    "da vez não perde a vez: ele passa para a semana seguinte e " +
    "a sequência continua normal. Isso é lido do Calendário de " +
    "Eventos Especiais.</li>" +
    "<li><strong>Trocar o grupo:</strong> toque na caixinha da " +
    "semana e escolha outro grupo; a troca fica guardada. O " +
    "botão <strong>Voltar ao rodízio</strong> desfaz a troca " +
    "daquela semana. As outras semanas não mudam.</li>" +
    "<li><strong>Superintendentes:</strong> Grupo 1, Guerino " +
    "Bastelli; Grupo 2, Rogério Balista; Grupo 3, Adriano " +
    "Carbinatto; Grupo 4, Marcel Silvério; Grupo 5, Laércio " +
    "Paulino.</li>" +
    "<li><strong>Folha e mensagem:</strong> <strong>Visualizar " +
    "folha do mês</strong> mostra a folha na tela e " +
    "<strong>Baixar folha do mês</strong> baixa o PDF A4 para " +
    "imprimir. Os botões manuais <strong>Visualizar folha de " +
    "dois meses</strong> e <strong>Baixar folha de dois " +
    "meses</strong> juntam o mês escolhido com o outro mês do " +
    "par (janeiro e fevereiro, março e abril e assim por " +
    "diante) numa folha A4 só. A mensagem de WhatsApp para o " +
    "superintendente do " +
    "grupo já vem escrita e pode ser editada antes de enviar " +
    "ou copiar.</li>" +
    "</ul></div>";
}
function cleanPairMonths(monthKey) {
  var bits = String(monthKey || "2027-01").split("-");
  var year = Number(bits[0]) || 2027;
  var month = Number(bits[1]) || 1;
  var first = month % 2 === 1 ? month : month - 1;
  return [first, first + 1].map(function (m) {
    return meetingMonth(year + "-" + ("0" + m).slice(-2));
  });
}
function cleanMonthName(month) {
  var m = Number(String(month.key).split("-")[1]) || 1;
  return MONTH_NAMES[m - 1] || "";
}
function cleanPairLabel(pair) {
  var year = String(pair[0].key).split("-")[0];
  return cleanMonthName(pair[0]) + " e " +
    cleanMonthName(pair[1]).toLowerCase() + " de " + year;
}
function renderCleaningBox(entry, index, forPrint) {
  var heading = "Semana " + (index + 1);
  var days;
  if (entry.wholeWeek)
    days = '<div class="clean-days"><div class="event-red">' +
      esc(cleanEventName(entry)) +
      '</div><div class="event-red">' +
      esc(entry.event.dateLabel) + "</div></div>";
  else
    days = '<div class="clean-days"><div>Quinta-feira, ' +
      esc(cleanLongDate(entry.thursdayKey)) +
      "</div><div>Domingo, " +
      esc(cleanLongDate(entry.sundayKey)) + "</div></div>";
  var inner = "<h2>" + esc(heading) + "</h2>" + days +
    (entry.weeklyNote && !entry.wholeWeek
      ? '<div class="clean-cong">' + esc(entry.weeklyNote) +
        "<br>" + esc(CLEAN_WEEKLY_DATE_NOTE) + "</div>"
      : "") +
    (entry.wholeWeek
      ? ""
      : '<div class="clean-group">Grupo ' + entry.group +
          " · " + esc(entry.superintendent) +
          "<small>Superintendente do grupo</small></div>") +
    (entry.manual && !forPrint
      ? '<span class="clean-manual">trocado à mão</span>' : "");
  if (canEdit() && !entry.wholeWeek && !forPrint)
    return '<button type="button" class="clean-box" ' +
      'data-clean-week="' + esc(entry.weekKey) +
      '" aria-pressed="' + (ui.clean.weekKey === entry.weekKey) +
      '" aria-label="' + esc(heading + ", Grupo " + entry.group +
        ". Toque para trocar o grupo ou preparar a mensagem.") +
      '">' + inner + "</button>";
  return '<div class="clean-box">' + inner + "</div>";
}
function renderCleaningSheet(month, entries, forPrint) {
  /* Folha do mês no mesmo modelo do visual (Camargo,
     26/12/2026): caixinhas em duas colunas, sem tabela, sem
     botão de WhatsApp e sem o texto "limpeza depois da
     reunião" — só quinta-feira e domingo com as datas. */
  var html = '<article class="mechsheet" aria-label="Escala de ' +
    "limpeza congregacional de " + esc(month.label) + '">' +
    '<div class="mech-title">Congregação Jardim América - ' +
    "Escala Limpeza Congregacional</div>" +
    '<div class="mech-month">Mês: ' + esc(month.label) + "</div>" +
    (cleanQuarterlyNote(month.key)
      ? '<p class="clean-note">' +
        esc(cleanQuarterlyNote(month.key)) + "</p>" : "") +
    '<div class="clean-grid">';
  entries.forEach(function (entry, index) {
    html += renderCleaningBox(entry, index, forPrint);
  });
  html += "</div>" +
    '<p style="text-align:center;color:#666;margin:1.1rem 0 0">' +
    "Congregação Jardim América - Salão do Reino das " +
    "Testemunhas de Jeová</p></article>";
  return html;
}
function renderCleaningPairSheet(pair) {
  /* Folha de dois meses juntos (Camargo, 26/12/2026), por botão
     manual: meses lado a lado, quadrinhos do mesmo tamanho
     alinhados linha a linha (Semana 1 com Semana 1, e assim por
     diante), mesmo sem informação de um lado; aviso vermelho
     abaixo dos dias, sem deixar o quadrinho mais alto. Sem
     botão de WhatsApp dentro da folha. */
  var lists = pair.map(function (month) {
    return cleaningMonthEntries(month.key);
  });
  var rows = Math.max(lists[0].length, lists[1].length, 1);
  var hasQuarterly = pair.some(function (month) {
    return !!cleanQuarterlyNote(month.key);
  });
  var html = '<article class="mechsheet clean-sheet-pair" ' +
    'aria-label="Escala de limpeza congregacional de ' +
    esc(cleanPairLabel(pair)) + '">' +
    '<div class="mech-title">Congregação Jardim América - ' +
    "Escala Limpeza Congregacional</div>" +
    '<div class="mech-month">Meses: ' +
    esc(cleanPairLabel(pair)) + "</div>" +
    '<div class="clean-pair-grid">';
  pair.forEach(function (month) {
    html += '<div class="clean-pair-month">' + esc(month.label) +
      "</div>";
  });
  if (hasQuarterly) {
    pair.forEach(function (month) {
      var note = cleanQuarterlyNote(month.key);
      html += note
        ? '<p class="clean-note">' + esc(note) + "</p>"
        : '<p class="clean-note" aria-hidden="true"></p>';
    });
  }
  for (var i = 0; i < rows; i++) {
    lists.forEach(function (entries) {
      html += entries[i]
        ? renderCleaningBox(entries[i], i, true)
        : '<div class="clean-pair-empty" aria-hidden="true"></div>';
    });
  }
  html += "</div>" +
    '<p style="text-align:center;color:#666;margin:1.1rem 0 0">' +
    "Congregação Jardim América - Salão do Reino das " +
    "Testemunhas de Jeová</p></article>";
  return html;
}
function renderLimpeza() {
  var clean = ui.clean;
  var months = [];
  for (var i = 1; i <= 12; i++)
    months.push(meetingMonth("2027-" + ("0" + i).slice(-2)));
  var selectedMonth = null;
  months.forEach(function (m) {
    if (m.key === clean.monthKey) selectedMonth = m;
  });
  if (!selectedMonth) {
    selectedMonth = months[0];
    clean.monthKey = selectedMonth.key;
  }
  var entries = cleaningMonthEntries(selectedMonth.key);
  var pair = cleanPairMonths(selectedMonth.key);
  var pairLabel = cleanPairLabel(pair);
  var selected = null;
  entries.forEach(function (e) {
    if (e.weekKey === clean.weekKey) selected = e;
  });
  if (!selected) {
    selected = entries.filter(function (e) {
      return !e.wholeWeek;
    })[0] || entries[0] || null;
    clean.weekKey = selected ? selected.weekKey : null;
  }
  var html = "<h1>Limpeza</h1>" +
    '<p class="dim">Um grupo de campo por semana, o ano ' +
    "inteiro, limpando depois das duas reuniões. Janeiro " +
    "começa com o Grupo 2. Em fevereiro, junho e outubro, o " +
    "quadrinho também avisa a limpeza semanal da Jardim " +
    "América. Toque num mês para ver a folha dele e na " +
    "caixinha da semana para trocar o grupo ou preparar a " +
    "mensagem do superintendente.</p>" +
    '<p class="no-print"><button type="button" class="btn small" ' +
    'id="clean-rules-btn" aria-expanded="' + clean.showRules + '">' +
    (clean.showRules ? "Ocultar as regras" : "Regras da Limpeza") +
    "</button></p>" + renderCleaningRules() +
    '<div class="monthgrid4" role="group" aria-label="Mês da ' +
    'escala de limpeza, de janeiro a dezembro de 2027">';
  months.forEach(function (m) {
    html += '<button type="button" class="mechbtn" style="' +
      monthStyle(m) + '" data-clean-month="' + esc(m.key) +
      '" aria-pressed="' + (m.key === selectedMonth.key) + '">' +
      esc(m.label) + "</button>";
  });
  html += "</div>" +
    '<div class="rowflex mt no-print">' +
    '<button type="button" class="btn" id="clean-preview-btn" ' +
    'aria-label="Visualizar folha de limpeza de ' +
    esc(selectedMonth.label) + ' na tela">Visualizar folha do ' +
    'mês</button>' +
    '<button type="button" class="btn primary" id="clean-pdf-btn" ' +
    'aria-label="Baixar folha de limpeza de ' +
    esc(selectedMonth.label) +
    ' em PDF A4, para imprimir">Baixar folha do mês</button>' +
    '<button type="button" class="btn" id="clean-preview-pair-btn" ' +
    'aria-label="Visualizar folha de limpeza de ' +
    esc(pairLabel) + ' na tela">Visualizar folha de dois ' +
    'meses</button>' +
    '<button type="button" class="btn primary" ' +
    'id="clean-pdf-pair-btn" aria-label="Baixar folha de ' +
    'limpeza de ' + esc(pairLabel) +
    ' em PDF A4, para imprimir">Baixar folha de dois ' +
    'meses</button></div>';
  if (clean.notice)
    html += '<p role="status" class="okbox mt">' +
      esc(clean.notice) + "</p>";
  html += renderCleaningSheet(selectedMonth, entries);
  if (selected) {
    html += '<section class="panel" aria-label="Semana escolhida ' +
      'da limpeza"><h2 style="margin-top:0">Semana de ' +
      esc(cleanFmt(selected.weekKey)) + " a " +
      esc(cleanFmt(selected.sundayKey, true)) + "</h2>";
    if (selected.wholeWeek) {
      html += '<p><span class="event-red">' +
        esc(cleanEventName(selected)) + "</span><br>" +
        '<span class="event-red">' +
        esc(selected.event.dateLabel) + "</span></p>";
    } else {
      html += "<p><strong>" +
        esc(cleanGroupLabel(selected.group)) +
        "</strong> · Superintendente: " +
        esc(selected.superintendent) + "<br>" +
        esc(cleaningDaysText(selected)) + ".</p>" +
        (selected.weeklyNote
          ? '<p class="clean-note clean-note-weekly" ' +
            'style="text-align:left">' +
            esc(selected.weeklyNote) + "<br>" +
            esc(CLEAN_WEEKLY_DATE_NOTE) + "</p>" : "") +
        (selected.quarterlyNote
          ? '<p class="clean-note" style="text-align:left">' +
            esc(selected.quarterlyNote) + "</p>" : "");
      if (canEdit()) {
        html += "<p><strong>Trocar o grupo desta semana</strong>" +
          (selected.manual
            ? " (hoje trocado à mão; pelo rodízio seria o " +
              esc(cleanGroupLabel(selected.autoGroup)
                .toLowerCase()) + ")"
            : "") + ':</p><div class="clean-groupbtns" ' +
          'role="group" aria-label="Escolher o grupo desta ' +
          'semana">';
        for (var g = 1; g <= 5; g++)
          html += '<button type="button" class="btn small" ' +
            'data-clean-group="' + g + '" aria-pressed="' +
            (selected.group === g) + '">' +
            esc(cleanGroupLabel(g)) + "</button>";
        html += "</div>";
        if (selected.manual)
          html += '<p><button type="button" class="btn small" ' +
            'id="clean-back-rotation">Voltar ao rodízio (' +
            esc(cleanGroupLabel(selected.autoGroup)) +
            ")</button></p>";
      }
      var messageKey = selected.weekKey + "|" + selected.group;
      if (clean.messageKey !== messageKey) {
        clean.messageKey = messageKey;
        clean.messageDraft = cleaningMessage(selected);
      }
      html += '<label class="field"><span>Mensagem de ' +
        "WhatsApp para o superintendente</span>" +
        '<textarea class="textinput" id="clean-message" ' +
        'aria-label="Mensagem de WhatsApp para o ' +
        'superintendente do grupo, editável">' +
        esc(clean.messageDraft) + "</textarea></label>" +
        '<div class="rowflex">' +
        '<a class="btn primary" id="clean-whatsapp" ' +
        'href="https://wa.me/?text=' +
        encodeURIComponent(clean.messageDraft) +
        '" target="_blank" rel="noreferrer">Enviar pelo ' +
        'WhatsApp</a>' +
        '<button type="button" class="btn" id="clean-copy">' +
        "Copiar mensagem</button></div>" +
        '<p class="dim" id="clean-copy-status" role="status">' +
        "</p>";
    }
    html += "</section>";
  }
  if (clean.showPreview) {
    var previewPair = !!clean.previewPair;
    var previewLabel = previewPair ? pairLabel : selectedMonth.label;
    html += '<div class="overlay" role="dialog" aria-modal="true" ' +
      'aria-label="Visualização da folha de limpeza de ' +
      esc(previewLabel) + '">' +
      '<div class="overlay-bar">' +
      '<button type="button" class="btn primary" ' +
      'id="clean-preview-download">' +
      (previewPair ? "Baixar folha de dois meses"
        : "Baixar folha do mês") + "</button>" +
      '<button type="button" class="btn" id="clean-preview-close">' +
      "Fechar</button>" +
      "<p>Folha de limpeza de " + esc(previewLabel) +
      ", uma página A4, igual ao PDF. Confira na tela e, se " +
      "estiver tudo certo, baixe.</p></div>" +
      '<div class="printwrap clean-preview' +
      (previewPair ? " clean-preview-pair" : "") + '">' +
      (previewPair ? renderCleaningPairSheet(pair)
        : renderCleaningSheet(selectedMonth, entries, true)) +
      "</div></div>";
  }
  return html;
}
function wireLimpeza() {
  var clean = ui.clean;
  var rulesBtn = $("#clean-rules-btn");
  if (rulesBtn) rulesBtn.onclick = function () {
    clean.showRules = !clean.showRules; render();
  };
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-clean-month]"),
    function (btn) {
      btn.onclick = function () {
        clean.monthKey = btn.getAttribute("data-clean-month");
        clean.weekKey = null; clean.showPreview = false;
        clean.previewPair = false;
        clean.notice = "";
        render();
      };
    });
  function download() {
    var month = meetingMonth(clean.monthKey);
    downloadCleaningPdf(month, cleaningMonthEntries(month.key));
  }
  function downloadPair() {
    downloadCleaningPairPdf(cleanPairMonths(clean.monthKey));
  }
  var pdfBtn = $("#clean-pdf-btn");
  if (pdfBtn) pdfBtn.onclick = download;
  var pdfPairBtn = $("#clean-pdf-pair-btn");
  if (pdfPairBtn) pdfPairBtn.onclick = downloadPair;
  var previewBtn = $("#clean-preview-btn");
  if (previewBtn) previewBtn.onclick = function () {
    clean.previewPair = false; clean.showPreview = true; render();
  };
  var previewPairBtn = $("#clean-preview-pair-btn");
  if (previewPairBtn) previewPairBtn.onclick = function () {
    clean.previewPair = true; clean.showPreview = true; render();
  };
  var previewClose = $("#clean-preview-close");
  if (previewClose) previewClose.onclick = function () {
    clean.showPreview = false; clean.previewPair = false; render();
  };
  var previewDownload = $("#clean-preview-download");
  if (previewDownload) previewDownload.onclick = function () {
    if (clean.previewPair) downloadPair(); else download();
  };
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-clean-week]"),
    function (btn) {
      btn.onclick = function () {
        clean.weekKey = btn.getAttribute("data-clean-week");
        clean.notice = "";
        render();
      };
    });
  if (!canEdit()) return;
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-clean-group]"),
    function (btn) {
      btn.onclick = function () {
        if (!data || !clean.weekKey) return;
        var group = Number(btn.getAttribute("data-clean-group"));
        var entry = null;
        cleaningEntries().forEach(function (e) {
          if (e.weekKey === clean.weekKey) entry = e;
        });
        if (!entry || entry.wholeWeek) return;
        ensureDataShape(data);
        if (group === entry.autoGroup)
          delete data.cleaningOverrides[clean.weekKey];
        else
          data.cleaningOverrides[clean.weekKey] = group;
        clean.notice = "Semana de " + cleanFmt(entry.weekKey) +
          " a " + cleanFmt(entry.sundayKey, true) + ": " +
          cleanGroupLabel(group) +
          (group === entry.autoGroup
            ? ", pelo rodízio." : ", trocado à mão e guardado.");
        mutateAndSave();
      };
    });
  var backBtn = $("#clean-back-rotation");
  if (backBtn) backBtn.onclick = function () {
    if (!data || !clean.weekKey) return;
    ensureDataShape(data);
    delete data.cleaningOverrides[clean.weekKey];
    clean.notice = "Semana de volta ao rodízio automático.";
    mutateAndSave();
  };
  var message = $("#clean-message");
  var whatsapp = $("#clean-whatsapp");
  if (message) message.addEventListener("input", function () {
    clean.messageDraft = message.value;
    if (whatsapp)
      whatsapp.href = "https://wa.me/?text=" +
        encodeURIComponent(message.value);
  });
  var copyBtn = $("#clean-copy");
  if (copyBtn) copyBtn.onclick = function () {
    var status = $("#clean-copy-status");
    function done(ok) {
      if (status) status.textContent = ok
        ? "Mensagem copiada ✓"
        : "Não consegui copiar agora. Selecione o texto e copie " +
          "à mão.";
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(
        message ? message.value : clean.messageDraft)
        .then(function () { done(true); },
          function () { done(false); });
    } else if (message) {
      message.select();
      try { done(document.execCommand("copy")); }
      catch (e) { done(false); }
    } else done(false);
  };
}
/* PDF da folha de limpeza (Camargo, 26/12/2026): uma página
   A4, modelo da foto dele no formato arredondado da Designação
   Mecânica. Assembleia e congresso em vermelho; a Celebração
   não entra na Limpeza, a semana dela sai normal, só com as
   datas de quinta-feira e domingo.
   Botões manuais baixam a folha de um mês ou a de dois meses
   juntos, no par do mês escolhido. */
function downloadCleaningPdf(month, entries) {
  downloadCleaningPdfMonths([{ month: month, entries: entries }]);
}
function downloadCleaningPairPdf(pair) {
  downloadCleaningPdfMonths(pair.map(function (month) {
    return { month: month,
      entries: cleaningMonthEntries(month.key) };
  }));
}
function downloadCleaningPdfMonths(sections) {
  var pairMode = sections.length > 1;
  var ops = [];
  var margin = 34;
  var contentWidth = A4_WIDTH - margin * 2;
  var columnGap = 12;
  var columnWidth = (contentWidth - columnGap) / 2;
  function text(value, x, top, size, bold, color, align) {
    ops.push({ kind: "text", text: value, x: x,
      baseline: top + size * 0.85, size: size, bold: bold,
      color: color, align: align || "left", letterSpacing: 0 });
  }
  function fittedSize(value, size, bold, maxWidth) {
    var width = textWidth(value, size, bold) * 1.08;
    return width <= maxWidth ? size
      : Math.max(7.2, size * maxWidth / width);
  }
  ops.push({ kind: "rounded-rect", x: margin, y: 30,
    width: contentWidth, height: 38, radius: 13,
    color: "#2f2f2f" });
  var title = "CONGREGAÇÃO JARDIM AMÉRICA - ESCALA LIMPEZA " +
    "CONGREGACIONAL";
  text(title, A4_WIDTH / 2, 30 + (38 - 11.6) / 2,
    fittedSize(title, 11.6, true, contentWidth - 36), true,
    "#ffffff", "center");
  ops.push({ kind: "rounded-rect", x: margin, y: 76,
    width: contentWidth, height: 32, radius: 12,
    color: "#d9d9d9" });
  var subtitle = pairMode
    ? "MESES: " + cleanPairLabel(sections.map(function (sec) {
        return sec.month;
      })).toUpperCase()
    : "MÊS: " + sections[0].month.label.toUpperCase();
  text(subtitle, A4_WIDTH / 2, 76 + (32 - 13.5) / 2,
    fittedSize(subtitle, 13.5, true, contentWidth - 36), true,
    "#1f1f1f", "center");
  var footerTop = 808, rowGap = pairMode ? 10 : 14;
  var top = 116;
  /* Folha de dois meses (Camargo, 26/12/2026): meses lado a
     lado, quadrinhos do mesmo tamanho alinhados linha a linha,
     mesmo sem informação de um lado; o aviso vermelho vai
     abaixo dos dias, na mesma direção da quinta-feira do mês
     vizinho, sem deixar o quadrinho mais alto. */
  var pairRows = pairMode
    ? Math.max(sections[0].entries.length,
        sections[1].entries.length, 1)
    : 0;
  var pairQuarterly = pairMode && sections.some(function (sec) {
    return !!cleanQuarterlyNote(sec.month.key);
  });
  var pairHeading = pairMode ? 30 + (pairQuarterly ? 20 : 0) : 0;
  var singleRows = pairMode ? 0
    : Math.max(Math.ceil(sections[0].entries.length / 2), 1);
  var singleHeading = (!pairMode &&
    cleanQuarterlyNote(sections[0].month.key)) ? 20 : 0;
  var rowsTotal = pairMode ? pairRows : singleRows;
  var boxHeight = (footerTop - 16 - top -
    (pairMode ? pairHeading : singleHeading) -
    rowGap * Math.max(rowsTotal - 1, 0)) / Math.max(rowsTotal, 1);
  function drawBox(entry, index, boxX, boxY) {
    var headerHeight = pairMode ? 22 : 30;
    ops.push({ kind: "rounded-rect", x: boxX, y: boxY,
      width: columnWidth, height: boxHeight, radius: 11,
      color: "#ffffff" });
    ops.push({ kind: "clip-rounded", x: boxX, y: boxY,
      width: columnWidth, height: boxHeight, radius: 11 });
    ops.push({ kind: "rect", x: boxX, y: boxY,
      width: columnWidth, height: headerHeight,
      color: "#555555" });
    ops.push({ kind: "restore-clip" });
    ops.push({ kind: "box", x: boxX, y: boxY,
      width: columnWidth, height: boxHeight, color: "#777777",
      lineWidth: 0.9, radius: 11 });
    var heading = "Semana " + (index + 1);
    var headingSize = pairMode ? 10.5 : 11.5;
    text(heading, boxX + columnWidth / 2,
      boxY + (headerHeight - headingSize) / 2,
      fittedSize(heading, headingSize, true, columnWidth - 18),
      true, "#ffffff", "center");
    var lineY = boxY + headerHeight + (pairMode ? 8 : 16);
    function boxLine(value, size, bold, color) {
      text(value, boxX + 16, lineY,
        fittedSize(value, size, bold, columnWidth - 32), bold,
        color, "left");
      lineY += size + (pairMode ? 4 : 9);
    }
    if (entry.wholeWeek) {
      boxLine(cleanEventName(entry), pairMode ? 13 : 15,
        true, SPECIAL_EVENT_RED);
      boxLine(entry.event.dateLabel, pairMode ? 11 : 12.5,
        true, SPECIAL_EVENT_RED);
      return;
    }
    var dateSize = pairMode ? 11 : 12.5;
    boxLine("Quinta-feira, " +
      cleanLongDate(entry.thursdayKey), dateSize, true,
      "#1f1f1f");
    boxLine("Domingo, " + cleanLongDate(entry.sundayKey),
      dateSize, true, "#1f1f1f");
    if (entry.weeklyNote) {
      boxLine(entry.weeklyNote, pairMode ? 10 : 11.5, true,
        SPECIAL_EVENT_RED);
      boxLine(CLEAN_WEEKLY_DATE_NOTE, pairMode ? 9.5 : 10.5,
        true, SPECIAL_EVENT_RED);
    }
    var pillHeight = pairMode ? 38 : 50;
    var pillY = boxHeight - pillHeight - (pairMode ? 8 : 12);
    ops.push({ kind: "rounded-rect", x: boxX + 12,
      y: boxY + pillY, width: columnWidth - 24,
      height: pillHeight, radius: 10, color: "#eeeeee" });
    ops.push({ kind: "box", x: boxX + 12, y: boxY + pillY,
      width: columnWidth - 24, height: pillHeight,
      color: "#d4d4d4", lineWidth: 0.8, radius: 10 });
    var groupLine = "Grupo " + entry.group + " · " +
      entry.superintendent;
    text(groupLine, boxX + 24,
      boxY + pillY + (pairMode ? 6 : 9),
      fittedSize(groupLine, pairMode ? 11.5 : 13, true,
        columnWidth - 48), true, "#1f1f1f", "left");
    text("Superintendente do grupo", boxX + 24,
      boxY + pillY + (pairMode ? 21 : 29),
      pairMode ? 9 : 10.5, false, "#555555", "left");
  }
  if (pairMode) {
    sections.forEach(function (sec, sectionIndex) {
      var colX = margin +
        sectionIndex * (columnWidth + columnGap);
      ops.push({ kind: "rounded-rect", x: colX, y: top,
        width: columnWidth, height: 24, radius: 9,
        color: "#d9d9d9" });
      var monthTitle = sec.month.label.toUpperCase();
      text(monthTitle, colX + columnWidth / 2,
        top + (24 - 12) / 2,
        fittedSize(monthTitle, 12, true, columnWidth - 24),
        true, "#1f1f1f", "center");
      var quarterlyNote = cleanQuarterlyNote(sec.month.key);
      if (quarterlyNote)
        text(quarterlyNote, colX + columnWidth / 2, top + 28,
          fittedSize(quarterlyNote, 10.5, true,
            columnWidth - 12),
          true, "#1d4ed8", "center");
      sec.entries.forEach(function (entry, index) {
        drawBox(entry, index, colX,
          top + pairHeading + index * (boxHeight + rowGap));
      });
    });
  } else {
    var sec = sections[0];
    var cursorY = top;
    var note = cleanQuarterlyNote(sec.month.key);
    if (note) {
      text(note, A4_WIDTH / 2, cursorY - 2,
        fittedSize(note, 12, true, contentWidth - 36),
        true, "#1d4ed8", "center");
      cursorY += 20;
    }
    sec.entries.forEach(function (entry, index) {
      drawBox(entry, index,
        margin + (index % 2) * (columnWidth + columnGap),
        cursorY + Math.floor(index / 2) * (boxHeight + rowGap));
    });
  }
  text("Congregação Jardim América - Salão do Reino das " +
    "Testemunhas de Jeová", A4_WIDTH / 2, footerTop,
    fittedSize("Congregação Jardim América - Salão do Reino das " +
      "Testemunhas de Jeová", 10.5, false, contentWidth), false,
    "#555555", "center");
  var fileMonths = sections.map(function (sec) {
    return monthNameLower(sec.month.key);
  }).join("-e-");
  downloadPdfBytes(pdfBytesFromPages([ops]),
    "escala-limpeza-congregacional-" + fileMonths + ".pdf");
}
