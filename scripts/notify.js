// Roda a cada ~5 min (GitHub Actions). Lê o Supabase e envia lembretes ao Discord.
const URL_ = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };
const pd = n => String(n).padStart(2, "0");
const WIN = 10; // tolerância em minutos
const NAMES = ["domingo","segunda","terça","quarta","quinta","sexta","sábado"];
const LAB = { T: "Trabalha", T1: "Trabalha · 1º horário (manhã)", T2: "Trabalha · 2º horário (tarde/noite)", F: "Folga", FF: "Folga feriado", S: "Sem escala" };
const get = async p => { const r = await fetch(URL_ + "/rest/v1/" + p, { headers: H }); if (!r.ok) throw new Error(p + " " + r.status + " " + await r.text()); return r.json(); };

(async () => {
  const users = await get("settings?notify_on=eq.true&select=*");
  for (const c of users) {
    if (!c.webhook_url) continue;
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: c.timezone || "America/Fortaleza", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const g = t => parts.find(p => p.type === t).value;
    const date = `${g("year")}-${g("month")}-${g("day")}`, now = +g("hour") * 60 + +g("minute");
    const q = `user_id=eq.${c.user_id}&date=eq.${date}`;
    const [days, slots, tasks, log] = await Promise.all([get(`days?${q}&select=*`), get(`slots?${q}&select=*`), get(`tasks?${q}&done=eq.false&select=*`), get(`notif_log?${q}&select=id`)]);
    const sent = new Set(log.map(l => l.id));
    const status = days[0]?.status, sh = status && c.shifts[status];
    const wd = NAMES[new Date(date + "T12:00:00").getDay()];
    const texts = slots.filter(s => s.text).sort((a, b) => a.hour - b.hour);

    const ev = [];
    const [sh_, sm_] = (c.summary_time || "07:00").split(":");
    const L = [`**${wd}, ${date.slice(8)}/${date.slice(5, 7)}** · ${status ? LAB[status] : "dia sem escala definida"}`];
    if (sh) L.push(`🕘 Trabalho: ${pd(sh[0])}:${pd(sh[1])} às ${pd(sh[2])}:${pd(sh[3])}`);
    texts.forEach(s => L.push(`📌 ${pd(s.hour)}h · ${s.text}`));
    tasks.forEach(t => L.push(`☐ ${t.text}`));
    ev.push({ id: "sum", at: +sh_ * 60 + +sm_, msg: "☀️ **Resumo do dia**\n" + L.join("\n") });
    if (sh) ev.push({ id: "shift", at: sh[0] * 60 + sh[1] - c.lead_minutes, msg: `⏰ Seu turno começa às ${pd(sh[0])}:${pd(sh[1])}` });
    texts.forEach(s => ev.push({ id: "h" + s.hour, at: s.hour * 60 - c.lead_minutes, msg: `📌 ${pd(s.hour)}h · ${s.text}` }));

    for (const e of ev) {
      if (sent.has(e.id) || now < e.at || now >= e.at + WIN) continue;
      const r = await fetch(c.webhook_url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: "Agenda", content: e.msg }) });
      if (!r.ok) { console.error("Discord", r.status); continue; }
      await fetch(URL_ + "/rest/v1/notif_log", { method: "POST", headers: { ...H, Prefer: "resolution=ignore-duplicates" }, body: JSON.stringify({ user_id: c.user_id, date, id: e.id }) });
      console.log("enviado", e.id);
    }
  }
})().catch(e => { console.error(e); process.exit(1); });
