const NAV = [
  ["overview", "نمای کلی"],
  ["agent", "اتاق ایجنت"],
  ["chat", "گفتگو"],
  ["services", "سرویس‌ها"],
  ["accounts", "اکانت‌ها"],
  ["models", "مدل‌ها"],
  ["files", "فایل‌ها"],
  ["terminal", "ترمینال"],
  ["system", "سیستم"],
];
const MOBILE = ["overview", "agent", "services", "chat"];
const SERVICES = {
  panel: ["پنل", "3000", "رابط فرمان"],
  agent: ["ایجنت", "3004", "چت، فاکتور، ساپورت"],
  watcher: ["واتچر", "تلگرام", "پاسخ پیام‌ها"],
  terminal: ["ترمینال", "3001", "فقط روی خودِ ماشین"],
  backup: ["بکاپ", "3010", "نقطهٔ بازگشت"],
  tunnel: ["تونل", "لبه", "راه بیرون، نه پورت باز"],
};
const TREE = {
  name: "signal",
  kind: "dir",
  children: [
    {
      name: "src",
      kind: "dir",
      children: [
        { name: "panel.tsx", kind: "file", note: "پوستهٔ اتاق فرمان" },
        { name: "routes.ts", kind: "file", note: "مسیرهای پنل، همه پشت نشست" },
      ],
    },
    {
      name: "mini-services",
      kind: "dir",
      children: [
        { name: "agent", kind: "dir", children: [{ name: "index.ts", kind: "file", note: "هستهٔ ایجنت" }] },
        { name: "terminal", kind: "dir", children: [{ name: "index.mjs", kind: "file", note: "شل محدود به loopback" }] },
      ],
    },
    { name: "README.md", kind: "file", note: "از سیگنال تا سیستم" },
    { name: "Caddyfile", kind: "file", note: "فقط پورت‌های مجاز، بدون پروکسی باز" },
  ],
};

const app = document.querySelector("#app");
let seq = 1;
const nid = (p) => `${p}-${++seq}`;
const state = {
  view: "overview",
  more: false,
  services: { panel: true, agent: true, watcher: true, terminal: true, backup: true, tunnel: true },
  messages: [
    {
      id: "m-seed",
      role: "agent",
      text: "اتاق سیگنال بالاست. کلیدها این‌جا نیستند؛ فقط وضعیت و تصمیم.",
      traces: [{ id: "t-seed", tool: "room.boot", detail: "پوسته بدون سکرت بالا آمد", status: "ok", ms: 40 }],
    },
  ],
  thinking: false,
  approval: "open",
  path: [],
  term: [{ kind: "out", text: "اتاق سیگنال — شل محلی. help را بزن." }],
  load: [22, 28, 26, 31, 29, 34, 33, 38, 36, 32, 35, 41, 39, 37, 34],
};

function clock() {
  return new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit" }).format(new Date());
}
function upCount() {
  return Object.values(state.services).filter(Boolean).length;
}
function label(id) {
  return NAV.find((n) => n[0] === id)?.[1] ?? "";
}
function plan(text) {
  const q = text.trim();
  if (/وضعیت|سرویس|زنده|آنلاین|انلاین/.test(q)) {
    return {
      traces: [
        { tool: "services.status", detail: "سلامت پنل، واتچر، ترمینال و بکاپ", status: "ok", ms: 160 },
        { tool: "watcher.state", detail: "حالت دائمی، بدون مکث", status: "ok", ms: 90 },
      ],
      answer: "اتاق بالاست. واتچر روی حالت دائمی است، ترمینال فقط از داخل همین ماشین دیده می‌شود، و بکاپ بعدی سر نیم‌ساعت بسته می‌شود.",
    };
  }
  if (/فاکتور|سفارش|وو/.test(q)) {
    return {
      traces: [
        { tool: "woo.latest", detail: "آخرین سفارش ثبت‌شده در نقشهٔ کالا", status: "ok", ms: 220 },
        { tool: "invoice.draft", detail: "پیش‌نویس شماره، بدون ارسال", status: "wait", ms: 140 },
      ],
      answer: "یک پیش‌نویس فاکتور آماده است. تا تأیید نکنی برای مشتری ارسال نمی‌شود.",
    };
  }
  if (/بازنشانی|ریست/.test(q)) {
    reset();
    return { traces: [{ tool: "preview.reset", detail: "برگشت به حالت اول", status: "ok", ms: 30 }], answer: "پیش‌نمایش به حالت اول برگشت. سرور واقعی دست نخورده است." };
  }
  return {
    traces: [
      { tool: "persona.read", detail: "لحن مالک و محدودیت نرخ", status: "ok", ms: 80 },
      { tool: "llm.complete", detail: "مدل پیش‌فرض، بدون چاپ کلید", status: "ok", ms: 310 },
    ],
    answer: `گرفتم. «${q.slice(0, 80)}» را روی مسیر مدل پیش‌فرض می‌برم و خروجی را همین‌جا نگه می‌دارم، نه در لاگ عمومی.`,
  };
}
function send(text) {
  const clean = text.trim();
  if (!clean || state.thinking) return;
  state.messages.push({ id: nid("m"), role: "user", text: clean });
  state.thinking = true;
  render();
  const planned = plan(clean);
  setTimeout(() => {
    state.messages.push({ id: nid("m"), role: "agent", text: planned.answer, traces: planned.traces.map((t) => ({ ...t, id: nid("t") })) });
    state.thinking = false;
    render();
  }, 700);
}
function decide(next) {
  if (state.approval !== "open") return;
  state.approval = next;
  state.messages.push({
    id: nid("m"),
    role: "agent",
    text: next === "approved" ? "پیام گروهی تأیید شد و در صف ارسال همین پیش‌نمایش قرار گرفت." : "پیام گروهی رد شد. چیزی ارسال نمی‌شود.",
    traces: [{ id: nid("t"), tool: "owner.approve", detail: next === "approved" ? "تأیید انسان" : "رد انسان", status: next === "approved" ? "ok" : "fail", ms: 20 }],
  });
  render();
}
function runLine(line) {
  const cmd = line.trim();
  if (!cmd) return "";
  if (cmd === "help") return "دستورها: help  status  services  ls  pwd  date  clear";
  if (cmd === "status" || cmd === "services") return `اتاق سیگنال · ${upCount()} سرویس بالا · این شل شبیه‌سازی است و به سرور وصل نیست.`;
  if (cmd === "pwd") return "/home/operator/signal";
  if (cmd === "ls") return "src  mini-services  README.md  Caddyfile";
  if (cmd === "date") return new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran", dateStyle: "medium", timeStyle: "short" }).format(new Date());
  if (cmd === "clear") return "__CLEAR__";
  return `دستور ناشناس: ${cmd.split(" ")[0]}  —  help`;
}
function exec(line) {
  const out = runLine(line);
  if (out === "__CLEAR__") state.term = [];
  else {
    state.term.push({ kind: "in", text: line });
    if (out) state.term.push({ kind: "out", text: out });
    state.term = state.term.slice(-40);
  }
  render();
}
function nodeAt(path) {
  let node = TREE;
  for (const part of path) {
    node = node.children?.find((c) => c.name === part);
    if (!node) return null;
  }
  return node;
}
function reset() {
  state.services = { panel: true, agent: true, watcher: true, terminal: true, backup: true, tunnel: true };
  state.approval = "open";
  state.path = [];
  state.load = [22, 28, 26, 31, 29, 34, 33, 38, 36, 32, 35, 41, 39, 37, 34];
}
function go(view) {
  state.view = view;
  state.more = false;
  render();
}

function card(inner) {
  return `<section class="card">${inner}</section>`;
}
function composer(placeholder) {
  return `<form class="composer" data-send>
    <input name="q" autocomplete="off" placeholder="${placeholder}" />
    <button class="primary" type="submit">بفرست</button>
  </form>`;
}
function traces(list) {
  if (state.thinking) return `<p class="muted">ایجنت مسیر را می‌چیند…</p>`;
  if (!list?.length) return `<p class="muted">هنوز ردی نیست. یک جمله بفرست.</p>`;
  const fa = { ok: "انجام شد", wait: "منتظر تأیید", fail: "متوقف", run: "در حال اجرا" };
  return list
    .map(
      (t, i) => `<div class="trace" style="animation-delay:${i * 60}ms">
        <div class="row"><b>${t.tool}</b><span class="tag ${t.status}">${fa[t.status]} · ${t.ms ?? 0}ms</span></div>
        <div class="muted" style="font-size:.85rem">${t.detail}</div>
      </div>`,
    )
    .join("");
}
function overview() {
  const healthy = upCount();
  const max = Math.max(...state.load);
  const bars = state.load.map((n) => `<span style="height:${Math.round((n / max) * 100)}%"></span>`).join("");
  const cards = Object.entries(SERVICES)
    .map(([k, [name, port, blurb]]) => {
      const on = state.services[k];
      return `<button class="card svc" data-toggle="${k}"><div><b>${name}</b><div class="muted" style="font-size:.8rem">${blurb} · ${port}</div></div><span class="tag ${on ? "ok" : "fail"}">${on ? "بالا" : "خواب"}</span></button>`;
    })
    .join("");
  return `
    <div><p class="kicker">سلامت اتاق</p><h2>${healthy} از ۶ سرویس بالا</h2></div>
    ${card(`<svg class="wave" viewBox="0 0 600 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 48 C 40 48 40 18 80 18 S 120 62 160 62 S 200 10 240 10 S 280 54 320 54 S 360 22 400 22 S 440 66 480 66 S 520 28 560 28 S 600 48 640 48" fill="none" stroke="#3dff8f" stroke-width="2"><animate attributeName="d" dur="3.2s" repeatCount="indefinite" values="M0 48 C 40 48 40 18 80 18 S 120 62 160 62 S 200 10 240 10 S 280 54 320 54 S 360 22 400 22 S 440 66 480 66 S 520 28 560 28 S 600 48 640 48;M0 40 C 40 20 40 58 80 58 S 120 16 160 16 S 200 60 240 60 S 280 22 320 22 S 360 64 400 64 S 440 18 480 18 S 520 52 560 52 S 600 40 640 40;M0 48 C 40 48 40 18 80 18 S 120 62 160 62 S 200 10 240 10 S 280 54 320 54 S 360 22 400 22 S 440 66 480 66 S 520 28 560 28 S 600 48 640 48"/></path></svg>`)}
    ${card(`<div class="row"><b>بار اتاق</b><span class="muted">شبیه‌سازی</span></div><div class="bars">${bars}</div>`)}
    <div class="grid two">${cards}</div>`;
}
function agent() {
  const latest = [...state.messages].reverse().find((m) => m.role === "agent");
  const decision =
    state.approval === "open"
      ? card(`<p class="kicker">تصمیم باز</p><h2 style="font-size:1rem">ارسال پیام گروهی</h2><p class="muted">پیش‌نویس برای مشتریان فعال: «تمدید این ماه با همان حجم». تا تأیید نکنی از صف خارج نمی‌شود.</p><div class="actions"><button class="primary" data-decide="approved">تأیید</button><button class="ghost" data-decide="rejected">رد</button></div>`)
      : card(`<span class="muted">${state.approval === "approved" ? "آخرین تصمیم: تأیید شد." : "آخرین تصمیم: رد شد."}</span>`);
  return `
    <div><p class="kicker">ردّ کار ایجنت</p><h2>هر ابزار جدا، هر ارسال با تأیید</h2></div>
    ${decision}
    ${card(`<div class="row"><b>آبشار ابزار</b>${state.thinking ? `<span class="tag ok">در حال فکر</span>` : ""}</div>${traces(latest?.traces)}`)}
    ${card(composer("مثلاً: وضعیت سرویس‌ها"))}`;
}
function chat() {
  const bubbles = state.messages
    .map((m) => `<article class="card bubble ${m.role}"><div class="muted" style="font-size:.75rem">${m.role === "user" ? "تو" : "ایجنت"}</div><p style="margin:.35rem 0 0">${m.text}</p></article>`)
    .join("");
  return `<div><p class="kicker">رشتهٔ مالک</p><h2>گفتگو داخل اتاق</h2></div>${bubbles}${state.thinking ? card(`<span class="muted">در حال فکر…</span>`) : ""}${card(composer("پیام برای ایجنت"))}`;
}
function services() {
  const rows = Object.entries(SERVICES)
    .map(([k, [name, port, blurb]]) => {
      const on = state.services[k];
      return `<div class="card svc"><div><b>${name}</b><div class="muted" style="font-size:.8rem">${blurb} · ${port}</div></div><button class="switch ${on ? "on" : ""}" data-toggle="${k}" aria-label="${name}"><i></i></button></div>`;
    })
    .join("");
  return `<div><p class="kicker">روشن و خاموش</p><h2>سرویس‌های همین پیش‌نمایش</h2></div>${rows}<p class="muted">خاموش کردن فقط حالت دمو را عوض می‌کند. به سرور وصل نیست.</p>`;
}
function accounts() {
  return `<div><p class="kicker">واتچر تلگرام</p><h2>اکانت‌ها، بدون توکن</h2></div>
    ${card(`<b>اپراتور</b><p class="muted">مالک اتاق. تأیید نهایی با اوست.</p>`)}
    ${card(`<b>واتچر پشتیبانی</b><p class="muted">حالت دائمی. شناسه و نشست این‌جا ذخیره نمی‌شود.</p>`)}
    ${card(`<b>مشتری نمونه</b><p class="muted">فقط برای دیدن صف پاسخ. پیام واقعی ارسال نمی‌شود.</p>`)}`;
}
function models() {
  return `<div><p class="kicker">مسیر مدل</p><h2>بدون چاپ کلید</h2></div>
    ${card(`<div class="row"><b>پیش‌فرض</b><span class="tag ok">فعال</span></div><p class="muted">پاسخ گفتگو و فاکتور از همین مسیر می‌آید.</p>`)}
    ${card(`<div class="row"><b>رزرو</b><span class="tag">خاموش</span></div><p class="muted">اگر سهمیهٔ پیش‌فرض تمام شود، صف همین‌جا می‌ماند.</p>`)}`;
}
function files() {
  const node = nodeAt(state.path);
  const kids = node?.children ?? [];
  const crumb = ["signal", ...state.path].join(" / ");
  const rows = kids
    .map((c) => {
      const action = c.kind === "dir" ? `data-enter="${c.name}"` : "";
      return `<button class="svc" ${action}><div><b>${c.kind === "dir" ? "▾ " : ""}${c.name}</b><div class="muted" style="font-size:.8rem">${c.note || (c.kind === "dir" ? "پوشه" : "فایل")}</div></div></button>`;
    })
    .join("");
  const back = state.path.length ? `<button class="ghost" data-up>یک پوشه عقب</button>` : "";
  return `<div><p class="kicker">درخت پروژه</p><h2>فایل‌ها</h2></div>${card(`<div class="crumb">${crumb}</div><div class="grid" style="margin-top:.7rem">${rows || `<span class="muted">${node?.note || "خالی"}</span>`}</div><div class="actions">${back}</div>`)}`;
}
function terminal() {
  const lines = state.term.map((l) => `<div class="${l.kind}">${l.kind === "in" ? "$ " + l.text : l.text}</div>`).join("");
  return `<div><p class="kicker">شل محلی</p><h2>ترمینال</h2></div>${card(`<div class="term">${lines}<form data-term class="composer" style="margin-top:.8rem"><input name="q" autocomplete="off" placeholder="help" /><button class="primary" type="submit">اجرا</button></form>`)}`;
}
function system() {
  return `<div><p class="kicker">ناحیهٔ حساس</p><h2>سیستم</h2></div>
    ${card(`<b>این پوسته کلید، هش و پروکسی باز ندارد.</b><p class="muted">بازنشانی فقط پیش‌نمایش را برمی‌گرداند.</p><div class="actions"><button class="ghost" data-reset>بازنشانی پیش‌نمایش</button></div>`)}`;
}

const VIEWS = { overview, agent, chat, services, accounts, models, files, terminal, system };

function render() {
  const healthy = Object.values(state.services).every(Boolean);
  const side = NAV.map(([id, name]) => `<button class="${state.view === id ? "on" : "off"}" data-go="${id}">${name}</button>`).join("");
  const dock = MOBILE.map((id) => `<button class="${state.view === id ? "on" : ""}" data-go="${id}">${label(id)}</button>`).join("");
  const extra = NAV.filter(([id]) => !MOBILE.includes(id))
    .map(([id, name]) => `<button data-go="${id}">${name}</button>`)
    .join("");
  app.innerHTML = `<div class="shell">
    <aside class="side"><div class="brand"><i class="mark"></i><div><b>اتاق سیگنال</b><span>CiaNet</span></div></div><nav class="nav">${side}</nav></aside>
    <section class="main">
      <header class="top"><div><p class="muted">تهران · ${clock()}</p><h1>${label(state.view)}</h1></div><p class="health"><i class="dot ${healthy ? "ok" : "bad"}"></i>${healthy ? "اتاق سالم" : "یک سرویس خواب است"}</p></header>
      <div class="view">${VIEWS[state.view]()}</div>
    </section>
  </div>
  <nav class="dock"><div class="dock-row">${dock}<button class="${state.more ? "on" : ""}" data-more>بیشتر</button></div>${state.more ? `<div class="more">${extra}</div>` : ""}</nav>`;
  const focus = app.querySelector("input");
  app.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => go(b.dataset.go)));
  app.querySelector("[data-more]")?.addEventListener("click", () => { state.more = !state.more; render(); });
  app.querySelectorAll("[data-toggle]").forEach((b) => b.addEventListener("click", () => { state.services[b.dataset.toggle] = !state.services[b.dataset.toggle]; render(); }));
  app.querySelectorAll("[data-decide]").forEach((b) => b.addEventListener("click", () => decide(b.dataset.decide)));
  app.querySelector("[data-reset]")?.addEventListener("click", () => { reset(); render(); });
  app.querySelectorAll("[data-enter]").forEach((b) => b.addEventListener("click", () => { state.path = [...state.path, b.dataset.enter]; render(); }));
  app.querySelector("[data-up]")?.addEventListener("click", () => { state.path = state.path.slice(0, -1); render(); });
  app.querySelector("[data-send]")?.addEventListener("submit", (e) => { e.preventDefault(); const q = new FormData(e.target).get("q"); send(String(q || "")); });
  app.querySelector("[data-term]")?.addEventListener("submit", (e) => { e.preventDefault(); const q = new FormData(e.target).get("q"); exec(String(q || "")); });
  if (focus && document.activeElement?.tagName !== "INPUT") focus.focus();
}

render();
setInterval(() => {
  const base = 28 + upCount() * 2;
  const next = base + Math.round(Math.sin(Date.now() / 900) * 6);
  state.load = [...state.load.slice(1), Math.max(8, Math.min(92, next))];
  if (state.view === "overview") {
    const bars = app.querySelector(".bars");
    if (!bars) return;
    const max = Math.max(...state.load);
    bars.innerHTML = state.load.map((n) => `<span style="height:${Math.round((n / max) * 100)}%"></span>`).join("");
  } else {
    const slot = app.querySelector(".top .muted");
    if (slot) slot.textContent = `تهران · ${clock()}`;
  }
}, 1800);
