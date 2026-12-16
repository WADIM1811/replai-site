// Личный кабинет Replai — мини-приложение в Telegram и MAX
const API = "/api/me";
const root = document.documentElement;
const $ = (id) => document.getElementById(id);
const rub = (n) => Math.round(n).toLocaleString("ru-RU").replace(/ /g, " ") + " ₽";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const DAYS = { trial: 14, month: 30, year: 365 };
const PLANS = [
  { code: "trial", title: "Пробный период", per: { trial: "за 14 дней тарифа Pro" },
    feats: ["Всё, что есть в Pro, на вашем магазине", "Настройка под ключ за 1 день", "Без автосписаний",
            "2 000 ₽ засчитываем при переходе на месяц"] },
  { code: "pro", title: "Pro", hit: true, per: { month: "в месяц", year: "в год · 8 250 ₽ в месяц" },
    feats: ["Консультант 24/7 на сайте и в вашем Telegram-боте", "Каталог, цены, наличие, доставка", "Подбор товара и оформление заказа",
            "Заявки вам в Telegram или MAX", "Напоминание пропавшему покупателю через 24 ч",
            "ИИ-сотрудник для команды: ответы, утренняя сводка, отчёт за неделю", "До 10 документов в базе знаний"] },
  { code: "ultra", title: "Ultra", per: { month: "в месяц", year: "в год · 16 583 ₽ в месяц" },
    feats: ["Всё из Pro", "Своё имя, приветствие и цвет агента, без Replai", "Приглашение в чат через 20 секунд",
            "Сам предлагает акции и сопутствующие товары", "Каталог обновляется по ссылке каждый день",
            "Вы отвечаете покупателю сами — агент замолкает", "До 4 менеджеров, заявки в Битрикс24 и Excel",
            "Все диалоги в кабинете и отчёт ИИ каждую неделю", "Документы без ограничений"] },
];

const bridge = window.__bridge;                    // "tg", "max" или "" (просто браузер — показываем пример)
const tg = bridge === "tg" ? window.Telegram && Telegram.WebApp : null;
const mx = bridge === "max" ? window.WebApp : null;
let D = null, period = "month";

// ---------- тема ----------
const media = matchMedia("(prefers-color-scheme: dark)");
function applyTheme(pref, save) {
  const sys = tg && tg.colorScheme ? tg.colorScheme === "dark" : media.matches;
  const dark = pref === "dark" || (pref === "auto" && sys);
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.pref = pref;
  if (save) localStorage.setItem("replai-theme", pref);
  document.querySelectorAll("[data-theme-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === pref)));
  if (tg) { try { const bg = getComputedStyle(document.body).backgroundColor; tg.setHeaderColor(bg); tg.setBackgroundColor(bg); } catch (e) {} }
}
document.querySelectorAll("[data-theme-set]").forEach((b) => b.addEventListener("click", () => { applyTheme(b.dataset.themeSet, true); haptic(); }));
media.addEventListener("change", () => root.dataset.pref === "auto" && applyTheme("auto"));

// ---------- мессенджер ----------
function haptic() { try { tg && tg.HapticFeedback.selectionChanged(); } catch (e) {} }
function toast(text) {
  const t = $("toast"); t.textContent = text; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2200);
}
function openBot(payload) {
  const bots = (D && D.bots) || {};
  const q = payload ? `?start=${payload}` : "";
  const tgUrl = bots.tg ? `https://t.me/${bots.tg}${q}` : "";
  const maxUrl = bots.max ? `https://max.ru/${bots.max}${q}` : "";
  if (tg && tgUrl) return tg.openTelegramLink(tgUrl);
  if (mx && maxUrl) return mx.openMaxLink(maxUrl);
  const url = (D && D.user.platform === "max" ? maxUrl || tgUrl : tgUrl || maxUrl);
  if (url) window.open(url, "_blank", "noopener"); else toast("Ссылка на бота ещё не настроена");
}
function openExt(path) {
  const url = new URL(path, location.href).href;
  if (tg) return tg.openLink(url);
  if (mx) return mx.openLink(url);
  window.open(url, "_blank", "noopener");
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-bot],[data-ext],[data-go]");
  if (!b) return;
  if (b.dataset.go) return show(b.dataset.go);
  if (b.dataset.ext) return openExt(b.dataset.ext);
  openBot(b.dataset.bot);
});

// ---------- вкладки ----------
function show(page) {
  document.querySelectorAll(".page").forEach((p) => (p.hidden = p.dataset.page !== page));
  document.querySelectorAll("[data-tab]").forEach((b) => {
    if (b.dataset.tab === page) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  history.replaceState(null, "", location.pathname + location.search + (bridge ? location.hash : "#" + page));
  scrollTo(0, 0); haptic();
}
document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => show(b.dataset.tab)));

// ---------- отрисовка ----------
function statusPill(o) { return `<span class="st ${esc(o.status)}">${esc(o.status_text)}</span>`; }

function renderHome() {
  $("hello-name").textContent = D.user.name ? `, ${D.user.name.split(" ")[0]}` : "";
  $("balance").textContent = rub(D.balance);
  const card = $("plan-card");
  if (D.auth === "static") {   // сайт без сервера: личные данные показывает бот
    card.className = "plan-card none";
    card.innerHTML = `<span class="lbl">Ваш тариф и заявки</span><b class="name">В боте Replai</b>
      <span class="sub">Тариф, заявки и баланс бот пришлёт по кнопке ниже. Ещё нет тарифа — попробуйте 14 дней Pro, настроим за 1 день.</span>
      <button class="btn primary" type="button" data-bot="account">Мой аккаунт в боте</button>
      <button class="btn" type="button" data-bot="buy_trial_trial">Попробовать за 2 000 ₽</button>`;
    $("agents").innerHTML = "";
    return;
  }
  if (D.plan) {
    const p = D.plan, total = DAYS[p.period] || 30, pct = Math.max(4, Math.min(100, (p.days_left / total) * 100));
    card.className = "plan-card";
    card.innerHTML = `<span class="lbl">Ваш тариф</span><b class="name">${esc(p.title.split(" · ")[0])}</b>
      <span class="sub">${esc(p.title.split(" · ")[1] || "")} · до ${esc(p.until)}</span>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <span class="sub">Осталось ${p.days_left} ${plural(p.days_left, "день", "дня", "дней")}</span><br>
      <span class="pill">● ${esc(p.status_text)}</span>`;
  } else if (D.pending) {
    const p = D.pending;
    card.className = "plan-card none";
    card.innerHTML = `<span class="lbl">Заявка №${p.id}</span><b class="name">${esc(p.title.split(" · ")[0])}</b>
      <span class="sub">${esc(p.title.split(" · ")[1] || "")} · ${rub(p.price)}</span><br>${statusPill(p)}
      <button class="btn primary" type="button" data-bot="my">${p.status === "payment" ? "Оплатить в боте" : "Открыть заявку в боте"}</button>`;
  } else {
    card.className = "plan-card none";
    card.innerHTML = `<span class="lbl">Ваш тариф</span><b class="name">Не подключён</b>
      <span class="sub">${D.had_trial ? "Выберите тариф — подключим за 1 день." : "Попробуйте 14 дней тарифа Pro — настроим за 1 день."}</span>
      ${D.had_trial ? `<button class="btn primary" type="button" data-go="plans">Выбрать тариф</button>`
                    : `<button class="btn primary" type="button" data-bot="buy_trial_trial">Попробовать за 2 000 ₽</button>`}`;
  }
  renderAgents();
  $("orders").innerHTML = D.orders.length ? D.orders.map((o) => `<div class="item">
      <b>${esc(o.title)}</b>${statusPill(o)}<small>№${o.id} · ${esc(o.created)} · ${rub(o.price)}</small></div>`).join("")
    : `<div class="empty">Заявок пока нет. Оформите тариф во вкладке «Тарифы».</div>`;
}

const AGENT_ST = { live: "active", review: "payment", collecting: "new", paused: "expired" };
function renderAgents() {
  const shops = D.shops || [];
  const paid = D.plan || D.orders.some((o) => o.status === "paid");
  if (!shops.length) {
    $("agents").innerHTML = paid ? `<div class="card agent"><div class="card-h"><span class="ico" style="background:var(--accent)">🤖</span>
      <div><b>Соберём вашего агента</b><small>Майк спросит каталог и условия — 5 минут</small></div></div>
      <button class="btn primary" type="button" data-bot="build">Начать с Майком</button></div>` : "";
    return;
  }
  $("agents").innerHTML = shops.map((s) => {
    const counts = `${s.products} ${plural(s.products, "товар", "товара", "товаров")} · ${s.docs} ${plural(s.docs, "документ", "документа", "документов")}`;
    const extra = s.status !== "live" ? "" : s.ultra
      ? `<div class="row3"><button class="btn" type="button" data-dlg="${esc(s.id)}">💬 Диалоги</button>
         <button class="btn" type="button" data-xls="${esc(s.id)}">📥 Заявки в Excel</button>
         <button class="btn" type="button" data-bot="settings">⚙️ Настройки</button></div>
         ${s.catalog_url ? `<p class="muted small">🔗 Каталог по ссылке: ${esc(s.catalog_note || "ждёт первой загрузки")}</p>` : ""}`
      : `<button class="upsell" type="button" data-go="plans">💎 На Ultra: все диалоги, ответ покупателю, отчёты ИИ, свой стиль →</button>`;
    const body = s.status === "live"
      ? `<p class="muted small">Код для сайта — вставьте перед &lt;/body&gt;:</p>
         <code class="snippet">${esc(s.code)}</code>
         <div class="row2b"><button class="btn primary" type="button" data-copy="${esc(s.code)}">Скопировать код</button>
         <button class="btn" type="button" data-bot="install">🛠 Поставить на сайт</button>
         <button class="btn" type="button" data-bot="build">Дополнить</button></div>${extra}`
      : s.status === "review"
      ? `<p class="muted small">Майк собрал агента. Проверьте ответы — менеджер скоро одобрит запуск.</p>
         <div class="row2b">${s.test_url ? `<button class="btn primary" type="button" data-ext="${esc(s.test_url)}">Проверить агента</button>` : ""}
         <button class="btn" type="button" data-bot="build">Дополнить</button></div>`
      : `<p class="muted small">Майк собирает агента — продолжите в чате с ботом.</p>
         <button class="btn primary" type="button" data-bot="build">Продолжить с Майком</button>`;
    return `<div class="card agent"><div class="card-h"><span class="ico" style="background:var(--accent)">🤖</span>
      <div><b>Агент «${esc(s.name)}»</b><small>${counts}</small></div>
      <span class="st ${AGENT_ST[s.status] || "new"}">${esc(s.status_text)}</span></div>${body}</div>`;
  }).join("");
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-copy]");
  if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy); toast("Код скопирован"); }
  catch { toast("Не получилось скопировать — выделите код вручную"); }
});

// ---------- Ultra: диалоги покупателей, ответ, заявки в Excel ----------
let dlgShop = "", dlgSid = "", dlgTimer = null;
const api = (path, opts = {}) => fetch(path, { credentials: "same-origin", ...opts,
  headers: { ...authHeaders(), ...(opts.body ? { "Content-Type": "application/json" } : {}), ...(opts.headers || {}) } });
document.addEventListener("click", (e) => {
  const d = e.target.closest("[data-dlg],[data-xls],[data-sid]");
  if (!d) return;
  if (D.auth === "demo") return toast("Это пример кабинета");
  if (d.dataset.dlg) return openDialogs(d.dataset.dlg);
  if (d.dataset.xls) return downloadLeads(d.dataset.xls);
  openDialog(d.dataset.sid);
});
async function openDialogs(shopId) {
  dlgShop = shopId; dlgSid = "";
  $("dlg-title").textContent = "Диалоги"; $("dlg-view").hidden = true; $("dlg-list-box").hidden = false;
  show("dialogs");
  await loadDialogs();
}
async function loadDialogs() {
  const q = $("dlg-q").value.trim();
  const r = await api(`/api/shop/dialogs?s=${encodeURIComponent(dlgShop)}&q=${encodeURIComponent(q)}`);
  if (!r.ok) { $("dlg-list").innerHTML = `<div class="empty">${r.status === 403 ? "Диалоги — на тарифе Ultra." : "Не загрузилось, попробуйте ещё раз."}</div>`; return; }
  const { dialogs } = await r.json();
  $("dlg-list").innerHTML = dialogs.length ? dialogs.map((x) => `<button class="item dlg" type="button" data-sid="${esc(x.sid)}">
      <b>${esc(x.first || x.last)}</b><span class="amt">${x.count}</span>
      <small>${x.taken ? "🧑‍💼 ведёте вы · " : ""}${esc(x.when)} · ${esc((x.last_role === "user" ? "" : "↩ ") + x.last.slice(0, 80))}</small></button>`).join("")
    : `<div class="empty">${q ? "Ничего не нашлось." : "Диалогов пока нет — они появятся, когда покупатели напишут агенту."}</div>`;
}
let dlgQT = null;
$("dlg-q").addEventListener("input", () => { clearTimeout(dlgQT); dlgQT = setTimeout(loadDialogs, 350); });
async function openDialog(sid) {
  dlgSid = sid;
  $("dlg-list-box").hidden = true; $("dlg-view").hidden = false; $("dlg-title").textContent = "Диалог";
  await loadDialog();
  clearInterval(dlgTimer); dlgTimer = setInterval(() => !$("dlg-view").hidden && dlgSid && loadDialog(), 6000);
}
async function loadDialog() {
  const r = await api(`/api/shop/dialog?s=${encodeURIComponent(dlgShop)}&sid=${encodeURIComponent(dlgSid)}`);
  if (!r.ok) return;
  const d = await r.json();
  const who = { me: "Покупатель", bot: "Агент", owner: "Вы" };
  $("dlg-msgs").innerHTML = d.messages.map((m) => `<div class="cm ${m.from}"><small>${who[m.from]} · ${esc(m.when)}</small>${esc(m.text)}</div>`).join("");
  $("dlg-msgs").scrollTop = $("dlg-msgs").scrollHeight;
  $("dlg-release").hidden = !d.taken;
  $("dlg-note").textContent = d.taken ? "Вы ведёте диалог — агент молчит 30 минут после вашего последнего ответа."
                                      : "Напишите покупателю сами — агент в этом диалоге замолчит на 30 минут.";
}
$("dlg-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = $("dlg-text").value.trim();
  if (!text) return;
  const r = await api("/api/shop/reply", { method: "POST", body: JSON.stringify({ s: dlgShop, sid: dlgSid, text }) });
  if (r.ok) { $("dlg-text").value = ""; toast("Отправлено покупателю"); loadDialog(); } else toast("Не отправилось, попробуйте ещё раз");
});
$("dlg-release").addEventListener("click", async () => {
  await api("/api/shop/reply", { method: "POST", body: JSON.stringify({ s: dlgShop, sid: dlgSid, release: true }) });
  toast("Агент снова отвечает"); loadDialog();
});
$("dlg-back").addEventListener("click", () => {
  if (!$("dlg-view").hidden) { clearInterval(dlgTimer); dlgSid = ""; $("dlg-view").hidden = true; $("dlg-list-box").hidden = false;
                               $("dlg-title").textContent = "Диалоги"; return loadDialogs(); }
  show("home");
});
async function downloadLeads(shopId) {
  try {
    const r = await api(`/api/shop/leads.xlsx?s=${encodeURIComponent(shopId)}`);
    if (!r.ok) throw new Error(r.status);
    const url = URL.createObjectURL(await r.blob());
    const a = Object.assign(document.createElement("a"), { href: url, download: `zayavki-${shopId}.xlsx` });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch (e) { toast("Скачать не получилось — откройте кабинет на сайте"); }
}

function renderPlans() {
  const mine = D.plan && D.plan.plan;
  $("plans").innerHTML = PLANS.map((p) => {
    const per = p.code === "trial" ? "trial" : period;
    const price = D.prices[p.code][per];
    const off = p.code === "trial" && D.had_trial;
    const tag = mine === p.code ? `<span class="tag mine">Ваш тариф</span>` : p.hit ? `<span class="tag">Чаще всего берут</span>` : "";
    const btn = off ? `<button class="btn" type="button" disabled>Уже использован</button>`
      : `<button class="btn ${p.hit ? "primary" : ""}" type="button" data-bot="buy_${p.code}_${per}">${mine === p.code ? "Продлить" : "Оформить"}</button>`;
    const ok = !off && D.balance >= price ? `<span class="ok">✓ Хватает баланса — оплатите в одно нажатие</span>` : "";
    return `<div class="cplan ${p.hit ? "hit" : ""} ${off ? "off" : ""}">${tag}<h3>${p.title}</h3>
      <div class="price">${rub(price)}</div><div class="per">${p.per[per]}</div>
      <ul>${p.feats.map((f) => `<li>${f}</li>`).join("")}</ul>${btn}${ok}</div>`;
  }).join("");
}
document.querySelectorAll("[data-period]").forEach((b) => b.addEventListener("click", () => {
  period = b.dataset.period;
  document.querySelectorAll("[data-period]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  renderPlans(); haptic();
}));

function renderProfile() {
  const u = D.user;
  $("ava").textContent = (u.name || "?").trim().charAt(0).toUpperCase() || "?";
  $("me-name").textContent = u.name || "Без имени";
  $("me-since").textContent = u.since ? `Клиент с ${u.since}` : "";
  $("me-id").textContent = u.key || "—";
  $("me-platform").textContent = { max: "MAX", tg: "Telegram", g: "Gmail" }[u.platform] || u.platform || "—";
  if (u.email) $("me-since").textContent += (u.since ? " · " : "") + u.email;
  $("logout").hidden = D.auth !== "web";
  renderLinks();
  $("me-balance").textContent = rub(D.balance);
  $("ledger").innerHTML = D.ledger.length ? D.ledger.map((r) => `<div class="item">
      <b>${esc(r.reason || (r.delta > 0 ? "Пополнение" : "Списание"))}</b>
      <span class="amt ${r.delta > 0 ? "plus" : "minus"}">${r.delta > 0 ? "+" : "−"}${rub(Math.abs(r.delta))}</span>
      <small>${esc(r.date)}</small></div>`).join("")
    : `<div class="empty">Операций пока нет.</div>`;
}
// ---------- один аккаунт: Telegram + MAX + Gmail ----------
const LINKS = [["tg", "Telegram"], ["max", "MAX"], ["g", "Gmail"]];
function renderLinks() {
  const have = Object.fromEntries((D.accounts || []).map((a) => [a.platform, a]));
  $("links").innerHTML = LINKS.map(([p, title]) => {
    const a = have[p];
    if (a) return `<div class="lk on"><span class="ic ${p}"></span><b>${title}</b><small>${esc(a.name || "привязан")}</small><span class="ok">✓</span></div>`;
    const soon = p === "g" && !D.google_client_id;
    return `<div class="lk"><span class="ic ${p}"></span><b>${title}</b><small>не привязан</small>` +
      (soon ? `<span class="soon">скоро</span>` : `<button type="button" class="copy" data-link="${p}">Привязать</button>`) + `</div>`;
  }).join("");
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-link]");
  if (b) linkStart(b.dataset.link, b);
});
async function reload() {
  const r = await fetch(API, { headers: authHeaders(), credentials: "same-origin" });
  if (r.ok) { D = await r.json(); renderHome(); renderProfile(); }
}
async function linkStart(p, btn) {
  if (D.auth === "demo") return toast("Это пример кабинета");
  if (D.auth !== "web") {   // в мессенджере: другой мессенджер — кодом из бота, Gmail — на сайте
    if (p === "g") return toast("Gmail привязывается на сайте: войдите там и откройте «Профиль»");
    return openBot("linkcode");
  }
  if (p === "g") return linkGoogle();
  btn.disabled = true; btn.textContent = "Ждём…";
  try {
    const r = await fetch("/api/link/start", { method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ via: p }) });
    if (!r.ok) throw new Error(r.status);
    const { code, url } = await r.json();
    window.open(url, "_blank", "noopener");
    toast("Нажмите «Да, привязать» в боте");
    const until = Date.now() + 10 * 60 * 1000;
    while (Date.now() < until) {
      await new Promise((ok) => setTimeout(ok, 2000));
      const s = await (await fetch("/api/link/check?code=" + encodeURIComponent(code), { credentials: "same-origin" })).json();
      if (s.status === "ok") { toast("Привязано ✓"); return reload(); }
      if (s.status === "conflict") { toast("Этот мессенджер уже в другом аккаунте — напишите менеджеру"); break; }
      if (s.status === "expired") break;
    }
  } catch (e) { toast("Не получилось, попробуйте ещё раз"); }
  renderLinks();
}
function linkGoogle() {
  const slot = $("g-link"); slot.hidden = false;
  const go = () => {
    google.accounts.id.initialize({ client_id: D.google_client_id, callback: async (res) => {
      const r = await fetch("/api/link/google", { method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential: res.credential }) });
      const s = r.ok ? (await r.json()).status : "fail";
      slot.hidden = true;
      toast(s === "ok" || s === "already" ? "Gmail привязан ✓" : s === "conflict" ? "Этот Gmail уже в другом аккаунте — напишите менеджеру" : "Не получилось, попробуйте ещё раз");
      reload();
    } });
    google.accounts.id.renderButton(slot, { theme: "outline", size: "large", shape: "pill", text: "continue_with", locale: "ru" });
  };
  if (window.google && google.accounts) return go();
  const s = document.createElement("script");
  s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = go;
  document.head.appendChild(s);
}

$("logout").addEventListener("click", async () => {
  await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }).catch(() => {});
  location.replace("/");
});
$("copy-id").addEventListener("click", async () => {
  if (!D.user.key) return toast("ID покажет бот: «👤 Мой аккаунт»");
  try { await navigator.clipboard.writeText(D.user.key); toast("ID скопирован"); }
  catch (e) { toast(D.user.key); }
});

function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
}

// ---------- запуск ----------
function authHeaders() {
  const initData = tg ? tg.initData : mx ? mx.initData : "";
  return initData ? { Authorization: "tma " + initData, "X-Platform": bridge } : {};
}
// сайт без сервера (GitHub Pages): кабинет показывает тарифы, подключение и профиль, а личные данные — бот
const BOTS = { tg: "replai_shop_bot", max: "se1000005801_bot" };
function staticData() {
  const src = (tg && tg.initDataUnsafe) || (mx && mx.initDataUnsafe) || {};
  const u = src.user || {};
  const name = [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || "";
  return { auth: "static", demo: false, bots: BOTS, balance: 0, plan: null, pending: null, had_trial: false,
    orders: [], shops: [], ledger: [], accounts: [],
    user: { name, key: u.id ? `${bridge}:${u.id}` : "", platform: bridge, since: "" },
    prices: { trial: { trial: 2000 }, pro: { month: 9900, year: 99000 }, ultra: { month: 19900, year: 199000 } } };
}

async function start() {
  applyTheme(root.dataset.pref || "dark");
  if (tg) { tg.ready(); tg.expand(); if (!localStorage.getItem("replai-theme")) applyTheme("auto"); }
  if (mx) { try { mx.ready(); } catch (e) {} }
  const headers = authHeaders();
  const demo = !bridge && new URLSearchParams(location.search).get("demo") === "1";
  if (window.REPLAI_STATIC) { D = staticData(); document.body.classList.add("static"); }
  else try {
    const r = await fetch(API + (demo ? "?demo=1" : ""), { headers, credentials: "same-origin" });
    if (r.status === 401 && !bridge) return location.replace("/login.html");   // на сайте без входа — на вход
    if (r.status === 401) throw new Error("auth");
    if (!r.ok) throw new Error(r.status);
    D = await r.json();
  } catch (e) {
    $("loading").hidden = true;
    const err = $("error"); err.hidden = false;
    err.textContent = e.message === "auth" ? "Не удалось войти. Закройте кабинет и откройте его снова из бота."
                                           : "Нет связи с сервером. Попробуйте чуть позже.";
    return;
  }
  $("loading").hidden = true;
  $("demo-badge").hidden = !D.demo;
  renderHome(); renderPlans(); renderProfile();
  const first = (!bridge && location.hash.slice(1)) || "home";
  show(["home", "plans", "connect", "profile"].includes(first) ? first : "home");
}
start();
