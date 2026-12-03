/* Самопроверка assets/js/readme-form.js (практика 5, таблицы для README.md).
   Запуск: node tools/test_readme_form.js assets/js/readme-form.js <README.md из assets/files/print_5_start.zip>
   Проверяет: пустая форма дает шаблон print_5_start.zip байт в байт; заполненная форма
   читается обратно без потерь; время и масса разбираются; подсказки по эталонам L4 и кейджа. */
"use strict";
var fs = require("fs"), assert = require("assert");
var RF = require(require("path").resolve(process.argv[2]));
var tpl = fs.readFileSync(process.argv[3], "utf8");
var n = 0;
function ok(name, f) { f(); n++; console.log("ok  " + name); }

ok("пустая форма = шаблон", function () { assert.strictEqual(RF.toMarkdown({}), tpl); });
ok("шаблон читается как пустой", function () { assert.deepStrictEqual(RF.fromMarkdown(tpl), {}); });

ok("время", function () {
  assert.strictEqual(RF.secs("1 ч 49 мин"), 6540);
  assert.strictEqual(RF.secs("28 мин 47 с"), 1727);
  assert.strictEqual(RF.secs("1h49m"), 6540);
  assert.strictEqual(RF.secs("1:49"), null);
  assert.strictEqual(RF.secs("около часа"), null);
});
ok("масса", function () {
  assert.strictEqual(RF.num("5,09"), 5.09);
  assert.strictEqual(RF.num("29.53 г"), 29.53);
  assert.strictEqual(RF.num("1,03 г / 0,34 м"), null);
});

var full = {
  name: "Иванов Иван", vert: "L4",
  vr_s: "5,09", vr_t: "29,53", vr_time: "1 ч 49 мин", va_s: "3,19", va_t: "27,92", va_time: "1 ч 34 мин",
  v_pos: "auto", v_why: "меньше поддержек и времени", vp_time: "1 ч 34 мин", vp_t: "27,92",
  pb_time: "1 ч 32 мин", pb_t: "27,92",
  p1_pred: "время ↑ ~10 %, масса ↑ ~15 %", p1_time: "1 ч 55 мин", p1_t: "36,40", p1_why: "стенки внутренние | толще",
  p2_pred: "↑", p2_time: "1 ч 40 мин", p2_t: "30,10", p2_why: "решетка гуще",
  p3_pred: "↓ ~20 %", p3_time: "1 ч 32 мин", p3_t: "27,92", p3_why: "упирается в предел объемной скорости",
  c_flat_s: "1,03", c_flat_t: "6,38", c_flat_time: "28 мин 47 с", c_flat_l: "поперек оси; сжатие прижимает швы, сдвиг и кручение вдоль швов",
  c_side_s: "1,08", c_side_t: "6,72", c_side_time: "30 мин 49 с", c_side_l: "вдоль оси; швы несут сдвиг по ширине",
  c_end_s: "1,34", c_end_t: "7,15", c_end_time: "38 мин 40 с", c_end_l: "вдоль оси; сдвиг по длине",
  s_tree_s: "1,03", s_tree_t: "6,38", s_tree_time: "28 мин 47 с", s_norm_s: "1,33", s_norm_t: "6,68", s_norm_time: "26 мин 56 с",
  c_pos: "flat", c_sup: "tree", c_why: "основная нагрузка — осевое сжатие; уступает в сдвиге"
};

ok("заполненная форма читается обратно", function () {
  var back = RF.fromMarkdown(RF.toMarkdown(full)), exp = Object.assign({}, full, {p1_why: "стенки внутренние / толще"});
  assert.deepStrictEqual(back, exp);
});
ok("частичный выбор кейджа читается обратно", function () {
  var d = {c_pos: "side"}; assert.deepStrictEqual(RF.fromMarkdown(RF.toMarkdown(d)), d);
  d = {c_why: "на торце печатать дольше всего"}; var b = RF.fromMarkdown(RF.toMarkdown(d));
  assert.strictEqual(b.c_why, d.c_why); assert.strictEqual(b.c_pos, "end");
});
ok("README, заполненный в редакторе", function () {
  var t = tpl.replace("Фамилия, имя:", "Фамилия, имя: Петров П.")
    .replace("Th12):", "Th12): L3")
    .replace("| «Автоориентация» |  |  |  |", "| «Автоориентация» | 4,1 | 30,2 | 1 ч 50 мин |")
    .replace("отправленная на печать: общее время — , итого — г.", "отправленная на печать: общее время — 1 ч 53 мин, итого — 31,80 г.")
    .replace("(одна фраза):", "(одна фраза): по правилу, потому что быстрее");
  var d = RF.fromMarkdown(t);
  assert.strictEqual(d.name, "Петров П."); assert.strictEqual(d.vert, "L3");
  assert.deepStrictEqual([d.va_s, d.va_t, d.va_time], ["4,1", "30,2", "1 ч 50 мин"]);
  assert.deepStrictEqual([d.vp_time, d.vp_t], ["1 ч 53 мин", "31,80"]);
  assert.strictEqual(d.v_pos, "rule");
});

function lv(d, part) { return RF.check(d).filter(function (m) { return m.part === part; }).map(function (m) { return m.lvl; }); }
ok("эталоны дают «совпадает»", function () {
  var m = RF.check(full);
  assert.ok(!m.some(function (x) { return x.lvl === "bad"; }), JSON.stringify(m.filter(function (x) { return x.lvl === "bad"; })));
  assert.deepStrictEqual(lv(full, "vertebra"), ["ok"]);
  assert.deepStrictEqual(lv(full, "print"), ["ok"]);
  assert.deepStrictEqual(lv(full, "cagepos"), ["ok", "ok", "ok"]);
  assert.strictEqual(RF.missing(full).length, 0);
});
ok("ошибки находятся", function () {
  var d = Object.assign({}, full, {vr_s: "0", vp_t: "35", c_side_s: "1,03 г (0,34 м)", s_norm_s: "1,03", s_norm_time: "28 мин 47 с", v_pos: "rule", c_flat_l: "просто так"});
  var m = RF.check(d), t = m.map(function (x) { return x.lvl + " " + x.text; }).join("\n");
  assert.ok(/bad По правилу: поддержка 0 г/.test(t), t);
  assert.ok(/bad Отличается от строки/.test(t), t);
  assert.ok(/bad Кейдж на боку: массу запишите числом/.test(t), t);
  assert.ok(/bad Обычная и древовидная/.test(t), t);
  assert.ok(/note Кейдж плашмя: укажите, поперек или вдоль/.test(t), t);
  var e = Object.assign({}, full, {vr_t: "33,0"});
  assert.ok(RF.check(e).some(function (x) { return x.lvl === "bad" && /эталона L4/.test(x.text); }));
  e = Object.assign({}, full, {v_pos: "rule", vp_time: "1 ч 49 мин", vp_t: "29,53"});
  assert.ok(RF.check(e).some(function (x) { return x.lvl === "note" && /меньшей массой поддержек/.test(x.text); }));
});
ok("изменения в «предскажи и проверь» считаются от исходной нарезки", function () {
  var t = RF.check(full).filter(function (x) { return x.part === "pp" && x.lvl === "note"; }).map(function (x) { return x.text; });
  assert.strictEqual(t.length, 3);
  assert.ok(/Строка 1 .*время \+23 мин \(\+25 %\), масса \+8,48 г \(\+30 %\)/.test(t[0]), t[0]);
  assert.ok(/Строка 3 .*время \+0 мин \(\+0 %\), масса \+0,00 г/.test(t[2]), t[2]);
});
ok("незаполненное перечисляется", function () {
  var m = RF.missing({name: "А"});
  assert.strictEqual(m.length, 9); assert.ok(m[0] === "позвонок");
});
console.log("все проверки пройдены: " + n);
