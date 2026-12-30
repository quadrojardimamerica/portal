/* ===== Nossa Vida e Ministério Cristão (arquivo próprio) =====
   Aba separada em arquivo próprio em 28/12/2026, melhoria nº 9
   (um código para cada aba, passo a passo), a pedido de Camargo,
   sem mudar a tela, os textos, as permissões nem os dados.

   Este arquivo guarda as folhas da reunião de meio de semana:
   mês da semana pelo critério de Camargo, listas de quem pode
   fazer cada parte (aptidão azul no Cadastro), rodízio,
   designação automática em rascunho editável, contagem do ano,
   folha manual e limpar mês com confirmação dupla. Adriano
   designa aqui de verdade; Camargo também. Os dados continuam
   em data.weeks, na mesma tabela de sempre, salvando pelo
   saveData() do núcleo. A Designação Mecânica lê estas folhas
   para não repetir irmão na mesma semana.

   O que continua compartilhado no index.html (núcleo): login e
   permissões, data e saveData(), ui.nvmc, esc(), $(),
   canEdit(), render(), as janelinhas e a impressão/PDF com
   S-89-T. Este arquivo só é chamado depois que o núcleo
   carregou; nada aqui roda sozinho ao abrir a página. */

/* ----- Nossa Vida e Ministério Cristão ----- */
/* Mês da semana, pelo critério de Camargo (24/12/2026): vale o mês
   da segunda-feira em que a semana começa, mesmo que ela termine no
   mês seguinte. É este critério que agrupa as reuniões em Nossa Vida
   e Ministério Cristão e na Designação Mecânica: a semana de 28 de
   dezembro de 2026 a 3 de janeiro de 2027 é de dezembro; janeiro de
   2027 tem 4 reuniões; a de 29 de março a 4 de abril é de março; e a
   de 26 de abril a 2 de maio é de abril. */
function monthKeyOfWeek(weekKey) {
  return String(weekKey || "").slice(0, 7);
}
/* Folhas de verdade: semana sem nenhuma parte (a da Celebração, que
   existe só para a Designação Mecânica) não vira folha aqui. */
function sheetWeeks() {
  return (data ? data.weeks : []).filter(function (w) {
    return w.parts && w.parts.length > 0;
  }).slice().sort(function (a, b) {
    return a.weekKey < b.weekKey ? -1 : a.weekKey > b.weekKey ? 1 : 0;
  });
}
/* Mês da folha, com nome e cor: janeiro de 2027 é o azul, e cada mês
   seguinte anda uma cor na sequência, sem repetir a do mês anterior. */
function meetingMonth(key) {
  var bits = String(key).split("-");
  var year = Number(bits[0]) || 2027, month = Number(bits[1]) || 1;
  var offset = year * 12 + (month - 1) - 2027 * 12;
  var color = MONTH_COLORS[
    ((offset % MONTH_COLORS.length) + MONTH_COLORS.length) %
      MONTH_COLORS.length];
  return { key: key,
    label: (MONTH_NAMES[month - 1] || "") + " de " + year,
    printColor: color.printColor, darkColor: color.darkColor };
}
function meetingMonths() {
  /* Dezembro de 2026 fora do topo (Camargo, 24/12/2026): já foi
     designado no outro programa. A semana de 28 de dezembro continua
     guardada nos dados — a Designação Mecânica e o rodízio leem
     dela — só o botão do mês sai desta tela. */
  var keys = {};
  sheetWeeks().forEach(function (w) {
    var k = monthKeyOfWeek(w.weekKey);
    if (k !== "2026-12") keys[k] = true;
  });
  return Object.keys(keys).sort().map(meetingMonth);
}
function monthStyle(month) {
  return "--month-color:" + month.printColor +
    ";--month-color-dark:" + month.darkColor;
}
function roomLabel(room) {
  for (var i = 0; i < ROOMS.length; i++)
    if (ROOMS[i].key === room) return ROOMS[i].label;
  return room;
}
function partHasRoom(part) {
  return part.section === "faca" || part.eligibility === "leitura-biblia";
}
function roomNames(part, room) {
  if (room === "sala-b")
    return { slot1Id: part.brotherBId, slot1Name: part.brotherBName,
      slot2Id: part.brotherB2Id, slot2Name: part.brotherB2Name };
  if (room === "sala-c")
    return { slot1Id: part.brotherCId, slot1Name: part.brotherCName,
      slot2Id: part.brotherC2Id, slot2Name: part.brotherC2Name };
  return { slot1Id: part.brotherId, slot1Name: part.brotherName,
    slot2Id: part.brother2Id, slot2Name: part.brother2Name };
}
function setRoomName(part, room, slot, brotherId) {
  if (room === "sala-b") {
    if (slot === 2) part.brotherB2Id = brotherId; else part.brotherBId = brotherId;
    part.salaBEnabled = true;
  } else if (room === "sala-c") {
    if (slot === 2) part.brotherC2Id = brotherId; else part.brotherCId = brotherId;
    part.salaCEnabled = true;
  } else {
    if (slot === 2) part.brother2Id = brotherId; else part.brotherId = brotherId;
  }
  syncNames();
}
function extraRoomOpen(part, room) {
  var names = roomNames(part, room);
  return (room === "sala-b" ? part.salaBEnabled : part.salaCEnabled) ||
    names.slot1Id != null || names.slot2Id != null;
}
function aptitudeLabel(eligibility) {
  if (eligibility === "anciao") return "Ancião";
  for (var i = 0; i < APTITUDES.length; i++)
    if (APTITUDES[i].key === eligibility) return APTITUDES[i].label;
  return eligibility;
}
function partTitle(part) {
  return (part.number != null ? part.number + ". " : "") + part.title +
    (part.role ? " — " + part.role : "") +
    (part.minutes != null ? " (" + esc(part.minutes) + " min)" : "");
}
function partAssignmentLabel(part, slot, room) {
  var person = part.section === "faca"
    ? (slot === 1 ? ", como Irmão/Irmã" : ", como Ajudante") : "";
  var local = room === "salao-principal" ? "" : ", na " + roomLabel(room);
  return (part.number != null ? part.number + ". " : "") + part.title +
    (part.role ? " — " + part.role : "") + person + local;
}
/* Regras do S-38-T junto com a etiqueta em azul: Leitura da Bíblia só
   irmãos; Tesouros, Joias espirituais, Nossa Vida Cristã e Dirigente
   do Estudo só anciãos e servos qualificados; Necessidades locais só
   anciãos; O que você diria? e Consideração só presidente, ancião ou
   servo qualificado; Presidente ancião. Servo só aparece com o
   botãozinho dos servos ligado naquela parte. */
function partRule(part) {
  if (part.partKey === "presidente") return "presidente";
  if (part.eligibility === "leitura-biblia") return "leitura-so-irmaos";
  if (part.title === "Necessidades locais") return "so-anciao";
  if (part.title === "O que você diria?" ||
      part.title.toLowerCase().indexOf("consideração") >= 0) return "consideracao";
  if (["tesouros", "joias-espirituais", "nossa-vida-crista",
      "dirigente-estudo-livro"].indexOf(part.eligibility) >= 0)
    return "anciao-ou-servo";
  return "normal";
}
function partHasServosToggle(part) {
  var rule = partRule(part);
  return rule === "presidente" || rule === "anciao-ou-servo" || rule === "consideracao";
}
function eligibleBrothers(part, allowedSex, presidentId) {
  var rule = partRule(part);
  function isElder(b) { return b.sexo === "irmao" && (b.privileges || []).indexOf("anciao") >= 0; }
  function isServo(b) { return b.sexo === "irmao" && (b.privileges || []).indexOf("servo") >= 0; }
  var list = data.brothers.filter(function (b) {
    if (part.eligibility !== "anciao" &&
        (b.aptitudes || []).indexOf(part.eligibility) < 0) return false;
    if (rule === "presidente" || rule === "anciao-ou-servo")
      return isElder(b) || (part.servosEnabled && isServo(b));
    if (rule === "leitura-so-irmaos") return b.sexo === "irmao";
    if (rule === "so-anciao") return isElder(b);
    if (rule === "consideracao")
      return isElder(b) || (part.servosEnabled && isServo(b)) || b.id === presidentId;
    return true;
  });
  var bySex = part.section === "faca" && !part.sistersAllowed
    ? list.filter(function (b) { return b.sexo === "irmao"; })
    : allowedSex
      ? list.filter(function (b) { return b.sexo === allowedSex; })
      : list;
  return bySex.slice().sort(function (a, b) {
    return String(a.name).localeCompare(String(b.name), "pt-BR");
  });
}
/* Rodízio: quem já foi designado naquela parte, na sequência das
   reuniões até a folha aberta, fica em vermelho no topo, só como
   aviso; depois os verdes, que ainda não participaram e são a
   prioridade. Quando todos tiverem sido designados, zera e recomeça. */
function rotationBrothers(part, weekKey, allowedSex) {
  var week = null;
  data.weeks.forEach(function (w) { if (w.weekKey === weekKey) week = w; });
  var presidentId = null;
  if (week) week.parts.forEach(function (p) {
    if (p.partKey === "presidente") presidentId = p.brotherId;
  });
  var eligible = eligibleBrothers(part, allowedSex, presidentId);
  if (!eligible.length) return [];
  var eligibleIds = {};
  eligible.forEach(function (b) { eligibleIds[b.id] = true; });
  var weekIndex = -1;
  data.weeks.forEach(function (w, i) { if (w.weekKey === weekKey) weekIndex = i; });
  var sequence = weekIndex >= 0 ? data.weeks.slice(0, weekIndex + 1) : data.weeks;
  var used = {}, usedCount = 0;
  sequence.forEach(function (w) {
    w.parts.forEach(function (p) {
      if (p.eligibility !== part.eligibility) return;
      [p.brotherId, p.brother2Id, p.brotherBId, p.brotherB2Id,
       p.brotherCId, p.brotherC2Id].forEach(function (id) {
        if (id == null || !eligibleIds[id] || used[id]) return;
        used[id] = true; usedCount++;
        if (usedCount === eligible.length) { used = {}; usedCount = 0; }
      });
    });
  });
  var entries = eligible.map(function (b) {
    return { brother: b, alreadyUsed: !!used[b.id] };
  });
  return entries.filter(function (e) { return e.alreadyUsed; })
    .concat(entries.filter(function (e) { return !e.alreadyUsed; }));
}
function inMeetingIds(week) {
  var ids = {};
  week.parts.forEach(function (p) {
    if (p.eligibility === "oracao") return;
    ROOMS.forEach(function (r) {
      var names = roomNames(p, r.key);
      if (names.slot1Id != null) ids[names.slot1Id] = true;
      if (names.slot2Id != null) ids[names.slot2Id] = true;
    });
  });
  return ids;
}

/* Quem já está nesta semana, nas duas designações (Camargo,
   26/12/2026): Nossa Vida e Ministério Cristão (parte e ajudante,
   todas as salas) e Designação Mecânica (nome que aparece na
   escala, manual ou automático). Quem ainda não foi usado na
   semana vem primeiro nas listas; quem já está nela vem no fim,
   marcado "já nesta semana", e escolher essa pessoa pede Sim/Não
   dizendo onde ela já está — repetir bem raro, sem proibir. A
   Oração nunca conflita, dos dois lados: quem só fez oração não
   entra nesta conta; as travas das duas orações são à parte. */
function mechanicalDisplayForWeek(week) {
  var events = allSpecialEvents();
  var weeks = mechanicalWeeks(events);
  return mechanicalDisplayNames(weeks, events);
}
function weekUsage(week, exclude) {
  var usage = {};
  function add(id, where) {
    if (id == null) return;
    if (!usage[id]) usage[id] = [];
    if (usage[id].indexOf(where) < 0) usage[id].push(where);
  }
  (week.parts || []).forEach(function (part) {
    if (part.eligibility === "oracao") return;
    ROOMS.forEach(function (r) {
      var names = roomNames(part, r.key);
      [{ slot: 1, id: names.slot1Id },
       { slot: 2, id: names.slot2Id }].forEach(function (e) {
        if (part.section !== "faca" && e.slot === 2) return;
        if (exclude && exclude.kind === "nvmc" &&
            exclude.partId === part.id && exclude.slot === e.slot &&
            exclude.room === r.key) return;
        add(e.id, partAssignmentLabel(part, e.slot, r.key));
      });
    });
  });
  var display = mechanicalDisplayForWeek(week);
  mechDaysForWeek(week).forEach(function (day) {
    day.slots.forEach(function (slot) {
      if (isMechPrayerSlot(slot.key)) return;
      if (exclude && exclude.kind === "mech" &&
          exclude.day === day.key && exclude.slotKey === slot.key)
        return;
      var shown = display[mechKey(week.id, day.key, slot.key)];
      if (shown) add(shown.brotherId,
        slot.label + " (" + day.label.toLowerCase() +
        ", Designação Mecânica)");
    });
  });
  return usage;
}
function weekUsageWhere(week, brotherId, exclude) {
  var usage = weekUsage(week, exclude);
  return usage[brotherId] || [];
}
function openWeek() {
  var found = null;
  (data ? data.weeks : []).forEach(function (w) {
    if (w.weekKey === ui.nvmc.weekKey) found = w;
  });
  return found;
}
function openMonth() {
  var found = null;
  meetingMonths().forEach(function (m) {
    if (m.key === ui.nvmc.monthKey) found = m;
  });
  return found;
}
function monthWeeks(monthKey) {
  return sheetWeeks().filter(function (w) {
    return monthKeyOfWeek(w.weekKey) === monthKey;
  });
}
function partById(week, partId) {
  var found = null;
  week.parts.forEach(function (p) { if (p.id === partId) found = p; });
  return found;
}

/* Calendário de Eventos Especiais mora em calendario.js
   (arquivo próprio, separado em 28/12/2026, melhoria nº 9).
   A chamada continua igual: renderCalendario() e
   wireCalendario(). As datas dos eventos especiais também
   moram lá e as outras abas continuam consultando. */

function renderRules() {
  if (!ui.nvmc.showRules) return "";
  return '<div class="rules"><h2>Regras combinadas</h2><ul>' +
    "<li><strong>Mês da semana:</strong> a semana conta como do mês em " +
    "que ela começa, na segunda-feira, mesmo terminando no mês seguinte. " +
    "A semana de 28 de dezembro de 2026 a 3 de janeiro de 2027 é de " +
    "dezembro de 2026; a de 29 de março a 4 de abril é de março; e a de " +
    "26 de abril a 2 de maio é de abril. A semana não aparece nos dois " +
    "meses. Assim, janeiro, fevereiro, março e abril de 2027 têm 4 " +
    "reuniões cada um.</li>" +
    '<li><strong>Rodízio:</strong> nas listas de nomes, quem já foi designado ' +
    'naquela parte fica em <span class="c-red">vermelho</span> e vai para o topo ' +
    "da lista, em ordem alfabética entre os vermelhos, só para mostrar que já " +
    "foi designado — vermelho não é prioridade. Depois vêm os " +
    '<span class="c-green">verdes</span>, que ainda não participaram, também ' +
    "em ordem alfabética, e o verde é a prioridade na sequência. O rodízio " +
    "continua assim, em todos os campos, até todos ficarem vermelhos; quando " +
    "todos tiverem sido designados, zera tudo, todos voltam a ficar verdes e " +
    "o rodízio recomeça. A cor é só um aviso: se precisar, dá para escolher " +
    "em vermelho.</li>" +
    '<li><strong>Azul nesta reunião e nesta semana:</strong> quem já foi ' +
    'escolhido em alguma parte da reunião que está sendo preparada, ou já ' +
    'está nesta semana aqui ou na Designação Mecânica, aparece em ' +
    '<span class="c-blue">azul</span>, para não clicar de novo sem ' +
    "perceber — quem está marcado já nesta semana nunca aparece em " +
    "verde.</li>" +
    "<li><strong>Já nesta semana:</strong> nas duas designações, quem " +
    "ainda não foi usado na semana vem primeiro na lista; quem já " +
    "está nela — aqui ou na Designação Mecânica, parte ou ajudante " +
    "— vem no fim, em azul, marcado <strong>já nesta semana</strong>. " +
    "Escolher essa pessoa pede <strong>Sim</strong> ou " +
    "<strong>Não</strong>, dizendo onde ela já está. Repetir na " +
    "mesma semana é para ser bem raro, sem proibir.</li>" +
    "<li><strong>Designação automática:</strong> botão manual " +
    "dentro do aplicativo, ao abrir o mês. Ele preenche o mês " +
    "olhando <strong>todos os meses anteriores</strong> já " +
    "designados, com peso maior para o mais recente, respeitando " +
    "a etiqueta em azul/vermelha e o S-38-T, em rodízio para " +
    "fechar o ano com todos trabalhando mais ou menos igual. É " +
    "<strong>rascunho editável</strong>: trocar ou limpar qualquer " +
    "nome depois, como hoje. Mês sem designação mostra o botão " +
    "grande, que pergunta <strong>você tem certeza que quer " +
    "designar automático? Sim ou Não</strong>. Mês já designado " +
    "não mostra o botão grande: fica só o botão discreto " +
    "<strong>Refazer designação automática</strong> no fim da " +
    "fileira, com confirmação duas vezes, e a opção de " +
    "preencher só os campinhos vazios sem apagar nomes.</li>" +
    "<li><strong>Contagem do ano:</strong> botão manual que mostra " +
    "quantas vezes cada irmão e cada irmã trabalharam no ano, por " +
    "função, juntando as duas designações, ajudante contando " +
    "igual. As designações ficam guardadas o ano inteiro; apagar " +
    "ano anterior é botão manual com confirmação, nunca " +
    "automático.</li>" +
    "<li><strong>Sem internet:</strong> depois de aberto ou " +
    "instalado, o aplicativo abre sem internet com a última cópia " +
    "guardada neste aparelho; o que for mexido fica guardado aqui " +
    "e sincroniza sozinho quando a internet voltar, sem perder " +
    "designação. Tudo é botão manual dentro do aplicativo, sem " +
    "depender de ninguém.</li>" +
    "<li><strong>Repetir irmão na mesma reunião:</strong> se o irmão já está " +
    "em outra parte da mesma folha, aparece a pergunta com <strong>Sim</strong> " +
    "e <strong>Não</strong>. Sim preenche; Não volta para escolher outro nome.</li>" +
    "<li><strong>Oração com outra parte:</strong> quem está na Oração inicial " +
    "ou final pode aparecer em outra parte da folha sem a pergunta e sem " +
    "marca, e quem já está numa parte pode ser designado para a oração sem " +
    "a pergunta e sem marca. Só quem já está na outra oração aparece " +
    "marcado, porque o mesmo irmão não faz as duas.</li>" +
    "<li><strong>As duas orações se batem:</strong> o mesmo irmão não pode " +
    "ficar na Oração inicial e na Oração final da mesma reunião. Ao tentar, " +
    "aparece “Este irmão não pode ser” e não deixa preencher. Aqui não tem " +
    "Sim para passar por cima.</li>" +
    "<li><strong>Faça Seu Melhor no Ministério:</strong> cada parte tem dois " +
    "campinhos: <strong>Irmão/Irmã</strong> e <strong>Ajudante</strong>. Na " +
    "folha impressa aparece só quem foi preenchido: se o Ajudante não for " +
    "preenchido, ele some da folha.</li>" +
    "<li><strong>Irmãs podem:</strong> em <strong>Iniciando conversas</strong>, " +
    "<strong>Cultivando o interesse</strong>, <strong>Fazendo discípulos</strong> " +
    "e <strong>Explicando suas crenças em demonstração</strong>, a lista mostra " +
    "<strong>irmãos e irmãs</strong> (valendo a etiqueta em azul no Cadastro). " +
    "Nas outras partes da seção — <strong>Discurso</strong>, <strong>Explicando " +
    "suas crenças em discurso</strong> e <strong>O que você diria?</strong> — " +
    "só os <strong>irmãos</strong>. O <strong>Ajudante é do mesmo sexo</strong> " +
    "de quem faz a parte. Nessas partes há botãozinhos <strong>Todos</strong>, " +
    "<strong>Só irmãos</strong> e <strong>Só irmãs</strong> para achar o nome " +
    "mais fácil; não saem na impressão.</li>" +
    "<li><strong>Quem pode fazer cada parte (S-38-T):</strong> a <strong>Leitura " +
    "da Bíblia</strong> é <strong>só para irmãos</strong>. <strong>Tesouros da " +
    "Palavra de Deus</strong> e <strong>Joias espirituais</strong> são só para " +
    "<strong>anciãos e servos ministeriais qualificados</strong>. <strong>Nossa " +
    "Vida Cristã</strong> também, e <strong>Necessidades locais</strong> é " +
    "<strong>só para anciãos</strong>. O <strong>Dirigente do Estudo Bíblico " +
    "de Congregação</strong> é ancião qualificado. <strong>O que você diria?" +
    "</strong> e as partes <strong>Consideração</strong> são só para o " +
    "<strong>presidente, ancião ou servo ministerial qualificado</strong>. O " +
    "<strong>Presidente</strong> é ancião. Continua valendo a etiqueta da " +
    "aptidão em azul no Cadastro, junto com o privilégio.</li>" +
    "<li><strong>Botãozinho dos servos:</strong> onde o documento diz " +
    "<strong>servo ministerial qualificado</strong>, ou <strong>se houver " +
    "poucos anciãos</strong>, há um botãozinho na lista daquela parte para " +
    "<strong>ligar ou desligar os servos</strong>. Ligado, os nomes dos servos " +
    "<strong>aparecem</strong>; desligado, <strong>desaparecem</strong>. Vem " +
    "<strong>desligado</strong>: quem decide quem é qualificado é " +
    "<strong>o irmão que designa</strong>. Desligar <strong>não apaga</strong> " +
    "nome já escolhido, e o botãozinho não sai na impressão.</li>" +
    "<li><strong>Sala B e Sala C:</strong> na <strong>Leitura da Bíblia</strong> " +
    "e em <strong>Faça Seu Melhor no Ministério</strong>, o <strong>Salão " +
    "principal</strong> já está, e há botãozinho para designar também a " +
    "<strong>Sala B</strong> e outro para a <strong>Sala C</strong>, abrindo " +
    "campinhos extras daquela sala. Na folha impressa saem só os nomes " +
    "designados, sem o local — Salão principal, Sala B e Sala C não " +
    "aparecem na impressão nem no PDF da folha.</li>" +
    "<li><strong>Papelzinho S-89-T:</strong> só a <strong>Leitura da Bíblia" +
    "</strong> e <strong>Faça Seu Melhor no Ministério</strong> preenchem a " +
    "folha de designação S-89-T. Em cada uma dessas partes há botãozinho para " +
    "<strong>ativar ou desativar</strong> o papelzinho, e em Faça Seu Melhor " +
    "no Ministério outro botãozinho, o das <strong>vias</strong>: vem marcado " +
    "<strong>duas vias</strong>, uma para o irmão ou irmã e outra para o " +
    "ajudante, e o papelzinho sai preenchido duas vezes em sequência; tocando " +
    "nele, deixa <strong>uma via só</strong>. A Leitura da Bíblia é uma via " +
    "só. <strong>Ancião ou servo ministerial não recebe S-89-T:</strong> " +
    "se ele for designado, a <strong>via dele não sai</strong>, sem apagar " +
    "o nome dele da folha. Em <strong>Faça Seu Melhor no Ministério</strong>, " +
    "se só um dos dois — o irmão ou irmã ou o ajudante — for ancião ou " +
    "servo ministerial, sai <strong>só a via do outro</strong>; se os dois " +
    "forem, <strong>não sai nenhuma via</strong> daquela parte. " +
    "Publicadores e os demais continuam recebendo normalmente. " +
    "No botão <strong>Imprimir S-89-T preenchido</strong>, os papelzinhos " +
    "das partes ativadas saem com Nome, Ajudante quando houver, Data só " +
    "do dia da reunião do meio de semana (sem o intervalo da semana: em " +
    "janeiro, nas quintas-feiras 7, 14, 21 e 28), Número da parte e Local marcado com tique, seis " +
    "por folha A4, com linha pontilhada e tesourinha para cortar. O arquivo " +
    "baixa já com o nome <strong>S-89-T</strong> seguido do mês, tipo " +
    "<strong>S-89-T fevereiro.pdf</strong>.</li>" +
    "<li><strong>S-38-T inteiro:</strong> o documento oficial <strong>Instruções " +
    "para a reunião Nossa Vida e Ministério Cristão</strong> fica no botãozinho " +
    "<strong>S-38-T</strong>, junto do botão Regras. Ele abre o PDF mesmo, " +
    "para leitura, sem alterar o conteúdo dele.</li>" +
    "<li><strong>Semana manual:</strong> quando sair apostila nova, dá para " +
    "colocar a semana <strong>manualmente</strong>, sem esperar ninguém " +
    "montar. Toque em <strong>Apostila no site</strong> para abrir a página " +
    "das apostilas numa aba nova e procurar a semana; depois volte e toque " +
    "em <strong>Colocar semana manual</strong> e copie da apostila a " +
    "segunda-feira, a leitura, os três cânticos, o título da parte 1, as " +
    "partes de Faça Seu Melhor no Ministério e as de Nossa Vida Cristã. " +
    "Presidente, Orações, Joias espirituais, Leitura da Bíblia e Estudo " +
    "bíblico de congregação entram sozinhos, a folha nova entra em branco " +
    "no mês em que a semana começa, com a cor do mês, já aberta para " +
    "designar, mesmo que a semana termine no mês seguinte. Se errar " +
    "algum título, é só colocar a mesma semana de novo: os títulos e tempos " +
    "são atualizados e os <strong>nomes já escolhidos continuam</strong>. " +
    "Quem designa nesta aba coloca semana manual; o botãozinho não " +
    "sai na impressão.</li>" +
    "<li><strong>Limpar a reunião:</strong> em cada folha aberta há um botão " +
    "discreto, como <strong>Limpar Primeira reunião</strong>, para apagar " +
    "<strong>todas as designações só daquela reunião</strong>, com " +
    "<strong>confirmação</strong> antes. Não apaga o Cadastro nem as outras " +
    "reuniões, e <strong>não sai na impressão</strong>. Dentro de cada parte " +
    "de Faça Seu Melhor no Ministério há o botãozinho <strong>Limpar esta " +
    "parte</strong>, para desmarcar só o irmão ou irmã e o ajudante daquela " +
    "parte, destravando a lista do outro sexo.</li>" +
    "<li><strong>Limpar o mês inteiro:</strong> ao abrir o mês, junto " +
    "dos botões Visualizar/Baixar e Refazer, há o botão discreto " +
    "<strong>Limpar o mês inteiro</strong>, para apagar <strong>todos os " +
    "nomes designados só daquele mês</strong> de uma vez, com " +
    "<strong>confirmação duas vezes</strong> dizendo quantos nomes serão " +
    "apagados e que <strong>não tem volta</strong>. Não apaga o Cadastro " +
    "nem os outros meses; depois de limpar, o mês volta a mostrar o " +
    "botão grande <strong>Designação automática</strong>. Limpar o mês " +
    "também limpa a <strong>Designação Mecânica daquele mês junto, por " +
    "inteiro</strong> — a confirmação diz quantos nomes são da folha e " +
    "quantos são da mecânica. Janeiro de 2027 não é tocado na mecânica." +
    "</li>" +
    "<li><strong>Baixar todas as reuniões do mês:</strong> ao abrir o " +
    "mês, antes das reuniões semanais, há um botão discreto com esse " +
    "nome. Ele baixa um <strong>PDF único</strong>, com uma " +
    "<strong>folha A4 por reunião</strong> do mês, na ordem, com os " +
    "nomes designados, no mesmo padrão da folha individual — sem " +
    "precisar entrar reunião por reunião. O arquivo baixa já com o nome " +
    "<strong>Nossa Vida e Ministério Cristão</strong> seguido do mês, tipo " +
    "<strong>Nossa Vida e Ministério Cristão fevereiro.pdf</strong>. " +
    "O botão individual continua dentro de cada reunião. Junto dele há " +
    "o botão <strong>Baixar todas as S-89-T do mês</strong>: ele baixa " +
    "um <strong>PDF único</strong> com todas as <strong>S-89-T já " +
    "preenchidas</strong> daquele mês, seis por folha A4, na ordem das " +
    "reuniões, com as mesmas regras dos papelzinhos de cada semana — só " +
    "Leitura da Bíblia e Faça Seu Melhor no Ministério, vias conforme " +
    "configurado, Sala B e Sala C quando houver, papelzinho desativado " +
    "fora, ancião ou servo ministerial sem via e data só do dia da " +
    "reunião do meio de semana, sem o intervalo da semana. " +
    "O arquivo baixa já com o nome " +
    "<strong>S-89-T</strong> seguido do mês, tipo " +
    "<strong>S-89-T fevereiro.pdf</strong>. Ao lado de cada botão de " +
    "baixar há o de <strong>visualizar</strong> — <strong>Visualizar " +
    "todas as reuniões do mês</strong> e <strong>Visualizar todas as " +
    "S-89-T do mês</strong> — que mostra o mesmo conteúdo na tela, " +
    "sem baixar nada, para conferir se está tudo certo antes; dentro " +
    "da visualização também há o botão de baixar.</li>" +
    "<li><strong>Ordem da folha:</strong> Presidente e Oração inicial no " +
    "começo, depois as partes da reunião, e a Oração final por último, depois " +
    "do Estudo bíblico de congregação.</li>" +
    "</ul></div>";
}
/* Formulário de colocar uma semana manualmente, olhando a apostila no
   site: segunda-feira, leitura, cânticos, título da parte 1, partes
   de Faça Seu Melhor no Ministério e partes de Nossa Vida Cristã.
   Presidente, Orações, Joias espirituais, Leitura da Bíblia e Estudo
   bíblico de congregação entram sozinhos. Se a semana já tiver folha,
   salvar atualiza os títulos e tempos mantendo os nomes já
   escolhidos. Só quem pode editar vê e usa o formulário. */
function defaultManualForm() {
  return { startDate: "", reading: "", openingSong: "", middleSong: "",
    closingSong: "", tesourosTitle: "", error: "",
    faca: [
      { title: "Iniciando conversas", minutes: "3", demonstracao: false },
      { title: "Cultivando o interesse", minutes: "4", demonstracao: false },
      { title: "Fazendo discípulos", minutes: "5", demonstracao: false }
    ],
    vida: [{ title: "", minutes: "15" }] };
}
function manualForm() {
  if (!ui.nvmc.manual) ui.nvmc.manual = defaultManualForm();
  return ui.nvmc.manual;
}
function weekExists(weekKey) {
  return (data ? data.weeks : []).some(function (w) {
    return w.weekKey === weekKey;
  });
}
function renderManualForm() {
  if (!canEditNvmc() || !ui.nvmc.showManual) return "";
  var f = manualForm();
  var already = f.startDate !== "" && weekExists(f.startDate);
  function textField(label, field, attrs) {
    return '<label class="field"><span>' + esc(label) + "</span>" +
      '<input data-manual-field="' + field + '" aria-label="' + esc(label) +
      '" value="' + esc(f[field]) + '" ' + (attrs || "") + "></label>";
  }
  var html = '<form class="manualform no-print" id="manual-form" ' +
    'aria-label="Colocar uma semana manualmente, olhando a apostila no site">' +
    "<h2>Colocar semana manual</h2>" +
    '<p class="dim">Primeiro toque em <strong>Apostila no site</strong>, ' +
    "procure a apostila e a semana. Depois volte para cá e copie da " +
    "apostila: a segunda-feira, a leitura, os cânticos e os títulos das " +
    "partes. Presidente, Orações, Joias espirituais, Leitura da Bíblia e " +
    "Estudo bíblico de congregação entram sozinhos, e a folha nova entra " +
    "em branco para designar.</p>" +
    '<div class="manual-grid">' +
    textField("Segunda-feira da semana", "startDate", 'type="date"') +
    textField("Leitura da semana", "reading",
      'type="text" maxlength="80" placeholder="Ex.: Ezequiel 40–41"') +
    textField("Cântico de abertura", "openingSong",
      'type="number" min="1" max="999" inputmode="numeric"') +
    textField("Cântico do meio", "middleSong",
      'type="number" min="1" max="999" inputmode="numeric"') +
    textField("Cântico de encerramento", "closingSong",
      'type="number" min="1" max="999" inputmode="numeric"') +
    textField("Título da parte 1 — Tesouros da Palavra de Deus",
      "tesourosTitle",
      'type="text" maxlength="160" placeholder="Como está na apostila"') +
    "</div>" +
    "<h3>Faça Seu Melhor no Ministério</h3>";
  f.faca.forEach(function (part, i) {
    var n = 4 + i;
    html += '<div class="manual-row">' +
      '<label class="field"><span>Parte ' + n + "</span>" +
      '<select data-manual-faca-title="' + i + '" aria-label="Tipo da parte ' +
      n + ' de Faça Seu Melhor no Ministério">';
    FACA_TITLES.forEach(function (title) {
      html += '<option value="' + esc(title) + '"' +
        (part.title === title ? " selected" : "") + ">" + esc(title) +
        "</option>";
    });
    html += "</select></label>" +
      '<label class="field minutes"><span>Minutos</span>' +
      '<input type="number" min="1" max="30" inputmode="numeric" ' +
      'data-manual-faca-minutes="' + i + '" aria-label="Minutos da parte ' +
      n + ' de Faça Seu Melhor no Ministério" value="' +
      esc(part.minutes) + '"></label>';
    if (part.title === "Explicando suas crenças") {
      html += '<label class="manual-demo">' +
        '<input type="checkbox" data-manual-faca-demo="' + i + '"' +
        (part.demonstracao ? " checked" : "") +
        "> É demonstração (irmãs podem)</label>";
    }
    if (f.faca.length > 1) {
      html += '<button type="button" class="btn small" ' +
        'data-manual-remove-faca="' + i + '" aria-label="Tirar a parte ' + n +
        ' de Faça Seu Melhor no Ministério">Tirar</button>';
    }
    html += "</div>";
  });
  if (f.faca.length < 6) {
    html += '<p><button type="button" class="btn small" ' +
      'id="manual-add-faca">+ Mais uma parte de Faça Seu Melhor</button></p>';
  }
  html += "<h3>Nossa Vida Cristã</h3>";
  f.vida.forEach(function (part, i) {
    var n = 4 + f.faca.length + i;
    html += '<div class="manual-row">' +
      '<label class="field"><span>Parte ' + n + " — título</span>" +
      '<input type="text" maxlength="160" data-manual-vida-title="' + i +
      '" aria-label="Título da parte ' + n + ' de Nossa Vida Cristã" ' +
      'placeholder="Como está na apostila" value="' + esc(part.title) +
      '"></label>' +
      '<label class="field minutes"><span>Minutos</span>' +
      '<input type="number" min="1" max="60" inputmode="numeric" ' +
      'data-manual-vida-minutes="' + i + '" aria-label="Minutos da parte ' +
      n + ' de Nossa Vida Cristã" value="' + esc(part.minutes) + '"></label>';
    if (f.vida.length > 1) {
      html += '<button type="button" class="btn small" ' +
        'data-manual-remove-vida="' + i + '" aria-label="Tirar a parte ' + n +
        ' de Nossa Vida Cristã">Tirar</button>';
    }
    html += "</div>";
  });
  if (f.vida.length < 6) {
    html += '<p><button type="button" class="btn small" ' +
      'id="manual-add-vida">+ Mais uma parte de Nossa Vida Cristã</button></p>';
  }
  html += '<p class="dim">Depois dessas vem o Estudo bíblico de ' +
    "congregação, com Dirigente e Leitor, que entra sozinho.</p>";
  if (already) {
    html += '<p class="notice" role="status">Já existe folha dessa semana. ' +
      "Salvando, os títulos e tempos são atualizados e os nomes já " +
      "escolhidos continuam.</p>";
  }
  if (f.error)
    html += '<p role="alert" class="errorbox">' + esc(f.error) + "</p>";
  html += '<p class="mt"><button type="submit" class="btn primary">' +
    (already ? "Atualizar esta semana" : "Colocar esta semana") +
    "</button></p></form>";
  return html;
}
/* Estrutura da folha a partir do formulário, na ordem e com a
   numeração da apostila. As irmãs podem em Iniciando conversas,
   Cultivando o interesse, Fazendo discípulos e Explicando suas
   crenças em demonstração; nas outras, só irmãos. */
function manualPartSeeds(f) {
  var parts = [
    { partKey: "presidente", section: "geral", number: null,
      title: "Presidente", role: null, minutes: null,
      eligibility: "anciao", sistersAllowed: false },
    { partKey: "oracao-inicial", section: "geral", number: null,
      title: "Oração inicial", role: null, minutes: null,
      eligibility: "oracao", sistersAllowed: false },
    { partKey: "oracao-final", section: "geral", number: null,
      title: "Oração final", role: null, minutes: null,
      eligibility: "oracao", sistersAllowed: false },
    { partKey: "parte-1", section: "tesouros", number: 1,
      title: f.tesourosTitle.trim(), role: null, minutes: 10,
      eligibility: "tesouros", sistersAllowed: false },
    { partKey: "parte-2", section: "tesouros", number: 2,
      title: "Joias espirituais", role: null, minutes: 10,
      eligibility: "joias-espirituais", sistersAllowed: false },
    { partKey: "parte-3", section: "tesouros", number: 3,
      title: "Leitura da Bíblia", role: null, minutes: 4,
      eligibility: "leitura-biblia", sistersAllowed: false }
  ];
  f.faca.forEach(function (part, i) {
    var n = 4 + i;
    parts.push({ partKey: "parte-" + n, section: "faca", number: n,
      title: part.title, role: null, minutes: Number(part.minutes),
      eligibility: "faca-seu-melhor",
      sistersAllowed: part.title === "Explicando suas crenças"
        ? !!part.demonstracao
        : ["Iniciando conversas", "Cultivando o interesse",
            "Fazendo discípulos"].indexOf(part.title) >= 0 });
  });
  var vidaStart = 4 + f.faca.length;
  f.vida.forEach(function (part, i) {
    var n = vidaStart + i;
    parts.push({ partKey: "parte-" + n, section: "vida", number: n,
      title: part.title.trim(), role: null, minutes: Number(part.minutes),
      eligibility: "nossa-vida-crista", sistersAllowed: false });
  });
  var estudo = vidaStart + f.vida.length;
  parts.push({ partKey: "parte-" + estudo + "-dirigente", section: "vida",
    number: estudo, title: "Estudo bíblico de congregação",
    role: "Dirigente", minutes: 30,
    eligibility: "dirigente-estudo-livro", sistersAllowed: false });
  parts.push({ partKey: "parte-" + estudo + "-leitor", section: "vida",
    number: estudo, title: "Estudo bíblico de congregação",
    role: "Leitor", minutes: 30,
    eligibility: "leitor-estudo-livro", sistersAllowed: false });
  return parts;
}
function manualWeekLabel(startDate) {
  var start = new Date(startDate + "T00:00:00");
  var end = new Date(start); end.setDate(end.getDate() + 6);
  var names = MONTH_NAMES.map(function (n) { return n.toLowerCase(); });
  if (start.getMonth() === end.getMonth())
    return start.getDate() + "–" + end.getDate() + " de " +
      names[start.getMonth()];
  return start.getDate() + " de " + names[start.getMonth()] + "–" +
    end.getDate() + " de " + names[end.getMonth()];
}
function wholeNumber(value, min, max) {
  var n = Number(value);
  return value !== "" && isFinite(n) && Math.floor(n) === n &&
    n >= min && n <= max;
}
function saveManualWeek() {
  var f = manualForm();
  function fail(message) { f.error = message; render(); }
  if (!canEditNvmc() || !data) return;
  if (!f.startDate)
    return fail("Escolha a segunda-feira da semana, como está na apostila.");
  var start = new Date(f.startDate + "T00:00:00");
  if (isNaN(start) ||
      f.startDate !== start.getFullYear() + "-" +
        ("0" + (start.getMonth() + 1)).slice(-2) + "-" +
        ("0" + start.getDate()).slice(-2))
    return fail("Essa data não existe. Confira a segunda-feira da semana.");
  if (start.getDay() !== 1)
    return fail("Essa data não é segunda-feira. Na apostila, a semana " +
      "começa na segunda-feira; confira a data e tente de novo.");
  if (monthKeyOfWeek(f.startDate) < "2026-12")
    return fail("As folhas aqui são de dezembro de 2026 para frente. " +
      "Confira a segunda-feira da semana.");
  if (!f.reading.trim())
    return fail("Coloque a leitura da semana, por exemplo Ezequiel 40–41.");
  if (!wholeNumber(f.openingSong, 1, 999) ||
      !wholeNumber(f.middleSong, 1, 999) ||
      !wholeNumber(f.closingSong, 1, 999))
    return fail("Coloque os três cânticos: abertura, meio e encerramento, " +
      "só com o número de cada um.");
  if (!f.tesourosTitle.trim())
    return fail("Coloque o título da parte 1 de Tesouros, como está na apostila.");
  if (f.faca.some(function (p) { return !wholeNumber(p.minutes, 1, 30); }))
    return fail("Coloque os minutos de cada parte de Faça Seu Melhor no Ministério.");
  if (f.vida.some(function (p) {
    return !p.title.trim() || !wholeNumber(p.minutes, 1, 60);
  }))
    return fail("Coloque o título e os minutos de cada parte de Nossa Vida Cristã.");
  var label = manualWeekLabel(f.startDate);
  var week = null;
  data.weeks.forEach(function (w) {
    if (w.weekKey === f.startDate) week = w;
  });
  var updated = !!week;
  if (!week) {
    var maxWeekId = 0;
    data.weeks.forEach(function (w) {
      if (w.id != null && w.id > maxWeekId) maxWeekId = w.id;
    });
    week = { id: maxWeekId + 1, weekKey: f.startDate, parts: [] };
    data.weeks.push(week);
  }
  week.label = label;
  week.reading = f.reading.trim();
  week.openingSong = Number(f.openingSong);
  week.middleSong = Number(f.middleSong);
  week.closingSong = Number(f.closingSong);
  /* Parte que já existia mantém o nome escolhido e os botãozinhos;
     só a estrutura da apostila é atualizada. O Dirigente e o Leitor
     do Estudo são reconhecidos pelo papel, mesmo se o número da
     parte mudar. Parte nova entra em branco. */
  var oldParts = week.parts.slice();
  var used = {};
  var maxPartId = 0;
  data.weeks.forEach(function (w) {
    w.parts.forEach(function (p) {
      if (p.id != null && p.id > maxPartId) maxPartId = p.id;
    });
  });
  week.parts = manualPartSeeds(f).map(function (seed, index) {
    var found = null;
    oldParts.forEach(function (p) {
      if (!found && !used[p.id] && p.partKey === seed.partKey) found = p;
    });
    if (!found && seed.role) {
      oldParts.forEach(function (p) {
        if (!found && !used[p.id] && p.role === seed.role &&
            p.title === seed.title) found = p;
      });
    }
    var part = found || {
      id: ++maxPartId, brotherId: null, brotherName: null,
      brother2Id: null, brother2Name: null,
      salaBEnabled: false, salaCEnabled: false,
      brotherBId: null, brotherBName: null,
      brotherB2Id: null, brotherB2Name: null,
      brotherCId: null, brotherCName: null,
      brotherC2Id: null, brotherC2Name: null,
      s89Enabled: true, s89Copies: seed.section === "faca" ? 2 : 1,
      servosEnabled: false
    };
    used[part.id] = true;
    part.partKey = seed.partKey;
    part.section = seed.section;
    part.number = seed.number;
    part.title = seed.title;
    part.role = seed.role;
    part.minutes = seed.minutes;
    part.eligibility = seed.eligibility;
    part.sistersAllowed = seed.sistersAllowed;
    part.sortOrder = index;
    return part;
  });
  /* As folhas ficam sempre na ordem das semanas, mesmo colocando uma
     semana manual fora de ordem. Cadastros e as outras semanas não
     são tocados; grava tudo na tabela portal_estado, como sempre. */
  data.weeks.sort(function (a, b) {
    return a.weekKey < b.weekKey ? -1 : a.weekKey > b.weekKey ? 1 : 0;
  });
  data.weeks.forEach(function (w, i) { w.sortOrder = i; });
  ui.nvmc.showManual = false;
  ui.nvmc.manual = null;
  ui.nvmc.monthKey = monthKeyOfWeek(week.weekKey);
  ui.nvmc.weekKey = week.weekKey;
  ui.nvmc.openSlot = null;
  ui.nvmc.manualNotice = updated
    ? "Folha de " + label + " atualizada, com os nomes já escolhidos mantidos."
    : "Folha de " + label + " colocada. Agora é só designar os nomes " +
      "nela, aqui embaixo.";
  mutateAndSave();
  var sheet = $(".sheet");
  if (sheet) sheet.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* Contagem do ano e designação automática (Camargo, 26/12/2026):
   as designações de janeiro a dezembro ficam guardadas o ano
   inteiro, sem apagar sozinho na virada; apagar ano anterior é
   botão manual com confirmação, só do Camargo. A contagem cruza
   Nossa Vida e Ministério Cristão e Designação Mecânica, por
   irmão e por função, ajudante contando igual, para fechar o ano
   com todos trabalhando mais ou menos igual. */
function designationYears() {
  var years = {};
  (data ? data.weeks : []).forEach(function (w) {
    years[String(w.weekKey).slice(0, 4)] = true;
  });
  return Object.keys(years).sort();
}
function yearCounts(year) {
  var byPerson = {};
  function add(id, fn) {
    if (id == null) return;
    if (!byPerson[id]) byPerson[id] = { total: 0, functions: {} };
    byPerson[id].total++;
    byPerson[id].functions[fn] =
      (byPerson[id].functions[fn] || 0) + 1;
  }
  var weeks = (data ? data.weeks : []).filter(function (w) {
    return String(w.weekKey).slice(0, 4) === String(year);
  });
  weeks.forEach(function (week) {
    (week.parts || []).forEach(function (part) {
      ROOMS.forEach(function (r) {
        var names = roomNames(part, r.key);
        add(names.slot1Id, part.section === "faca"
          ? "Faça Seu Melhor no Ministério"
          : aptitudeLabel(part.eligibility) === part.eligibility
            ? part.title : aptitudeLabel(part.eligibility));
        if (part.section === "faca")
          add(names.slot2Id, "Ajudante");
      });
    });
  });
  var events = allSpecialEvents();
  var allWeeks = mechanicalWeeks(events);
  var display = mechanicalDisplayNames(allWeeks, events);
  allWeeks.filter(function (w) {
    return String(w.weekKey).slice(0, 4) === String(year);
  }).forEach(function (week) {
    mechDaysForWeek(week).forEach(function (day) {
      day.slots.forEach(function (slot) {
        if (!isMechWeekendDay(day.key) &&
            isMechPrayerSlot(slot.key)) return;
        var shown = display[mechKey(week.id, day.key, slot.key)];
        if (shown) add(shown.brotherId, slot.label);
      });
    });
  });
  return byPerson;
}
function renderYearCount() {
  var nvmc = ui.nvmc;
  if (!nvmc.showYearCount) return "";
  var years = designationYears();
  var year = nvmc.yearCountYear ||
    years[years.length - 1] || String(new Date().getFullYear());
  var counts = yearCounts(year);
  var rows = (data ? data.brothers : []).map(function (b) {
    var c = counts[b.id] || { total: 0, functions: {} };
    var fns = Object.keys(c.functions).sort().map(function (fn) {
      return fn + ": " + c.functions[fn];
    }).join(" · ");
    return { brother: b, total: c.total, fns: fns };
  }).sort(function (a, b) {
    return b.total - a.total ||
      String(a.brother.name).localeCompare(
        String(b.brother.name), "pt-BR");
  });
  var currentYear = String(new Date().getFullYear());
  var previousYears = years.filter(function (y) {
    return y < currentYear;
  });
  var html = '<div class="modal-back" data-modal-back="yearcount">' +
    '<div class="modal wide" role="dialog" aria-modal="true" ' +
    'aria-labelledby="contagem-ano-titulo">' +
    '<div class="rowflex" style="justify-content:space-between">' +
    '<h2 id="contagem-ano-titulo" style="margin:0">Contagem do ano</h2>' +
    '<button type="button" class="btn small" id="year-count-close">' +
    "Fechar</button></div>" +
    '<p class="dim">Quantas vezes cada irmão e cada irmã ' +
    "trabalharam no ano, juntando Nossa Vida e Ministério " +
    "Cristão e Designação Mecânica. Ajudante conta igual. O " +
    "objetivo é fechar o ano com todos trabalhando mais ou menos " +
    "igual — variação pequena é normal.</p>" +
    '<div class="rowflex" role="group" aria-label="Ano da contagem">' +
    years.map(function (y) {
      return '<button type="button" class="filterbtn" ' +
        'data-year-count="' + esc(y) + '" aria-pressed="' +
        (y === year) + '">' + esc(y) + "</button>";
    }).join("") + "</div>" +
    '<div class="picklist" style="margin-top:.8rem">' +
    rows.map(function (r) {
      return '<div class="pickperson"><span><span class="pname">' +
        esc(r.brother.name) + '</span>' +
        (r.fns ? '<span class="ppriv">' + esc(r.fns) + "</span>"
          : '<span class="ppriv">Ainda não trabalhou neste ano</span>') +
        '</span><span class="badge ' +
        (r.total === 0 ? "red" : "green") + '">' + r.total +
        (r.total === 1 ? " vez" : " vezes") + "</span></div>";
    }).join("") + "</div>";
  if (canEdit() && previousYears.length) {
    html += '<div class="panel" style="margin-top:1rem">' +
      "<p><b>Virada do ano:</b> nada apaga sozinho. Se quiser " +
      "apagar as designações de um ano anterior, é botão manual, " +
      "com confirmação.</p>" +
      previousYears.map(function (y) {
        return '<button type="button" class="btn small danger" ' +
          'data-delete-year="' + esc(y) + '">Apagar designações de ' +
          esc(y) + "</button> ";
      }).join("") + "</div>";
  }
  return html + "</div></div>";
}
function deleteYearDesignations(year) {
  if (!canEdit() || !data) return;
  var weekIds = {};
  data.weeks = data.weeks.filter(function (w) {
    var drop = String(w.weekKey).slice(0, 4) === String(year);
    if (drop) weekIds[w.id] = true;
    return !drop;
  });
  ensureDataShape(data);
  data.mechanical = data.mechanical.filter(function (a) {
    return !weekIds[a.weekId] &&
      String(a.weekKey || "").slice(0, 4) !== String(year);
  });
  ui.nvmc.confirmDeleteYear = null;
  ui.nvmc.yearCountYear = null;
  ui.nvmc.weekKey = null; ui.nvmc.openSlot = null;
  mutateAndSave();
}
/* Designação automática do mês (botão manual dentro do aplicativo,
   sem depender de ninguém): olha todos os meses anteriores já
   designados, com peso maior para o mais recente, respeita
   aptidão em azul/vermelha e S-38-T, evita repetir na mesma
   semana (aqui e na mecânica) e procura fechar o ano com todos
   trabalhando mais ou menos igual. É rascunho totalmente
   editável: trocar ou limpar qualquer nome depois, como hoje.
   Mês sem designação: botão grande com pergunta Sim/Não.
   Mês já designado: sem botão grande, só refazer discreto
   no fim da fileira, confirmação duas vezes e opção de
   preencher só os vazios. Janeiro real do irmão Adriano não
   é tocado sem essas confirmações. */
function monthHasNames(weeks) {
  return weeks.some(function (w) { return sheetCounts(w).filled > 0; });
}
function monthNameCount(weeks) {
  return weeks.reduce(function (sum, w) {
    return sum + sheetCounts(w).filled;
  }, 0);
}
/* Limpar o mês inteiro (Camargo, 26/12/2026): botão discreto
   junto de Visualizar/Baixar e Refazer, confirmação duas vezes
   dizendo quantos nomes e sem volta; limpa só aquele mês, sem
   tocar nos outros nem no Cadastro. Depois o mês volta a
   mostrar o botão grande Designação automática. */
function clearMonth(monthKey) {
  if (!canEditNvmc() || !data) return;
  var weeks = monthWeeks(monthKey);
  if (!weeks.length) return;
  var count = monthNameCount(weeks);
  /* Limpar a folha limpa a mecânica do mês junto, por inteiro
     (Camargo, 26/12/2026), não só as orações espelhadas.
     Janeiro de 2027 fica intacto na mecânica. */
  var mechCount = monthKey >= "2027-02"
    ? clearMechanicalMonth(monthKey, false) : 0;
  weeks.forEach(clearWeek);
  ui.nvmc.confirmClearMonth = null;
  ui.nvmc.confirmClearMonthStep = null;
  ui.nvmc.openSlot = null;
  var month = meetingMonth(monthKey);
  ui.nvmc.autoNotice = (month ? month.label : "Mês") +
    " limpo: " + count + " nome(s) da folha e " + mechCount +
    " nome(s) da mecânica apagado(s). O mês voltou a ficar " +
    "vazio, pronto para designar de novo.";
  mutateAndSave();
}
function autoDesignateMonth(monthKey, onlyEmpty) {
  if (!canEditNvmc() || !data) return;
  var weeks = monthWeeks(monthKey);
  if (!weeks.length) return;
  var monthStart = monthKey + "-01";
  var history = {};
  function addHistory(id, fn, weight) {
    if (id == null) return;
    if (!history[id]) history[id] = { total: 0, functions: {} };
    history[id].total += weight;
    history[id].functions[fn] =
      (history[id].functions[fn] || 0) + weight;
  }
  function monthsAgo(weekKey) {
    var a = String(weekKey).split("-").map(Number);
    var b = monthKey.split("-").map(Number);
    return Math.max(0, (b[0] - a[0]) * 12 + (b[1] - a[1]));
  }
  (data.weeks || []).filter(function (w) {
    return w.weekKey < monthStart;
  }).forEach(function (week) {
    var weight = Math.pow(0.6, monthsAgo(week.weekKey));
    (week.parts || []).forEach(function (part) {
      ROOMS.forEach(function (r) {
        var names = roomNames(part, r.key);
        addHistory(names.slot1Id, part.eligibility, weight);
        if (part.section === "faca")
          addHistory(names.slot2Id, "ajudante", weight);
      });
    });
  });
  var events = allSpecialEvents();
  var allWeeks = mechanicalWeeks(events);
  var display = mechanicalDisplayNames(allWeeks, events);
  allWeeks.filter(function (w) {
    return w.weekKey < monthStart;
  }).forEach(function (week) {
    var weight = Math.pow(0.6, monthsAgo(week.weekKey));
    mechDaysForWeek(week).forEach(function (day) {
      day.slots.forEach(function (slot) {
        var shown = display[mechKey(week.id, day.key, slot.key)];
        if (shown) addHistory(shown.brotherId, slot.aptitude, weight);
      });
    });
  });
  if (!onlyEmpty) {
    /* Limpa só os nomes do mês aberto, mantendo folhas e botãozinhos. */
    weeks.forEach(function (week) {
      week.parts.forEach(function (part) {
        part.brotherId = null; part.brother2Id = null;
        part.brotherBId = null; part.brotherB2Id = null;
        part.brotherCId = null; part.brotherC2Id = null;
      });
    });
    syncNames();
  } else {
    /* Preencher só os vazios: quem já está no mês conta no
       histórico, para o rodízio não sobrecarregar ninguém. */
    weeks.forEach(function (week) {
      week.parts.forEach(function (part) {
        ROOMS.forEach(function (r) {
          var names = roomNames(part, r.key);
          addHistory(names.slot1Id, part.eligibility, 2);
          if (part.section === "faca")
            addHistory(names.slot2Id, "ajudante", 2);
        });
      });
    });
  }
  var filled = 0, blank = 0;
  weeks.forEach(function (week) {
    var mechUsage = {};
    mechDaysForWeek(week).forEach(function (day) {
      day.slots.forEach(function (slot) {
        if (isMechPrayerSlot(slot.key)) return;
        var shown = display[mechKey(week.id, day.key, slot.key)];
        if (shown) mechUsage[shown.brotherId] = true;
      });
    });
    var usedWeek = {};
    Object.keys(mechUsage).forEach(function (id) {
      usedWeek[id] = true;
    });
    var presidentId = null;
    if (onlyEmpty) {
      week.parts.forEach(function (part) {
        if (part.eligibility === "oracao") return;
        ROOMS.forEach(function (r) {
          var names = roomNames(part, r.key);
          if (names.slot1Id != null) usedWeek[names.slot1Id] = true;
          if (names.slot2Id != null) usedWeek[names.slot2Id] = true;
        });
        if (part.partKey === "presidente" && part.brotherId != null)
          presidentId = part.brotherId;
      });
    }
    week.parts.forEach(function (part) {
      var slots = part.section === "faca" ? [1, 2] : [1];
      slots.forEach(function (slot) {
        if (onlyEmpty &&
            (slot === 1 ? part.brotherId : part.brother2Id) != null)
          return;
        var otherSex = null;
        if (part.section === "faca") {
          var otherId = slot === 1 ? part.brother2Id : part.brotherId;
          var other = otherId != null ? brotherById(otherId) : null;
          if (other) otherSex = other.sexo;
        }
        var fn = slot === 2 ? "ajudante" : part.eligibility;
        var candidates = eligibleBrothers(part, otherSex, presidentId)
          .filter(function (b) {
            if (part.partKey === "oracao-inicial" ||
                part.partKey === "oracao-final") {
              var otherPrayer = null;
              week.parts.forEach(function (p) {
                if (p.partKey === (part.partKey === "oracao-inicial"
                  ? "oracao-final" : "oracao-inicial"))
                  otherPrayer = p;
              });
              if (otherPrayer && otherPrayer.brotherId === b.id)
                return false;
            }
            return true;
          })
          .sort(function (a, b) {
            function score(person) {
              var h = history[person.id] ||
                { total: 0, functions: {} };
              var value = (h.functions[fn] || 0) * 3 + h.total;
              if (usedWeek[person.id] &&
                  part.eligibility !== "oracao") value += 1000;
              return value;
            }
            return score(a) - score(b) ||
              String(a.name).localeCompare(String(b.name), "pt-BR");
          });
        var chosen = candidates[0] || null;
        if (!chosen) { blank++; return; }
        setRoomName(part, "salao-principal", slot, chosen.id);
        if (part.partKey === "presidente") presidentId = chosen.id;
        if (part.eligibility !== "oracao") usedWeek[chosen.id] = true;
        addHistory(chosen.id, fn, 2);
        filled++;
      });
    });
  });
  ui.nvmc.confirmAutoMonth = null;
  ui.nvmc.confirmAutoStep = null;
  ui.nvmc.openSlot = null;
  ui.nvmc.autoNotice = (onlyEmpty
    ? "Campinhos vazios preenchidos: "
    : "Designação automática pronta: ") + filled +
    " nomes colocados" + (blank
      ? ", " + blank + " campinho(s) em branco por falta de quem " +
        "pode fazer" : "") +
    ". É rascunho editável: toque em qualquer nome para trocar " +
    "ou deixar em branco.";
  mutateAndSave();
}
function renderNvmc() {
  ensureMaiJun2027();
  var nvmc = ui.nvmc;
  var html = "<h1>Nossa Vida e Ministério Cristão</h1>" +
    '<p class="dim">Folhas de janeiro de 2027 para frente, cada mês com a ' +
    "sua cor — as de janeiro a abril já montadas e as seguintes colocadas " +
    "manualmente, olhando a apostila no site. Toque num mês para ver as " +
    "reuniões dele e numa reunião para ver a folha" +
    (canEditNvmc()
      ? "; na folha, toque num campinho para escolher o nome: a lista mostra " +
        "só quem pode fazer aquela parte, em vermelho no topo quem já foi " +
        "designado, só como aviso, e em verde depois quem ainda não " +
        "participou, que é a prioridade do rodízio. Quem já foi escolhido " +
        "nesta reunião aparece em azul."
      : ".") + "</p>" +
    '<p class="no-print rowflex"><button type="button" class="btn small" id="rules-btn" ' +
    'aria-expanded="' + nvmc.showRules + '">' +
    (nvmc.showRules ? "Ocultar regras" : "Regras") + "</button>" +
    '<a class="btn small" href="assets/S-38_T.pdf" target="_blank" rel="noreferrer" ' +
    'aria-label="S-38-T: abrir o documento oficial inteiro, Instruções para a reunião Nossa Vida e Ministério Cristão, para leitura">S-38-T</a>' +
    '<a class="btn small" href="' + APOSTILA_NO_SITE_URL +
    '" target="_blank" rel="noreferrer" ' +
    'aria-label="Apostila no site. Toque para abrir a página oficial das apostilas no jw.org, numa aba nova, procurar a semana e depois colocar aqui manualmente.">Apostila no site ↗</a>' +
    '<button type="button" class="btn small" id="year-count-btn" ' +
    'aria-expanded="' + nvmc.showYearCount + '">Contagem do ano</button>' +
    (canEditNvmc()
      ? '<button type="button" class="btn small" id="manual-btn" ' +
        'aria-expanded="' + nvmc.showManual + '" aria-label="' +
        (nvmc.showManual
          ? "Colocar semana manual. Toque para ocultar o formulário."
          : "Colocar semana manual. Toque para abrir o formulário e colocar uma semana da apostila manualmente.") +
        '">' + (nvmc.showManual ? "Ocultar semana manual"
          : "Colocar semana manual") + "</button>"
      : "") +
    "</p>" +
    renderManualForm() +
    renderRules();
  if (nvmc.manualNotice)
    html += '<p role="status" class="okbox mt">' + esc(nvmc.manualNotice) + "</p>";
  if (nvmc.autoNotice)
    html += '<p role="status" class="okbox mt">' + esc(nvmc.autoNotice) + "</p>";
  if (nvmc.error)
    html += '<p role="alert" class="errorbox">' + esc(nvmc.error) + "</p>";
  if (!sheetWeeks().length) {
    html += '<p class="dim">As folhas ainda não foram trazidas para cá.</p>';
    return html;
  }
  meetingMonths().forEach(function (month) {
    var weeks = monthWeeks(month.key);
    if (!weeks.length) return;
    var monthOpen = nvmc.monthKey === month.key;
    html += '<button type="button" class="monthbtn" style="' +
      monthStyle(month) + '" data-month="' + esc(month.key) +
      '" aria-expanded="' + monthOpen + '">' +
      "<span>" + esc(month.label) + '</span><span aria-hidden="true">' +
      (monthOpen ? "▾" : "▸") + "</span></button>";
    if (!monthOpen) return;
    /* Baixar o mês inteiro de uma vez (Camargo, 24/12/2026):
       botãozinhos discretos na frente do mês aberto, antes das
       reuniões semanais, para não precisar entrar reunião por
       reunião. Sai um PDF único, com uma folha A4 por reunião do
       mês, na ordem, com os nomes designados. Junto dele, o botão
       de baixar todas as S-89-T já preenchidas do mês num PDF só,
       com as mesmas regras dos papelzinhos de cada semana. Ao lado
       de cada botão de baixar, o de visualizar mostra o mesmo
       conteúdo na tela, sem baixar, para conferir se está tudo
       certo antes de baixar (Camargo, 26/12/2026); dentro da
       visualização também há o botão de baixar. */
    var monthS89Count = s89MonthSlips(weeks).length;
    var monthDesignated = monthHasNames(weeks);
    html += '<p class="no-print rowflex" style="margin:.75rem 0 0">' +
      (canEditNvmc() && !monthDesignated
        ? '<button type="button" class="btn small primary" ' +
          'data-auto-month="' + esc(month.key) + '" aria-label="' +
          "Designação automática de " + esc(month.label) +
          ": preenche o mês olhando os meses anteriores, em " +
          'rodízio, como rascunho editável">Designação automática' +
          "</button>"
        : "") +
      '<button type="button" class="btn small" data-preview-month="' +
      esc(month.key) + '" aria-label="Visualizar todas as reuniões de ' +
      esc(month.label) + ' na tela, uma folha A4 por reunião, na ordem, ' +
      'com os nomes designados, para conferir antes de baixar">' +
      "Visualizar todas as reuniões do mês</button>" +
      '<button type="button" class="btn small" data-download-month="' +
      esc(month.key) + '" aria-label="Baixar todas as reuniões de ' +
      esc(month.label) + ' num PDF só, com uma folha A4 por reunião, ' +
      'na ordem, com os nomes designados">' +
      "Baixar todas as reuniões do mês</button>" +
      '<button type="button" class="btn small" data-download-s89-month="' +
      esc(month.key) + '"' + (monthS89Count === 0 ? " disabled" : "") +
      ' aria-label="' + esc(monthS89Count === 0
        ? "Baixar todas as S-89-T de " + month.label +
          ": nenhuma ainda. Designe nomes na Leitura da Bíblia e em " +
          "Faça Seu Melhor no Ministério, com o S-89-T ativado. " +
          "Ancião ou servo ministerial não recebe S-89-T."
        : "Baixar todas as S-89-T já preenchidas de " + month.label +
          " num PDF só: " + monthS89Count +
          " papelzinhos preenchidos, seis por folha A4, na ordem das " +
          "reuniões") + '">' +
      "Baixar todas as S-89-T do mês" +
      (monthS89Count > 0 ? " (" + monthS89Count + ")" : "") +
      "</button>" +
      '<button type="button" class="btn small" data-preview-s89-month="' +
      esc(month.key) + '"' + (monthS89Count === 0 ? " disabled" : "") +
      ' aria-label="' + esc(monthS89Count === 0
        ? "Visualizar todas as S-89-T de " + month.label +
          ": nenhuma ainda. Designe nomes na Leitura da Bíblia e em " +
          "Faça Seu Melhor no Ministério, com o S-89-T ativado. " +
          "Ancião ou servo ministerial não recebe S-89-T."
        : "Visualizar todas as S-89-T já preenchidas de " + month.label +
          " na tela: " + monthS89Count +
          " papelzinhos preenchidos, seis por folha A4, na ordem das " +
          "reuniões, para conferir antes de baixar") + '">' +
      "Visualizar todas as S-89-T do mês" +
      (monthS89Count > 0 ? " (" + monthS89Count + ")" : "") +
      "</button>" +
      (canEditNvmc() && monthDesignated
        ? '<button type="button" class="btn tiny" ' +
          'data-redo-auto-month="' + esc(month.key) + '" aria-label="' +
          "Refazer designação automática de " + esc(month.label) +
          ": mês já designado; pede confirmação duas vezes e " +
          'oferece preencher só os campinhos vazios">' +
          "Refazer designação automática</button>"
        : "") +
      (canEditNvmc() && monthDesignated
        ? '<button type="button" class="btn tiny" ' +
          'data-clear-month="' + esc(month.key) + '" aria-label="' +
          "Limpar o mês inteiro de " + esc(month.label) +
          ": apaga todos os nomes designados só deste mês e os " +
          "da Designação Mecânica dele junto, com confirmação " +
          'duas vezes e sem volta">' +
          "Limpar o mês inteiro</button>"
        : "") +
      "</p>";
    html += '<div class="meetings" role="group" aria-label="Reuniões de ' +
      esc(month.label) + '">';
    weeks.forEach(function (w, i) {
      var selected = nvmc.weekKey === w.weekKey;
      html += '<button type="button" class="meetingbtn" data-week="' +
        esc(w.weekKey) + '" aria-pressed="' + selected + '">' +
        "<span>" + esc(ORDINALS[i] || "Reunião") + "</span>" +
        '<span class="when">' + esc(w.label) + "</span></button>";
    });
    html += "</div>";
    if (month.key === "2027-03") {
      html += '<p class="dim small-text">22–28 de março é a semana da ' +
        '<span class="event-red">Celebração</span> ' +
        "(segunda-feira, 22 de março). Na apostila não há reunião do meio de " +
        "semana nessa semana, por isso março tem quatro reuniões.</p>";
    }
    var week = openWeek();
    if (week && monthKeyOfWeek(week.weekKey) === month.key) {
      var idx = 0;
      weeks.forEach(function (w, i) { if (w.weekKey === week.weekKey) idx = i; });
      html += renderSheet(month, week, ORDINALS[idx] || "esta reunião");
    }
  });
  return html;
}
function sheetCounts(week) {
  var filled = 0, total = 0;
  week.parts.forEach(function (p) {
    var slots = p.section === "faca" ? 2 : 1;
    total += slots;
    if (partHasRoom(p)) {
      if (extraRoomOpen(p, "sala-b")) total += slots;
      if (extraRoomOpen(p, "sala-c")) total += slots;
    }
    ROOMS.forEach(function (r) {
      var names = roomNames(p, r.key);
      if (names.slot1Id != null) filled++;
      if (p.section === "faca" && names.slot2Id != null) filled++;
    });
  });
  return { filled: filled, total: total };
}
function weekHasPlacedInfo(week) {
  if (sheetCounts(week).filled > 0) return true;
  return week.parts.some(function (p) {
    return p.salaBEnabled || p.salaCEnabled || !p.s89Enabled ||
      p.servosEnabled ||
      (p.section === "faca" && p.s89Copies !== 2) ||
      (p.section !== "faca" && p.s89Copies !== 1);
  });
}
function renderSheet(month, week, ordinal) {
  var counts = sheetCounts(week);
  var slips = s89Slips(week).length;
  var html = '<article class="sheet" aria-label="Folha da semana de ' +
    esc(week.label) + ", " + esc(week.reading) + '"><header>' +
    '<p class="kicker">Nossa Vida e Ministério Cristão</p>' +
    '<p class="kicker2">Apostila da Reunião</p>' +
    '<p class="monthname" style="' + monthStyle(month) + '">' +
    esc(month.label) + "</p>" +
    "<h3>" + esc(week.label) + " · " + esc(week.reading) + "</h3>" +
    '<p class="dim">' + (counts.filled === 0
      ? "Nenhum nome preenchido ainda."
      : counts.filled + " de " + counts.total + " nomes preenchidos.") + "</p>" +
    '<div class="rowflex no-print" style="justify-content:center;margin-top:.8rem">' +
    '<button type="button" class="btn primary" id="print-open">Gerar impressão (folha A4)</button>' +
    '<button type="button" class="btn" id="s89-open"' + (slips === 0 ? " disabled" : "") +
    ' aria-label="' + esc(slips === 0
      ? "Imprimir S-89-T preenchido: nenhum ainda. Designe nomes na " +
        "Leitura da Bíblia e em Faça Seu Melhor no Ministério, com o " +
        "S-89-T ativado. Ancião ou servo ministerial não recebe S-89-T."
      : "Imprimir S-89-T preenchido da semana de " + week.label + ": " +
        slips + " papelzinhos preenchidos, seis por folha A4") +
    '">Imprimir S-89-T preenchido' + (slips > 0 ? " (" + slips + ")" : "") + "</button>";
  if (canEditNvmc()) {
    html += '<button type="button" class="btn small" id="clear-week"' +
      (weekHasPlacedInfo(week) ? "" : " disabled") + ">Limpar " + esc(ordinal) +
      "</button>";
  }
  html += "</div>";
  if (slips === 0) {
    html += '<p class="dim small-text">O S-89-T preenchido sai das partes ' +
      "ativadas da Leitura da Bíblia e de Faça Seu Melhor no Ministério, " +
      "quando tiver nome designado. Ancião ou servo ministerial não " +
      "recebe S-89-T.</p>";
  }
  html += "</header>";
  html += '<p class="song">Cântico ' + esc(week.openingSong) +
    " e oração · Comentários iniciais (1 min)</p>";
  week.parts.filter(function (p) {
    return p.section === "geral" && p.partKey !== "oracao-final";
  }).forEach(function (p) { html += renderPart(week, p); });
  BANDS.forEach(function (band) {
    html += '<h4 class="band ' + band.key + '">' + esc(band.label) + "</h4>";
    if (band.key === "vida")
      html += '<p class="song">Cântico ' + esc(week.middleSong) + "</p>";
    week.parts.filter(function (p) { return p.section === band.key; })
      .forEach(function (p) { html += renderPart(week, p); });
  });
  html += '<p class="song">Comentários finais (3 min) · Cântico ' +
    esc(week.closingSong) + " e oração</p>";
  week.parts.filter(function (p) { return p.partKey === "oracao-final"; })
    .forEach(function (p) { html += renderPart(week, p); });
  return html + "</article>";
}
function entriesOfRoom(part, room) {
  var names = roomNames(part, room);
  if (part.section === "faca") {
    return [
      { slot: 1, room: room, person: "Irmão/Irmã",
        brotherId: names.slot1Id, brotherName: names.slot1Name },
      { slot: 2, room: room, person: "Ajudante",
        brotherId: names.slot2Id, brotherName: names.slot2Name }
    ];
  }
  return [{ slot: 1, room: room, person: "",
    brotherId: names.slot1Id, brotherName: names.slot1Name }];
}
function nameField(part, entry) {
  var label = partTitle(part) +
    (partHasRoom(part) ? ", " + roomLabel(entry.room) : "") +
    (entry.person ? ", " + entry.person.toLowerCase() : "");
  var inner = (entry.person
    ? '<span class="role">' + esc(entry.person) + "</span>" : "");
  if (!canEditNvmc()) {
    return '<div class="namefield">' + inner +
      '<span class="namestatic' + (entry.brotherName ? " filled" : "") + '">' +
      esc(entry.brotherName || "Em branco") + "</span></div>";
  }
  var open = ui.nvmc.openSlot && ui.nvmc.openSlot.partId === part.id &&
    ui.nvmc.openSlot.slot === entry.slot && ui.nvmc.openSlot.room === entry.room;
  return '<div class="namefield">' + inner +
    '<button type="button" class="namebtn' + (entry.brotherName ? " filled" : "") +
    '" data-slot="' + esc(part.id) + "|" + entry.slot + "|" + entry.room +
    '" aria-expanded="' + !!open + '" aria-label="' + esc(label) + ": " +
    esc(entry.brotherName
      ? entry.brotherName + ". Toque para trocar o nome."
      : "escolher nome") + '">' +
    esc(entry.brotherName || "Escolher nome") + "</button></div>";
}
function renderPart(week, part) {
  var two = part.section === "faca";
  var hasRoom = partHasRoom(part);
  /* Na Leitura da Bíblia (um nome só, com salas), o campinho do
     Salão principal fica do lado direito, na frente do título, no
     mesmo padrão de todas as outras partes de um nome só, e não
     embaixo do título (Camargo, 24/12/2026); embaixo ficam só a
     Sala B e a Sala C, quando abertas. Em Faça Seu Melhor no
     Ministério os dois campinhos continuam embaixo, com o local. */
  var html = '<div class="part"><div class="parthead"><p class="ptitle">' +
    (part.number != null ? "<b>" + esc(part.number) + ". </b>" : "") +
    esc(part.title) +
    (part.role ? " <b>— " + esc(part.role) + "</b>" : "") +
    (part.minutes != null
      ? ' <span class="dim">(' + esc(part.minutes) + " min)</span>" : "") + "</p>" +
    (two ? "" : nameField(part,
      entriesOfRoom(part, "salao-principal")[0])) + "</div>";
  if (hasRoom) {
    var roomsShown = two ? ["salao-principal"] : [];
    if (extraRoomOpen(part, "sala-b")) roomsShown.push("sala-b");
    if (extraRoomOpen(part, "sala-c")) roomsShown.push("sala-c");
    roomsShown.forEach(function (room) {
      var names = roomNames(part, room);
      var hasNames = names.slot1Id != null || names.slot2Id != null;
      html += '<p class="room">' + esc(roomLabel(room));
      if (canEditNvmc() && room !== "salao-principal") {
        if (ui.nvmc.confirmRemoveRoom === part.id + "|" + room) {
          html += ' <span class="small-text">Tirar a ' + esc(roomLabel(room)) +
            (hasNames ? " e os nomes designados nela" : "") + "?</span> " +
            '<button type="button" class="btn tiny danger" data-remove-room-yes="' +
            esc(part.id) + "|" + room + '">Sim, tirar</button> ' +
            '<button type="button" class="btn tiny" data-remove-room-no="1">Não</button>';
        } else {
          html += ' <button type="button" class="toolbtn" data-remove-room="' +
            esc(part.id) + "|" + room + '">Tirar ' + esc(roomLabel(room)) + "</button>";
        }
      }
      html += '</p><div class="namefields">';
      entriesOfRoom(part, room).forEach(function (entry) {
        html += nameField(part, entry);
      });
      html += "</div>";
    });
    if (canEditNvmc()) {
      html += '<div class="parttools no-print">';
      ["sala-b", "sala-c"].forEach(function (room) {
        if (!extraRoomOpen(part, room)) {
          html += '<button type="button" class="toolbtn add" data-add-room="' +
            esc(part.id) + "|" + room + '">+ Designar ' + esc(roomLabel(room)) + "</button>";
        }
      });
      html += '<button type="button" class="toolbtn" data-s89="' + esc(part.id) +
        '" aria-pressed="' + !!part.s89Enabled + '" aria-label="S-89-T de ' +
        esc(partTitle(part)) + ": " + (part.s89Enabled
          ? "ativado, preenche o papel. Toque para desativar."
          : "desativado, não preenche o papel. Toque para ativar.") +
        '">S-89-T ' + (part.s89Enabled ? "✓" : "desativado") + "</button>";
      if (two) {
        html += '<button type="button" class="toolbtn" data-s89-copies="' + esc(part.id) +
          '" aria-pressed="' + (part.s89Copies === 2) + '" aria-label="Vias do S-89-T de ' +
          esc(partTitle(part)) + ": " + (part.s89Copies === 2
            ? "duas vias. Toque para deixar uma via só."
            : "uma via só. Toque para preencher duas vias.") + '">' +
          (part.s89Copies === 2 ? "2 vias ✓" : "1 via") + "</button>";
        var partHasNames = ROOMS.some(function (r) {
          var n = roomNames(part, r.key);
          return n.slot1Id != null || n.slot2Id != null;
        });
        if (ui.nvmc.confirmClearPartId === part.id) {
          html += '<span class="small-text">Limpar os nomes desta parte?</span>' +
            '<button type="button" class="btn tiny danger" data-clear-part-yes="' +
            esc(part.id) + '">Sim, limpar</button>' +
            '<button type="button" class="btn tiny" data-clear-part-no="1">Não</button>';
        } else {
          html += '<button type="button" class="toolbtn" data-clear-part="' + esc(part.id) +
            '"' + (partHasNames ? "" : " disabled") +
            ' aria-label="Limpar esta parte, ' + esc(partTitle(part)) +
            ': desmarca o irmão ou irmã e o ajudante já escolhidos">Limpar esta parte</button>';
        }
      }
      html += "</div>";
    }
  }
  /* Parte de um nome só já mostrou o campinho do lado direito do
     título, no cabeçalho da parte; embaixo não repete. */
  if (canEditNvmc() && ui.nvmc.openSlot && ui.nvmc.openSlot.partId === part.id)
    html += renderPicker(week, part);
  return html + "</div>";
}
function renderPicker(week, part) {
  var open = ui.nvmc.openSlot;
  var entries = entriesOfRoom(part, open.room);
  var entry = null, other = null;
  entries.forEach(function (e) {
    if (e.slot === open.slot) entry = e; else other = e;
  });
  var otherSex = null;
  if (other && other.brotherId != null) {
    var otherPerson = brotherById(other.brotherId);
    if (otherPerson) otherSex = otherPerson.sexo;
  }
  var rotation = rotationBrothers(part, week.weekKey, otherSex);
  var canBoth = part.section === "faca" && part.sistersAllowed && !otherSex;
  var sexFilter = canBoth ? ui.nvmc.sexFilter : "todos";
  var shown = sexFilter === "todos" ? rotation
    : rotation.filter(function (e) { return e.brother.sexo === sexFilter; });
  var brothersCount = rotation.filter(function (e) {
    return e.brother.sexo === "irmao";
  }).length;
  var sistersCount = rotation.length - brothersCount;
  var sexNote = part.section !== "faca" ? ""
    : !part.sistersAllowed ? " — nesta parte, só irmãos:"
    : otherSex === "irma"
      ? " — do mesmo sexo de quem já foi escolhido: só irmãs. Para aparecerem os irmãos, deixe o outro campinho em branco primeiro:"
      : otherSex === "irmao"
        ? " — do mesmo sexo de quem já foi escolhido: só irmãos. Para aparecerem as irmãs, deixe o outro campinho em branco primeiro:"
        : " — irmãos e irmãs:";
  var rule = partRule(part);
  var ruleNote = rule === "presidente"
    ? " pode ser o Presidente: ancião. Servo ministerial qualificado só se houver poucos anciãos e houver a necessidade, ligando o botãozinho dos servos abaixo:"
    : rule === "leitura-so-irmaos"
      ? " pode fazer: " + aptitudeLabel(part.eligibility) + " — nesta parte, só irmãos:"
      : rule === "so-anciao"
        ? " pode fazer: " + aptitudeLabel(part.eligibility) + " — Necessidades locais é só para anciãos:"
        : rule === "anciao-ou-servo"
          ? " pode fazer: " + aptitudeLabel(part.eligibility) + " — só ancião ou servo ministerial qualificado. Os servos só aparecem com o botãozinho dos servos ligado abaixo:"
          : rule === "consideracao"
            ? " pode fazer: " + aptitudeLabel(part.eligibility) + " — só o presidente, ancião ou servo ministerial qualificado. Os servos só aparecem com o botãozinho dos servos ligado abaixo:"
            : " pode fazer: " + aptitudeLabel(part.eligibility) + sexNote;
  var emptyNote = rule === "presidente"
    ? (part.servosEnabled
        ? "Nenhum ancião nem servo ministerial cadastrado ainda. Marque a etiquetinha de Ancião ou de Servo ministerial no Cadastro de Privilégios."
        : "Nenhum ancião cadastrado ainda. Marque a etiquetinha de Ancião no Cadastro de Privilégios, ou ligue o botãozinho dos servos acima, se houver poucos anciãos.")
    : rule === "leitura-so-irmaos"
      ? "Nenhum irmão pode fazer esta parte ainda. Tique a etiqueta “" + aptitudeLabel(part.eligibility) + "” em azul num irmão, no Cadastro de Privilégios."
      : rule === "so-anciao"
        ? "Nenhum ancião pode fazer esta parte ainda. Tique a etiqueta “" + aptitudeLabel(part.eligibility) + "” em azul num ancião, no Cadastro de Privilégios."
        : rule === "anciao-ou-servo" || rule === "consideracao"
          ? (part.servosEnabled
              ? "Nenhum ancião nem servo ministerial pode fazer esta parte ainda. Tique a etiqueta “" + aptitudeLabel(part.eligibility) + "” em azul num ancião ou servo ministerial, no Cadastro de Privilégios."
              : "Nenhum ancião pode fazer esta parte ainda. Tique a etiqueta “" + aptitudeLabel(part.eligibility) + "” em azul num ancião, no Cadastro de Privilégios, ou ligue o botãozinho dos servos acima.")
          : part.section === "faca" && !part.sistersAllowed
            ? "Nenhum irmão pode fazer esta parte ainda. Tique a etiqueta “" + aptitudeLabel(part.eligibility) + "” em azul num irmão, no Cadastro de Privilégios."
            : part.section === "faca" && otherSex === "irma"
              ? "Nenhuma irmã pode fazer esta parte ainda. Tique a etiqueta “" + aptitudeLabel(part.eligibility) + "” em azul numa irmã, no Cadastro de Privilégios."
              : part.section === "faca" && otherSex === "irmao"
                ? "Nenhum irmão pode fazer esta parte ainda. Tique a etiqueta “" + aptitudeLabel(part.eligibility) + "” em azul num irmão, no Cadastro de Privilégios."
                : "Ninguém cadastrado pode fazer esta parte ainda. Tique a etiqueta “" + aptitudeLabel(part.eligibility) + "” em azul no Cadastro de Privilégios.";
  var inMeeting = inMeetingIds(week);
  var isPrayerPart = part.eligibility === "oracao";
  var usageWeek = isPrayerPart ? {} : weekUsage(week,
    { kind: "nvmc", partId: part.id, slot: open.slot, room: open.room });
  var otherPrayerId = null;
  if (isPrayerPart) week.parts.forEach(function (p) {
    if (p.partKey === (part.partKey === "oracao-inicial"
        ? "oracao-final" : "oracao-inicial"))
      otherPrayerId = p.brotherId;
  });
  function markedEnd(id) {
    if (entry.brotherId === id) return 0;
    return (usageWeek[id] || id === otherPrayerId) ? 1 : 0;
  }
  shown = shown.slice().sort(function (a, b) {
    return markedEnd(a.brother.id) - markedEnd(b.brother.id);
  });
  var html = '<div class="picker no-print"><p><b>' +
    esc((partHasRoom(part) ? roomLabel(open.room) +
      (entry.person ? " · " + entry.person : "") + " — quem"
      : entry.person ? entry.person + " — quem" : "Quem") + ruleNote) + "</b></p>";
  if (canBoth) {
    html += '<div class="rowflex" role="group" aria-label="Mostrar na lista: todos, só os irmãos ou só as irmãs">' +
      '<button type="button" class="filterbtn" data-sex-filter="todos" aria-pressed="' +
      (sexFilter === "todos") + '">Todos (' + rotation.length + ")</button>" +
      '<button type="button" class="filterbtn" data-sex-filter="irmao" aria-pressed="' +
      (sexFilter === "irmao") + '">Só irmãos (' + brothersCount + ")</button>" +
      '<button type="button" class="filterbtn" data-sex-filter="irma" aria-pressed="' +
      (sexFilter === "irma") + '">Só irmãs (' + sistersCount + ")</button></div>";
  }
  if (partHasServosToggle(part)) {
    html += '<div class="rowflex" style="margin-top:.5rem">' +
      '<button type="button" class="toolbtn servos-toggle" id="servos-toggle" aria-pressed="' +
      !!part.servosEnabled + '">' +
      (part.servosEnabled ? "● Servos ligados ✓" : "○ Servos desligados") +
      "</button>" +
      '<span class="dim small-text">' + (part.servosEnabled
        ? "Os nomes dos servos aparecem na lista. Quem decide quem é qualificado é quem designa."
        : "Os nomes dos servos não aparecem. Ligue só se os irmãos decidirem que um servo qualificado pode fazer.") +
      "</span></div>";
  }
  if (shown.length) {
    html += '<p class="dim small-text"><span class="c-red">Vermelho</span>, no topo: ' +
      "já foi designado nesta parte neste rodízio, é só um aviso, não é " +
      'prioridade. <span class="c-green">Verde</span>, depois: ainda não foi ' +
      "designado, e é a prioridade na sequência alfabética. Quando todos " +
      "ficarem vermelhos, o rodízio zera e todos voltam a ficar verdes. " +
      '<span class="c-blue">Azul</span>: já foi escolhido nesta ' +
      "reunião ou já está nesta semana, aqui ou na Designação " +
      "Mecânica — quem está marcado <b>já nesta semana</b> aparece " +
      "em azul, nunca em verde. Quem ainda não foi usado nesta " +
      "semana vem primeiro; quem já está nela vem no fim, e " +
      "escolher essa pessoa pede confirmação dizendo onde ela já " +
      "está. Oração nunca conflita: quem só fez oração fica " +
      "verde ou vermelho, sem marca, e na lista da oração quem " +
      "já tem parte não é marcado — só quem já está na outra " +
      "oração, que não pode fazer as duas.</p>" +
      '<div class="picknames">';
    shown.forEach(function (e) {
      var selected = entry.brotherId === e.brother.id;
      var inM = !isPrayerPart && !selected && !!inMeeting[e.brother.id];
      var jaSemana = !selected && !!usageWeek[e.brother.id];
      var outraOracao = !selected && e.brother.id === otherPrayerId;
      var cls = selected ? "selected"
        : (inM || jaSemana || outraOracao) ? "blue"
        : e.alreadyUsed ? "red" : "green";
      html += '<button type="button" class="pickname ' + cls + '" data-pick="' +
        esc(e.brother.id) + '" aria-pressed="' + selected + '" aria-label="Escolher ' +
        esc(e.brother.name) + " para " + esc(partAssignmentLabel(part, open.slot, open.room)) +
        (outraOracao
          ? ". Já está na outra oração desta reunião e não pode fazer as duas."
          : jaSemana
          ? ". Já nesta semana: " + usageWeek[e.brother.id].join("; ") + "."
          : inM ? ". Já foi escolhido nesta reunião."
          : e.alreadyUsed ? ". Já foi designado nesta parte neste rodízio."
          : ". Ainda não foi designado neste rodízio.") + '">' +
        esc(e.brother.name) +
        (outraOracao ? " — já está na outra oração"
          : jaSemana ? " — já nesta semana" : "") + "</button>";
    });
    html += "</div>";
  } else {
    html += '<p class="dim">' + esc(
      rotation.length && sexFilter === "irma"
        ? "Nenhuma irmã pode fazer esta parte ainda. Tique a etiqueta “" + aptitudeLabel(part.eligibility) + "” em azul numa irmã, no Cadastro de Privilégios, ou toque em Todos para ver os irmãos."
        : rotation.length && sexFilter === "irmao"
          ? "Nenhum irmão pode fazer esta parte ainda. Tique a etiqueta “" + aptitudeLabel(part.eligibility) + "” em azul num irmão, no Cadastro de Privilégios, ou toque em Todos para ver as irmãs."
          : emptyNote) + "</p>";
  }
  html += '<div class="rowflex" style="margin-top:.8rem">';
  if (entry.brotherId != null)
    html += '<button type="button" class="btn small" id="pick-blank" ' +
      'style="color:var(--red)">Deixar em branco</button>';
  html += '<button type="button" class="btn small" id="pick-close">Fechar</button></div></div>';
  return html;
}

function assignName(partId, brotherId, slot, room) {
  var week = openWeek();
  if (!week) return;
  var part = partById(week, partId);
  if (!part) return;
  setRoomName(part, room, slot, brotherId);
  ui.nvmc.openSlot = null;
  ui.nvmc.error = "";
  mutateAndSave();
}
function handleChoose(partId, brotherId, slot, room) {
  var week = openWeek();
  if (!week) return;
  if (brotherId == null) { assignName(partId, null, slot, room); return; }
  var target = partById(week, partId);
  var currentEntry = target ? roomNames(target, room) : null;
  var currentId = currentEntry
    ? (slot === 2 ? currentEntry.slot2Id : currentEntry.slot1Id) : null;
  if (currentId === brotherId) {
    ui.nvmc.openSlot = null; ui.nvmc.error = ""; render(); return;
  }
  /* As duas orações se batem: sem Sim para passar por cima. */
  if (target && (target.partKey === "oracao-inicial" ||
      target.partKey === "oracao-final") && target.brotherId !== brotherId) {
    var otherPrayer = null;
    week.parts.forEach(function (p) {
      if (p.partKey === (target.partKey === "oracao-inicial"
        ? "oracao-final" : "oracao-inicial")) otherPrayer = p;
    });
    if (otherPrayer && otherPrayer.brotherId === brotherId) {
      var person = brotherById(brotherId);
      ui.nvmc.prayerBlocked = {
        brotherName: person ? person.name : "Esse irmão",
        otherPrayer: otherPrayer.title,
        targetPrayer: target.title
      };
      render();
      return;
    }
  }
  /* Oração com outra parte nunca pede confirmação. */
  if (target && target.eligibility === "oracao") {
    assignName(partId, brotherId, slot, room);
    return;
  }
  /* Já está nesta semana, aqui ou na Designação Mecânica: avisa
     onde ele já está e pede Sim/Não antes de salvar (oração com
     outra parte continua sem pergunta, como combinado). */
  var otherParts = weekUsageWhere(week, brotherId,
    { kind: "nvmc", partId: partId, slot: slot, room: room })
    .filter(function (where) {
      return where.indexOf("Oração inicial") !== 0 &&
        where.indexOf("Oração final") !== 0;
    });
  if (otherParts.length) {
    var chosen = brotherById(brotherId);
    ui.nvmc.pendingRepeat = {
      partId: partId, brotherId: brotherId, slot: slot, room: room,
      brotherName: chosen ? chosen.name : "Esse irmão",
      otherParts: otherParts
    };
    render();
    return;
  }
  assignName(partId, brotherId, slot, room);
}
function clearWeek(week) {
  week.parts.forEach(function (p) {
    p.brotherId = null; p.brother2Id = null;
    p.salaBEnabled = false; p.salaCEnabled = false;
    p.brotherBId = null; p.brotherB2Id = null;
    p.brotherCId = null; p.brotherC2Id = null;
    p.s89Enabled = true; p.servosEnabled = false;
    p.s89Copies = p.section === "faca" ? 2 : 1;
  });
  syncNames();
}
function wireNvmc() {
  var nvmc = ui.nvmc;
  var rules = $("#rules-btn");
  if (rules) rules.onclick = function () { nvmc.showRules = !nvmc.showRules; render(); };
  var yearCountBtn = $("#year-count-btn");
  if (yearCountBtn) yearCountBtn.onclick = function () {
    nvmc.showYearCount = !nvmc.showYearCount; render();
  };
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-auto-month]"), function (btn) {
      btn.onclick = function () {
        nvmc.autoNotice = "";
        nvmc.confirmAutoMonth = btn.getAttribute("data-auto-month");
        nvmc.confirmAutoStep = "novo";
        render();
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-redo-auto-month]"), function (btn) {
      btn.onclick = function () {
        nvmc.autoNotice = "";
        nvmc.confirmAutoMonth =
          btn.getAttribute("data-redo-auto-month");
        nvmc.confirmAutoStep = "refazer1";
        render();
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-clear-month]"), function (btn) {
      btn.onclick = function () {
        nvmc.autoNotice = "";
        nvmc.confirmClearMonth = btn.getAttribute("data-clear-month");
        nvmc.confirmClearMonthStep = "limpar1";
        render();
      };
    });
  /* Semana manual: só quem pode editar. Digitar só guarda no
     formulário, sem redesenhar a tela; trocar o tipo da parte, a
     data, acrescentar ou tirar parte redesenha mantendo o que já
     foi digitado. */
  var manualBtn = $("#manual-btn");
  if (manualBtn && canEditNvmc()) manualBtn.onclick = function () {
    nvmc.showManual = !nvmc.showManual;
    if (nvmc.showManual) manualForm();
    render();
    var form = $("#manual-form");
    if (form) form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  var manualFormEl = $("#manual-form");
  if (manualFormEl && canEditNvmc()) {
    var f = manualForm();
    manualFormEl.addEventListener("submit", function (e) {
      e.preventDefault();
      saveManualWeek();
    });
    Array.prototype.forEach.call(
      manualFormEl.querySelectorAll("[data-manual-field]"),
      function (input) {
        input.addEventListener("input", function () {
          f[input.getAttribute("data-manual-field")] = input.value;
          f.error = "";
        });
        if (input.getAttribute("data-manual-field") === "startDate") {
          input.addEventListener("change", function () {
            f.startDate = input.value;
            render();
          });
        }
      });
    Array.prototype.forEach.call(
      manualFormEl.querySelectorAll("[data-manual-faca-title]"),
      function (select) {
        select.addEventListener("change", function () {
          f.faca[Number(select.getAttribute("data-manual-faca-title"))]
            .title = select.value;
          render();
        });
      });
    Array.prototype.forEach.call(
      manualFormEl.querySelectorAll("[data-manual-faca-minutes]"),
      function (input) {
        input.addEventListener("input", function () {
          f.faca[Number(input.getAttribute("data-manual-faca-minutes"))]
            .minutes = input.value;
        });
      });
    Array.prototype.forEach.call(
      manualFormEl.querySelectorAll("[data-manual-faca-demo]"),
      function (input) {
        input.addEventListener("change", function () {
          f.faca[Number(input.getAttribute("data-manual-faca-demo"))]
            .demonstracao = input.checked;
        });
      });
    Array.prototype.forEach.call(
      manualFormEl.querySelectorAll("[data-manual-vida-title]"),
      function (input) {
        input.addEventListener("input", function () {
          f.vida[Number(input.getAttribute("data-manual-vida-title"))]
            .title = input.value;
        });
      });
    Array.prototype.forEach.call(
      manualFormEl.querySelectorAll("[data-manual-vida-minutes]"),
      function (input) {
        input.addEventListener("input", function () {
          f.vida[Number(input.getAttribute("data-manual-vida-minutes"))]
            .minutes = input.value;
        });
      });
    Array.prototype.forEach.call(
      manualFormEl.querySelectorAll("[data-manual-remove-faca]"),
      function (btn) {
        btn.onclick = function () {
          f.faca.splice(
            Number(btn.getAttribute("data-manual-remove-faca")), 1);
          render();
        };
      });
    Array.prototype.forEach.call(
      manualFormEl.querySelectorAll("[data-manual-remove-vida]"),
      function (btn) {
        btn.onclick = function () {
          f.vida.splice(
            Number(btn.getAttribute("data-manual-remove-vida")), 1);
          render();
        };
      });
    var addFaca = $("#manual-add-faca");
    if (addFaca) addFaca.onclick = function () {
      if (f.faca.length < 6)
        f.faca.push({ title: "Iniciando conversas", minutes: "3",
          demonstracao: false });
      render();
    };
    var addVida = $("#manual-add-vida");
    if (addVida) addVida.onclick = function () {
      if (f.vida.length < 6) f.vida.push({ title: "", minutes: "15" });
      render();
    };
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-month]"),
    function (btn) {
      btn.onclick = function () {
        var k = btn.getAttribute("data-month");
        nvmc.monthKey = nvmc.monthKey === k ? null : k;
        nvmc.weekKey = null; nvmc.openSlot = null;
        nvmc.monthPreview = null;
        render();
      };
    });
  Array.prototype.forEach.call(document.querySelectorAll("[data-week]"),
    function (btn) {
      btn.onclick = function () {
        var k = btn.getAttribute("data-week");
        nvmc.weekKey = nvmc.weekKey === k ? null : k;
        nvmc.openSlot = null;
        render();
        var sheet = $(".sheet");
        if (sheet && nvmc.weekKey)
          sheet.scrollIntoView({ behavior: "smooth", block: "start" });
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-download-month]"),
    function (btn) {
      btn.onclick = function () {
        var key = btn.getAttribute("data-download-month");
        var month = null;
        meetingMonths().forEach(function (m) { if (m.key === key) month = m; });
        if (month) downloadMeetingMonthPdf(month, monthWeeks(key));
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-preview-month]"),
    function (btn) {
      btn.onclick = function () {
        nvmc.monthPreview = "reunioes";
        render();
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-preview-s89-month]"),
    function (btn) {
      btn.onclick = function () {
        nvmc.monthPreview = "s89";
        render();
      };
    });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-download-s89-month]"),
    function (btn) {
      btn.onclick = function () {
        var key = btn.getAttribute("data-download-s89-month");
        var month = null;
        meetingMonths().forEach(function (m) { if (m.key === key) month = m; });
        if (month) downloadS89MonthPdf(month, monthWeeks(key));
      };
    });
  var week = openWeek();
  var printOpen = $("#print-open");
  if (printOpen) printOpen.onclick = function () { nvmc.showPrint = true; render(); };
  var s89Open = $("#s89-open");
  if (s89Open) s89Open.onclick = function () { nvmc.showS89 = true; render(); };
  var clearBtn = $("#clear-week");
  if (clearBtn) clearBtn.onclick = function () { nvmc.confirmClearWeek = true; render(); };
  if (!week || !canEditNvmc()) return;
  Array.prototype.forEach.call(document.querySelectorAll("[data-slot]"),
    function (btn) {
      btn.onclick = function () {
        var bits = btn.getAttribute("data-slot").split("|");
        var slot = { partId: Number(bits[0]), slot: Number(bits[1]), room: bits[2] };
        var same = nvmc.openSlot && nvmc.openSlot.partId === slot.partId &&
          nvmc.openSlot.slot === slot.slot && nvmc.openSlot.room === slot.room;
        nvmc.openSlot = same ? null : slot;
        nvmc.sexFilter = "todos";
        render();
        if (!same) {
          var picker = $(".picker");
          if (picker) picker.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      };
    });
  Array.prototype.forEach.call(document.querySelectorAll("[data-pick]"),
    function (btn) {
      btn.onclick = function () {
        if (!nvmc.openSlot) return;
        handleChoose(nvmc.openSlot.partId, Number(btn.getAttribute("data-pick")),
          nvmc.openSlot.slot, nvmc.openSlot.room);
      };
    });
  var blank = $("#pick-blank");
  if (blank) blank.onclick = function () {
    if (!nvmc.openSlot) return;
    assignName(nvmc.openSlot.partId, null, nvmc.openSlot.slot, nvmc.openSlot.room);
  };
  var close = $("#pick-close");
  if (close) close.onclick = function () { nvmc.openSlot = null; render(); };
  Array.prototype.forEach.call(document.querySelectorAll("[data-sex-filter]"),
    function (btn) {
      btn.onclick = function () {
        nvmc.sexFilter = btn.getAttribute("data-sex-filter");
        render();
      };
    });
  var servos = $("#servos-toggle");
  if (servos) servos.onclick = function () {
    if (!nvmc.openSlot) return;
    var part = partById(week, nvmc.openSlot.partId);
    if (!part) return;
    part.servosEnabled = !part.servosEnabled;
    mutateAndSave();
  };
  Array.prototype.forEach.call(document.querySelectorAll("[data-add-room]"),
    function (btn) {
      btn.onclick = function () {
        var bits = btn.getAttribute("data-add-room").split("|");
        var part = partById(week, Number(bits[0]));
        if (!part) return;
        if (bits[1] === "sala-b") part.salaBEnabled = true;
        else part.salaCEnabled = true;
        mutateAndSave();
      };
    });
  Array.prototype.forEach.call(document.querySelectorAll("[data-remove-room]"),
    function (btn) {
      btn.onclick = function () {
        var bits = btn.getAttribute("data-remove-room").split("|");
        var part = partById(week, Number(bits[0]));
        if (!part) return;
        var names = roomNames(part, bits[1]);
        if (names.slot1Id != null || names.slot2Id != null) {
          nvmc.confirmRemoveRoom = bits[0] + "|" + bits[1];
          render();
        } else {
          closeRoom(part, bits[1]);
          mutateAndSave();
        }
      };
    });
  Array.prototype.forEach.call(document.querySelectorAll("[data-remove-room-yes]"),
    function (btn) {
      btn.onclick = function () {
        var bits = btn.getAttribute("data-remove-room-yes").split("|");
        var part = partById(week, Number(bits[0]));
        nvmc.confirmRemoveRoom = null;
        if (!part) { render(); return; }
        closeRoom(part, bits[1]);
        mutateAndSave();
      };
    });
  Array.prototype.forEach.call(document.querySelectorAll("[data-remove-room-no]"),
    function (btn) {
      btn.onclick = function () { nvmc.confirmRemoveRoom = null; render(); };
    });
  Array.prototype.forEach.call(document.querySelectorAll("[data-s89]"),
    function (btn) {
      btn.onclick = function () {
        var part = partById(week, Number(btn.getAttribute("data-s89")));
        if (!part) return;
        part.s89Enabled = !part.s89Enabled;
        mutateAndSave();
      };
    });
  Array.prototype.forEach.call(document.querySelectorAll("[data-s89-copies]"),
    function (btn) {
      btn.onclick = function () {
        var part = partById(week, Number(btn.getAttribute("data-s89-copies")));
        if (!part) return;
        part.s89Copies = part.s89Copies === 2 ? 1 : 2;
        mutateAndSave();
      };
    });
  Array.prototype.forEach.call(document.querySelectorAll("[data-clear-part]"),
    function (btn) {
      btn.onclick = function () {
        nvmc.confirmClearPartId = Number(btn.getAttribute("data-clear-part"));
        render();
      };
    });
  Array.prototype.forEach.call(document.querySelectorAll("[data-clear-part-yes]"),
    function (btn) {
      btn.onclick = function () {
        var part = partById(week, Number(btn.getAttribute("data-clear-part-yes")));
        nvmc.confirmClearPartId = null;
        if (!part) { render(); return; }
        part.brotherId = null; part.brother2Id = null;
        part.brotherBId = null; part.brotherB2Id = null;
        part.brotherCId = null; part.brotherC2Id = null;
        nvmc.openSlot = null;
        mutateAndSave();
      };
    });
  Array.prototype.forEach.call(document.querySelectorAll("[data-clear-part-no]"),
    function (btn) {
      btn.onclick = function () { nvmc.confirmClearPartId = null; render(); };
    });
}
function closeRoom(part, room) {
  if (room === "sala-b") {
    part.salaBEnabled = false; part.brotherBId = null; part.brotherB2Id = null;
  } else {
    part.salaCEnabled = false; part.brotherCId = null; part.brotherC2Id = null;
  }
  if (ui.nvmc.openSlot && ui.nvmc.openSlot.partId === part.id &&
      ui.nvmc.openSlot.room === room) ui.nvmc.openSlot = null;
  syncNames();
}

/* Folhas maio-junho/2027 (apostila listada no jw.org em 30/12/2026):
   entram em branco só se ainda não existirem; nada de jan-abr muda. */
var MAI_JUN_2027 = [
 ["2027-05-03","Ezequiel 40–41",12,49,56,"Uma visão que nos ajuda a valorizar ainda mais os padrões de Jeová",[["Iniciando conversas",3],["Cultivando o interesse",4],["O que você diria?",6]],[["Trabalhando juntos em épocas de desastre",15]]],
 ["2027-05-10","Ezequiel 42–43",121,60,79,"Mantenha a impureza longe da adoração pura",[["Iniciando conversas",3],["Cultivando o interesse",4],["Fazendo discípulos",5]],[["Vale a pena o esforço para dirigir estudos bíblicos",7],["Como usar o livro “Seja Feliz Para Sempre!”",8]]],
 ["2027-05-17","Ezequiel 44–45",103,161,118,"Anciãos — Jeová dá muito valor a todo o trabalho que vocês fazem",[["Iniciando conversas",3],["Cultivando o interesse",4],["Explicando suas crenças",5]],[["Como seus donativos são usados?",9],["Sets de filmagem que honram a Jeová",6]]],
 ["2027-05-24","Ezequiel 46–47",155,162,137,"Um rio cheio de bênçãos",[["Fazendo discípulos",2],["Fazendo discípulos",2],["Fazendo discípulos",4],["Fazendo discípulos",4]],[["Deixe as bênçãos de Jeová fluírem na sua vida",15]]],
 ["2027-05-31","Ezequiel 48",85,24,110,"Uma cidade aberta para todo o povo de Jeová",[["Iniciando conversas",3],["Cultivando o interesse",4],["Discurso",5]],[["Necessidades locais",15]]],
 ["2027-06-07","Daniel 1–2",156,119,14,"Um sonho que dá esperança em tempos difíceis",[["Iniciando conversas",3],["Cultivando o interesse",4],["Explicando suas crenças",5]],[["Não fique surpreso com mudanças repentinas — trecho",15]]],
 ["2027-06-14","Daniel 3",122,38,34,"O que aprendemos com a neutralidade dos três hebreus?",[["Iniciando conversas",3],["Cultivando o interesse",4],["Discurso",5]],[["Necessidades locais",15]]],
 ["2027-06-21","Daniel 4",153,73,63,"Um rei glorificou a Jeová por causa do que Daniel fez",[["Iniciando conversas",3],["Fazendo discípulos",4],["O que você diria?",6]],[["Como ter coragem quando você se sente inseguro?",15]]],
 ["2027-06-28","Daniel 5",86,138,158,"Aprenda com os erros de outros",[["Fazendo discípulos",2],["Fazendo discípulos",2],["Fazendo discípulos",4],["Fazendo discípulos",4]],[["Aprenda com o exemplo dos irmãos mais velhos",15]]]
];
var maiJun2027Checked = false;
function ensureMaiJun2027() {
  if (maiJun2027Checked || !data || !data.weeks) return;
  maiJun2027Checked = true;
  var changed = false;
  MAI_JUN_2027.forEach(function (row) {
    var exists = data.weeks.some(function (w) { return w.weekKey === row[0]; });
    if (exists) return;
    var maxId = 0;
    data.weeks.forEach(function (w) { if (w.id > maxId) maxId = w.id; });
    var f = { tesourosTitle: row[5],
      faca: row[6].map(function (p) { return { title: p[0], minutes: p[1], demonstracao: false }; }),
      vida: row[7].map(function (p) { return { title: p[0], minutes: p[1] }; }) };
    data.weeks.push({ id: maxId + 1, weekKey: row[0],
      label: manualWeekLabel(row[0]), reading: row[1],
      openingSong: row[2], middleSong: row[3], closingSong: row[4],
      parts: manualPartSeeds(f) });
    changed = true;
  });
  if (changed && typeof saveData === "function") saveData();
}
