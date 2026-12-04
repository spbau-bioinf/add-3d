/* ==========================================================================
   readme-form.js — таблицы для записей практики 5 (README.md) прямо на страницах.
   Включение: {% include readme5.html part="vertebra|print|pp|cagepos|cagesup|cagechoice|all" %}.
   Значения хранятся в localStorage (ключ rm5:readme, вне ключей add3d…: «Начать заново»
   их не стирает); «Скачать README.md» собирает файл в формате print_5_start.zip,
   «Загрузить README.md…» переносит значения начатого файла в таблицы.
   Подсказки сверяют числа с эталонами task 5-1, 5-2, 5-4, 5-6 (допуск 4 %).
   Самопроверка: node tools/test_readme_form.js assets/js/readme-form.js <README.md из print_5_start.zip>.
   ========================================================================== */
var ReadmeForm = (function () {
  "use strict";

  var KEY = "rm5:readme", TOL = 0.04;
  // Эталоны нарезки (task 5-1 и 5-6, «Проверьте себя»), время в секундах.
  var VERT = {Th12: [4.50, 23.64, 5220], L1: [6.01, 26.85, 5940], L2: [6.07, 28.78, 6180],
    L3: [6.79, 31.80, 6780], L4: [5.09, 29.53, 6540], L5: [4.09, 28.12, 6120]};
  var CAGE = {flat: [1.03, 6.38, 1727], side: [1.08, 6.72, 1849], end: [1.34, 7.15, 2320]};
  var CAGE_NORM_FLAT = [1.33, 6.68, 1616];

  var V_POS = {rule: "по правилу", auto: "«Автоориентация»"};
  // Подсказка к «по правилу» в таблице (tip.js); текст — копия rule5 из _data/tips.yml.
  var RULE_TIP = "Положение по правилу: позвонок стоит на столе так же, как в позвоночнике стоящего человека. Тело опирается на замыкательную пластинку, дужка с отростками отходит назад и в стороны. Файлы позвонков из папки преподавателя уже лежат так, поворачивать модель не нужно (task 5-1, раздел 4).";
  function tipRow(r) { r[0] = '<span class="tip" tabindex="0" data-tip="' + RULE_TIP + '">' + r[0] + "</span>"; return r; }
  var C_POS = {flat: "плашмя", side: "на боку", end: "на торце"};
  var C_SUP = {tree: "древовидная (авто)", norm: "обычная (авто)"};
  var PP = [["p1", "стенок 2 → 4"], ["p2", "плотность заполнения 15 → 30 %"], ["p3", "скорость заполнения 270 → 350 мм/с"]];
  var CROWS = [["flat", "плашмя"], ["side", "на боку"], ["end", "на торце"]];
  var SROWS = [["tree", "Древовидная (авто)"], ["norm", "Обычная (авто)"]];

  var L = {
    name: "Фамилия, имя:",
    vert: "Мой позвонок (L1, L2, L3, L4, L5 или Th12):",
    vwhy: "Выбранное положение и почему (одна фраза):",
    vp: "Нарезка, отправленная на печать:",
    pb: "Исходная нарезка копии без изменений:",
    cwhy: "Выбор положения и типа поддержки и обоснование (одна-две фразы: какая нагрузка основная, в чем выбранное положение уступает другим):"
  };

  /* ---------- числа ---------- */
  function num(s) {
    var m = String(s || "").replace(/\s/g, "").replace(",", ".").match(/^-?\d+(\.\d+)?(г|g)?\.?$/i);
    return m ? parseFloat(m[0]) : null;
  }
  function secs(s) {
    s = String(s || "").toLowerCase().replace(/,/g, " ").trim();
    if (!s || /\d\s*:\s*\d/.test(s)) return null;
    var re = /(\d+)\s*(ч|h|мин|м|min|m|сек|с|s)\.?/g, t = 0, n = 0, m, rest = s;
    while ((m = re.exec(s))) {
      var k = m[2], v = +m[1];
      t += (k === "ч" || k === "h") ? v * 3600 : (k === "с" || k === "сек" || k === "s") ? v : v * 60;
      n++; rest = rest.replace(m[0], "");
    }
    return n && !/\d/.test(rest) ? t : null;
  }
  function fmt(x, d) { return x.toFixed(d).replace(".", ","); }
  function hms(t) {
    t = Math.round(Math.abs(t));
    if (t >= 3600) { var mm = Math.round(t / 60); return Math.floor(mm / 60) + " ч " + (mm % 60) + " мин"; }
    return Math.floor(t / 60) + " мин" + (t % 60 ? " " + (t % 60) + " с" : "");
  }
  function near(a, b) { return Math.abs(a - b) <= TOL * Math.abs(b) + 1e-9; }
  function trio(d, p) { return [num(d[p + "_s"]), num(d[p + "_t"]), secs(d[p + "_time"])]; }
  function full(x) { return x[0] !== null && x[1] !== null && x[2] !== null; }
  function same(x, ref) { return near(x[0], ref[0]) && near(x[1], ref[1]) && near(x[2], ref[2]); }
  function refText(r) { return fmt(r[0], 2) + " г; " + fmt(r[1], 2) + " г; " + hms(r[2]); }

  /* ---------- README.md ---------- */
  function cell(v) { return String(v || "").replace(/\s*\n\s*/g, " ").replace(/\|/g, "/").trim(); }
  function row(c) { return "| " + c.map(cell).join(" | ") + " |"; }
  function line(lbl, v) { v = cell(v); return v ? lbl + " " + v : lbl; }
  function pair(lbl, time, mass) { return lbl + " общее время — " + cell(time) + ", итого — " + (cell(mass) ? cell(mass) + " " : "") + "г."; }
  function lead(lbl, v) { return lbl ? lbl + (cell(v) ? " — " + cell(v) : "") : v; }

  function toMarkdown(d) {
    var o = [
      "# Практика 5. Слайсинг и печать в Bambu Studio 2.9.2.62", "",
      line(L.name, d.name), "",
      "## Позвонок (task 5-1, task 5-2)", "",
      line(L.vert, d.vert), "",
      "Сравнение положений на столе (поддержки «Древовидная (авто)», профиль 0.20mm Standard @BBL A1M):", "",
      "| Положение | Поддержка, г | Итого, г | Общее время |", "|---|---|---|---|",
      row(["по правилу: тело на замыкательной пластинке", d.vr_s, d.vr_t, d.vr_time]),
      row(["«Автоориентация»", d.va_s, d.va_t, d.va_time]), "",
      line(L.vwhy, lead(V_POS[d.v_pos], d.v_why)), "",
      pair(L.vp, d.vp_time, d.vp_t), "",
      "## Предскажи и проверь (task 5-4, копия проекта позвонка)", "",
      pair(L.pb, d.pb_time, d.pb_t), "",
      "| Изменение | Прогноз | Общее время | Итого, г | Объяснение расхождения прогноза и факта |", "|---|---|---|---|---|"
    ];
    PP.forEach(function (p) { o.push(row([p[1], d[p[0] + "_pred"], d[p[0] + "_time"], d[p[0] + "_t"], d[p[0] + "_why"]])); });
    o.push("", "## Кейдж 2 : 1 (task 5-6)", "", "Сравнение положений (поддержки «Древовидная (авто)»):", "",
      "| Положение | Поддержка, г | Итого, г | Общее время | Слои относительно оси позвоночника; какую нагрузку несут швы |",
      "|---|---|---|---|---|");
    CROWS.forEach(function (c) { var p = "c_" + c[0]; o.push(row([c[1], d[p + "_s"], d[p + "_t"], d[p + "_time"], d[p + "_l"]])); });
    o.push("", "Два типа поддержек для выбранного положения:", "", "| Тип поддержки | Поддержка, г | Итого, г | Общее время |", "|---|---|---|---|");
    SROWS.forEach(function (c) { var p = "s_" + c[0]; o.push(row([c[1], d[p + "_s"], d[p + "_t"], d[p + "_time"]])); });
    var head = d.c_pos || d.c_sup ? [C_POS[d.c_pos], C_SUP[d.c_sup]].filter(Boolean).join(", ") : "";
    o.push("", line(L.cwhy, lead(head, d.c_why)));
    return o.join("\n") + "\n";
  }

  function fromMarkdown(text) {
    var d = {}, lines = String(text).replace(/\r/g, "").split("\n");
    function after(i, lbl) {   // значение после метки: эта строка и продолжение до пустой строки
      var v = lines[i].slice(lbl.length).trim();
      for (var j = i + 1; j < lines.length && lines[j].trim() && !/^[#|]/.test(lines[j]); j++) v += " " + lines[j].trim();
      return v.trim();
    }
    function strip(v, map, key) {   // «по правилу — …» → v_pos и текст
      for (var k in map) {
        if (v.indexOf(map[k] + " — ") === 0) { d[key] = k; return v.slice(map[k].length + 3); }
        if (v === map[k]) { d[key] = k; return ""; }
      }
      return v;
    }
    function pairOf(v, p) {
      var m = v.match(/общее время\s*[—-]\s*([^,]*),\s*итого\s*[—-]\s*([^г]*)г?/i);
      if (m) { d[p + "_time"] = m[1].trim(); d[p + "_t"] = m[2].trim(); }
    }
    lines.forEach(function (s, i) {
      var t = s.trim();
      if (t.indexOf("|") === 0) {
        var c = t.replace(/^\||\|$/g, "").split("|").map(function (x) { return x.trim(); }), k = c[0].toLowerCase();
        var put = function (p, keys) { keys.forEach(function (n, j) { if (c[j + 1]) d[p + n] = c[j + 1]; }); };
        if (k.indexOf("по правилу") === 0) put("vr", ["_s", "_t", "_time"]);
        else if (k.indexOf("автоориентация") >= 0) put("va", ["_s", "_t", "_time"]);
        else if (k.indexOf("стенок") === 0) put("p1", ["_pred", "_time", "_t", "_why"]);
        else if (k.indexOf("плотность") === 0) put("p2", ["_pred", "_time", "_t", "_why"]);
        else if (k.indexOf("скорость") === 0) put("p3", ["_pred", "_time", "_t", "_why"]);
        else if (k === "плашмя") put("c_flat", ["_s", "_t", "_time", "_l"]);
        else if (k === "на боку") put("c_side", ["_s", "_t", "_time", "_l"]);
        else if (k === "на торце") put("c_end", ["_s", "_t", "_time", "_l"]);
        else if (k.indexOf("древовидная") === 0) put("s_tree", ["_s", "_t", "_time"]);
        else if (k.indexOf("обычная") === 0) put("s_norm", ["_s", "_t", "_time"]);
        return;
      }
      if (t.indexOf(L.name) === 0) d.name = after(i, L.name);
      else if (t.indexOf("Мой позвонок") === 0) { var m = t.match(/\):\s*(.*)$/); var v = m ? m[1] : ""; var w = v.match(/th\s*12|l\s*[1-5]/i); if (w) d.vert = w[0].replace(/\s/g, "").replace(/^th/i, "Th").replace(/^l/, "L"); }
      else if (t.indexOf("Выбранное положение") === 0) {
        var vw = strip(after(i, L.vwhy), V_POS, "v_pos");
        if (!d.v_pos) { if (/автоориент/i.test(vw)) d.v_pos = "auto"; else if (/по правилу/i.test(vw)) d.v_pos = "rule"; }
        d.v_why = vw;
      }
      else if (t.indexOf(L.vp) === 0) pairOf(t, "vp");
      else if (t.indexOf(L.pb) === 0) pairOf(t, "pb");
      else if (t.indexOf("Выбор положения и типа поддержки") === 0) {
        var cw = after(i, L.cwhy), pre = cw.match(/^(плашмя|на боку|на торце)?(?:, )?(древовидная \(авто\)|обычная \(авто\))?(?: — |$)/);
        if (pre && pre[0]) {   // начало, которое пишет toMarkdown: «положение, поддержка — »
          if (pre[1]) d.c_pos = {"плашмя": "flat", "на боку": "side", "на торце": "end"}[pre[1]];
          if (pre[2]) d.c_sup = pre[2].indexOf("древ") === 0 ? "tree" : "norm";
          cw = cw.slice(pre[0].length);
        } else {
          var pm = cw.match(/плашмя|на боку|на торце/i); if (pm) d.c_pos = {"плашмя": "flat", "на боку": "side", "на торце": "end"}[pm[0].toLowerCase()];
          if (/древовид/i.test(cw)) d.c_sup = "tree"; else if (/обычн/i.test(cw)) d.c_sup = "norm";
        }
        d.c_why = cw;
      }
    });
    Object.keys(d).forEach(function (k) { if (d[k] === "") delete d[k]; });
    return d;
  }

  /* ---------- проверки ---------- */
  // Сообщение: {part, lvl: "ok" | "bad" | "note", text}
  function check(d) {
    var out = [];
    function say(part, lvl, text) { out.push({part: part, lvl: lvl, text: text}); }
    function fmtCheck(part, p, name) {
      var bad = false;
      ["_s", "_t"].forEach(function (s) { if (d[p + s] && num(d[p + s]) === null) bad = true; });
      if (bad) say(part, "bad", name + ": массу запишите числом в граммах, например 5,09 (без метров).");
      if (d[p + "_time"] && secs(d[p + "_time"]) === null) say(part, "bad", name + ": время запишите как в программе, например «1 ч 49 мин» или «28 мин 47 с».");
    }

    /* позвонок */
    fmtCheck("vertebra", "vr", "По правилу"); fmtCheck("vertebra", "va", "«Автоориентация»");
    var vr = trio(d, "vr"), va = trio(d, "va");
    if (full(vr)) {
      if (vr[0] === 0) say("vertebra", "bad", "По правилу: поддержка 0 г — флажок «Включить поддержку» снят (раздел 4, шаг 1).");
      else if (d.vert && VERT[d.vert]) {
        var r = VERT[d.vert];
        if (same(vr, r)) say("vertebra", "ok", "По правилу: совпадает с эталоном " + d.vert + " (допуск 4 %).");
        else say("vertebra", "bad", "По правилу: отличается от эталона " + d.vert + " (" + refText(r) + ") больше чем на 4 %. Позвонок повернут, выбран другой материал или профиль процесса (task 5-0, раздел 4); если позвонок указан неверно, исправьте его.");
      } else say("vertebra", "note", "Выберите свой позвонок: тогда строка «по правилу» сверится с эталоном.");
    }
    if (full(va) && va[0] === 0) say("vertebra", "bad", "«Автоориентация»: поддержка 0 г — флажок «Включить поддержку» снят.");
    if (full(vr) && full(va) && d.v_pos) {
      var best = null;
      if (vr[0] <= va[0] && vr[2] <= va[2]) best = "rule"; else if (va[0] <= vr[0] && va[2] <= vr[2]) best = "auto";
      else best = vr[0] < va[0] ? "rule" : "auto";
      if (best !== d.v_pos) say("vertebra", "note", "По правилу страницы выбирается положение с меньшей массой поддержек (при равенстве — с меньшим временем): здесь это " + V_POS[best] + ". Если выбрали другое, объясните почему.");
    }

    /* отправленная нарезка */
    fmtCheck("print", "vp", "Отправленная нарезка");
    var vp = [num(d.vp_t), secs(d.vp_time)], ch = d.v_pos === "auto" ? va : d.v_pos === "rule" ? vr : null;
    if (vp[0] !== null && vp[1] !== null) {
      if (!ch || !full(ch)) say("print", "note", "Заполните таблицу положений и выбор на task 5-1: с выбранной строкой сверяется эта нарезка.");
      else if (near(vp[0], ch[1]) && near(vp[1], ch[2])) say("print", "ok", "Совпадает со строкой выбранного положения " + V_POS[d.v_pos] + " (допуск 4 %).");
      else say("print", "bad", "Отличается от строки " + V_POS[d.v_pos] + " (" + fmt(ch[1], 2) + " г; " + hms(ch[2]) + ") больше чем на 4 %: позвонок стоит не в выбранном положении или изменены настройки (task 5-2, раздел 2).");
    }

    /* предскажи и проверь */
    fmtCheck("pp", "pb", "Исходная нарезка копии");
    var pb = [num(d.pb_t), secs(d.pb_time)];
    if (pb[0] !== null && pb[1] !== null && vp[0] !== null && vp[1] !== null) {
      if (near(pb[0], vp[0]) && near(pb[1], vp[1])) say("pp", "ok", "Исходная нарезка копии совпадает с отправленной нарезкой (допуск 4 %).");
      else say("pp", "bad", "Исходная нарезка копии отличается от отправленной (" + fmt(vp[0], 2) + " г; " + hms(vp[1]) + ") больше чем на 4 %: копия сделана не из vertebra_5.3mf или в ней уже изменена настройка (раздел 1).");
    }
    PP.forEach(function (p, i) {
      var k = p[0], t = num(d[k + "_t"]), s = secs(d[k + "_time"]), name = "Строка " + (i + 1);
      if (d[k + "_t"] && t === null) say("pp", "bad", name + ": массу запишите числом в граммах.");
      if (d[k + "_time"] && s === null) say("pp", "bad", name + ": время запишите как в программе, например «1 ч 49 мин».");
      if (t !== null && s !== null && pb[0] !== null && pb[1] !== null) {
        var dt = s - pb[1], dm = t - pb[0];
        say("pp", "note", name + " (" + p[1] + "): время " + (dt < 0 ? "−" : "+") + hms(dt) + " (" + (dt < 0 ? "−" : "+") + fmt(Math.abs(100 * dt / pb[1]), 0) + " %), масса " + (dm < 0 ? "−" : "+") + fmt(Math.abs(dm), 2) + " г (" + (dm < 0 ? "−" : "+") + fmt(Math.abs(100 * dm / pb[0]), 0) + " %) от исходной нарезки.");
      }
    });

    /* кейдж: положения */
    CROWS.forEach(function (c) {
      var p = "c_" + c[0]; fmtCheck("cagepos", p, "Кейдж " + c[1]);
      var x = trio(d, p);
      if (full(x)) {
        if (x[0] === 0) say("cagepos", "bad", "Кейдж " + c[1] + ": поддержка 0 г — флажок «Включить поддержку» снят (раздел 1, шаг 3).");
        else if (same(x, CAGE[c[0]])) say("cagepos", "ok", "Кейдж " + c[1] + ": совпадает с эталоном (допуск 4 %).");
        else say("cagepos", "note", "Кейдж " + c[1] + ": отличается от эталона cage_ref.stl (" + refText(CAGE[c[0]]) + ") больше чем на 4 %. Для своего кейджа из практики 4 это допустимо; для эталона проверьте масштаб 200 % и высоту Z (раздел 2).");
      }
      var l = d[p + "_l"];
      if (l && !/попер|вдол/i.test(l)) say("cagepos", "note", "Кейдж " + c[1] + ": укажите, поперек или вдоль оси позвоночника идут слои (task 5-5, раздел 4).");
      if (l && !/сжат|сдвиг|круч/i.test(l)) say("cagepos", "note", "Кейдж " + c[1] + ": назовите нагрузку на швы: сжатие, сдвиг или кручение (task 5-5, раздел 4).");
    });

    /* кейдж: два типа поддержек */
    SROWS.forEach(function (c) { fmtCheck("cagesup", "s_" + c[0], c[1]); });
    var st = trio(d, "s_tree"), sn = trio(d, "s_norm");
    if (!d.c_pos && (full(st) || full(sn))) say("cagesup", "note", "Выберите положение кейджа в строке «Выбор» (task 5-6, раздел 5): эта таблица заполняется для него.");
    if (d.c_pos && full(st)) {
      var cp = trio(d, "c_" + d.c_pos);
      if (full(cp) && !same(st, cp)) say("cagesup", "note", "Древовидная: числа отличаются от строки «" + C_POS[d.c_pos] + "» таблицы положений больше чем на 4 %. Проверьте положение кейджа: высоту Z в строке «Размер».");
    }
    if (full(st) && full(sn) && st[0] === sn[0] && st[2] === sn[2]) say("cagesup", "bad", "Обычная и древовидная поддержки дали одинаковые числа: тип поддержки не сменился (раздел 3, шаг 4).");
    if (d.c_pos === "flat" && full(sn)) {
      if (same(sn, CAGE_NORM_FLAT)) say("cagesup", "ok", "Обычная, плашмя: совпадает с эталоном (допуск 4 %).");
      else say("cagesup", "note", "Обычная, плашмя: отличается от эталона cage_ref.stl (" + refText(CAGE_NORM_FLAT) + ") больше чем на 4 %; для своего кейджа это допустимо.");
    }

    /* кейдж: выбор */
    if (d.c_why && !/шв|сжат|сдвиг|круч|нагруз/i.test(d.c_why)) say("cagechoice", "note", "Назовите нагрузку, которую считаете основной, и то, в чем выбранное положение уступает другим (задание 1).");
    return out;
  }

  // Незаполненное: по разделам, как в task 5-8, раздел 2.
  function missing(d) {
    var m = [];
    function need(cond, text) { if (cond) m.push(text); }
    function rowEmpty(p, n) { for (var i = 0; i < n.length; i++) if (!cell(d[p + n[i]])) return true; return false; }
    need(!cell(d.name), "фамилия и имя");
    need(!d.vert, "позвонок");
    need(rowEmpty("vr", ["_s", "_t", "_time"]) || rowEmpty("va", ["_s", "_t", "_time"]), "таблица положений позвонка (task 5-1)");
    need(!d.v_pos || !cell(d.v_why), "выбор положения позвонка и причина (task 5-1)");
    need(rowEmpty("vp", ["_t", "_time"]), "отправленная нарезка позвонка (task 5-2)");
    need(rowEmpty("pb", ["_t", "_time"]), "исходная нарезка копии (task 5-4)");
    need(PP.some(function (p) { return rowEmpty(p[0], ["_pred", "_time", "_t", "_why"]); }), "таблица «предскажи и проверь»: прогноз, время, масса и объяснение в каждой строке (task 5-4)");
    need(CROWS.some(function (c) { return rowEmpty("c_" + c[0], ["_s", "_t", "_time", "_l"]); }), "таблица положений кейджа, включая слои и нагрузку на швы (task 5-6)");
    need(SROWS.some(function (c) { return rowEmpty("s_" + c[0], ["_s", "_t", "_time"]); }), "два типа поддержек кейджа (task 5-6)");
    need(!d.c_pos || !d.c_sup || !cell(d.c_why), "выбор положения и типа поддержки кейджа и обоснование (task 5-6)");
    return m;
  }

  /* ---------- страница ---------- */
  var PARTS = {vertebra: 1, print: 1, pp: 1, cagepos: 1, cagesup: 1, cagechoice: 1};

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* хранилище недоступно: значения живут до закрытия страницы */ } }

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function inp(k, label, cls, ph) {
    return '<input type="text" class="rf__in ' + (cls || "") + '" data-k="' + k + '" aria-label="' + esc(label) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + ">";
  }
  function sel(k, label, opts) {
    var h = '<select class="rf__sel" data-k="' + k + '" aria-label="' + esc(label) + '"><option value="">— выберите —</option>';
    for (var v in opts) h += '<option value="' + v + '">' + esc(opts[v]) + "</option>";
    return h + "</select>";
  }
  function table(head, rows) {
    return '<div class="table-scroll"><table class="rf__table"><thead><tr>' + head.map(function (h) { return "<th>" + h + "</th>"; }).join("") +
      "</tr></thead><tbody>" + rows.map(function (r) { return "<tr>" + r.map(function (c, i) { return i ? "<td>" + c + "</td>" : "<th scope=\"row\">" + c + "</th>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
  }
  function trioRow(p, name, extra) {
    var r = [name, inp(p + "_s", name + ": поддержка, г", "rf__num"), inp(p + "_t", name + ": итого, г", "rf__num"), inp(p + "_time", name + ": общее время", "rf__time", p.indexOf("v") === 0 ? "ч мин" : "мин с")];
    return extra ? r.concat(extra) : r;
  }

  var BUILD = {
    vertebra: function () {
      return '<div class="rf__line"><label>Фамилия, имя ' + inp("name", "Фамилия, имя", "rf__text") + "</label>" +
        '<label>Мой позвонок <select class="rf__sel" data-k="vert" aria-label="Мой позвонок"><option value="">— выберите —</option>' +
        Object.keys(VERT).map(function (v) { return '<option value="' + v + '">' + v + "</option>"; }).join("") + "</select></label></div>" +
        table(["Положение", "Поддержка, г", "Итого, г", "Общее время"], [tipRow(trioRow("vr", "по правилу")), trioRow("va", "«Автоориентация»")]) +
        '<div class="rf__line"><label>Выбор ' + sel("v_pos", "Выбранное положение позвонка", V_POS) + "</label>" +
        '<label class="rf__grow">почему (одна фраза) ' + inp("v_why", "Почему выбрано это положение", "rf__text") + "</label></div>";
    },
    print: function () {
      return '<div class="rf__line"><span>Нарезка, отправленная на печать:</span><label>общее время ' + inp("vp_time", "Отправленная нарезка: общее время", "rf__time", "ч мин") +
        "</label><label>итого, г " + inp("vp_t", "Отправленная нарезка: итого, г", "rf__num") + "</label></div>";
    },
    pp: function () {
      var rows = PP.map(function (p, i) {
        var k = p[0], n = "Строка " + (i + 1);
        return [p[1], inp(k + "_pred", n + ": прогноз", "rf__text", "например: время ↑ ~20 %"), inp(k + "_time", n + ": общее время", "rf__time"),
          inp(k + "_t", n + ": итого, г", "rf__num"), inp(k + "_why", n + ": почему так", "rf__text")];
      });
      return '<div class="rf__line"><span>Исходная нарезка копии без изменений:</span><label>общее время ' + inp("pb_time", "Исходная нарезка копии: общее время", "rf__time", "ч мин") +
        "</label><label>итого, г " + inp("pb_t", "Исходная нарезка копии: итого, г", "rf__num") + "</label></div>" +
        table(["Изменение", "Прогноз", "Общее время", "Итого, г", "Почему так: совпало или разошлось"], rows) +
        '<p class="rf__info">Поля факта открываются, когда записан прогноз; после записи факта прогноз не меняется.</p>';
    },
    cagepos: function () {
      return table(["Положение", "Поддержка, г", "Итого, г", "Общее время", "Слои относительно оси позвоночника; какую нагрузку несут швы"],
        CROWS.map(function (c) { return trioRow("c_" + c[0], c[1], [inp("c_" + c[0] + "_l", c[1] + ": слои и нагрузка на швы", "rf__text", "поперек или вдоль оси; нагрузка")]); }));
    },
    cagesup: function () {
      return table(["Тип поддержки", "Поддержка, г", "Итого, г", "Общее время"], SROWS.map(function (c) { return trioRow("s_" + c[0], c[1]); }));
    },
    cagechoice: function () {
      return '<div class="rf__line"><label>Положение ' + sel("c_pos", "Выбранное положение кейджа", C_POS) + "</label><label>Поддержка " + sel("c_sup", "Выбранный тип поддержки", C_SUP) + "</label></div>" +
        '<label class="rf__block">Обоснование: какая нагрузка основная, в чем выбранное положение уступает другим<textarea class="rf__area" rows="3" data-k="c_why"></textarea></label>';
    }
  };
  var TITLES = {vertebra: "Позвонок (task 5-1)", print: "Отправленная нарезка (task 5-2)", pp: "Предскажи и проверь (task 5-4)",
    cagepos: "Кейдж: три положения (task 5-6)", cagesup: "Кейдж: два типа поддержек (task 5-6)", cagechoice: "Кейдж: выбор (task 5-6)"};

  var boxes = [], data = {}, uid = 0;

  function sync() {   // поля ← data, блокировки «предскажи и проверь», подсказки
    boxes.forEach(function (b) {
      Array.prototype.forEach.call(b.el.querySelectorAll("[data-k]"), function (f) {
        var v = data[f.getAttribute("data-k")] || "";
        if (f !== document.activeElement && f.value !== v) f.value = v;
      });
      PP.forEach(function (p) {
        var pred = cell(data[p[0] + "_pred"]), fact = cell(data[p[0] + "_time"]) || cell(data[p[0] + "_t"]);
        Array.prototype.forEach.call(b.el.querySelectorAll('[data-k^="' + p[0] + '_"]'), function (f) {
          var k = f.getAttribute("data-k");
          if (k === p[0] + "_pred") f.readOnly = !!fact && !!pred;
          else {
            f.disabled = !pred && !cell(data[k]);
            f.title = f.disabled ? "Сначала запишите прогноз" : "";
            f.placeholder = f.disabled ? "—" : k === p[0] + "_why" ? "совпало / разошлось, потому что…" : k === p[0] + "_time" ? "ч мин" : "";
          }
        });
      });
      var msgs = check(data).filter(function (m) { return b.parts.indexOf(m.part) >= 0; }), list = b.el.querySelector(".gv__warns");
      if (b.all) {
        var miss = missing(data);
        msgs.unshift(miss.length ? {lvl: "note", text: "Не заполнено: " + miss.join("; ") + "."} : {lvl: "ok", text: "Все таблицы и выборы заполнены."});
      }
      list.innerHTML = msgs.map(function (m) { return '<li class="gv__' + m.lvl + '">' + esc(m.text) + "</li>"; }).join("");
    });
  }

  function download() {
    var blob = new Blob([toMarkdown(data)], {type: "text/markdown;charset=utf-8"}), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "README.md";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function mount(el) {
    var part = el.getAttribute("data-rf"), parts = part === "all" ? Object.keys(PARTS) : part.split(/[ ,]+/).filter(function (p) { return PARTS[p]; });
    var id = "rf-file-" + (++uid), html = "";
    if (el.getAttribute("data-bar") !== "no") {
      html += '<div class="gv__bar"><span>Записи для <code>README.md</code></span><span class="gv__spacer"></span>' +
        '<button type="button" class="tool-btn tool-btn--main rf__down">Скачать README.md</button>' +
        '<label class="tool-btn" for="' + id + '">Загрузить README.md…</label><input type="file" id="' + id + '" accept=".md,.txt,text/markdown,text/plain" hidden></div>' +
        '<p class="rf__info">Значения сохраняются в этом браузере. В конце каждой практики скачайте <code>README.md</code> в папку <code>print_5</code>.</p>';
    }
    parts.forEach(function (p) { html += (parts.length > 1 ? '<p class="rf__title">' + TITLES[p] + "</p>" : "") + BUILD[p](); });
    el.innerHTML = html + '<ul class="gv__warns" aria-live="polite"></ul>';
    boxes.push({el: el, parts: parts, all: part === "all"});
    el.addEventListener("input", function (e) {
      var k = e.target.getAttribute && e.target.getAttribute("data-k");
      if (!k) return;
      data[k] = e.target.value; save(data); sync();
    });
    el.addEventListener("change", function (e) {
      if (e.target.getAttribute("data-k")) { data[e.target.getAttribute("data-k")] = e.target.value; save(data); sync(); }
    });
    var down = el.querySelector(".rf__down"); if (down) down.addEventListener("click", download);
    var file = el.querySelector('input[type="file"]');
    if (file) file.addEventListener("change", function () {
      var f = file.files && file.files[0]; if (!f) return;
      f.text().then(function (t) {
        var got = fromMarkdown(t);
        Object.keys(got).forEach(function (k) { data[k] = got[k]; });
        save(data); sync(); file.value = "";
      });
    });
  }

  function init() {
    var els = document.querySelectorAll(".rf[data-rf]");
    if (!els.length) return;
    data = load();
    Array.prototype.forEach.call(els, mount);
    sync();
    window.addEventListener("storage", function (e) { if (e.key === KEY) { data = load(); sync(); } });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  }
  return {toMarkdown: toMarkdown, fromMarkdown: fromMarkdown, check: check, missing: missing, num: num, secs: secs};
})();
if (typeof module !== "undefined") module.exports = ReadmeForm;
