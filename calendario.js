/* ===== Calendário de Eventos Especiais (arquivo próprio) =====
   Aba separada em arquivo próprio em 28/12/2026, melhoria nº 9
   (um código para cada aba, passo a passo), a pedido de Camargo,
   sem mudar a tela, os textos, as permissões nem os dados.

   Este arquivo guarda a tela do Calendário e as datas dos
   eventos especiais que as outras abas consultam: assembleia e
   congresso tiram as reuniões da semana, a Celebração só tira a
   reunião de meio de semana, e a visita do superintendente fica
   só no calendário. Evento colocado à mão continua em
   data.events, na mesma tabela de sempre, salvando pelo
   saveData() do núcleo.

   O que continua compartilhado no index.html (núcleo): login e
   permissões, data e saveData(), ui.cal, esc(), $(), canEdit()
   e render(). Este arquivo só é chamado depois que o núcleo
   carregou; nada aqui roda sozinho ao abrir a página. */

/* ----- Calendário de Eventos Especiais -----
   As datas do calendário especial do JW Hub (Camargo, 24/12/2026),
   mês por mês. Na semana de assembleia ou congresso não há reunião:
   na Designação Mecânica, todos os lugares daquela semana saem
   preenchidos com Assembleia ou Congresso, na tela e no PDF, sem
   apagar nomes já escolhidos. A Celebração só tira a reunião do meio
   de semana daquela semana, mantendo a outra reunião normal. A
   visita do superintendente fica só no calendário. Visita do membro
   de Betel (fim de semana, de sexta a domingo), reunião anual e a
   segunda visita do superintendente ficam em "Ainda sem data" até a
   data sair e o evento ser colocado pelo botão Colocar evento
   manual. Evento colocado à mão fica guardado em data.events, dentro
   do mesmo dados da tabela; se o campo ainda não existir nos dados
   gravados, nasce vazio. */
var SPECIAL_EVENTS = [
  { start: "2027-02-16", end: "2027-02-21",
    dateLabel: "16 a 21 de fevereiro de 2027",
    shortLabel: "16–21 · Visita do superintendente",
    title: "Visita do superintendente de circuito",
    detail: "Terça-feira a domingo.",
    mechanicalLabel: null, mechanicalScope: null, manualId: null,
    eventType: "visita", location: null },
  { start: "2027-03-22", end: "2027-03-22",
    dateLabel: "22 de março de 2027", shortLabel: "22 · Celebração",
    title: "Celebração",
    detail: "Segunda-feira. A Celebração só tira a reunião do meio " +
      "de semana daquela semana: na quinta-feira não tem reunião e " +
      "escreve Celebração nos lugares da quinta-feira na Designação " +
      "Mecânica, mantendo a reunião de domingo normal. Ela não " +
      "preenche a semana toda como assembleia e congresso.",
    mechanicalLabel: "Celebração", mechanicalScope: "meio-de-semana",
    manualId: null, eventType: "celebracao", location: null },
  { start: "2027-04-17", end: "2027-04-17",
    dateLabel: "17 de abril de 2027", shortLabel: "17 · Assembleia",
    title: "Assembleia com representante de Betel",
    detail: "Sábado, em Cosmópolis. Na semana de 12 a 18 de abril " +
      "não há reunião nem na quinta-feira nem no domingo: na " +
      "Designação Mecânica, todos os lugares da semana saem " +
      "preenchidos com Assembleia.",
    mechanicalLabel: "Assembleia", mechanicalScope: "semana-toda",
    manualId: null, eventType: "assembleia", location: "Cosmópolis" },
  { start: "2027-08-13", end: "2027-08-15",
    dateLabel: "13 a 15 de agosto de 2027",
    shortLabel: "13–15 · Congresso", title: "Congresso",
    detail: "Sexta-feira a domingo, em Cosmópolis. Naquela semana " +
      "não há reunião nem na primeira nem na segunda reunião da " +
      "semana: na Designação Mecânica, todos os lugares da semana " +
      "saem preenchidos com Congresso.",
    mechanicalLabel: "Congresso", mechanicalScope: "semana-toda",
    manualId: null, eventType: "congresso", location: "Cosmópolis" }
];
var SPECIAL_EVENT_TYPE_LABELS = {
  "assembleia": "Assembleia",
  "assembleia-betel": "Assembleia com representante de Betel",
  "assembleia-superintendente": "Assembleia com superintendente",
  "congresso": "Congresso",
  "celebracao": "Celebração",
  "visita": "Visita do superintendente",
  "visita-betel": "Visita do membro de Betel",
  "reuniao-anual": "Reunião anual",
  "outro": "Outro"
};
var SPECIAL_EVENT_FORM_TYPES = ["assembleia-betel",
  "assembleia-superintendente", "congresso", "celebracao", "visita",
  "visita-betel", "reuniao-anual"];
var SPECIAL_EVENT_LOCATIONS = ["Cosmópolis", "Congregação local"];
var SPECIAL_EVENT_RED = "#c00000";
function isRedSpecialEvent(event) {
  return ["assembleia", "assembleia-betel", "assembleia-superintendente",
    "congresso", "celebracao", "visita"].indexOf(event.eventType) >= 0;
}
function specialEventDateLabel(start, end) {
  function parse(v) {
    var b = String(v).split("-").map(Number);
    return { year: b[0] || 2027, month: b[1] || 1, day: b[2] || 1 };
  }
  var a = parse(start), b = parse(end);
  function monthName(m) {
    return (MONTH_NAMES[m - 1] || "").toLowerCase();
  }
  if (start === end)
    return a.day + " de " + monthName(a.month) + " de " + a.year;
  if (a.year === b.year && a.month === b.month)
    return a.day + " a " + b.day + " de " + monthName(a.month) +
      " de " + a.year;
  if (a.year === b.year)
    return a.day + " de " + monthName(a.month) + " a " + b.day +
      " de " + monthName(b.month) + " de " + a.year;
  return a.day + " de " + monthName(a.month) + " de " + a.year +
    " a " + b.day + " de " + monthName(b.month) + " de " + b.year;
}
function manualToSpecialEvent(row) {
  var mechanicalLabel =
    ["assembleia", "assembleia-betel", "assembleia-superintendente"]
      .indexOf(row.type) >= 0 ? "Assembleia"
    : row.type === "congresso" ? "Congresso"
    : row.type === "celebracao" ? "Celebração" : null;
  var startDay = Number(String(row.startDate).slice(8, 10));
  var endDay = Number(String(row.endDate).slice(8, 10));
  var rule = mechanicalLabel === "Assembleia" ||
      mechanicalLabel === "Congresso"
    ? "Naquela semana não há reunião nem na quinta-feira nem no " +
      "domingo: na Designação Mecânica, todos os lugares da semana " +
      "saem preenchidos com " + mechanicalLabel + "."
    : row.type === "celebracao"
      ? "A Celebração só tira a reunião do meio de semana daquela " +
        "semana: escreve Celebração nos lugares da quinta-feira na " +
        "Designação Mecânica, mantendo a reunião de domingo normal."
      : "";
  return {
    start: row.startDate, end: row.endDate,
    dateLabel: specialEventDateLabel(row.startDate, row.endDate),
    shortLabel: (row.startDate === row.endDate ? startDay
      : startDay + "–" + endDay) + " · " +
      (mechanicalLabel || row.name),
    title: row.name,
    detail: [row.location ? "Local: " + row.location + "." : "", rule]
      .filter(Boolean).join(" "),
    mechanicalLabel: mechanicalLabel,
    mechanicalScope: mechanicalLabel === "Assembleia" ||
        mechanicalLabel === "Congresso" ? "semana-toda"
      : row.type === "celebracao" ? "meio-de-semana" : null,
    manualId: row.id, eventType: row.type,
    location: row.location || null
  };
}
function allSpecialEvents() {
  ensureDataShape(data);
  return SPECIAL_EVENTS.concat(
    (data ? data.events : []).map(manualToSpecialEvent)
  ).sort(function (a, b) {
    return a.start < b.start ? -1 : a.start > b.start ? 1 : 0;
  });
}
function specialEventForWeek(events, weekKey) {
  var start = new Date(weekKey + "T00:00:00");
  var end = new Date(start); end.setDate(end.getDate() + 6);
  var weekEnd = end.getFullYear() + "-" +
    ("0" + (end.getMonth() + 1)).slice(-2) + "-" +
    ("0" + end.getDate()).slice(-2);
  var found = null;
  events.forEach(function (event) {
    if (!found && event.mechanicalLabel &&
        event.start <= weekEnd && event.end >= weekKey) found = event;
  });
  return found;
}
function mechanicalEventLabel(events, weekKey, day) {
  var event = specialEventForWeek(events, weekKey);
  if (!event || !event.mechanicalLabel) return null;
  if (event.mechanicalScope === "semana-toda")
    return event.mechanicalLabel;
  var midweekDay = weekKey <= "2026-12-28"
    ? "segunda-feira" : "quinta-feira";
  return day === midweekDay ? event.mechanicalLabel : null;
}
function renderCalendario() {
  var cal = ui.cal;
  var events = allSpecialEvents();
  var years = [2027];
  events.forEach(function (e) {
    var y = Number(e.start.slice(0, 4));
    if (years.indexOf(y) < 0) years.push(y);
  });
  years.sort();
  if (years.indexOf(cal.year) < 0) cal.year = 2027;
  function eventsOfMonth(monthIndex) {
    return events.filter(function (e) {
      return Number(e.start.slice(0, 4)) === cal.year &&
        Number(e.start.slice(5, 7)) - 1 === monthIndex;
    });
  }
  var selectedEvents = cal.month === null ? [] : eventsOfMonth(cal.month);
  var undated = [
    { type: "visita-betel", title: "Visita do membro de Betel",
      detail: "Fim de semana, de sexta-feira a domingo. Ainda sem " +
        "data; quando sair, ela entra no mês dela pelo botão Colocar " +
        "evento manual." },
    { type: "reuniao-anual", title: "Reunião anual",
      detail: "Ainda não saiu a data. Quando sair, ela entra no mês " +
        "dela pelo botão Colocar evento manual." },
    { type: "visita-segunda",
      title: "Segunda visita do superintendente de circuito",
      detail: "Ainda sem data; quando sair, ela entra no mês dela " +
        "pelo botão Colocar evento manual." }
  ].filter(function (item) {
    if (item.type === "visita-segunda")
      return !events.some(function (e) {
        return e.manualId !== null && e.eventType === "visita" &&
          Number(e.start.slice(0, 4)) === cal.year;
      });
    return !events.some(function (e) {
      return e.eventType === item.type &&
        Number(e.start.slice(0, 4)) === cal.year;
    });
  });
  var html = "<h1>Calendário de Eventos Especiais</h1>" +
    '<p class="dim">O ano de ' + cal.year + ", mês por mês, até " +
    'dezembro, com as datas especiais do JW Hub: ' +
    '<span class="event-red">visita do superintendente</span>, ' +
    '<span class="event-red">Celebração</span>, ' +
    '<span class="event-red">assembleia</span> e ' +
    '<span class="event-red">congresso</span>. Também entram a ' +
    "visita do membro de Betel, a reunião anual e a segunda visita " +
    "do superintendente, ainda sem data. Toque num mês para ver o " +
    "evento dele.</p>";
  if (canEdit()) {
    html += '<p class="no-print"><button type="button" ' +
      'class="btn small" id="cal-form-btn" aria-expanded="' +
      cal.formOpen + '">' +
      (cal.formOpen ? "Fechar" : "Colocar evento manual") +
      "</button></p>";
    if (cal.formOpen && cal.form) {
      var f = cal.form;
      html += '<form class="manualform" id="cal-form" aria-label="' +
        (cal.editingId !== null ? "Corrigir evento manual do calendário"
          : "Colocar evento manual no calendário") + '">' +
        "<h2>" + (cal.editingId !== null ? "Corrigir evento"
          : "Colocar evento manual") + "</h2>" +
        '<p class="dim"><span class="event-red">Assembleia</span> e ' +
        '<span class="event-red">congresso</span> preenchem todos os ' +
        "lugares da Designação Mecânica daquela semana, quinta-feira " +
        'e domingo. <span class="event-red">Celebração</span> só tira ' +
        "a reunião do meio de semana daquela semana. " +
        '<span class="event-red">Visita do superintendente</span>, ' +
        "visita do membro de Betel e reunião anual ficam só no " +
        "calendário. A localidade só muda entre Cosmópolis e a " +
        "congregação local.</p>" +
        '<div class="manual-grid">' +
        '<label class="field"><span>Tipo do evento</span>' +
        '<select id="cal-type" aria-label="Tipo do evento">';
      var types = SPECIAL_EVENT_FORM_TYPES.slice();
      if (types.indexOf(f.type) < 0) types.push(f.type);
      types.forEach(function (t) {
        html += '<option value="' + esc(t) + '"' +
          (f.type === t ? " selected" : "") + ">" +
          esc(SPECIAL_EVENT_TYPE_LABELS[t] || t) + "</option>";
      });
      html += "</select></label>" +
        '<label class="field"><span>Nome do evento</span>' +
        '<input id="cal-name" type="text" maxlength="120" ' +
        'aria-label="Nome do evento" value="' + esc(f.name) +
        '" placeholder="' +
        esc(SPECIAL_EVENT_TYPE_LABELS[f.type] || "") + '"></label>' +
        '<label class="field"><span>Data de início</span>' +
        '<input id="cal-start" type="date" ' +
        'aria-label="Data de início do evento" value="' +
        esc(f.start) + '"></label>' +
        '<label class="field"><span>Data de fim</span>' +
        '<input id="cal-end" type="date" ' +
        'aria-label="Data de fim do evento" value="' + esc(f.end) +
        '"><span class="dim small-text" style="font-weight:400">' +
        "Se for um dia só, pode deixar igual à de início ou em " +
        "branco.</span></label>" +
        '<label class="field"><span>Localidade</span>' +
        '<select id="cal-location" aria-label="Localidade do evento: ' +
        'Cosmópolis ou congregação local">';
      if (!f.location)
        html += '<option value="">Escolher a localidade</option>';
      SPECIAL_EVENT_LOCATIONS.forEach(function (loc) {
        html += '<option value="' + esc(loc) + '"' +
          (f.location === loc ? " selected" : "") + ">" +
          esc(loc) + "</option>";
      });
      if (f.location &&
          SPECIAL_EVENT_LOCATIONS.indexOf(f.location) < 0)
        html += '<option value="' + esc(f.location) + '" selected>' +
          esc(f.location) + "</option>";
      html += "</select></label></div>";
      if (cal.error)
        html += '<p role="alert" class="errorbox">' + esc(cal.error) +
          "</p>";
      html += '<p class="rowflex mt">' +
        '<button type="submit" class="btn primary">Guardar evento' +
        '</button><button type="button" class="btn" id="cal-cancel">' +
        "Cancelar</button></p></form>";
    }
  }
  if (years.length > 1) {
    html += '<div class="rowflex mt" role="group" ' +
      'aria-label="Ano do calendário de eventos especiais">';
    years.forEach(function (year) {
      html += '<button type="button" class="filterbtn" data-cal-year="' +
        year + '" aria-pressed="' + (cal.year === year) + '">' +
        year + "</button>";
    });
    html += "</div>";
  }
  html += '<div class="monthgrid3" role="group" aria-label="Meses de ' +
    cal.year + ' com os eventos especiais">';
  MONTH_NAMES.forEach(function (month, monthIndex) {
    var monthEvents = eventsOfMonth(monthIndex);
    var selected = cal.month === monthIndex;
    html += '<button type="button" class="calbtn' +
      (monthEvents.length ? " has" : "") + '" data-cal-month="' +
      monthIndex + '" aria-pressed="' + selected + '" aria-label="' +
      esc(month + " de " + cal.year + (monthEvents.length
        ? ": " + monthEvents.map(function (e) {
            return e.title + ", " + e.dateLabel;
          }).join("; ")
        : ": nenhum evento especial") +
        ". Toque para " + (selected ? "fechar" : "ver") + ".") + '">' +
      '<span class="mname">' + esc(month) + "</span>";
    monthEvents.forEach(function (e) {
      html += '<span class="ev' +
        (isRedSpecialEvent(e) ? " event-red" : "") + '">' +
        esc(e.shortLabel) + "</span>";
    });
    html += "</button>";
  });
  html += "</div>";
  if (cal.month !== null) {
    html += '<div class="panel"><h2 style="margin-top:0">' +
      esc(MONTH_NAMES[cal.month]) + " de " + cal.year + "</h2>";
    if (!selectedEvents.length) {
      html += '<p class="dim">Nenhum evento especial neste mês.</p>';
    } else {
      selectedEvents.forEach(function (e) {
        html += '<div style="margin-top:.9rem">' +
          '<p style="margin:0;font-weight:700;text-transform:uppercase;' +
          'font-size:.85rem;color:var(--accent)">' +
          esc(e.dateLabel) + "</p>" +
          '<h3 style="margin:.15rem 0" class="' +
          (isRedSpecialEvent(e) ? "event-red" : "") + '">' +
          esc(e.title) + "</h3>";
        if (e.detail)
          html += '<p class="dim" style="margin:.3rem 0">' +
            esc(e.detail) + "</p>";
        if (canEdit() && e.manualId !== null) {
          html += '<p class="rowflex" style="margin:.5rem 0 0">' +
            '<button type="button" class="btn small" ' +
            'data-cal-edit="' + esc(e.manualId) + '">Corrigir</button>';
          if (cal.confirmDeleteId === e.manualId) {
            html += "<span><b>Apagar este evento do calendário?</b>" +
              '</span><button type="button" class="btn small danger" ' +
              'data-cal-delete-yes="' + esc(e.manualId) +
              '">Sim, apagar</button>' +
              '<button type="button" class="btn small" ' +
              'data-cal-delete-no="1">Não</button>';
          } else {
            html += '<button type="button" class="btn small" ' +
              'data-cal-delete="' + esc(e.manualId) +
              '">Apagar</button>';
          }
          html += "</p>";
        }
        html += "</div>";
      });
    }
    html += "</div>";
  }
  if (undated.length) {
    html += '<div class="panel"><h2 style="margin-top:0">' +
      "Ainda sem data</h2><ul>";
    undated.forEach(function (item) {
      html += "<li><b>" + esc(item.title) + ":</b> " +
        '<span class="dim">' + esc(item.detail) + "</span></li>";
    });
    html += "</ul></div>";
  }
  html += '<p class="dim mt">Na semana de ' +
    '<span class="event-red">assembleia</span> ou de ' +
    '<span class="event-red">congresso</span>, a Designação ' +
    "Mecânica já sai preenchida com " +
    '<span class="event-red">Assembleia</span> ou ' +
    '<span class="event-red">Congresso</span> em vermelho na ' +
    "semana toda, nas duas reuniões da semana, em todos os " +
    "lugares — na tela e no PDF preenchido. A " +
    '<span class="event-red">Celebração</span> só tira a reunião ' +
    "do meio de semana daquela semana, com " +
    '<span class="event-red">Celebração</span> escrita em ' +
    "vermelho nos lugares daquele dia, e a outra reunião fica " +
    "normal.</p>";
  return html;
}
function wireCalendario() {
  var cal = ui.cal;
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-cal-month]"), function (btn) {
      btn.onclick = function () {
        var m = Number(btn.getAttribute("data-cal-month"));
        cal.month = cal.month === m ? null : m;
        cal.confirmDeleteId = null;
        render();
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-cal-year]"), function (btn) {
      btn.onclick = function () {
        cal.year = Number(btn.getAttribute("data-cal-year"));
        cal.month = null;
        render();
      };
    });
  if (!canEdit()) return;
  var formBtn = $("#cal-form-btn");
  if (formBtn) formBtn.onclick = function () {
    if (cal.formOpen) { cal.formOpen = false; render(); return; }
    cal.editingId = null;
    cal.form = { type: "assembleia-betel",
      name: SPECIAL_EVENT_TYPE_LABELS["assembleia-betel"],
      start: "", end: "", location: "Cosmópolis" };
    cal.error = "";
    cal.formOpen = true;
    render();
  };
  var cancel = $("#cal-cancel");
  if (cancel) cancel.onclick = function () {
    cal.formOpen = false; cal.error = ""; render();
  };
  var form = $("#cal-form");
  if (form) {
    var typeSel = $("#cal-type");
    if (typeSel) typeSel.addEventListener("change", function () {
      var f = cal.form;
      f.name = $("#cal-name").value;
      f.start = $("#cal-start").value;
      f.end = $("#cal-end").value;
      f.location = $("#cal-location").value;
      var next = typeSel.value;
      if (!f.name.trim() ||
          Object.keys(SPECIAL_EVENT_TYPE_LABELS).some(function (k) {
            return SPECIAL_EVENT_TYPE_LABELS[k] === f.name.trim();
          }))
        f.name = SPECIAL_EVENT_TYPE_LABELS[next] || "";
      if (!f.location ||
          SPECIAL_EVENT_LOCATIONS.indexOf(f.location) >= 0)
        f.location = ["assembleia-betel",
          "assembleia-superintendente", "congresso"].indexOf(next) >= 0
          ? "Cosmópolis" : "Congregação local";
      f.type = next;
      render();
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = $("#cal-name").value.trim();
      var start = $("#cal-start").value;
      var end = $("#cal-end").value || start;
      if (!name) {
        cal.error = "Coloque o nome do evento."; render(); return;
      }
      if (!start) {
        cal.error = "Coloque a data de início do evento.";
        render(); return;
      }
      if (end < start) {
        cal.error = "A data de fim está antes da data de início. " +
          "Confira as datas.";
        render(); return;
      }
      ensureDataShape(data);
      var row = { type: $("#cal-type").value, name: name,
        startDate: start, endDate: end,
        location: $("#cal-location").value || null };
      if (cal.editingId !== null) {
        data.events = data.events.map(function (ev) {
          return ev.id === cal.editingId
            ? Object.assign({}, ev, row) : ev;
        });
      } else {
        var maxId = 0;
        data.events.forEach(function (ev) {
          if (ev.id > maxId) maxId = ev.id;
        });
        row.id = maxId + 1;
        data.events.push(row);
      }
      cal.year = Number(start.slice(0, 4));
      cal.month = Number(start.slice(5, 7)) - 1;
      cal.formOpen = false; cal.editingId = null; cal.form = null;
      cal.error = "";
      mutateAndSave();
    });
  }
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-cal-edit]"), function (btn) {
      btn.onclick = function () {
        var id = Number(btn.getAttribute("data-cal-edit"));
        var row = null;
        ensureDataShape(data);
        data.events.forEach(function (ev) {
          if (ev.id === id) row = ev;
        });
        if (!row) return;
        cal.editingId = id;
        cal.form = { type: row.type, name: row.name,
          start: row.startDate, end: row.endDate,
          location: row.location || "" };
        cal.error = "";
        cal.confirmDeleteId = null;
        cal.formOpen = true;
        render();
        window.scrollTo(0, 0);
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-cal-delete]"), function (btn) {
      btn.onclick = function () {
        cal.confirmDeleteId =
          Number(btn.getAttribute("data-cal-delete"));
        render();
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-cal-delete-yes]"), function (btn) {
      btn.onclick = function () {
        var id = Number(btn.getAttribute("data-cal-delete-yes"));
        ensureDataShape(data);
        data.events = data.events.filter(function (ev) {
          return ev.id !== id;
        });
        cal.confirmDeleteId = null;
        mutateAndSave();
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-cal-delete-no]"), function (btn) {
      btn.onclick = function () {
        cal.confirmDeleteId = null; render();
      };
    });
}
