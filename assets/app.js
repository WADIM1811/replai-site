// Настройки сайта — меняйте здесь
const CONFIG = {
  tgBot: "replai_shop_bot",          // username Telegram-бота без @
  maxBot: "se1000005801_bot",        // ник бота в MAX
  contactTg: "https://t.me/SaixtStudio",
  contactMax: "",                    // ссылка на ваш профиль в MAX
  email: "",                         // почта для клиентов
  phone: "",                         // телефон, напр. "+7 900 000-00-00"
  apiBase: "",                       // адрес сервера чата; пусто — тот же сайт
  chatInBots: true,                  // true — сайт без сервера (GitHub Pages): демо-чат ведёт в ботов
};

const PLANS = {
  trial: { title: "Пробный период", month: [2000, "за 14 дней тарифа Pro"], year: [2000, "за 14 дней тарифа Pro"] },
  pro: { title: "Тариф Pro", month: [9900, "в месяц"], year: [99000, "в год — 2 месяца в подарок"] },
  ultra: { title: "Тариф Ultra", month: [19900, "в месяц"], year: [199000, "в год — 2 месяца в подарок"] },
};
const rub = (n) => n.toLocaleString("ru-RU").replace(/ /g, " ") + " ₽";
const root = document.documentElement;
let period = "month";

// ---------- тема: тёмная / светлая / авто ----------
const media = matchMedia("(prefers-color-scheme: dark)");
function applyTheme(pref, save) {
  const tgScheme = window.Telegram && Telegram.WebApp && Telegram.WebApp.colorScheme;
  const dark = pref === "dark" || (pref === "auto" && (tgScheme ? tgScheme === "dark" : media.matches));
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.pref = pref;
  if (save) localStorage.setItem("replai-theme", pref);
  document.querySelectorAll("[data-theme-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === pref)));
}
document.querySelectorAll("[data-theme-set]").forEach((b) => b.addEventListener("click", () => applyTheme(b.dataset.themeSet, true)));
media.addEventListener("change", () => root.dataset.pref === "auto" && applyTheme("auto"));
applyTheme(root.dataset.pref || "dark");

// ---------- тарифы: месяц / год ----------
document.querySelectorAll("[data-period]").forEach((b) => b.addEventListener("click", () => {
  period = b.dataset.period;
  document.querySelectorAll("[data-period]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  document.querySelectorAll("[data-price-month]").forEach((el) => { el.textContent = el.dataset["price" + (period === "year" ? "Year" : "Month")]; });
  document.querySelectorAll("[data-per-month]").forEach((el) => { el.textContent = el.dataset["per" + (period === "year" ? "Year" : "Month")]; });
}));

// ---------- оформление: в бота Telegram или MAX ----------
const dlg = document.getElementById("buy");
function botLinks(plan) {
  const p = plan === "trial" ? "trial" : period;
  const payload = `buy_${plan}_${p}`;
  return {
    tg: CONFIG.tgBot ? `https://t.me/${CONFIG.tgBot}?start=${payload}` : "",
    max: CONFIG.maxBot ? `https://max.ru/${CONFIG.maxBot}?start=${payload}` : "",
  };
}
document.querySelectorAll("[data-buy]").forEach((b) => b.addEventListener("click", () => {
  const plan = b.dataset.buy;
  const [sum, per] = PLANS[plan][plan === "trial" ? "month" : period];
  const links = botLinks(plan);
  const app = window.Telegram && Telegram.WebApp && Telegram.WebApp.initData;
  if (app && links.tg) { Telegram.WebApp.openTelegramLink(links.tg); return; }   // внутри Telegram — сразу в бота
  document.getElementById("buy-title").textContent = PLANS[plan].title;
  document.getElementById("buy-sum").textContent = rub(sum);
  document.getElementById("buy-per").textContent = per;
  const tg = document.getElementById("buy-tg"), mx = document.getElementById("buy-max");
  tg.hidden = !links.tg; tg.href = links.tg || "#";
  mx.hidden = !links.max; mx.href = links.max || "#";
  if (typeof dlg.showModal === "function") dlg.showModal(); else (links.tg || links.max) && (location.href = links.tg || links.max);
}));
dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

// ---------- «Войти» без сервера: выбор Telegram или MAX ----------
const loginDlg = document.getElementById("login");
document.querySelectorAll("[data-login]").forEach((b) => b.addEventListener("click", (e) => {
  e.preventDefault();
  const tgUrl = CONFIG.tgBot ? `https://t.me/${CONFIG.tgBot}?start=account` : "";
  const maxUrl = CONFIG.maxBot ? `https://max.ru/${CONFIG.maxBot}?start=account` : "";
  const app = window.Telegram && Telegram.WebApp && Telegram.WebApp.initData;
  if (app && tgUrl) { Telegram.WebApp.openTelegramLink(tgUrl); return; }   // внутри Telegram — сразу в бота
  const tg = document.getElementById("login-tg"), mx = document.getElementById("login-max");
  tg.hidden = !tgUrl; tg.href = tgUrl || "#";
  mx.hidden = !maxUrl; mx.href = maxUrl || "#";
  if (loginDlg && typeof loginDlg.showModal === "function") loginDlg.showModal(); else location.href = tgUrl || maxUrl;
}));
if (loginDlg) loginDlg.addEventListener("click", (e) => { if (e.target === loginDlg) loginDlg.close(); });

// ---------- контакты из настроек ----------
const set = (sel, href, text) => document.querySelectorAll(sel).forEach((a) => {
  if (!href) { a.closest("li").hidden = true; return; }
  a.href = href; if (text) a.textContent = text;
});
set('[data-contact="tg"]', CONFIG.contactTg);
set('[data-contact="max"]', CONFIG.contactMax);
set('[data-contact="email"]', CONFIG.email && "mailto:" + CONFIG.email, CONFIG.email);
set('[data-contact="phone"]', CONFIG.phone && "tel:" + CONFIG.phone.replace(/[^\d+]/g, ""), CONFIG.phone);

// ---------- живой пример диалога ----------
const msgs = [...document.querySelectorAll("#msgs .msg")];
const typing = document.getElementById("typing");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
function playChat() {
  if (reduce) { msgs.forEach((m) => m.classList.add("show")); return; }
  msgs.forEach((m) => m.classList.remove("show"));
  let t = 300;
  msgs.forEach((m) => {
    const bot = m.classList.contains("bot");
    if (bot) {
      setTimeout(() => { m.before(typing); typing.classList.add("on"); }, t);
      t += 900;
    }
    setTimeout(() => { typing.classList.remove("on"); m.classList.add("show"); }, t);
    t += bot ? 500 : 1100;
  });
  setTimeout(playChat, t + 6000);
}
const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); playChat(); } });
io.observe(document.getElementById("msgs"));

// ---------- вкладки: Главная / Чат с агентом ----------
const homeView = document.getElementById("home-view");
const chatView = document.getElementById("chat-view");
function route() {
  const chat = location.hash === "#chat";
  homeView.hidden = chat;
  chatView.hidden = !chat;
  document.querySelectorAll("[data-tab]").forEach((a) => {
    if ((a.dataset.tab === "chat") === chat) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  if (chat) { scrollTo(0, 0); openChat(); return; }
  const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (target) requestAnimationFrame(() => target.scrollIntoView());   // раздел мог быть скрыт, пока открыт чат
}
window.addEventListener("hashchange", route);

// ---------- живой чат с агентом (демо, лимит вопросов) ----------
const live = {
  box: document.getElementById("live-msgs"), form: document.getElementById("chat-form"),
  input: document.getElementById("chat-text"), chips: document.getElementById("chips"),
  status: document.getElementById("live-status"), left: document.getElementById("quota-left"),
  limit: document.getElementById("quota-limit"), loaded: false, busy: false, state: null,
};
const sid = localStorage.getItem("replai-sid") || (() => {
  const v = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + "-web");
  localStorage.setItem("replai-sid", v); return v;
})();
const api = (CONFIG.apiBase || "") + "/api/chat";
const liveTyping = typing.cloneNode(true);
liveTyping.removeAttribute("id");

function bubble(kind, text) {
  const el = document.createElement("div");
  el.className = "msg show " + kind;
  el.textContent = text;
  live.box.appendChild(el);
  live.box.scrollTop = live.box.scrollHeight;
  return el;
}
function resetDate(ms) {
  return new Date(ms).toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}
function applyState(s) {
  live.state = s;
  live.left.textContent = s.left;
  live.limit.textContent = s.limit;
  const out = s.left <= 0;
  live.input.disabled = out || live.busy;
  live.form.querySelector("button").disabled = out || live.busy;
  live.chips.hidden = out || live.box.querySelectorAll(".msg.me").length > 0;
  live.input.placeholder = out ? `Вопросы закончились — снова ${resetDate(s.reset_at)}` : "Напишите как покупатель…";
}
function limitNote(s) {
  bubble("note", `Демо-лимит: ${s.limit} вопросов за 7 дней. Новые вопросы откроются ${resetDate(s.reset_at)}.\n` +
    "Хотите такого консультанта для своего магазина — оформите пробный период на вкладке «Главная».");
}
function chatInBots() {
  const quota = document.querySelector(".quota");
  if (quota) quota.hidden = true;
  const head = document.querySelector(".chat.live .chat-head b");
  if (head) head.textContent = "Майк — ИИ-консультант Replai";
  const info = document.querySelector(".cv-info .muted");
  if (info) info.textContent = "Майк — такой же ИИ-продавец, какого мы подключим вашему магазину. Напишите ему " +
    "в Telegram или MAX: спросите как покупатель, узнайте про тарифы и подключение — он ответит за секунды.";
  bubble("bot", "Здравствуйте! Я ИИ-консультант Replai. Здесь, на сайте, демо-чат временно не работает — " +
    "но меня можно попробовать прямо сейчас в Telegram или MAX: расскажу, как я продаю, покажу тарифы и " +
    "помогу подключить агента к вашему магазину.");
  const row = document.createElement("div");
  row.className = "msg show note bot-links";
  [["Открыть в Telegram", CONFIG.tgBot && `https://t.me/${CONFIG.tgBot}`],
   ["Открыть в MAX", CONFIG.maxBot && `https://max.ru/${CONFIG.maxBot}`]].forEach(([text, href]) => {
    if (!href) return;
    const a = document.createElement("a");
    a.className = "btn primary small"; a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = text;
    row.appendChild(a);
  });
  live.box.appendChild(row);
  live.status.textContent = "● в Telegram и MAX";
  live.input.disabled = true; live.form.querySelector("button").disabled = true; live.chips.hidden = true;
  live.input.placeholder = "Демо-чат открыт в Telegram и MAX";
}
async function openChat() {
  if (live.loaded) return;
  live.loaded = true;
  if (CONFIG.chatInBots) { chatInBots(); return; }
  try {
    const r = await fetch(`${api}?sid=${encodeURIComponent(sid)}`);
    if (!r.ok) throw new Error(r.status);
    const s = await r.json();
    document.getElementById("demo-shop").textContent = s.shop;
    bubble("bot", `Здравствуйте! Я консультант магазина «${s.shop}». Подберу снаряжение для похода, подскажу размер ` +
      "и оформлю заказ. Что ищете?");
    s.messages.forEach((m) => bubble(m.from, m.text));
    if (!s.online) { offline("Демо-чат сейчас выключен. Загляните позже!"); return; }
    applyState(s);
    if (s.left <= 0) limitNote(s);
  } catch (e) {
    offline("Демо-чат сейчас недоступен. Попробуйте позже или напишите нам в Telegram.");
  }
}
function offline(text) {
  bubble("note", text);
  live.status.textContent = "● не в сети";
  live.input.disabled = true; live.form.querySelector("button").disabled = true; live.chips.hidden = true;
}
async function ask(text) {
  text = text.trim();
  if (!text || live.busy || !live.state || live.state.left <= 0) return;
  live.busy = true;
  bubble("me", text);
  live.input.value = "";
  applyState(live.state);
  live.box.appendChild(liveTyping); liveTyping.classList.add("on");
  live.box.scrollTop = live.box.scrollHeight;
  try {
    const r = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" },
                                 body: JSON.stringify({ sid, text }) });
    const s = await r.json();
    liveTyping.classList.remove("on");
    if (s.reply) bubble("bot", s.reply);
    else if (s.error === "limit") limitNote(s);
    else if (s.error === "cap") bubble("note", "Демо на сегодня занято — слишком много желающих. Загляните завтра!");
    else bubble("note", "Не получилось ответить — вопрос не засчитан. Попробуйте ещё раз.");
    live.busy = false;
    if (s.limit) applyState(s);
  } catch (e) {
    liveTyping.classList.remove("on");
    live.busy = false;
    bubble("note", "Нет связи с сервером — вопрос не засчитан. Попробуйте ещё раз.");
    applyState(live.state);
  }
  if (!live.input.disabled) live.input.focus();
}
live.form.addEventListener("submit", (e) => { e.preventDefault(); ask(live.input.value); });
live.chips.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => ask(b.textContent)));
route();

// ---------- мини-приложение Telegram (и других мессенджеров) ----------
// Скрипт Telegram грузим только когда страница открыта как мини-приложение: обычным посетителям он не нужен.
if (/tgWebApp/.test(location.hash + location.search)) {
  const s = document.createElement("script");
  s.src = "https://telegram.org/js/telegram-web-app.js";
  s.onload = () => {
    const app = Telegram.WebApp;
    app.ready(); app.expand();
    root.classList.add("in-app");
    if (!localStorage.getItem("replai-theme")) applyTheme("auto");
  };
  document.head.appendChild(s);
} else if (/[?&]app=1/.test(location.search)) {
  root.classList.add("in-app");   // для MAX и других: открывайте ссылку с ?app=1
}
