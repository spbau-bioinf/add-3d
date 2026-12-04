// Всплывающие подсказки к терминам: <span class="tip" tabindex="0" data-tip="…"> (_includes/tip.html).
// Открывают: наведение, фокус с клавиатуры, нажатие (касание). Закрывают: уход курсора, Esc, прокрутка, нажатие в другом месте.
// Подсказка одна на страницу и стоит position: fixed — ее не обрезают блоки с прокруткой (таблицы).
(function () {
  if (window.tipInit) return;
  window.tipInit = true;
  var st = document.createElement("style");
  st.textContent = ".tip{border-bottom:1px dashed currentColor;cursor:help}" +
    ".tip:focus-visible{outline:2px solid var(--c-accent-bright,#2563eb);outline-offset:2px;border-radius:2px}" +
    ".tip-bubble{position:fixed;z-index:1000;max-width:min(24rem,calc(100vw - 16px));padding:.55rem .75rem;font-size:.9rem;line-height:1.45;" +
    "font-weight:400;text-align:left;color:var(--c-bg,#fff);background:var(--c-text,#1f2328);border-radius:6px;box-shadow:0 4px 14px rgba(0,0,0,.25)}" +
    ".tip-bubble[hidden]{display:none}";
  document.head.appendChild(st);
  var b = document.createElement("div"), cur = null, timer = 0;
  b.className = "tip-bubble"; b.id = "tip-bubble"; b.setAttribute("role", "tooltip"); b.hidden = true;

  function show(el) {
    clearTimeout(timer);
    if (!b.parentNode) document.body.appendChild(b);
    if (cur && cur !== el) cur.removeAttribute("aria-describedby");
    cur = el; el.setAttribute("aria-describedby", "tip-bubble");
    b.textContent = el.getAttribute("data-tip"); b.hidden = false;
    var r = el.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight, m = 8;
    var y = r.bottom + 6;
    if (y + h > innerHeight - m && r.top - h - 6 > m) y = r.top - h - 6;   // внизу экрана — над термином
    b.style.left = Math.max(m, Math.min(r.left, innerWidth - w - m)) + "px";
    b.style.top = y + "px";
  }
  function hide() {
    clearTimeout(timer);
    if (cur) cur.removeAttribute("aria-describedby");
    cur = null; b.hidden = true;
  }
  function later() { clearTimeout(timer); timer = setTimeout(hide, 200); }   // время перевести курсор на подсказку
  function tipOf(n) { return n && n.closest ? n.closest(".tip[data-tip]") : null; }

  document.addEventListener("mouseover", function (e) {
    var t = tipOf(e.target);
    if (t) show(t); else if (b.contains(e.target)) clearTimeout(timer);
  });
  document.addEventListener("mouseout", function (e) {
    if (!cur || document.activeElement === cur) return;
    var from = tipOf(e.target) || (b.contains(e.target) ? b : null), to = e.relatedTarget;
    if (from && !(to && (cur.contains(to) || b.contains(to)))) later();
  });
  document.addEventListener("focusin", function (e) { var t = tipOf(e.target); if (t) show(t); });
  document.addEventListener("focusout", function (e) { if (tipOf(e.target) === cur) hide(); });
  document.addEventListener("click", function (e) {
    var t = tipOf(e.target);
    if (t) show(t); else if (cur && !b.contains(e.target)) hide();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && cur) { var c = cur; hide(); c.blur(); } });
  addEventListener("scroll", function () { if (cur) hide(); }, {passive: true});
  addEventListener("resize", function () { if (cur) hide(); });
})();
