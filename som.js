/* ===== Som (arquivo próprio) =====
   Aba montada em 31/12/2026, melhoria nº 6 (a última das 10),
   no desenho simples de Camargo: Samuel Schnetes, ancião, é o
   responsável; René Mordente, ancião; Lucas Carbinatto e
   Gesaias Vencatto, servos; Lucas Valler e Gabriel Carbinatto,
   publicadores. A equipe é a aptidão "Equipe do Som" do
   Cadastro de Privilégios: adicionar e remover aqui mexe na
   mesma etiquetinha azul de lá, sem cadastro dobrado.

   Regra simples (Camargo, 31/12/2026, corrigido por ele):
   um só irmão da equipe no som de cada reunião. NADA trava
   e nenhum nome some da escolha — o som é o coração da
   reunião. Se o irmão já está numa parte mecânica daquela
   reunião (microfone, indicador...), aparece só um alerta
   suave do lado do nome, e ele continua escolhível.

   Escolha guardada em data.sound, na mesma tabela de sempre,
   salvando pelo saveData() do núcleo. Nada aqui roda sozinho
   ao abrir a página. */

var SOUND_RESPONSIBLE_NAME = "Samuel Schnetes";

function soundAssignments() {
  ensureDataShape(data);
  return data ? data.sound : [];
}
function soundKey(weekId, day) { return weekId + ":" + day + ":som"; }
function soundChoice(weekId, day) {
  var found = null;
  soundAssignments().forEach(function (a) {
    if (a.weekId === weekId && a.day === day) found = a;
  });
  return found;
}
/* O escolhido do som daquela reunião, para a mecânica não
   oferecê-lo em outra parte da mesma reunião. */
function soundChosenId(weekId, day) {
  var a = soundChoice(weekId, day);
  return a ? a.brotherId : null;
}
function soundTeamBrothers() {
  return (data ? data.brothers : []).filter(function (b) {
    return b.sexo === "irmao" && isSoundTeamBrother(b);
  }).sort(function (a, b) {
    var order = { "anciao": 0, "servo": 1, "pioneiro": 2,
      "publicador": 3, "publicador-nao-batizado": 4 };
    function rank(b) {
      var best = 9;
      (b.privileges || []).forEach(function (k) {
        if (order[k] != null && order[k] < best) best = order[k];
      });
      return best;
    }
    var diff = rank(a) - rank(b);
    if (diff !== 0) return diff;
    return String(a.name).localeCompare(String(b.name), "pt-BR");
  });
}
function isSoundResponsible(brother) {
  return normalizeName(brother.name) ===
    normalizeName(SOUND_RESPONSIBLE_NAME);
}
function soundPrivilegeText(brother) {
  var labels = (brother.privileges || []).map(function (k) {
    return privilegeLabel(brother, k);
  });
  return labels.length ? labels.join(" · ") : "sem privilégio marcado";
}
/* Quem já está na mecânica daquela reunião (sem contar oração,
   que nunca conflita) e em quê: só para o alerta suave do
   lado do nome. Não trava nem esconde ninguém. */
function mechChosenIds(week, day, display) {
  var ids = {};
  day.slots.forEach(function (slot) {
    if (isMechPrayerSlot(slot.key)) return;
    var shown = display[mechKey(week.id, day.key, slot.key)];
    if (shown) ids[shown.brotherId] = slot.label;
  });
  return ids;
}
function renderSomRules() {
  if (!ui.som.showRules) return "";
  return '<div class="rules"><h2>Regras do Som</h2><ul>' +
    "<li><strong>Um só por reunião:</strong> em cada reunião, " +
    "um irmão da Equipe do Som fica responsável pelo som.</li>" +
    "<li><strong>Alerta suave, sem travar:</strong> se o " +
    "irmão já está numa parte mecânica daquela reunião, " +
    "aparece um avisinho do lado do nome — mas ele continua " +
    "visível e pode ser escolhido do mesmo jeito. O som é o " +
    "coração da reunião.</li>" +
    "<li><strong>Oração não conflita:</strong> fazer oração " +
    "não tira ninguém do som, como já era na mecânica.</li>" +
    "<li><strong>Cadastro da equipe:</strong> adicionar ou " +
    "remover aqui mexe na etiquetinha azul \"Equipe do Som\" " +
    "do Cadastro de Privilégios — é o mesmo cadastro.</li>" +
    "</ul></div>";
}
function renderSomTeam() {
  var team = soundTeamBrothers();
  var html = '<section class="panel" aria-label="Cadastro da ' +
    'Equipe do Som"><h2 style="margin-top:0">Equipe do Som (' +
    team.length + ")</h2>";
  if (!team.length)
    html += '<p class="dim">Ninguém na equipe ainda. Toque em ' +
      '"Adicionar à equipe" para colocar os irmãos.</p>';
  team.forEach(function (b) {
    html += '<div class="sound-row"><div style="display:flex;gap:.7rem;align-items:center">' +
      bonequinhoHtml(b) + "<div><strong>" + esc(b.name) +
      "</strong>" +
      (isSoundResponsible(b)
        ? ' <span class="chip c-anciao">Responsável</span>' : "") +
      '<br><span class="dim">' + esc(soundPrivilegeText(b)) +
      "</span></div></div>" +
      (canEdit()
        ? '<button type="button" class="btn small" ' +
          'data-sound-remove="' + esc(b.id) + '" aria-label="' +
          "Remover " + esc(b.name) + ' da Equipe do Som">' +
          "Remover</button>"
        : "") +
      "</div>";
  });
  if (canEdit() && ui.som.showAdd) {
    var others = (data ? data.brothers : []).filter(function (b) {
      return b.sexo === "irmao" && !isSoundTeamBrother(b);
    }).sort(function (a, b) {
      return String(a.name).localeCompare(String(b.name), "pt-BR");
    });
    html += '<div class="picker" aria-label="Irmãos para ' +
      'adicionar à Equipe do Som"><p><strong>Toque num irmão ' +
      "para entrar na equipe:</strong></p>";
    if (!others.length)
      html += '<p class="dim">Todos os irmãos já estão na ' +
        "equipe.</p>";
    others.forEach(function (b) {
      html += '<button type="button" class="namebtn" ' +
        'data-sound-add="' + esc(b.id) + '">' + bonequinhoHtml(b) +
        esc(b.name) +
        ' <span class="dim">(' + esc(soundPrivilegeText(b)) +
        ")</span></button>";
    });
    html += "</div>";
  }
  return html + "</section>";
}
function renderSom() {
  var som = ui.som;
  var events = allSpecialEvents();
  var weeks = mechanicalWeeks(events);
  var display = mechanicalDisplayNames(weeks, events);
  var months = meetingMonths();
  var selectedMonth = null;
  months.forEach(function (m) {
    if (m.key === som.monthKey) selectedMonth = m;
  });
  if (!selectedMonth && months.length) {
    /* Abre no mês da próxima reunião que ainda vem. */
    var today = new Date();
    var todayKey = today.getFullYear() + "-" +
      ("0" + (today.getMonth() + 1)).slice(-2);
    selectedMonth = months.filter(function (m) {
      return m.key >= todayKey;
    })[0] || months[months.length - 1];
    som.monthKey = selectedMonth.key;
  }
  var html = "<h1>Som</h1>" +
    '<p class="dim">Um irmão da Equipe do Som por reunião. ' +
    "Se ele já estiver numa parte mecânica daquela reunião, " +
    "aparece um alerta suave do lado do nome, sem travar " +
    "nada. Toque numa reunião para escolher.</p>" +
    '<p class="no-print"><button type="button" class="btn small" ' +
    'id="sound-rules-btn" aria-expanded="' + som.showRules +
    '">' + (som.showRules ? "Ocultar as regras"
      : "Regras do Som") + "</button></p>" +
    renderSomRules() + renderSomTeam();
  if (som.notice)
    html += '<p role="status" class="okbox mt">' +
      esc(som.notice) + "</p>";
  if (!selectedMonth) return html;
  html += '<div class="monthgrid4" role="group" ' +
    'aria-label="Mês da escala do som">';
  months.forEach(function (m) {
    html += '<button type="button" class="mechbtn" style="' +
      monthStyle(m) + '" data-sound-month="' + esc(m.key) +
      '" aria-pressed="' + (m.key === selectedMonth.key) +
      '">' + esc(m.label) + "</button>";
  });
  html += "</div>";
  var monthWeeksList = weeks.filter(function (w) {
    return monthKeyOfWeek(w.weekKey) === selectedMonth.key;
  });
  if (!monthWeeksList.length)
    html += '<p class="dim mt">Nenhuma semana neste mês ' +
      "ainda.</p>";
  monthWeeksList.forEach(function (week) {
    html += '<section class="panel mt" aria-label="Semana de ' +
      esc(week.label) + '"><h2 style="margin-top:0">Semana ' +
      "de " + esc(week.label) + "</h2>";
    mechDaysForWeek(week).forEach(function (day) {
      var eventLabel = mechanicalEventLabel(events, week.weekKey,
        day.key);
      html += '<div class="sound-row"><div><strong>' +
        esc(day.label) + "</strong><br>";
      if (eventLabel) {
        html += '<span class="event-red">' + esc(eventLabel) +
          "</span></div></div>";
        return;
      }
      var choice = soundChoice(week.id, day.key);
      var inMech = mechChosenIds(week, day, display);
      var escolhido = choice ? brotherById(choice.brotherId) : null;
      html += (choice
        ? (escolhido ? bonequinhoHtml(escolhido) + " " : "") +
          esc(choice.brotherName || "nome não encontrado") +
          (inMech[choice.brotherId]
            ? '<br><span class="sound-note">ele também está ' +
              "de " + esc(inMech[choice.brotherId].toLowerCase()) +
              " nesta reunião</span>"
            : "")
        : '<span class="dim">ninguém escolhido ainda</span>') +
        "</div>" +
        (canEdit()
          ? '<button type="button" class="btn small" ' +
            'data-sound-pick="' + esc(week.id) + "|" +
            esc(day.key) + '" aria-label="Escolher o irmão do ' +
            "som de " + esc(day.label) + ", semana de " +
            esc(week.label) + '">' +
            (choice ? "Trocar" : "Escolher") + "</button>"
          : "") +
        "</div>";
      if (canEdit() && som.picker &&
          som.picker.weekId === week.id &&
          som.picker.day === day.key) {
        var team = soundTeamBrothers();
        html += '<div class="picker" aria-label="Escolher o ' +
          'irmão do som"><p><strong>Som de ' + esc(day.label) +
          "</strong> — toda a equipe aparece; o avisinho é só " +
          "para você saber, sem travar:</p>";
        if (!team.length)
          html += '<p class="dim">A equipe está vazia. ' +
            "Adicione os irmãos no cadastro acima.</p>";
        team.forEach(function (b) {
          var selected = choice && choice.brotherId === b.id;
          html += '<button type="button" class="namebtn' +
            (selected ? " filled" : "") + '" data-sound-choose="' +
            esc(b.id) + '" aria-pressed="' + !!selected + '">' +
            bonequinhoHtml(b) + esc(b.name) +
            (isSoundResponsible(b)
              ? ' <span class="dim">(responsável)</span>' : "") +
            (selected ? " ✓" : "") +
            (inMech[b.id]
              ? ' <span class="sound-note">— já está de ' +
                esc(inMech[b.id].toLowerCase()) +
                " nesta reunião</span>"
              : "") +
            "</button>";
        });
        if (choice)
          html += '<p><button type="button" class="btn small" ' +
            'id="sound-clear">Deixar sem ninguém</button></p>';
        html += "</div>";
      }
    });
    html += "</section>";
  });
  return html;
}
function wireSom() {
  var som = ui.som;
  var rulesBtn = $("#sound-rules-btn");
  if (rulesBtn) rulesBtn.onclick = function () {
    som.showRules = !som.showRules; render();
  };
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-sound-month]"),
    function (btn) {
      btn.onclick = function () {
        som.monthKey = btn.getAttribute("data-sound-month");
        som.picker = null; som.notice = "";
        render();
      };
    });
  if (!canEdit()) return;
  var addBtn = $("#sound-add-btn");
  if (addBtn) addBtn.onclick = function () {
    som.showAdd = !som.showAdd; render();
  };
  function brotherById(id) {
    var found = null;
    (data ? data.brothers : []).forEach(function (b) {
      if (String(b.id) === String(id)) found = b;
    });
    return found;
  }
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-sound-add]"),
    function (btn) {
      btn.onclick = function () {
        var b = brotherById(btn.getAttribute("data-sound-add"));
        if (!b) return;
        if (!Array.isArray(b.aptitudes)) b.aptitudes = [];
        if (b.aptitudes.indexOf("equipe-som") < 0)
          b.aptitudes.push("equipe-som");
        som.notice = b.name + " entrou na Equipe do Som.";
        mutateAndSave();
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-sound-remove]"),
    function (btn) {
      btn.onclick = function () {
        var b = brotherById(btn.getAttribute("data-sound-remove"));
        if (!b) return;
        b.aptitudes = (b.aptitudes || []).filter(function (k) {
          return k !== "equipe-som";
        });
        /* Sai da equipe, sai também das escolhas do som. */
        ensureDataShape(data);
        data.sound = data.sound.filter(function (a) {
          return a.brotherId !== b.id;
        });
        som.notice = b.name + " saiu da Equipe do Som.";
        mutateAndSave();
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-sound-pick]"),
    function (btn) {
      btn.onclick = function () {
        var bits = btn.getAttribute("data-sound-pick").split("|");
        var weekId = isNaN(Number(bits[0])) ? bits[0]
          : Number(bits[0]);
        if (som.picker && som.picker.weekId === weekId &&
            som.picker.day === bits[1])
          som.picker = null;
        else
          som.picker = { weekId: weekId, day: bits[1] };
        som.notice = "";
        render();
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-sound-choose]"),
    function (btn) {
      btn.onclick = function () {
        if (!som.picker) return;
        var b = brotherById(btn.getAttribute("data-sound-choose"));
        if (!b) return;
        ensureDataShape(data);
        data.sound = data.sound.filter(function (a) {
          return !(a.weekId === som.picker.weekId &&
            a.day === som.picker.day);
        });
        data.sound.push({ weekId: som.picker.weekId,
          day: som.picker.day, brotherId: b.id,
          brotherName: b.name });
        som.notice = b.name + " ficou no som desta reunião.";
        som.picker = null;
        mutateAndSave();
      };
    });
  var clearBtn = $("#sound-clear");
  if (clearBtn) clearBtn.onclick = function () {
    if (!som.picker) return;
    ensureDataShape(data);
    data.sound = data.sound.filter(function (a) {
      return !(a.weekId === som.picker.weekId &&
        a.day === som.picker.day);
    });
    som.notice = "Reunião sem ninguém no som por enquanto.";
    som.picker = null;
    mutateAndSave();
  };
}
