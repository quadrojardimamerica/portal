/* ===== Designação Mecânica (arquivo próprio) =====
   Aba separada em arquivo próprio em 28/12/2026, melhoria nº 9
   (um código para cada aba, passo a passo), a pedido de Camargo,
   sem mudar a tela, os textos, as permissões nem os dados.

   Este arquivo guarda a escala mecânica: som, microfone,
   indicadores e orações espelhadas, preenchendo depois que o
   Adriano completa Nossa Vida e Ministério Cristão, pelas
   regras de Camargo (rodízio sem alerta, equilíbrio com a
   família, Marcel Silvério fora da segunda reunião, Som com
   Gabriel Carbinatto). Janeiro de 2027 não é tocado. Nome
   escolhido à mão continua em data.mechanical, na mesma tabela
   de sempre, salvando pelo saveData() do núcleo.

   O que continua compartilhado no index.html (núcleo): login e
   permissões, data e saveData(), ui.mech, esc(), $(),
   canEdit(), render(), as janelinhas e a impressão/PDF. As
   folhas vêm de nvmc.js, o cadastro de cadastro.js e as datas
   de assembleia, congresso e Celebração de calendario.js.
   Este arquivo só é chamado depois que o núcleo carregou; nada
   aqui roda sozinho ao abrir a página. */

/* ----- Designação Mecânica -----
   O modelo aprovado (Camargo, 24/12/2026): título Congregação
   Jardim América — Escala de Designações Mecânicas, mês automático,
   cinza, bordas arredondadas, coluna da esquerda em negrito, meses
   de janeiro a dezembro com maio embaixo de janeiro, e botão Baixar
   PDF preenchido em uma página A4. Rodízio de dias: primeira semana
   segunda-feira e sábado; da segunda semana em diante, quinta-feira
   e domingo. Só entra quem tem aquela aptidão em azul no Cadastro de
   Privilégios e sem parte em Nossa Vida e Ministério Cristão naquela
   semana; quem não pode nem aparece na lista. Nome escolhido à mão
   fica guardado em data.mechanical, dentro do mesmo dados; se o
   campo ainda não existir, nasce vazio e o preenchimento automático
   é derivado das folhas. De fevereiro de 2027 em diante, quando a
   folha de Nossa Vida e Ministério Cristão do mês fica completa, a
   mecânica do mês se preenche sozinha; os botões manuais Preencher
   mecânica do mês e Refazer mecânica do mês fazem o mesmo à mão,
   com confirmação. Janeiro de 2027 não é tocado. */
var MECH_MIDWEEK_SLOTS = [
  { key: "oracao-inicial", label: "Oração Inicial", aptitude: "oracao" },
  { key: "oracao-final", label: "Oração Final", aptitude: "oracao" },
  { key: "microfone-1", label: "Microfone", aptitude: "microfone" },
  { key: "microfone-2", label: "Microfone", aptitude: "microfone" },
  { key: "indicador-entrada", label: "Indicador de Entrada",
    aptitude: "indicador-entrada" },
  { key: "indicador-auditorio", label: "Indicador de Auditório",
    aptitude: "indicador-auditorio" }
];
var MECH_WEEKEND_SLOTS = [
  { key: "oracao-final", label: "Oração Final", aptitude: "oracao" },
  { key: "leitor-a-sentinela", label: "Leitor de A Sentinela",
    aptitude: "leitor-a-sentinela" },
  { key: "microfone-1", label: "Microfone", aptitude: "microfone" },
  { key: "microfone-2", label: "Microfone", aptitude: "microfone" },
  { key: "indicador-entrada", label: "Indicador de Entrada",
    aptitude: "indicador-entrada" },
  { key: "indicador-auditorio", label: "Indicador de Auditório",
    aptitude: "indicador-auditorio" }
];
var MECH_DAY_DEFS = [
  { key: "segunda-feira", label: "Segunda-feira",
    slots: MECH_MIDWEEK_SLOTS },
  { key: "sabado", label: "Sábado", slots: MECH_WEEKEND_SLOTS },
  { key: "quinta-feira", label: "Quinta-feira",
    slots: MECH_MIDWEEK_SLOTS },
  { key: "domingo", label: "Domingo", slots: MECH_WEEKEND_SLOTS }
];
function mechDaysForWeek(week) {
  var keys = week.weekKey <= "2026-12-28"
    ? ["segunda-feira", "sabado"] : ["quinta-feira", "domingo"];
  return keys.map(function (key) {
    return MECH_DAY_DEFS.filter(function (d) {
      return d.key === key;
    })[0];
  });
}
function mechKey(weekId, day, slotKey) {
  return weekId + ":" + day + ":" + slotKey;
}
function mechSlotAriaLabel(slotKey, label) {
  if (slotKey === "microfone-1") return "Primeiro Microfone";
  if (slotKey === "microfone-2") return "Segundo Microfone";
  return label;
}
function isMechWeekendDay(day) {
  return day === "sabado" || day === "domingo";
}
function isMarcelSilverio(name) {
  if (!name) return false;
  var parts = normalizeName(name).replace(/[^a-z\s]/g, " ")
    .split(/\s+/).filter(Boolean);
  return parts[0] === "marcel" &&
    parts[parts.length - 1] === "silverio";
}
function isBlockedFromMechDay(day, name) {
  return isMechWeekendDay(day) && isMarcelSilverio(name);
}
function brotherIdsInMeeting(week) {
  var ids = {};
  (week.parts || []).forEach(function (part) {
    if (part.partKey === "oracao-inicial" ||
        part.partKey === "oracao-final") return;
    [part.brotherId, part.brother2Id, part.brotherBId,
     part.brotherB2Id, part.brotherCId, part.brotherC2Id]
      .forEach(function (id) { if (id != null) ids[id] = true; });
  });
  return ids;
}
function midweekPrayerOfWeek(week, slotKey) {
  var part = null;
  (week.parts || []).forEach(function (p) {
    if (p.partKey === slotKey) part = p;
  });
  if (!part || part.brotherId == null) return null;
  return { brotherId: part.brotherId,
    brotherName: part.brotherName || "nome não encontrado" };
}
function bookStudyReaderOfWeek(week) {
  var part = null;
  (week.parts || []).forEach(function (p) {
    if (p.eligibility === "leitor-estudo-livro") part = p;
  });
  if (!part || part.brotherId == null) return null;
  return { brotherId: part.brotherId,
    brotherName: part.brotherName || "nome não encontrado" };
}
function isSoundTeamBrother(brother) {
  return (brother.aptitudes || []).indexOf("equipe-som") >= 0;
}
function soundTeamIds() {
  var ids = {};
  (data ? data.brothers : []).forEach(function (b) {
    if (isSoundTeamBrother(b)) ids[b.id] = true;
  });
  return ids;
}
function isMechPrayerSlot(slotKey) {
  return slotKey === "oracao-inicial" || slotKey === "oracao-final";
}
function isMechMicrophoneSlot(slotKey) {
  return slotKey === "microfone-1" || slotKey === "microfone-2";
}
function canShareMechDay(slotKey, otherSlotKeys) {
  if (!otherSlotKeys.length) return true;
  if (isMechPrayerSlot(slotKey))
    return otherSlotKeys.every(function (o) {
      return !isMechPrayerSlot(o);
    });
  return otherSlotKeys.every(function (o) {
    return isMechPrayerSlot(o);
  });
}
/* Folha do mês completa: todas as semanas da folha daquele mês
   com todos os campinhos preenchidos. Fevereiro a abril de 2027
   reais estão vazios, então a mecânica deles continua vazia até o
   irmão Adriano completar a folha — ou até o botão manual. */
function mechSheetMonthComplete(monthKey) {
  if (!monthKey || monthKey < "2027-02") return false;
  var weeks = monthWeeks(monthKey);
  return weeks.length > 0 && weeks.every(function (week) {
    var counts = sheetCounts(week);
    return counts.total > 0 && counts.filled >= counts.total;
  });
}
function mechManualAutoMonth(monthKey) {
  ensureDataShape(data);
  return !!(data && monthKey >= "2027-02" &&
    data.mechanicalAutoMonths.indexOf(monthKey) >= 0);
}
function mechClearedMonth(monthKey) {
  ensureDataShape(data);
  return !!(data && monthKey >= "2027-02" &&
    data.mechanicalClearedMonths.indexOf(monthKey) >= 0);
}
function isAutomaticMechWeek(week) {
  if (week.weekKey >= "2026-12-28" && week.weekKey <= "2027-01-25")
    return true;
  var monthKey = monthKeyOfWeek(week.weekKey);
  if (mechClearedMonth(monthKey)) return false;
  return mechManualAutoMonth(monthKey) ||
    mechSheetMonthComplete(monthKey);
}
/* Quantos nomes estão na mecânica do mês (sem contar a palavra
   do evento especial, que não é nome de irmão). */
function mechMonthNameCount(monthKey) {
  if (!data || !monthKey) return 0;
  var events = allSpecialEvents();
  var weeks = mechanicalWeeks(events);
  var display = mechanicalDisplayNames(weeks, events);
  var count = 0;
  weeks.forEach(function (week) {
    if (monthKeyOfWeek(week.weekKey) !== monthKey) return;
    mechDaysForWeek(week).forEach(function (day) {
      if (mechanicalEventLabel(events, week.weekKey, day.key))
        return;
      day.slots.forEach(function (slot) {
        if (display[mechKey(week.id, day.key, slot.key)]) count++;
      });
    });
  });
  return count;
}
/* Limpar a mecânica do mês por inteiro (Camargo, 26/12/2026):
   apaga os nomes escolhidos à mão daquele mês e tira o mês do
   preenchimento automático. Com keepCleared, o mês fica vazio
   mesmo com a folha completa, até preencher de novo à mão; sem
   keepCleared (limpeza junto da folha), quando a folha ficar
   completa de novo a mecânica volta a se preencher sozinha.
   Janeiro de 2027 nunca é tocado. Devolve quantos nomes havia. */
function clearMechanicalMonth(monthKey, keepCleared) {
  if (!data || !monthKey || monthKey < "2027-02") return 0;
  ensureDataShape(data);
  var count = mechMonthNameCount(monthKey);
  var monthWeekIds = {};
  mechanicalWeeks(allSpecialEvents()).forEach(function (week) {
    if (monthKeyOfWeek(week.weekKey) === monthKey)
      monthWeekIds[week.id] = true;
  });
  data.mechanical = data.mechanical.filter(function (a) {
    return !monthWeekIds[a.weekId];
  });
  data.mechanicalAutoMonths = data.mechanicalAutoMonths.filter(
    function (k) { return k !== monthKey; });
  if (keepCleared &&
      data.mechanicalClearedMonths.indexOf(monthKey) < 0)
    data.mechanicalClearedMonths.push(monthKey);
  if (!keepCleared)
    data.mechanicalClearedMonths =
      data.mechanicalClearedMonths.filter(function (k) {
        return k !== monthKey;
      });
  return count;
}
function sentinelaSequenceIndex(name) {
  var n = normalizeName(name).replace(/[^a-z\s]/g, " ")
    .split(/\s+/).filter(Boolean).join(" ");
  if (n === "lucas valler") return 0;
  if (n === "lucas carbinatto") return 1;
  if (n === "rene mordente" || n === "rene") return 2;
  return null;
}
/* Semanas da escala: as folhas dos dados mais a semana de evento
   especial que ainda não tem folha (o congresso de agosto de 2027 e
   a semana da Celebração, se ela não estiver nos dados), para ela
   entrar na escala com a palavra do evento nos lugares certos.
   Quando a folha daquela semana for colocada, ela toma o lugar
   desta. */
function mechanicalWeeks(events) {
  var sheet = (data ? data.weeks : []).slice();
  var extra = [];
  events.filter(function (e) {
    return e.mechanicalScope === "semana-toda" ||
      e.mechanicalScope === "meio-de-semana";
  }).forEach(function (event) {
    function mondayOf(value) {
      var d = new Date(value + "T00:00:00");
      d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      return d;
    }
    var first = mondayOf(event.start), last = mondayOf(event.end);
    for (var monday = new Date(first); monday <= last;
         monday.setDate(monday.getDate() + 7)) {
      var sunday = new Date(monday);
      sunday.setDate(sunday.getDate() + 6);
      var weekKey = monday.getFullYear() + "-" +
        ("0" + (monday.getMonth() + 1)).slice(-2) + "-" +
        ("0" + monday.getDate()).slice(-2);
      if (sheet.some(function (w) { return w.weekKey === weekKey; }) ||
          extra.some(function (w) { return w.weekKey === weekKey; }))
        continue;
      function monthName(d) {
        return MONTH_NAMES[d.getMonth()].toLowerCase();
      }
      extra.push({
        id: -Number(weekKey.replace(/-/g, "")), weekKey: weekKey,
        label: monday.getMonth() === sunday.getMonth()
          ? monday.getDate() + " a " + sunday.getDate() + " de " +
            monthName(sunday)
          : monday.getDate() + " de " + monthName(monday) + " a " +
            sunday.getDate() + " de " + monthName(sunday),
        reading: "", openingSong: 0, middleSong: 0, closingSong: 0,
        parts: []
      });
    }
  });
  return sheet.concat(extra).sort(function (a, b) {
    return a.weekKey < b.weekKey ? -1 : a.weekKey > b.weekKey ? 1 : 0;
  });
}
function mechanicalAssignments() {
  ensureDataShape(data);
  return data ? data.mechanical : [];
}
/* O nome que aparece em cada lugar: evento especial cobre o lugar;
   oração do meio de semana vem igual da folha; depois vale o nome
   escolhido à mão; em dezembro de 2026 e janeiro de 2027, e de
   fevereiro de 2027 em diante quando a folha do mês está completa
   (ou pelo botão manual do mês), o lugar que sobrar é preenchido
   automaticamente, com rodízio completo —
   todos os que podem fazer uma função trabalham antes de repetir
   alguém. O automático acompanha as folhas: se mudar lá, aqui muda
   junto. */
function mechanicalDisplayNames(weeks, events) {
  /* A conta do preenchimento automático é refeita só quando os
     dados mudam; abrir e fechar a lista de nomes não recalcula. */
  if (mechDisplayCache && mechDisplayCache.version === dataVersion &&
      mechDisplayCache.weeks === weeks.length)
    return mechDisplayCache.display;
  var brothers = data ? data.brothers : [];
  var manualByKey = {};
  mechanicalAssignments().forEach(function (a) {
    manualByKey[mechKey(a.weekId, a.day, a.slotKey)] = a;
  });
  var display = {};
  var functionCount = {}, totalCount = {};
  function countUse(brotherId, slotLabel) {
    if (slotLabel === "Oração Inicial" || slotLabel === "Oração Final")
      slotLabel = "Oração";
    var key = brotherId + ":" + slotLabel;
    functionCount[key] = (functionCount[key] || 0) + 1;
    totalCount[brotherId] = (totalCount[brotherId] || 0) + 1;
  }
  var soundIds = soundTeamIds();
  var sortedWeeks = weeks.slice().sort(function (a, b) {
    return a.weekKey < b.weekKey ? -1 : a.weekKey > b.weekKey ? 1 : 0;
  });
  var sentinelaCounted = false;
  sortedWeeks.forEach(function (week) {
    if (!sentinelaCounted && week.weekKey >= "2027-01-04") {
      sentinelaCounted = true;
      brothers.forEach(function (brother) {
        if (sentinelaSequenceIndex(brother.name) !== null) {
          var key = brother.id + ":Leitor de A Sentinela";
          functionCount[key] = Math.max(functionCount[key] || 0, 1);
        }
      });
    }
    var inMeeting = brotherIdsInMeeting(week);
    var bookReader = bookStudyReaderOfWeek(week);
    var days = mechDaysForWeek(week);
    var autoEntries = [];
    var fixedDisplayed = [];
    var fixedUsedByDay = {};
    days.forEach(function (day) {
      var usedSameDay = {};
      fixedUsedByDay[day.key] = usedSameDay;
      function markFixed(brotherId, slotKey) {
        usedSameDay[brotherId] =
          (usedSameDay[brotherId] || []).concat([slotKey]);
        fixedDisplayed.push({ dayKey: day.key, slotKey: slotKey,
          brotherId: brotherId });
      }
      day.slots.forEach(function (slot) {
        var key = mechKey(week.id, day.key, slot.key);
        if (mechanicalEventLabel(events, week.weekKey, day.key))
          return;
        var prayer = !isMechWeekendDay(day.key) &&
            isMechPrayerSlot(slot.key)
          ? midweekPrayerOfWeek(week, slot.key) : null;
        if (prayer) {
          display[key] = { brotherId: prayer.brotherId,
            brotherName: prayer.brotherName, source: "nossa-vida" };
          markFixed(prayer.brotherId, slot.key);
          countUse(prayer.brotherId, slot.label);
          return;
        }
        var manual = manualByKey[key];
        if (manual) {
          display[key] = { brotherId: manual.brotherId,
            brotherName: manual.brotherName || "nome não encontrado",
            source: "manual" };
          markFixed(manual.brotherId, slot.key);
          countUse(manual.brotherId, slot.label);
          return;
        }
        if (isAutomaticMechWeek(week))
          autoEntries.push({ day: day, slot: slot });
      });
    });
    if (!autoEntries.length) return;
    var midweekDay = days[0], weekendDay = days[1];
    var fixedMidweekPrayerIds = {};
    fixedDisplayed.forEach(function (shown) {
      if (shown.dayKey === midweekDay.key &&
          isMechPrayerSlot(shown.slotKey))
        fixedMidweekPrayerIds[shown.brotherId] = true;
    });
    var fixedWeekendPrayerId = null;
    fixedDisplayed.forEach(function (shown) {
      if (shown.dayKey === weekendDay.key &&
          shown.slotKey === "oracao-final")
        fixedWeekendPrayerId = shown.brotherId;
    });
    var fixedSoundByDay = {};
    days.forEach(function (day) {
      var set = {};
      fixedDisplayed.forEach(function (shown) {
        if (shown.dayKey === day.key &&
            !isMechPrayerSlot(shown.slotKey) && soundIds[shown.brotherId])
          set[shown.brotherId] = true;
      });
      fixedSoundByDay[day.key] = set;
    });
    var fixedMicrophoneIds = {};
    fixedDisplayed.forEach(function (shown) {
      if (isMechMicrophoneSlot(shown.slotKey))
        fixedMicrophoneIds[shown.brotherId] = true;
    });
    var sentinelaNotDoneExists = week.weekKey >= "2027-01-04" &&
      brothers.some(function (brother) {
        return brother.sexo === "irmao" &&
          (brother.aptitudes || []).indexOf("leitor-a-sentinela") >= 0 &&
          !inMeeting[brother.id] &&
          (!bookReader || bookReader.brotherId !== brother.id) &&
          !(functionCount[brother.id + ":Leitor de A Sentinela"] || 0);
      });
    function candidatesOf(entry, chosen, softLevel, strictSentinela) {
      var day = entry.day, slot = entry.slot;
      var chosenList = Object.keys(chosen).map(function (k) {
        return chosen[k];
      });
      var fixedSound = fixedSoundByDay[day.key] || {};
      var fixedSoundCount = Object.keys(fixedSound).length;
      return brothers.filter(function (brother) {
        if (brother.sexo !== "irmao") return false;
        if ((brother.aptitudes || []).indexOf(slot.aptitude) < 0)
          return false;
        if (inMeeting[brother.id]) return false;
        var sameDaySlotKeys =
          ((fixedUsedByDay[day.key] || {})[brother.id] || []).concat(
            chosenList.filter(function (picked) {
              return picked.entry.day.key === day.key &&
                picked.brother.id === brother.id;
            }).map(function (picked) {
              return picked.entry.slot.key;
            }));
        if (!canShareMechDay(slot.key, sameDaySlotKeys)) return false;
        if (!isMechPrayerSlot(slot.key) && soundIds[brother.id] &&
            ((fixedSoundCount > 0 && !fixedSound[brother.id]) ||
             chosenList.some(function (picked) {
               return picked.entry.day.key === day.key &&
                 !isMechPrayerSlot(picked.entry.slot.key) &&
                 picked.brother.id !== brother.id &&
                 soundIds[picked.brother.id];
             }))) return false;
        if (isBlockedFromMechDay(day.key, brother.name)) return false;
        if (slot.key === "leitor-a-sentinela" && bookReader &&
            bookReader.brotherId === brother.id) return false;
        if (strictSentinela && slot.key === "leitor-a-sentinela" &&
            sentinelaNotDoneExists &&
            (functionCount[brother.id + ":Leitor de A Sentinela"] || 0) > 0)
          return false;
        if (isMechWeekendDay(day.key) && slot.key === "oracao-final" &&
            (fixedMidweekPrayerIds[brother.id] ||
             chosenList.some(function (picked) {
               return picked.entry.day.key === midweekDay.key &&
                 isMechPrayerSlot(picked.entry.slot.key) &&
                 picked.brother.id === brother.id;
             }))) return false;
        if (!isMechWeekendDay(day.key) && isMechPrayerSlot(slot.key) &&
            (fixedWeekendPrayerId === brother.id ||
             chosenList.some(function (picked) {
               return picked.entry.day.key === weekendDay.key &&
                 picked.entry.slot.key === "oracao-final" &&
                 picked.brother.id === brother.id;
             }))) return false;
        if (isMechMicrophoneSlot(slot.key) &&
            (fixedMicrophoneIds[brother.id] ||
             chosenList.some(function (picked) {
               return isMechMicrophoneSlot(picked.entry.slot.key) &&
                 picked.brother.id === brother.id;
             }))) return false;
        if (!isMechPrayerSlot(slot.key) && softLevel === 0 &&
            (fixedDisplayed.some(function (shown) {
               return shown.brotherId === brother.id &&
                 !isMechPrayerSlot(shown.slotKey);
             }) ||
             chosenList.some(function (picked) {
               return picked.brother.id === brother.id &&
                 !isMechPrayerSlot(picked.entry.slot.key);
             }))) return false;
        if (!isMechPrayerSlot(slot.key) && softLevel === 1 &&
            (fixedDisplayed.some(function (shown) {
               return shown.dayKey === day.key &&
                 shown.brotherId === brother.id &&
                 !isMechPrayerSlot(shown.slotKey);
             }) ||
             chosenList.some(function (picked) {
               return picked.entry.day.key === day.key &&
                 picked.brother.id === brother.id &&
                 !isMechPrayerSlot(picked.entry.slot.key);
             }))) return false;
        return true;
      }).sort(function (a, b) {
        function chosenFunctionCount(id) {
          return chosenList.filter(function (picked) {
            return picked.brother.id === id &&
              (isMechPrayerSlot(picked.entry.slot.key)
                ? isMechPrayerSlot(slot.key)
                : picked.entry.slot.label === slot.label);
          }).length;
        }
        function chosenTotalCount(id) {
          return chosenList.filter(function (picked) {
            return picked.brother.id === id;
          }).length;
        }
        var functionLabel = isMechPrayerSlot(slot.key)
          ? "Oração" : slot.label;
        var functionDiff =
          (functionCount[a.id + ":" + functionLabel] || 0) +
            chosenFunctionCount(a.id) -
          ((functionCount[b.id + ":" + functionLabel] || 0) +
            chosenFunctionCount(b.id));
        if (functionDiff !== 0) return functionDiff;
        var totalDiff = (totalCount[a.id] || 0) + chosenTotalCount(a.id) -
          ((totalCount[b.id] || 0) + chosenTotalCount(b.id));
        if (totalDiff !== 0) return totalDiff;
        return String(a.name).localeCompare(String(b.name), "pt-BR");
      });
    }
    function solveWeek(softLevel, strictSentinela) {
      var chosen = {};
      var attempts = 0, aborted = false;
      function fillWeek(index) {
        if (index >= autoEntries.length) return true;
        attempts++;
        if (attempts > 20000) { aborted = true; return false; }
        var entry = autoEntries[index];
        var key = entry.day.key + ":" + entry.slot.key;
        var candidates = candidatesOf(entry, chosen, softLevel,
          strictSentinela);
        for (var i = 0; i < candidates.length; i++) {
          chosen[key] = { entry: entry, brother: candidates[i] };
          if (fillWeek(index + 1)) return true;
          delete chosen[key];
          if (aborted) return false;
        }
        return false;
      }
      return fillWeek(0) ? chosen : null;
    }
    var chosenWeek = solveWeek(0, true) || solveWeek(1, true) ||
      solveWeek(2, true) || solveWeek(0) || solveWeek(1) ||
      solveWeek(2);
    if (!chosenWeek) {
      chosenWeek = {};
      autoEntries.forEach(function (entry) {
        var brother = candidatesOf(entry, chosenWeek, 2, false)[0];
        if (brother)
          chosenWeek[entry.day.key + ":" + entry.slot.key] =
            { entry: entry, brother: brother };
      });
    }
    autoEntries.forEach(function (entry) {
      var picked = chosenWeek[entry.day.key + ":" + entry.slot.key];
      if (!picked) return;
      display[mechKey(week.id, entry.day.key, entry.slot.key)] = {
        brotherId: picked.brother.id,
        brotherName: picked.brother.name, source: "automatico"
      };
      countUse(picked.brother.id, entry.slot.label);
    });
  });
  mechDisplayCache = { version: dataVersion, weeks: weeks.length,
    display: display };
  return display;
}
/* Nome escolhido à mão que passou a bater com a folha ou com uma
   regra: avisa de forma discreta em vermelho, sem apagar sozinho e
   sem faixa grande de alerta. O motivo aparece tocando na função. */
function mechanicalWarnings(monthWeeksList, display, events) {
  var soundIds = soundTeamIds();
  var manualByKey = {};
  mechanicalAssignments().forEach(function (a) {
    manualByKey[mechKey(a.weekId, a.day, a.slotKey)] = a;
  });
  var warnings = {};
  monthWeeksList.forEach(function (week) {
    var inMeeting = brotherIdsInMeeting(week);
    var bookReader = bookStudyReaderOfWeek(week);
    var days = mechDaysForWeek(week);
    var midweekPrayerIds = {};
    ["oracao-inicial", "oracao-final"].forEach(function (slotKey) {
      var shown = display[mechKey(week.id, days[0].key, slotKey)];
      if (shown) midweekPrayerIds[shown.brotherId] = true;
    });
    days.forEach(function (day) {
      day.slots.forEach(function (slot) {
        if (mechanicalEventLabel(events, week.weekKey, day.key))
          return;
        var key = mechKey(week.id, day.key, slot.key);
        var shown = display[key];
        if (!shown || shown.source !== "manual") return;
        var assignment = manualByKey[key];
        var name = shown.brotherName;
        var otherSound = null;
        if (!isMechPrayerSlot(slot.key) && soundIds[shown.brotherId]) {
          day.slots.forEach(function (otherSlot) {
            if (otherSound || otherSlot.key === slot.key ||
                isMechPrayerSlot(otherSlot.key)) return;
            var otherShown =
              display[mechKey(week.id, day.key, otherSlot.key)];
            if (otherShown && otherShown.brotherId !== shown.brotherId &&
                soundIds[otherShown.brotherId]) otherSound = otherShown;
          });
        }
        var otherDay = days.filter(function (d) {
          return d.key !== day.key;
        })[0];
        var microphoneRepeat = isMechMicrophoneSlot(slot.key) &&
          otherDay && otherDay.slots.some(function (otherSlot) {
            if (!isMechMicrophoneSlot(otherSlot.key)) return false;
            var otherShown =
              display[mechKey(week.id, otherDay.key, otherSlot.key)];
            return otherShown &&
              otherShown.brotherId === shown.brotherId;
          });
        var reason = null;
        if (assignment &&
            isBlockedFromMechDay(day.key, assignment.brotherName))
          reason = name + " está designado, mas esse irmão não pode " +
            "ser designado na reunião de final de semana.";
        else if (slot.key === "leitor-a-sentinela" && bookReader &&
            bookReader.brotherId === shown.brotherId)
          reason = name + " está como Leitor de A Sentinela, mas ele " +
            "já é o Leitor do Estudo de Livro desta mesma semana, e o " +
            "Leitor de A Sentinela não pode ser o mesmo irmão.";
        else if (isMechWeekendDay(day.key) &&
            slot.key === "oracao-final" &&
            midweekPrayerIds[shown.brotherId])
          reason = name + " está na oração final do fim de semana, " +
            "mas ele já fez uma das orações do meio de semana desta " +
            "semana, e a oração final do fim de semana não pode " +
            "repetir nenhum dos dois irmãos.";
        else if (microphoneRepeat)
          reason = name + " está no microfone nas duas reuniões " +
            "desta semana, e o microfone não pode repetir na mesma " +
            "semana.";
        else if (otherSound)
          reason = name + " está neste lugar, mas " +
            otherSound.brotherName + " também é da Equipe do Som e " +
            "já está numa função que não é oração desta reunião, e " +
            "só pode um irmão da Equipe do Som nas funções que não " +
            "são oração por reunião. Oração inicial e final nunca " +
            "conflitam com nada.";
        else if (inMeeting[shown.brotherId])
          reason = name + " está neste lugar, mas ele já tem parte " +
            "em Nossa Vida e Ministério Cristão nesta semana.";
        if (reason) warnings[key] = reason;
      });
    });
  });
  return warnings;
}
function mechPickerCandidates(week, day, slot, monthWeeksList, weeks,
    display) {
  var brothers = data ? data.brothers : [];
  var soundIds = soundTeamIds();
  var inMeeting = brotherIdsInMeeting(week);
  var current = display[mechKey(week.id, day.key, slot.key)] || null;
  var usedSameDay = {};
  day.slots.forEach(function (s) {
    if (s.key === slot.key) return;
    var shown = display[mechKey(week.id, day.key, s.key)];
    if (!shown) return;
    usedSameDay[shown.brotherId] =
      (usedSameDay[shown.brotherId] || []).concat([s.key]);
  });
  var midweekPrayers = [];
  if (isMechWeekendDay(day.key)) {
    var midweekDay = mechDaysForWeek(week)[0];
    ["oracao-inicial", "oracao-final"].forEach(function (slotKey) {
      var shown = display[mechKey(week.id, midweekDay.key, slotKey)];
      if (shown) midweekPrayers.push(shown);
    });
  }
  var bookReader = slot.key === "leitor-a-sentinela"
    ? bookStudyReaderOfWeek(week) : null;
  var soundInMeeting = [];
  if (!isMechPrayerSlot(slot.key)) {
    day.slots.forEach(function (s) {
      if (s.key === slot.key || isMechPrayerSlot(s.key)) return;
      var shown = display[mechKey(week.id, day.key, s.key)];
      if (shown && soundIds[shown.brotherId] &&
          !soundInMeeting.some(function (x) {
            return x.brotherId === shown.brotherId;
          })) soundInMeeting.push(shown);
    });
  }
  var otherDay = mechDaysForWeek(week).filter(function (d) {
    return d.key !== day.key;
  })[0];
  var otherMicrophones = [];
  if (isMechMicrophoneSlot(slot.key) && otherDay) {
    otherDay.slots.forEach(function (s) {
      if (!isMechMicrophoneSlot(s.key)) return;
      var shown = display[mechKey(week.id, otherDay.key, s.key)];
      if (shown && !otherMicrophones.some(function (x) {
        return x.brotherId === shown.brotherId;
      })) otherMicrophones.push(shown);
    });
  }
  var alreadyInWeek = {};
  if (!isMechPrayerSlot(slot.key))
    mechDaysForWeek(week).forEach(function (d) {
    d.slots.forEach(function (s) {
      if (isMechPrayerSlot(s.key)) return;
      if (d.key === day.key && s.key === slot.key) return;
      var shown = display[mechKey(week.id, d.key, s.key)];
      if (shown) alreadyInWeek[shown.brotherId] = true;
    });
  });
  var isSentinela = slot.key === "leitor-a-sentinela";
  var alreadyDid = {};
  if (!isSentinela) {
    monthWeeksList.forEach(function (w) {
      mechDaysForWeek(w).forEach(function (d) {
        d.slots.forEach(function (s) {
          if (isMechPrayerSlot(slot.key)
              ? !isMechPrayerSlot(s.key) : s.label !== slot.label) return;
          if (w.id === week.id && d.key === day.key &&
              s.key === slot.key) return;
          var shown = display[mechKey(w.id, d.key, s.key)];
          if (shown) alreadyDid[shown.brotherId] = true;
        });
      });
    });
  } else {
    var readerBrothers = brothers.filter(function (b) {
      return b.sexo === "irmao" &&
        (b.aptitudes || []).indexOf("leitor-a-sentinela") >= 0;
    });
    var sequenceIds = [0, 1, 2].map(function (index) {
      var found = null;
      brothers.forEach(function (b) {
        if (sentinelaSequenceIndex(b.name) === index) found = b;
      });
      return found ? found.id : null;
    }).filter(function (id) { return id !== null; });
    var historyIds = sequenceIds.slice();
    weeks.slice().sort(function (a, b) {
      return a.weekKey < b.weekKey ? -1 : 1;
    }).filter(function (w) {
      return w.weekKey >= "2026-12-28" && w.weekKey < week.weekKey;
    }).forEach(function (w) {
      mechDaysForWeek(w).forEach(function (d) {
        d.slots.forEach(function (s) {
          if (s.key !== "leitor-a-sentinela") return;
          var shown = display[mechKey(w.id, d.key, s.key)];
          if (shown) historyIds.push(shown.brotherId);
        });
      });
    });
    var cycleDone = {}, cycleCount = 0;
    historyIds.forEach(function (id) {
      if (readerBrothers.length > 0 &&
          cycleCount >= readerBrothers.length) {
        cycleDone = {}; cycleCount = 0;
      }
      if (!cycleDone[id]) { cycleDone[id] = true; cycleCount++; }
    });
    alreadyDid = readerBrothers.length > 0 &&
      cycleCount >= readerBrothers.length ? {} : cycleDone;
  }
  var candidates = brothers.filter(function (brother) {
    return brother.sexo === "irmao" &&
      (brother.aptitudes || []).indexOf(slot.aptitude) >= 0 &&
      canShareMechDay(slot.key, usedSameDay[brother.id] || []) &&
      !(soundIds[brother.id] && soundInMeeting.length > 0 &&
        !soundInMeeting.some(function (shown) {
          return shown.brotherId === brother.id;
        })) &&
      !otherMicrophones.some(function (shown) {
        return shown.brotherId === brother.id;
      }) &&
      !isBlockedFromMechDay(day.key, brother.name) &&
      !(slot.key === "leitor-a-sentinela" && bookReader &&
        bookReader.brotherId === brother.id) &&
      !(isMechWeekendDay(day.key) && slot.key === "oracao-final" &&
        midweekPrayers.some(function (prayer) {
          return prayer.brotherId === brother.id;
        }));
  }).map(function (brother) {
    return { brother: brother,
      alreadyDid: !!alreadyDid[brother.id],
      sequenceIndex: isSentinela
        ? sentinelaSequenceIndex(brother.name) : null,
      selected: !!current && current.brotherId === brother.id,
      alreadyInWeek: !isMechPrayerSlot(slot.key) && (!current ||
        current.brotherId !== brother.id) &&
        !!(alreadyInWeek[brother.id] || inMeeting[brother.id]),
      weekWhere: weekUsageWhere(week, brother.id,
        { kind: "mech", day: day.key, slotKey: slot.key }) };
  }).sort(function (a, b) {
    if (a.selected !== b.selected) return a.selected ? -1 : 1;
    if (a.alreadyInWeek !== b.alreadyInWeek)
      return a.alreadyInWeek ? 1 : -1;
    if (a.alreadyDid !== b.alreadyDid) return a.alreadyDid ? -1 : 1;
    var sequenceDiff = (a.sequenceIndex === null ? 3 : a.sequenceIndex) -
      (b.sequenceIndex === null ? 3 : b.sequenceIndex);
    if (sequenceDiff !== 0) return sequenceDiff;
    return String(a.brother.name)
      .localeCompare(String(b.brother.name), "pt-BR");
  });
  return { candidates: candidates, current: current,
    midweekPrayers: midweekPrayers, bookReader: bookReader,
    soundInMeeting: soundInMeeting,
    otherMicrophones: otherMicrophones, otherDay: otherDay };
}
function renderMechRules() {
  if (!ui.mech.showRules) return "";
  return '<div class="rules"><h2>Regras da Designação Mecânica</h2>' +
    "<p>Toque numa função para escolher o irmão. A lista só mostra " +
    "quem pode fazer aquela função.</p><ul>" +
    "<li><strong>Mês da semana:</strong> a semana conta como do mês " +
    "em que ela começa, na segunda-feira, mesmo terminando no mês " +
    "seguinte. A semana de 28 de dezembro de 2026 a 3 de janeiro de " +
    "2027 é de dezembro de 2026; a de 29 de março a 4 de abril é de " +
    "março; e a de 26 de abril a 2 de maio é de abril. A semana não " +
    "aparece nos dois meses.</li>" +
    "<li><strong>Dias da reunião:</strong> na primeira semana, " +
    "segunda-feira e sábado. Da segunda semana em diante, " +
    "quinta-feira e domingo.</li>" +
    "<li><strong>Funções de cada dia:</strong> no meio de semana tem " +
    "Oração Inicial, Oração Final, dois Microfones, Indicador de " +
    "Entrada e Indicador de Auditório. No fim de semana tem Oração " +
    "Final, Leitor de A Sentinela, dois Microfones, Indicador de " +
    "Entrada e Indicador de Auditório.</li>" +
    "<li><strong>Quem pode ser escolhido:</strong> só aparece na " +
    "lista quem tem aquela aptidão em azul no Cadastro de " +
    "Privilégios. Quem não pode pela aptidão, nem aparece na " +
    "lista; quem já tem parte nesta semana aparece no fim, " +
    "marcado já nesta semana.</li>" +
    "<li><strong>Verde, vermelho e azul na lista:</strong> verde é quem " +
    "ainda não fez aquela função neste mês. Vermelho é quem já fez " +
    "e fica no topo, só como aviso. Azul é quem já está nesta " +
    "semana, aqui ou em Nossa Vida e Ministério Cristão — marcado " +
    "já nesta semana, nunca em verde. Prefira quem está em verde. No " +
    "Leitor de A Sentinela, o verde e o vermelho são do rodízio " +
    "inteiro, de um mês para o outro, seguindo a sequência " +
    "guardada.</li>" +
    "<li><strong>Já nesta semana:</strong> quem ainda não foi " +
    "usado na semana — nem em Nossa Vida e Ministério Cristão nem " +
    "aqui — vem primeiro na lista; quem já está nela vem no fim, " +
    "em azul, marcado <strong>já nesta semana</strong>, e escolher essa " +
    "pessoa pede <strong>Sim</strong> ou <strong>Não</strong>, " +
    "dizendo onde ela já está. Repetir é bem raro, sem " +
    "proibir. Oração nunca conflita, dos dois lados: quem só fez " +
    "oração não é marcado, e na lista da oração quem já tem parte " +
    "também não. O rodízio da oração conta inicial e final juntas.</li>" +
    "<li><strong>Nome em vermelho na escala:</strong> tem algum " +
    "conflito. Toque na função para ver o motivo. Troque o nome ou " +
    "deixe em branco. Nada é apagado sozinho.</li>" +
    "<li><strong>Uma função por dia:</strong> o mesmo irmão não faz " +
    "duas funções no mesmo dia. A oração é a exceção: quem faz " +
    "oração pode fazer outra função na mesma reunião.</li>" +
    '<li><strong class="event-red">Marcel Silvério no fim de ' +
    "semana: não pode.</strong> O nome dele nem aparece nas listas " +
    "do fim de semana. No meio de semana, ele aparece normalmente. " +
    "Se o nome dele já estiver no fim de semana, fica em vermelho " +
    "para você trocar. Nada é apagado sozinho.</li>" +
    "<li><strong>Orações do meio de semana:</strong> elas vêm " +
    "iguais da folha de Nossa Vida e Ministério Cristão. Não " +
    "precisa escolher de novo. Para trocar, troque lá. Aqui muda " +
    "junto.</li>" +
    "<li><strong>Oração final do fim de semana:</strong> não repete " +
    "quem fez oração no meio de semana. Esses nomes nem aparecem " +
    "na lista.</li>" +
    "<li><strong>Leitor de A Sentinela:</strong> não pode ser o " +
    "Leitor do Estudo de Livro da mesma semana. O nome dele nem " +
    "aparece na lista. A sequência guardada é <strong>Lucas " +
    "Valler, Lucas Carbinatto e Renê</strong>, e terminou no Renê: " +
    "agora são os outros irmãos leitores, um atrás do outro, até " +
    "voltar ao Lucas Valler; só depois vêm Lucas Carbinatto e Renê " +
    "de novo. Na lista dessa função, verde é quem ainda não fez " +
    "neste rodízio e vermelho é quem já fez, de um mês para o " +
    "outro.</li>" +
    "<li><strong>Equipe do Som:</strong> só um irmão da equipe por " +
    "reunião nas funções que não são oração: microfones, " +
    "indicadores e Leitor de A Sentinela. Oração não conta: dois " +
    "irmãos da equipe podem fazer as orações da mesma reunião. Se " +
    "um irmão da equipe já está numa função que não é oração, os " +
    "outros nem aparecem nas listas dessas funções.</li>" +
    "<li><strong>Microfone:</strong> o mesmo irmão não fica no " +
    "microfone nas duas reuniões da semana. O nome dele nem " +
    "aparece na lista da outra reunião.</li>" +
    "<li><strong>Evitar repetição:</strong> oração com outra " +
    "função pode. Mas o programa evita repetir o mesmo irmão na " +
    "semana, quando dá. Se não der, repete sem problema, sem " +
    "alerta. Na lista, quem já aparece na semana vem depois dos " +
    "outros.</li>" +
    "<li><strong>Dezembro de 2026 e janeiro de 2027:</strong> já " +
    "vêm preenchidos sozinhos, seguindo estas regras. Dezembro " +
    "de 2026 não tem botão nesta tela, porque já foi; a semana " +
    "de 28 de dezembro continua guardada nos dados, contando no " +
    "rodízio e na contagem do ano. Eles " +
    "acompanham a folha de Nossa Vida e Ministério Cristão: se " +
    "mudar lá, aqui muda junto. Nome que você escolher à mão fica " +
    "guardado. Se ele passar a conflitar, fica em vermelho, sem " +
    "apagar sozinho. Toque na função para trocar o nome ou voltar " +
    "ao preenchimento automático.</li>" +
    "<li><strong>De fevereiro de 2027 em diante:</strong> primeiro " +
    "o irmão Adriano designa Nossa Vida e Ministério Cristão do " +
    "mês; com a folha do mês completa, a Designação Mecânica " +
    "daquele mês se preenche sozinha, conforme estas regras — " +
    "rodízio, equilíbrio para estar com a família, Marcel fora do " +
    "fim de semana e de Leitor de A Sentinela, um da Equipe do Som " +
    "por reunião fora oração, oração nunca conflita, microfone sem " +
    "repetir na semana e sem repetir irmão da folha. Também dá " +
    "para fazer à mão, sem depender de ninguém: <strong>Preencher " +
    "mecânica do mês</strong> preenche os lugares vazios e " +
    "<strong>Refazer mecânica do mês</strong> refaz o mês, os dois " +
    "com confirmação. Nome escolhido à mão continua guardado e " +
    "pode ser trocado depois. O botão discreto vermelho " +
    "<strong>Limpar mecânica do mês</strong> apaga todos os nomes " +
    "da mecânica daquele mês, com confirmação duas vezes, e ela " +
    "fica vazia até preencher de novo. Limpar o mês inteiro na " +
    "folha de Nossa Vida e Ministério Cristão também limpa a " +
    "mecânica daquele mês junto, por inteiro. Janeiro de 2027 " +
    "não é tocado.</li>" +
    "<li><strong>Rodízio completo — regra nível 10:</strong> em " +
    "cada função, todos os irmãos que podem fazer aquela função " +
    "trabalham antes de alguém repetir. Vale para todas as funções " +
    "da Designação Mecânica. Se não der para completar o rodízio, " +
    "tudo bem: o programa completa do melhor jeito, sem alerta na " +
    "tela.</li>" +
    '<li><strong>Semana de <span class="event-red">assembleia' +
    '</span> ou de <span class="event-red">congresso</span>:' +
    "</strong> não tem reunião naquela semana. Todas as funções " +
    'ficam com <span class="event-red">Assembleia</span> ou ' +
    '<span class="event-red">Congresso</span> em vermelho, em vez ' +
    "do nome do irmão.</li>" +
    '<li><strong class="event-red">Celebração:</strong> só tira a ' +
    "reunião do meio de semana. Naquele dia, escreve " +
    '<span class="event-red">Celebração</span> em vermelho nas ' +
    "funções. O domingo fica normal.</li>" +
    "<li><strong>Eventos especiais:</strong> as datas ficam na aba " +
    "Calendário de Eventos Especiais. Visita do superintendente de " +
    "16 a 21 de fevereiro de 2027. Celebração em 22 de março de " +
    "2027. Assembleia em 17 de abril de 2027. Congresso de 13 a 15 " +
    "de agosto de 2027. A visita do membro de Betel, a reunião " +
    "anual e a segunda visita do superintendente ainda estão sem " +
    "data. Evento especial aparece em vermelho. Para colocar ou " +
    "corrigir um evento, use o botão <strong>Colocar evento " +
    "manual</strong> naquela aba.</li>" +
    "<li><strong>Para imprimir:</strong> toque em <strong>Baixar " +
    "PDF preenchido</strong>. Ele baixa a escala do mês aberto, " +
    "numa página A4.</li>" +
    "</ul></div>";
}
function mechMonthButton(month, weeks, selectedKey) {
  var count = weeks.filter(function (w) {
    return monthKeyOfWeek(w.weekKey) === month.key;
  }).length;
  var selected = month.key === selectedKey;
  return '<button type="button" class="mechbtn" style="' +
    monthStyle(month) + '" data-mech-month="' + esc(month.key) +
    '" aria-pressed="' + selected + '" aria-label="' +
    esc(month.label + (count === 0
      ? ", ainda sem folha de reunião"
      : ", " + count + (count === 1 ? " reunião" : " reuniões")) +
      (selected ? ". Mês aberto."
        : ". Toque para abrir este mês.")) + '">' +
    esc(month.label) + "</button>";
}
function renderMecanica() {
  var mech = ui.mech;
  var events = allSpecialEvents();
  var weeks = mechanicalWeeks(events);
  var display = mechanicalDisplayNames(weeks, events);
  var monthKeys = {};
  for (var i = 1; i <= 12; i++)
    monthKeys["2027-" + ("0" + i).slice(-2)] = true;
  /* Dezembro de 2026 sem botão (Camargo, 26/12/2026): já foi,
     já designado no outro programa. A tela abre em janeiro de
     2027 e a grade é janeiro a dezembro de 2027. A semana de
     28 de dezembro continua nos dados — rodízio e contagem leem
     dela — só o botão do mês sai desta tela, nada apagado. */
  weeks.forEach(function (w) {
    var k = monthKeyOfWeek(w.weekKey);
    if (k !== "2026-12") monthKeys[k] = true;
  });
  var months = Object.keys(monthKeys).sort().map(meetingMonth);
  var monthsBefore = months.filter(function (m) {
    return m.key < "2027-01";
  });
  var months2027 = months.filter(function (m) {
    return m.key >= "2027-01" && m.key <= "2027-12";
  });
  var monthsAfter = months.filter(function (m) {
    return m.key > "2027-12";
  });
  var selectedMonth = null;
  months.forEach(function (m) {
    if (m.key === mech.monthKey) selectedMonth = m;
  });
  if (!selectedMonth) {
    months.forEach(function (m) {
      if (m.key === "2027-01") selectedMonth = m;
    });
    if (!selectedMonth) selectedMonth = months[0];
    mech.monthKey = selectedMonth.key;
  }
  var monthWeeksList = weeks.filter(function (w) {
    return monthKeyOfWeek(w.weekKey) === selectedMonth.key;
  });
  var warnings = mechanicalWarnings(monthWeeksList, display, events);
  var warningCount = Object.keys(warnings).length;
  var totalSlots = monthWeeksList.length * 12;
  var filledSlots = 0;
  monthWeeksList.forEach(function (week) {
    mechDaysForWeek(week).forEach(function (day) {
      day.slots.forEach(function (slot) {
        if (mechanicalEventLabel(events, week.weekKey, day.key) ||
            display[mechKey(week.id, day.key, slot.key)])
          filledSlots++;
      });
    });
  });
  var monthEventWeeks = [];
  monthWeeksList.forEach(function (week, weekIndex) {
    var event = specialEventForWeek(events, week.weekKey);
    if (event) monthEventWeeks.push({ week: week,
      weekIndex: weekIndex, event: event });
  });
  var monthEventLabels = [];
  monthEventWeeks.forEach(function (item) {
    if (item.event.mechanicalLabel &&
        monthEventLabels.indexOf(item.event.mechanicalLabel) < 0)
      monthEventLabels.push(item.event.mechanicalLabel);
  });
  var html = "<h1>Designação Mecânica</h1>" +
    '<p class="dim">Toque numa função para escolher o irmão. A ' +
    "lista só mostra quem pode fazer aquela função. Janeiro de " +
    "2027 já vem preenchido. Depois, baixe o " +
    "PDF para imprimir.</p>" +
    '<p class="no-print"><button type="button" class="btn small" ' +
    'id="mech-rules-btn" aria-expanded="' + mech.showRules + '">' +
    (mech.showRules ? "Ocultar as regras"
      : "Regras da Designação Mecânica") + "</button></p>" +
    renderMechRules();
  if (monthsBefore.length) {
    html += '<div class="monthgrid4" role="group" aria-label="' +
      'Mês da escala antes de 2027">';
    monthsBefore.forEach(function (m) {
      html += mechMonthButton(m, weeks, selectedMonth.key);
    });
    html += "</div>";
  }
  html += '<div class="monthgrid4" role="group" aria-label="Mês da ' +
    'escala, de janeiro a dezembro de 2027, maio embaixo de ' +
    'janeiro">';
  months2027.forEach(function (m) {
    html += mechMonthButton(m, weeks, selectedMonth.key);
  });
  html += "</div>";
  if (monthsAfter.length) {
    html += '<div class="monthgrid4" role="group" aria-label="' +
      'Mês da escala depois de 2027">';
    monthsAfter.forEach(function (m) {
      html += mechMonthButton(m, weeks, selectedMonth.key);
    });
    html += "</div>";
  }
  if (monthWeeksList.length) {
    html += '<div class="rowflex mt">' +
      '<button type="button" class="btn primary" ' +
      'id="mech-pdf-btn" aria-label="Baixar PDF preenchido da ' +
      "escala de designações mecânicas de " +
      esc(selectedMonth.label) +
      ', em uma página A4, para imprimir">Baixar PDF preenchido' +
      '</button><span class="dim">' + filledSlots + " de " +
      totalSlots + " lugares preenchidos" +
      (monthWeeksList.length === 5 ? " · mês com 5 reuniões" : "") +
      "</span></div>";
  }
  if (canEdit() && selectedMonth.key >= "2027-02" &&
      monthWeeksList.length) {
    var mechMonthFilled = filledSlots >= totalSlots;
    var mechNameCount = mechMonthNameCount(selectedMonth.key);
    html += '<p class="no-print rowflex" style="margin:.6rem 0 0">' +
      (mechMonthFilled
        ? '<button type="button" class="btn tiny" ' +
          'id="mech-redo-month-btn" aria-label="Refazer mecânica do ' +
          "mês de " + esc(selectedMonth.label) +
          ': pede confirmação antes de refazer">Refazer mecânica ' +
          "do mês</button>"
        : '<button type="button" class="btn small primary" ' +
          'id="mech-fill-month-btn" aria-label="Preencher mecânica ' +
          "do mês de " + esc(selectedMonth.label) +
          ': pede confirmação e preenche os lugares vazios ' +
          'conforme as regras">Preencher mecânica do mês</button>') +
      (mechNameCount > 0
        ? '<button type="button" class="btn tiny danger" ' +
          'id="mech-clear-month-btn" aria-label="Limpar mecânica ' +
          "do mês de " + esc(selectedMonth.label) +
          ': apaga todos os nomes da mecânica deste mês, com ' +
          'confirmação duas vezes e sem volta">Limpar mecânica ' +
          "do mês</button>"
        : "") +
      "</p>";
    if (mech.confirmClearMonth === selectedMonth.key &&
        mech.confirmClearStep !== "limpar2")
      html += '<div class="panel mt" role="alertdialog" ' +
        'aria-label="Confirmar limpar mecânica do mês">' +
        "<p><b>Limpar a mecânica de " + esc(selectedMonth.label) +
        "?</b> Isso apaga <b>todos os " + mechNameCount +
        " nomes</b> da Designação Mecânica deste mês. A folha de " +
        "Nossa Vida e Ministério Cristão não é apagada.</p>" +
        '<div class="rowflex"><button type="button" ' +
        'class="btn danger" id="mech-clear-month-next">Sim, ' +
        'limpar a mecânica do mês</button><button type="button" ' +
        'class="btn" id="mech-clear-month-no">Não, manter' +
        "</button></div></div>";
    if (mech.confirmClearMonth === selectedMonth.key &&
        mech.confirmClearStep === "limpar2")
      html += '<div class="panel mt" role="alertdialog" ' +
        'aria-label="Confirmar limpar mecânica do mês">' +
        "<p><b>Tem certeza mesmo?</b> Limpar a mecânica de <b>" +
        esc(selectedMonth.label) + "</b> apaga os <b>" +
        mechNameCount + " nomes</b> dela e ela fica vazia até " +
        "preencher de novo. <b>Não tem volta</b> pelo aplicativo." +
        '</p><div class="rowflex"><button type="button" ' +
        'class="btn danger" id="mech-clear-month-yes">Sim, ' +
        'limpar tudo</button><button type="button" class="btn" ' +
        'id="mech-clear-month-no">Não, manter</button></div></div>';
    if (mech.confirmFillMonth === selectedMonth.key)
      html += '<div class="panel mt" role="alertdialog" ' +
        'aria-label="Confirmar preencher mecânica do mês">' +
        "<p><b>Você tem certeza que quer preencher a mecânica de " +
        esc(selectedMonth.label) + "?</b> Os lugares vazios são " +
        "preenchidos conforme as regras, sem repetir irmão da " +
        "folha na mesma semana. Nome escolhido à mão continua " +
        "guardado.</p>" +
        '<div class="rowflex"><button type="button" ' +
        'class="btn primary" id="mech-fill-month-yes">Sim, ' +
        'preencher</button><button type="button" class="btn" ' +
        'id="mech-fill-month-no">Não</button></div></div>';
    if (mech.confirmRedoMonth === selectedMonth.key)
      html += '<div class="panel mt" role="alertdialog" ' +
        'aria-label="Confirmar refazer mecânica do mês">' +
        "<p><b>Você tem certeza que quer refazer a mecânica de " +
        esc(selectedMonth.label) + "?</b> Os nomes escolhidos à " +
        "mão neste mês são substituídos pelo preenchimento " +
        "automático conforme as regras. As orações do meio de " +
        "semana continuam iguais às da folha e os eventos " +
        "especiais continuam em vermelho.</p>" +
        '<div class="rowflex"><button type="button" ' +
        'class="btn primary" id="mech-redo-month-yes">Sim, ' +
        'refazer</button><button type="button" class="btn" ' +
        'id="mech-redo-month-no">Não</button></div></div>';
  }
  if (mech.notice)
    html += '<p role="status" class="okbox mt">' +
      esc(mech.notice) + "</p>";
  if (mech.error && !mech.picker)
    html += '<p role="alert" class="errorbox mt">' +
      esc(mech.error) + "</p>";
  if (warningCount > 0)
    html += '<p class="mech-warnline">⚠ ' +
      (warningCount === 1
        ? "1 lugar para conferir neste mês"
        : warningCount + " lugares para conferir neste mês") +
      " — toque no nome em vermelho para ver o motivo.</p>";
  html += '<article class="mechsheet" aria-label="Escala de ' +
    "designações mecânicas de " + esc(selectedMonth.label) + '">' +
    '<div class="mech-title">Congregação Jardim América — Escala ' +
    "de Designações Mecânicas</div>" +
    '<div class="mech-month">Mês: ' + esc(selectedMonth.label);
  monthEventLabels.forEach(function (label) {
    html += ' · <span class="event-red">' + esc(label) + "</span>";
  });
  html += "</div>";
  if (!monthWeeksList.length)
    html += '<p class="mech-note">Ainda não tem folha de reunião ' +
      "neste mês. Quando a apostila sair e a semana for colocada " +
      "em Nossa Vida e Ministério Cristão, a escala de " +
      esc(selectedMonth.label) +
      " aparece aqui, pronta para preencher.</p>";
  monthEventWeeks.forEach(function (item) {
    html += '<p class="mech-note">Semana ' + (item.weekIndex + 1) +
      " (" + esc(item.week.label) + '): <span class="event-red">' +
      esc(item.event.title) + "</span>, " +
      esc(item.event.dateLabel) + ". " +
      (item.event.mechanicalScope === "semana-toda"
        ? "Sem reunião na quinta-feira nem no domingo — todos os " +
          'lugares preenchidos com <span class="event-red">' +
          esc(item.event.mechanicalLabel) + "</span> em vermelho."
        : "Sem reunião do meio de semana — " +
          '<span class="event-red">Celebração</span> em vermelho ' +
          "nos lugares da quinta-feira, e a reunião de domingo " +
          "normal.") + "</p>";
  });
  html += '<div class="mech-grid">';
  monthWeeksList.forEach(function (week, weekIndex) {
    mechDaysForWeek(week).forEach(function (day) {
      html += '<div class="mech-box"><h2>Semana ' + (weekIndex + 1) +
        " — " + esc(day.label) + "</h2>";
      day.slots.forEach(function (slot, slotIndex) {
        var key = mechKey(week.id, day.key, slot.key);
        var shown = display[key] || null;
        var name = shown ? shown.brotherName : null;
        var eventLabel = mechanicalEventLabel(events, week.weekKey,
          day.key);
        var warning = eventLabel ? null : warnings[key];
        var marcelWeekend = !eventLabel &&
          isBlockedFromMechDay(day.key, name) && shown &&
          shown.source === "manual";
        html += '<div class="mech-row' +
          (slotIndex % 2 === 0 ? " alt" : "") + '">' +
          '<span class="fn">' + esc(slot.label) + ":</span>";
        if (eventLabel) {
          html += '<span class="mech-name event" aria-label="' +
            esc(mechSlotAriaLabel(slot.key, slot.label) +
              ", semana " + (weekIndex + 1) + ", " +
              day.label.toLowerCase() + ", " + week.label + ". " +
              eventLabel + ": sem reunião neste dia.") + '">' +
            esc(eventLabel) + "</span>";
        } else if (canEdit()) {
          html += '<button type="button" class="mech-name' +
            (warning ? " warn" : name ? "" : " blank") +
            '" data-mech-slot="' + esc(week.id) + "|" + day.key + "|" +
            slot.key + '" aria-label="' +
            esc(mechSlotAriaLabel(slot.key, slot.label) +
              ", semana " + (weekIndex + 1) + ", " +
              day.label.toLowerCase() + ", " + week.label + ". " +
              (warning
                ? "Alerta: " + warning +
                  " Toque para trocar por outro irmão ou deixar " +
                  "em branco."
                : shown && shown.source === "nossa-vida"
                  ? "Designado: " + name + ", igual à oração de " +
                    "Nossa Vida e Ministério Cristão desta semana, " +
                    "entrou automaticamente. Toque para ver."
                  : shown && shown.source === "automatico"
                    ? "Designado: " + name + ", preenchido " +
                      "automaticamente. Toque para escolher outro " +
                      "irmão à mão."
                    : name
                      ? "Designado: " + name + ". Toque para trocar."
                      : "Em branco. Toque para escolher o irmão.")) +
            '">' +
            esc(marcelWeekend
              ? "⚠ " + name + " — não pode no final de semana"
              : warning ? "⚠ " + name + " — conferir"
              : name || "Escolher irmão") + "</button>";
        } else {
          html += '<span class="mech-name' +
            (warning ? " warn" : name ? "" : " blank") + '">' +
            esc(name || "Em branco") + "</span>";
        }
        html += "</div>";
      });
      html += "</div>";
    });
  });
  html += "</div>" +
    '<p style="text-align:center;color:#666;margin:1.1rem 0 0">' +
    "Congregação Jardim América</p></article>";
  html += renderMechPicker(weeks, monthWeeksList, display, warnings,
    selectedMonth);
  return html;
}
function renderMechPicker(weeks, monthWeeksList, display, warnings,
    selectedMonth) {
  var mech = ui.mech;
  if (!mech.picker || !canEdit()) return "";
  var week = null;
  weeks.forEach(function (w) {
    if (w.id === mech.picker.weekId) week = w;
  });
  var day = MECH_DAY_DEFS.filter(function (d) {
    return d.key === mech.picker.day;
  })[0];
  if (!week || !day) return "";
  var slot = day.slots.filter(function (s) {
    return s.key === mech.picker.slotKey;
  })[0];
  if (!slot) return "";
  var weekIndex = -1;
  monthWeeksList.forEach(function (w, i) {
    if (w.id === week.id) weekIndex = i;
  });
  var info = mechPickerCandidates(week, day, slot, monthWeeksList,
    weeks, display);
  var current = info.current;
  var warning = warnings[mechKey(week.id, day.key, slot.key)];
  var manual = null;
  mechanicalAssignments().forEach(function (a) {
    if (mechKey(a.weekId, a.day, a.slotKey) ===
        mechKey(week.id, day.key, slot.key)) manual = a;
  });
  var html = '<div class="modal-back" data-mech-back="1">' +
    '<div class="modal wide" role="dialog" aria-modal="true" ' +
    'aria-labelledby="mecanica-escolha-titulo">' +
    '<div class="rowflex" style="justify-content:space-between;' +
    'align-items:flex-start"><div>' +
    '<h2 id="mecanica-escolha-titulo" style="margin:0">' +
    esc(mechSlotAriaLabel(slot.key, slot.label)) + "</h2>" +
    '<p class="dim" style="margin:.2rem 0 0">Semana ' +
    (weekIndex + 1) + " — " + esc(day.label) + " · " +
    esc(selectedMonth.label) + " · " + esc(week.label) + "</p>" +
    '</div><button type="button" class="btn small" ' +
    'id="mech-picker-close">Fechar</button></div>';
  if (current && current.source === "nossa-vida") {
    html += "<p>Esta oração entra automaticamente igual à de " +
      "Nossa Vida e Ministério Cristão desta semana, mesma pessoa, " +
      "sem precisar escolher de novo aqui. Para trocar, troque lá " +
      "na folha da reunião, que aqui muda junto.</p>";
  } else {
    html += '<p class="dim">Só irmãos com <b>' + esc(slot.label) +
      "</b> em azul no Cadastro de Privilégios e sem outra função " +
      "mecânica neste dia, com a exceção da oração: quem faz " +
      "oração pode fazer outra função nesta reunião. Quem ainda " +
      "não foi usado nesta semana — nem em Nossa Vida e " +
      "Ministério Cristão nem aqui — vem primeiro; quem já está " +
      "nela vem no fim, em azul, marcado <b>já nesta semana</b> " +
      "(nunca em verde), e escolher essa pessoa pede confirmação " +
      "dizendo onde ela já está. Oração nunca conflita: quem só " +
      "fez oração fica verde ou vermelho, sem marca, e na lista " +
      "da oração quem já tem parte não é marcado.";
    if (isMechWeekendDay(day.key))
      html += ' <b class="event-red">Marcel Silvério não aparece ' +
        "nesta lista: ele não pode ser designado na reunião de " +
        "final de semana.</b>";
    if (isMechWeekendDay(day.key) && slot.key === "oracao-final" &&
        info.midweekPrayers.length)
      html += " <b>Não repete os irmãos das orações do meio de " +
        "semana desta semana (" +
        esc(info.midweekPrayers.map(function (p) {
          return p.brotherName;
        }).join(" e ")) + "): eles não aparecem nesta lista.</b>";
    if (slot.key === "leitor-a-sentinela" && info.bookReader)
      html += " <b>Não repete o Leitor do Estudo de Livro desta " +
        "semana (" + esc(info.bookReader.brotherName) + "): ele não " +
        "aparece nesta lista, porque o Leitor de A Sentinela não " +
        "pode ser o mesmo irmão.</b>";
    if (slot.key === "leitor-a-sentinela")
      html += " <b>Sequência guardada: Lucas Valler, Lucas " +
        "Carbinatto e Renê já fizeram, terminando no Renê. Agora " +
        "são os outros leitores, um atrás do outro, até voltar ao " +
        "Lucas Valler. Verde é quem ainda não fez neste rodízio; " +
        "vermelho é quem já fez.</b>";
    if (info.soundInMeeting.length)
      html += " <b>Só um irmão da Equipe do Som nas funções que " +
        "não são oração desta reunião: " +
        esc(info.soundInMeeting.map(function (shown) {
          return shown.brotherName;
        }).join(" e ")) +
        " já está numa função que não é oração, por isso os outros " +
        "irmãos da equipe não aparecem nesta lista. Oração inicial " +
        "e final nunca conflitam com nada e não entram nessa " +
        "conta.</b>";
    if (info.otherMicrophones.length && info.otherDay)
      html += " <b>Microfone não repete na mesma semana: " +
        esc(info.otherMicrophones.map(function (shown) {
          return shown.brotherName;
        }).join(" e ")) + " já está no microfone de " +
        esc(info.otherDay.label.toLowerCase()) +
        ", por isso esse nome não aparece nesta lista.</b>";
    if (info.candidates.some(function (c) {
      return c.alreadyInWeek;
    }))
      html += " Quem já aparece nesta semana pode fazer outra " +
        "função — repetir é bem raro, sem proibir — mas esses " +
        "nomes vêm no fim da lista, marcados já nesta semana.";
    if (isAutomaticMechWeek(week) && current &&
        current.source === "automatico")
      html += " Este mês vem preenchido automaticamente; tocando " +
        "num nome abaixo, ele fica escolhido à mão e guardado, " +
        "sem mudar sozinho.";
    html += "</p>";
  }
  if (warning)
    html += '<p role="alert" class="errorbox">⚠ Alerta: ' +
      esc(warning) + " Troque por outro irmão abaixo ou deixe em " +
      "branco. Nada foi apagado sozinho.</p>";
  if (current) {
    html += '<div class="panel" style="margin-top:.8rem">' +
      "<p style=\"margin:0\">Agora está: <b>" +
      esc(current.brotherName) + "</b>" +
      (current.source === "nossa-vida"
        ? " — entrou automaticamente igual à oração de Nossa Vida " +
          "e Ministério Cristão desta semana."
        : current.source === "automatico"
          ? " — preenchido automaticamente, com rodízio."
          : " — escolhido à mão, fica guardado e não muda " +
            "sozinho.") + "</p>";
    if (current.source === "nossa-vida" && manual &&
        manual.brotherId !== current.brotherId)
      html += '<p class="dim small-text">O nome escolhido à mão ' +
        "antes (" + esc(manual.brotherName || "nome não encontrado") +
        ") continua guardado, sem apagar; enquanto a oração estiver " +
        "escolhida em Nossa Vida e Ministério Cristão, é ela que " +
        "aparece aqui.</p>";
    if (current.source === "manual")
      html += '<p style="margin:.6rem 0 0">' +
        '<button type="button" class="btn small" ' +
        'id="mech-picker-clear">' +
        (isAutomaticMechWeek(week)
          ? "Voltar ao preenchimento automático"
          : "Deixar em branco") + "</button></p>";
    html += "</div>";
  }
  if (mech.error)
    html += '<p role="alert" class="errorbox mt">' +
      esc(mech.error) + "</p>";
  if (mech.pendingRepeat)
    html += '<div class="panel" role="alertdialog" ' +
      'aria-label="Confirmar repetição na semana">' +
      "<p><b>Você tem certeza?</b> Esse irmão já está nesta " +
      "semana: <b>" + esc(mech.pendingRepeat.brotherName) +
      "</b> já está em " +
      esc(mech.pendingRepeat.where.join("; ")) +
      ". Repetir na mesma semana é para ser bem raro. Deseja " +
      "colocá-lo também nesta função?</p>" +
      '<div class="rowflex"><button type="button" ' +
      'class="btn primary" id="mech-repeat-yes">Sim</button>' +
      '<button type="button" class="btn" id="mech-repeat-no">' +
      "Não</button></div></div>";
  if (!(current && current.source === "nossa-vida")) {
    if (!info.candidates.length) {
      html += '<p class="panel">Nenhum irmão pode entrar nesta ' +
        "função agora. Confira se a aptidão está em azul no " +
        "Cadastro de Privilégios e se ele está sem parte em Nossa " +
        "Vida e Ministério Cristão nesta semana.</p>";
    } else {
      html += '<div class="picklist">';
      info.candidates.forEach(function (candidate) {
        var brother = candidate.brother;
        var privs = (brother.privileges || []).map(function (k) {
          return privilegeLabel(brother, k);
        }).join(" · ");
        html += '<button type="button" class="pickperson' +
          (candidate.selected ? " selected" : "") +
          '" data-mech-pick="' + esc(brother.id) + '" aria-pressed="' +
          candidate.selected + '" aria-label="' +
          esc("Escolher " + brother.name + " para " +
            mechSlotAriaLabel(slot.key, slot.label) + ", semana " +
            (weekIndex + 1) + ", " + day.label.toLowerCase() +
            (candidate.selected ? ". Ele já está nesta função." : "") +
            (candidate.alreadyDid
              ? slot.key === "leitor-a-sentinela"
                ? " Ele já fez esta função neste rodízio."
                : " Ele já fez esta função neste mês."
              : slot.key === "leitor-a-sentinela"
                ? " Ele ainda não fez esta função neste rodízio."
                : " Ele ainda não fez esta função neste mês.")) +
          '"><span><span class="pname ' +
          (candidate.selected || candidate.alreadyInWeek ? "c-blue"
            : candidate.alreadyDid ? "c-red" : "c-green") + '">' +
          esc(brother.name) + "</span>" +
          (privs ? '<span class="ppriv">' + esc(privs) + "</span>"
            : "") + '</span><span class="badge ' +
          (candidate.selected || candidate.alreadyInWeek ? "blue"
            : candidate.alreadyDid ? "red" : "green") + '">' +
          (candidate.selected ? "Nesta função"
            : candidate.alreadyInWeek ? "Já nesta semana"
            : candidate.alreadyDid
              ? slot.key === "leitor-a-sentinela"
                ? "Já fez neste rodízio" : "Já fez neste mês"
              : "Ainda não fez") + "</span></button>";
      });
      html += "</div>";
    }
  }
  html += "</div></div>";
  return html;
}
function wireMecanica() {
  var mech = ui.mech;
  var rulesBtn = $("#mech-rules-btn");
  if (rulesBtn) rulesBtn.onclick = function () {
    mech.showRules = !mech.showRules; render();
  };
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-mech-month]"), function (btn) {
      btn.onclick = function () {
        mech.monthKey = btn.getAttribute("data-mech-month");
        mech.picker = null; mech.error = ""; mech.pendingRepeat = null;
        mech.confirmFillMonth = null; mech.confirmRedoMonth = null;
        mech.confirmClearMonth = null; mech.confirmClearStep = null;
        mech.notice = "";
        render();
      };
    });
  var pdfBtn = $("#mech-pdf-btn");
  if (pdfBtn) pdfBtn.onclick = function () {
    var events = allSpecialEvents();
    var weeks = mechanicalWeeks(events);
    var month = meetingMonth(mech.monthKey);
    var monthWeeksList = weeks.filter(function (w) {
      return monthKeyOfWeek(w.weekKey) === month.key;
    });
    downloadMechanicalPdf(month, monthWeeksList, events,
      mechanicalDisplayNames(weeks, events));
  };
  var fillMonthBtn = $("#mech-fill-month-btn");
  if (fillMonthBtn) fillMonthBtn.onclick = function () {
    mech.confirmFillMonth = mech.monthKey;
    mech.confirmRedoMonth = null; mech.confirmClearMonth = null;
    mech.confirmClearStep = null; mech.notice = ""; render();
  };
  var redoMonthBtn = $("#mech-redo-month-btn");
  if (redoMonthBtn) redoMonthBtn.onclick = function () {
    mech.confirmRedoMonth = mech.monthKey;
    mech.confirmFillMonth = null; mech.confirmClearMonth = null;
    mech.confirmClearStep = null; mech.notice = ""; render();
  };
  var fillMonthNo = $("#mech-fill-month-no");
  if (fillMonthNo) fillMonthNo.onclick = function () {
    mech.confirmFillMonth = null; render();
  };
  var redoMonthNo = $("#mech-redo-month-no");
  if (redoMonthNo) redoMonthNo.onclick = function () {
    mech.confirmRedoMonth = null; render();
  };
  var fillMonthYes = $("#mech-fill-month-yes");
  if (fillMonthYes) fillMonthYes.onclick = function () {
    if (!canEdit() || !data || mech.monthKey < "2027-02") return;
    ensureDataShape(data);
    data.mechanicalClearedMonths =
      data.mechanicalClearedMonths.filter(function (k) {
        return k !== mech.monthKey;
      });
    if (data.mechanicalAutoMonths.indexOf(mech.monthKey) < 0)
      data.mechanicalAutoMonths.push(mech.monthKey);
    mech.confirmFillMonth = null;
    mech.notice = "Mecânica de " + meetingMonth(mech.monthKey).label +
      " preenchida conforme as regras. Nome escolhido à mão " +
      "continua guardado e pode ser trocado tocando na função.";
    mutateAndSave();
  };
  var redoMonthYes = $("#mech-redo-month-yes");
  if (redoMonthYes) redoMonthYes.onclick = function () {
    if (!canEdit() || !data || mech.monthKey < "2027-02") return;
    ensureDataShape(data);
    var monthWeekIds = {};
    mechanicalWeeks(allSpecialEvents()).forEach(function (week) {
      if (monthKeyOfWeek(week.weekKey) === mech.monthKey)
        monthWeekIds[week.id] = true;
    });
    data.mechanical = data.mechanical.filter(function (a) {
      return !monthWeekIds[a.weekId];
    });
    data.mechanicalClearedMonths =
      data.mechanicalClearedMonths.filter(function (k) {
        return k !== mech.monthKey;
      });
    if (data.mechanicalAutoMonths.indexOf(mech.monthKey) < 0)
      data.mechanicalAutoMonths.push(mech.monthKey);
    mech.confirmRedoMonth = null; mech.picker = null;
    mech.pendingRepeat = null;
    mech.notice = "Mecânica de " + meetingMonth(mech.monthKey).label +
      " refeita conforme as regras.";
    mutateAndSave();
  };
  var clearMechMonthBtn = $("#mech-clear-month-btn");
  if (clearMechMonthBtn) clearMechMonthBtn.onclick = function () {
    mech.confirmClearMonth = mech.monthKey;
    mech.confirmClearStep = "limpar1";
    mech.confirmFillMonth = null; mech.confirmRedoMonth = null;
    mech.notice = ""; render();
  };
  var clearMechMonthNext = $("#mech-clear-month-next");
  if (clearMechMonthNext) clearMechMonthNext.onclick = function () {
    mech.confirmClearStep = "limpar2"; render();
  };
  var clearMechMonthNo = $("#mech-clear-month-no");
  if (clearMechMonthNo) clearMechMonthNo.onclick = function () {
    mech.confirmClearMonth = null; mech.confirmClearStep = null;
    render();
  };
  var clearMechMonthYes = $("#mech-clear-month-yes");
  if (clearMechMonthYes) clearMechMonthYes.onclick = function () {
    if (!canEdit() || !data || mech.monthKey < "2027-02") return;
    var cleared = clearMechanicalMonth(mech.monthKey, true);
    mech.confirmClearMonth = null; mech.confirmClearStep = null;
    mech.picker = null; mech.pendingRepeat = null;
    mech.notice = "Mecânica de " +
      meetingMonth(mech.monthKey).label + " limpa: " + cleared +
      " nome(s) apagado(s). Ela fica vazia até preencher de novo " +
      "pelo botão Preencher mecânica do mês.";
    mutateAndSave();
  };
  if (!canEdit()) return;
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-mech-slot]"), function (btn) {
      btn.onclick = function () {
        var bits = btn.getAttribute("data-mech-slot").split("|");
        mech.error = "";
        mech.picker = { weekId: Number(bits[0]), day: bits[1],
          slotKey: bits[2] };
        render();
      };
    });
  var back = document.querySelector("[data-mech-back]");
  if (back) back.addEventListener("click", function (e) {
    if (e.target === back) { mech.picker = null; render(); }
  });
  var close = $("#mech-picker-close");
  if (close) close.onclick = function () {
    mech.picker = null; render();
  };
  var clear = $("#mech-picker-clear");
  if (clear) clear.onclick = function () {
    if (!mech.picker) return;
    ensureDataShape(data);
    data.mechanical = data.mechanical.filter(function (a) {
      return !(a.weekId === mech.picker.weekId &&
        a.day === mech.picker.day &&
        a.slotKey === mech.picker.slotKey);
    });
    mech.picker = null; mech.error = ""; mech.pendingRepeat = null;
    mutateAndSave();
  };
  var mechRepeatNo = $("#mech-repeat-no");
  if (mechRepeatNo) mechRepeatNo.onclick = function () {
    mech.pendingRepeat = null; render();
  };
  var mechRepeatYes = $("#mech-repeat-yes");
  if (mechRepeatYes) mechRepeatYes.onclick = function () {
    if (!mech.pendingRepeat) return;
    mech.pendingRepeat.confirmed = true;
    var btn = document.querySelector('[data-mech-pick="' +
      mech.pendingRepeat.brotherId + '"]');
    if (btn) btn.click();
  };
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-mech-pick]"), function (btn) {
      btn.onclick = function () {
        if (!mech.picker) return;
        var brotherId = Number(btn.getAttribute("data-mech-pick"));
        var brother = brotherById(brotherId);
        if (!brother) return;
        var events = allSpecialEvents();
        var weeks = mechanicalWeeks(events);
        var week = null;
        weeks.forEach(function (w) {
          if (w.id === mech.picker.weekId) week = w;
        });
        if (!week) return;
        var displayCurrent = mechanicalDisplayNames(weeks, events)[
          mechKey(week.id, mech.picker.day, mech.picker.slotKey)];
        if (displayCurrent && displayCurrent.brotherId === brotherId) {
          mech.picker = null; mech.error = "";
          mech.pendingRepeat = null; render(); return;
        }
        var confirmed = mech.pendingRepeat &&
          mech.pendingRepeat.brotherId === brotherId &&
          mech.pendingRepeat.confirmed;
        if (!confirmed && !isMechPrayerSlot(mech.picker.slotKey)) {
          var displayNow = mechanicalDisplayNames(weeks, events);
          var currentNow = displayNow[mechKey(week.id,
            mech.picker.day, mech.picker.slotKey)];
          var whereNow = weekUsageWhere(week, brotherId,
            { kind: "mech", day: mech.picker.day,
              slotKey: mech.picker.slotKey })
            .filter(function (where) {
              return where.indexOf("Oração inicial") !== 0 &&
                where.indexOf("Oração final") !== 0;
            });
          if (whereNow.length &&
              !(currentNow && currentNow.brotherId === brotherId)) {
            mech.pendingRepeat = { brotherId: brotherId,
              brotherName: brother.name, where: whereNow,
              confirmed: false };
            render(); return;
          }
        }
        mech.pendingRepeat = null;
        /* As mesmas travas da lista, conferidas de novo ao gravar:
           quem não pode nem aparece, e se algum caminho antigo
           tentar, avisa sem salvar. */
        if (isBlockedFromMechDay(mech.picker.day, brother.name)) {
          mech.error = "Alerta: esse irmão não pode ser designado " +
            "na reunião de final de semana. Marcel Silvério não " +
            "pode ser designado em nenhuma função da segunda " +
            "reunião da semana. Escolha outro irmão. Nada foi salvo.";
          render(); return;
        }
        if (mech.picker.slotKey === "leitor-a-sentinela") {
          var bookReader = bookStudyReaderOfWeek(week);
          if (bookReader && bookReader.brotherId === brotherId) {
            mech.error = "Alerta: " + brother.name + " já é o " +
              "Leitor do Estudo de Livro desta semana, e o Leitor " +
              "de A Sentinela não pode ser o mesmo irmão. Escolha " +
              "outro irmão. Nada foi salvo.";
            render(); return;
          }
        }
        ensureDataShape(data);
        data.mechanical = data.mechanical.filter(function (a) {
          return !(a.weekId === mech.picker.weekId &&
            a.day === mech.picker.day &&
            a.slotKey === mech.picker.slotKey);
        });
        data.mechanical.push({ weekId: mech.picker.weekId,
          weekKey: week.weekKey, day: mech.picker.day,
          slotKey: mech.picker.slotKey, brotherId: brotherId,
          brotherName: brother.name });
        mech.picker = null; mech.error = ""; mech.pendingRepeat = null;
        mutateAndSave();
      };
    });
}
