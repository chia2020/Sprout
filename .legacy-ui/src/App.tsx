import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { api, supabase, type Child, type PlanItem, type Progress } from "./api";

const CONSENT_VERSION = "v1"; // TODO(legal): final wording and versioning
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";
type Tab = "home" | "library" | "how" | "progress" | "settings";
type LibraryRecord = { id:string; name:string; type:string; skill_id:string; skill:string; domain:string; subdomain:string; objective:string; instructions:string; materials:string; outcome:string; progression:string; source:string };

function Shell({ children, draft }: { children: ReactNode; draft?: boolean }) {
  return <main className="mx-auto max-w-md px-4 pb-28 pt-6">
    {DEMO_MODE && <p role="status" className="mb-4 rounded-2xl border-2 border-moss bg-white px-4 py-3 font-semibold text-ink">Local preview — synthetic sample data only</p>}
    {draft && <p role="status" className="mb-4 rounded-2xl bg-sun px-4 py-3 font-semibold text-ink">Draft — not clinically reviewed</p>}
    {children}</main>;
}
const H = ({ children }: { children: ReactNode }) => <h1 className="mb-4 text-3xl font-extrabold leading-tight">{children}</h1>;
const Err = ({ m }: { m: string }) => m ? <p role="alert" className="my-3 font-semibold text-rose">{m}</p> : null;

function Login() {
  const [email, setEmail] = useState(""); const [code, setCode] = useState(""); const [sent, setSent] = useState(false);
  const [err, setErr] = useState(""); const [wait, setWait] = useState(0);
  useEffect(() => { if (wait > 0) { const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); } }, [wait]);
  async function send() {
    setErr(""); const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
    if (error) setErr("We could not send the code. Check the email and try again."); else { setSent(true); setWait(30); }
  }
  async function verify() {
    setErr(""); const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    if (error) setErr("That code is wrong or has expired. Ask for a new one.");
  }
  return <Shell>
    <svg width="56" height="56" viewBox="0 0 64 64" aria-hidden><rect width="64" height="64" rx="14" fill="#1E4D3B"/><path d="M32 52V28M32 30c0-9 6-14 16-14 0 9-6 14-16 14zM32 36c0-7-5-11-14-11 0 7 5 11 14 11z" stroke="#F4B73A" strokeWidth="4" fill="none" strokeLinecap="round"/></svg>
    <h1 className="mt-5 text-4xl font-extrabold leading-tight">Small steps, every day.</h1>
    <p className="mb-8 mt-3 text-lg">Simple activities to try at home with your child, picked for what they are ready for.</p>
    {!sent ? <div className="space-y-3">
      <label className="block text-lg font-semibold" htmlFor="e">Your email</label>
      <input id="e" className="inp" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
      <button className="btn" disabled={!email.includes("@")} onClick={send}>Send me a code</button></div>
    : <div className="space-y-3">
      <label className="block text-lg font-semibold" htmlFor="c">Enter the 6-digit code sent to {email}</label>
      <input id="c" className="inp text-center text-2xl tracking-[.4em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))} />
      <button className="btn" disabled={code.length !== 6} onClick={verify}>Sign in</button>
      <button className="btn2" disabled={wait > 0} onClick={send}>{wait > 0 ? `Send again in ${wait}s` : "Send a new code"}</button></div>}
    <Err m={err} />
  </Shell>;
}

function Consent({ done }: { done: () => void }) {
  const [ok, setOk] = useState(false); const [err, setErr] = useState("");
  async function save() { try { await api("/consents", { method: "POST", body: JSON.stringify({ type: "child_data_processing", version: CONSENT_VERSION }) }); done(); } catch (e) { setErr((e as Error).message); } }
  return <Shell><H>Before we start</H>
    <div className="card space-y-3 text-lg"><p>Sprout keeps your child’s nickname, age, and the activities you try. Only you and a therapist you invite can see it.</p>
      <p>You can download or delete everything at any time in Settings.</p>
      <p>Sprout gives ideas to try at home. It does not diagnose and does not replace your therapist.</p></div>
    <label className="my-5 flex items-start gap-3 text-lg"><input type="checkbox" className="mt-1 h-7 w-7" checked={ok} onChange={e => setOk(e.target.checked)} />I agree to Sprout keeping my child’s information for this.</label>
    <button className="btn" disabled={!ok} onClick={save}>Continue</button><Err m={err} /></Shell>;
}

const SENSORY = ["Loud sounds", "Bright lights", "Touch and textures", "Movement and swings", "Tastes and smells"];
const INTERESTS = ["Cars", "Animals", "Music", "Water play", "Books", "Balls", "Blocks", "Songs"];
function ChildSetup({ done }: { done: (c: Child) => void }) {
  const [name, setName] = useState(""); const [ym, setYm] = useState(""); const [sens, setSens] = useState<number[]>(SENSORY.map(() => 0));
  const [ints, setInts] = useState<string[]>([]); const [mins, setMins] = useState(15); const [err, setErr] = useState("");
  const lv = ["Not a problem", "Sometimes", "Often", "Very hard"];
  async function save() {
    try {
      const c = await api<Child>("/children", { method: "POST", body: JSON.stringify({ nickname: name, birth_month: ym }) });
      await api(`/children/${c.id}/profile`, { method: "PUT", body: JSON.stringify({ sensory: sens, interests: ints, minutes_per_day: mins }) });
      done(c);
    } catch (e) { setErr((e as Error).message); }
  }
  return <Shell><H>Tell us about your child</H><div className="space-y-6">
    <div><label className="mb-1 block text-lg font-semibold" htmlFor="n">Nickname</label><input id="n" className="inp" value={name} onChange={e => setName(e.target.value)} /></div>
    <div><label className="mb-1 block text-lg font-semibold" htmlFor="b">Birth month</label><input id="b" className="inp" type="month" value={ym} onChange={e => setYm(e.target.value)} /></div>
    <fieldset><legend className="mb-2 text-xl font-bold">How hard are these for your child?</legend>
      {SENSORY.map((s, i) => <div key={s} className="card mb-2"><p className="mb-2 font-semibold">{s}</p>
        <div className="grid grid-cols-2 gap-2">{lv.map((l, v) => <button key={l} aria-pressed={sens[i] === v} onClick={() => setSens(sens.map((x, j) => j === i ? v : x))}
          className={`min-h-[48px] rounded-xl border-2 px-2 font-semibold ${sens[i] === v ? "border-moss bg-moss text-white" : "border-moss/30"}`}>{l}</button>)}</div></div>)}</fieldset>
    <fieldset><legend className="mb-2 text-xl font-bold">What do they love?</legend><div className="flex flex-wrap gap-2">
      {INTERESTS.map(t => <button key={t} aria-pressed={ints.includes(t)} onClick={() => setInts(ints.includes(t) ? ints.filter(x => x !== t) : [...ints, t])}
        className={`min-h-[48px] rounded-full border-2 px-5 font-semibold ${ints.includes(t) ? "border-sun bg-sun text-ink" : "border-moss/30"}`}>{t}</button>)}</div></fieldset>
    <div><label className="mb-1 block text-lg font-semibold" htmlFor="m">Time each day: {mins} minutes</label><input id="m" className="w-full" type="range" min={5} max={45} step={5} value={mins} onChange={e => setMins(+e.target.value)} /></div>
    <button className="btn" disabled={!name || !ym} onClick={save}>Save and continue</button><Err m={err} /></div></Shell>;
}

function Today({ child, open }: { child: Child; open: (p: PlanItem) => void }) {
  const [items, setItems] = useState<PlanItem[] | null>(null); const [note, setNote] = useState(""); const [err, setErr] = useState("");
  const load = () => api<{ items: PlanItem[]; note?: string }>(`/children/${child.id}/today`).then(r => { setItems(r.items); setNote(r.note ?? ""); }).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);
  async function make() { try { await api(`/children/${child.id}/plans/generate`, { method: "POST" }); await load(); } catch (e) { setErr((e as Error).message); } }
  return <Shell draft={items?.some(i => i.is_draft)}><H>Today for {child.nickname}</H><Err m={err} />
    {items === null ? <p>Loading…</p> : items.length === 0 ? <div className="card space-y-4"><p className="text-lg">{note || "No plan yet. Make one based on what you told us."}</p><button className="btn" onClick={make}>Make today’s plan</button></div>
    : <ul className="space-y-4">{items.map(i => <li key={i.id} className="card"><p className="text-sm font-semibold">{i.minutes} minutes</p>
      <h2 className="text-2xl font-bold">{i.title}</h2><p className="my-2">{i.reason}</p><button className="btn mt-2" onClick={() => open(i)}>Start</button></li>)}</ul>}</Shell>;
}

function Activity({ item, back, log }: { item: PlanItem; back: () => void; log: () => void }) {
  return <Shell draft={item.is_draft}><button className="mb-3 min-h-[48px] font-semibold underline" onClick={back}>Back</button><H>{item.title}</H>
    <p className="mb-4 text-xl">{item.objective}</p>
    <p role="note" className="mb-4 rounded-2xl bg-sky px-4 py-3 font-semibold text-ink">Stop if your child is upset. Try again another day.</p>
    {item.materials?.length ? <><h2 className="mb-1 text-xl font-bold">You need</h2><ul className="mb-4 list-disc pl-6 text-lg">{item.materials.map(m => <li key={m}>{m}</li>)}</ul></> : null}
    <h2 className="mb-1 text-xl font-bold">Steps</h2><ol className="mb-4 list-decimal space-y-2 pl-6 text-lg">{item.steps?.map(s => <li key={s}>{s}</li>)}</ol>
    {item.safety_note && <p className="card mb-4">{item.safety_note}</p>}
    <button className="btn" onClick={log}>We tried it</button></Shell>;
}

function Choice<T extends string>({ label, value, set, opts }: { label: string; value: T | ""; set: (v: T) => void; opts: [T, string][] }) {
  return <fieldset><legend className="mb-2 text-xl font-bold">{label}</legend><div className="grid grid-cols-3 gap-2">{opts.map(([v, l]) =>
    <button key={v} aria-pressed={value === v} onClick={() => set(v)} className={`min-h-[56px] rounded-xl border-2 px-1 font-semibold ${value === v ? "border-moss bg-moss text-white" : "border-moss/30"}`}>{l}</button>)}</div></fieldset>;
}
function Log({ child, item, done }: { child: Child; item: PlanItem; done: () => void }) {
  const [worked, setWorked] = useState<"yes" | "some" | "no" | "">(""); const [help, setHelp] = useState<string>("");
  const [eng, setEng] = useState<string>(""); const [dis, setDis] = useState<string>(""); const [note, setNote] = useState(""); const [err, setErr] = useState("");
  const [uuid] = useState(() => crypto.randomUUID()); // idempotent on client_uuid
  async function save() {
    try { await api(`/children/${child.id}/attempts`, { method: "POST", body: JSON.stringify({ client_uuid: uuid, plan_item_id: item.id, activity_id: item.activity_id, outcome: worked, help_level: help, engagement: eng, distress: dis, note }) }); done(); }
    catch (e) { setErr((e as Error).message); }
  }
  return <Shell><H>How did it go?</H><div className="space-y-6">
    <Choice label="Did it work?" value={worked} set={setWorked} opts={[["yes", "Yes"], ["some", "A little"], ["no", "Not yet"]]} />
    <Choice label="How much help?" value={help} set={setHelp} opts={[["full", "Hand over hand"], ["model", "I showed"], ["gesture", "I pointed"], ["verbal", "I said it"], ["none", "None"]]} />
    <Choice label="How into it were they?" value={eng} set={setEng} opts={[["low", "😐 Not much"], ["mid", "🙂 Some"], ["high", "😄 A lot"]]} />
    <Choice label="Was your child upset?" value={dis} set={setDis} opts={[["none", "No"], ["mild", "A bit"], ["high", "Very"]]} />
    <div><label className="mb-1 block text-lg font-semibold" htmlFor="nt">Note (optional)</label><textarea id="nt" className="inp py-3" rows={2} value={note} onChange={e => setNote(e.target.value)} /></div>
    <button className="btn" disabled={!worked || !help || !eng || !dis} onClick={save}>Save</button><Err m={err} /></div></Shell>;
}

function ProgressView({ child }: { child: Child }) {
  const [p, setP] = useState<Progress | null>(null); const [err, setErr] = useState("");
  useEffect(() => { api<Progress>(`/children/${child.id}/progress`).then(setP).catch(e => setErr(e.message)); }, []);
  return <Shell><H>Progress</H><Err m={err} />{p && <>
    <p className="card mb-4 text-lg">{p.summary}</p>
    {p.flags.map(f => <p key={f} className="mb-3 rounded-2xl bg-sun px-4 py-3 font-semibold text-ink">Talk to your therapist about: {f}</p>)}
    <ul className="space-y-3">{p.skills.map(s => <li key={s.skill} className="card"><p className="font-bold">{s.skill}</p>
      <div className="my-2 h-3 overflow-hidden rounded-full bg-moss/15" role="img" aria-label={`${Math.round(s.level * 100)} percent`}><div className="h-full bg-moss" style={{ width: `${s.level * 100}%` }} /></div>
      <p className="text-sm">{s.attempts} tries</p></li>)}</ul></>}</Shell>;
}

function Settings({ child, signOut }: { child: Child; signOut: () => void }) {
  const [msg, setMsg] = useState("");
  async function exp() { try { const d = await api(`/children/${child.id}/export`); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" })); a.download = "sprout-export.json"; a.click(); } catch (e) { setMsg((e as Error).message); } }
  async function del() { if (!confirm(`Delete everything for ${child.nickname}? This cannot be undone.`)) return; try { await api(`/children/${child.id}`, { method: "DELETE" }); signOut(); } catch (e) { setMsg((e as Error).message); } }
  return <Shell><H>Settings</H><div className="space-y-3"><button className="btn2" onClick={exp}>Download my child’s data</button>
    <button className="btn2" onClick={del}>Delete {child.nickname}’s data</button><button className="btn" onClick={signOut}>Sign out</button><Err m={msg} /></div></Shell>;
}

function HomePage({ child, openLibrary, openActivity }: { child: Child; openLibrary: () => void; openActivity: (item: PlanItem) => void }) {
  const [items, setItems] = useState<PlanItem[] | null>(null);
  const [note, setNote] = useState("");
  const [progress, setProgress] = useState<Progress | null>(null);
  const [err, setErr] = useState("");
  const load = () => Promise.all([
    api<{ items: PlanItem[]; note?: string }>(`/children/${child.id}/today`),
    api<Progress>(`/children/${child.id}/progress`),
  ]).then(([day, p]) => { setItems(day.items); setNote(day.note ?? ""); setProgress(p); }).catch(e => setErr((e as Error).message));
  useEffect(() => { load(); }, [child.id]);
  async function makePlan() { try { await api(`/children/${child.id}/plans/generate`, { method: "POST" }); await load(); } catch (e) { setErr((e as Error).message); } }
  return <Shell draft={items?.some(i => i.is_draft)}>
    <div className="mb-5 flex items-center justify-between"><div><p className="font-bold text-moss">YOUR FAMILY SPACE</p><H>Hi, {child.nickname}’s grown-up 🌱</H></div><span className="rounded-full bg-sun px-3 py-2 text-sm font-bold">Week 1</span></div>
    <Err m={err} />
    <section className="mb-5 rounded-[2rem] bg-moss p-5 text-white shadow-lg"><p className="text-sm font-bold uppercase tracking-wide text-sun">A little progress adds up</p><h2 className="my-2 text-2xl font-extrabold">Small moments count.</h2><p className="mb-4">Notice what feels comfortable for your child. There is no rush to finish a plan.</p><div className="flex gap-2"><span className="rounded-full bg-white/15 px-3 py-2">✨ {progress?.skills.length ?? 0} skills explored</span><span className="rounded-full bg-white/15 px-3 py-2">💛 Go at your pace</span></div></section>
    <section className="mb-5"><div className="mb-3 flex items-center justify-between"><h2 className="text-2xl font-extrabold">Today’s little plan</h2><button className="font-bold underline" onClick={makePlan}>Refresh</button></div>
      {items === null ? <p>Loading your preview…</p> : items.length ? <div className="space-y-3">{items.slice(0,2).map((i,n)=><article key={i.id} className="card border-l-8 border-sun"><div className="flex items-center justify-between"><span className="rounded-full bg-sky px-3 py-1 text-sm font-bold">{n ? "When you have a moment" : "A gentle idea"}</span><span className="font-bold">{i.minutes} min</span></div><h3 className="mt-3 text-xl font-extrabold">{i.title}</h3><p className="my-2">{i.reason}</p><button className="btn mt-2" onClick={() => openActivity(i)}>Open activity</button></article>)}</div> : <div className="card"><p className="mb-3">{note || "Your plan will appear here."}</p><button className="btn" onClick={makePlan}>Make a plan</button></div>}
    </section>
    <section className="mb-5"><div className="mb-3 flex items-center justify-between"><h2 className="text-2xl font-extrabold">Little wins lately</h2><button className="font-bold underline" onClick={openLibrary}>Explore activities</button></div><div className="grid grid-cols-2 gap-3"><div className="card bg-sun/30"><p className="text-3xl">🌼</p><p className="font-bold">{progress?.skills.length ?? 0} skills on your map</p><p className="text-sm">Every child grows in their own way.</p></div><div className="card bg-sky/50"><p className="text-3xl">🧡</p><p className="font-bold">{progress?.skills.reduce((sum,s)=>sum+s.attempts,0) ?? 0} moments logged</p><p className="text-sm">Your notes help you remember.</p></div></div></section>
    <section className="card mb-5"><h2 className="text-xl font-extrabold">Your child’s skill garden</h2><p className="mb-3 text-sm">A gentle snapshot, not a score or diagnosis.</p>{progress?.skills.slice(0,3).map(s=><div key={s.skill} className="mb-3"><div className="mb-1 flex justify-between text-sm font-bold"><span>{s.skill}</span><span>{s.attempts} tries</span></div><div className="h-3 rounded-full bg-moss/15"><div className="h-full rounded-full bg-moss" style={{width:`${Math.max(8,s.level*100)}%`}}/></div></div>)}</section>
    <button className="btn2" onClick={openLibrary}>Browse the activity library →</button>
  </Shell>;
}

function LibraryPage({ open }: { open: (record: LibraryRecord) => void }) {
  const [activityRecords,setActivityRecords]=useState<LibraryRecord[]>([]);
  useEffect(()=>{import("./data/activityLibrary.json").then(m=>setActivityRecords(m.default as LibraryRecord[]));},[]);
  const [query,setQuery] = useState(""); const [domain,setDomain] = useState("All areas"); const [kind,setKind] = useState("All types");
  const domains = ["All areas", ...Array.from(new Set(activityRecords.map(a=>a.domain).filter(Boolean))).sort()];
  const filtered = activityRecords.filter(a => (!query || `${a.name} ${a.skill} ${a.domain} ${a.subdomain}`.toLowerCase().includes(query.toLowerCase())) && (domain==="All areas"||a.domain===domain) && (kind==="All types"||a.type===kind));
  return <Shell><p className="font-bold text-moss">BROWSE TOGETHER</p><H>Activity garden</H><p className="mb-4 text-lg">Explore what’s in the working library. These records are drafts and are not cleared for caregiver use.</p>
    <label className="mb-3 block"><span className="mb-1 block font-bold">Search activities and skills</span><input className="inp" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try “play” or “communication”"/></label>
    <div className="mb-4 grid grid-cols-2 gap-2"><label className="font-bold">Area<select className="inp mt-1 text-sm" value={domain} onChange={e=>setDomain(e.target.value)}>{domains.map(d=><option key={d}>{d}</option>)}</select></label><label className="font-bold">Library type<select className="inp mt-1 text-sm" value={kind} onChange={e=>setKind(e.target.value)}><option>All types</option><option value="sourced">Sourced</option><option value="adg_created">ADG-created</option></select></label></div>
    <p className="mb-3 text-sm font-bold">Showing {filtered.length} of {activityRecords.length} working records</p><div className="space-y-3">{filtered.slice(0,100).map(a=><button key={a.id} className="card block w-full text-left transition hover:-translate-y-0.5 hover:shadow-md" onClick={()=>open(a)}><div className="mb-2 flex justify-between gap-2"><span className="rounded-full bg-sun/60 px-3 py-1 text-xs font-bold">{a.domain||"Unmapped"}</span><span className="text-xs font-bold text-rose">DRAFT</span></div><h2 className="text-lg font-extrabold">{a.name}</h2><p className="mt-1 text-sm opacity-80">{a.skill||"No primary skill mapping"}</p></button>)}</div>{filtered.length>100&&<p className="mt-4 text-center text-sm">Refine your search to see more records.</p>}
  </Shell>;
}

function HelperChat({close}:{close:()=>void}) {
  const [text,setText]=useState("");
  const [messages,setMessages]=useState([{from:"guide",text:"Hi! I can help you find your way around this preview. I can explain the library, progress page, or how the planner is designed. I can’t give clinical advice."}]);
  function send(raw=text) {
    const q=raw.trim(); if(!q) return;
    const answer=/library|activity/i.test(q)?"Open Library to search the workbook records. Every record in this preview is marked draft and is not cleared for caregiver use.":/progress|skill/i.test(q)?"The Progress tab shows a sample view. The preview uses synthetic data, not your child’s information.":/recommend|engine|plan|how/i.test(q)?"Open How it works for an interactive walkthrough of the planned recommendation steps. It is an explanation, not a live clinical recommendation.":"I can help with Library, Progress, or How it works. For questions about your child, please talk with your therapist or doctor.";
    setMessages(m=>[...m,{from:"you",text:q},{from:"guide",text:answer}]); setText("");
  }
  return <section aria-label="Preview helper" className="fixed bottom-20 right-3 z-20 flex max-h-[70vh] w-[min(92vw,22rem)] flex-col overflow-hidden rounded-3xl border-2 border-moss/20 bg-white shadow-2xl"><header className="flex items-center justify-between bg-moss px-4 py-3 text-white"><div><p className="font-extrabold">Sprout guide</p><p className="text-xs">Preview helper · not clinical advice</p></div><button className="min-h-10 px-3 text-xl" aria-label="Close helper" onClick={close}>×</button></header><div className="min-h-32 flex-1 space-y-2 overflow-y-auto p-3">{messages.map((m,i)=><p key={i} className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm ${m.from==="you"?"ml-auto bg-sky":"bg-moss/10"}`}>{m.text}</p>)}</div><div className="flex flex-wrap gap-2 px-3 pb-2">{["Activity library","Progress","How it works"].map(x=><button key={x} className="rounded-full bg-sun/50 px-3 py-2 text-xs font-bold" onClick={()=>send(x)}>{x}</button>)}</div><form className="flex gap-2 border-t p-3" onSubmit={e=>{e.preventDefault();send();}}><input aria-label="Ask the guide" className="inp min-w-0 flex-1 py-2" value={text} onChange={e=>setText(e.target.value)} placeholder="Ask about the preview"/><button className="rounded-xl bg-moss px-4 font-bold text-white">Send</button></form></section>;
}

function LibraryDetail({record, back}:{record:LibraryRecord;back:()=>void}) {
  return <Shell draft><button className="mb-3 min-h-[48px] font-semibold underline" onClick={back}>← Back to library</button><p className="font-bold text-moss">{record.domain||"Unmapped"} · {record.type==="sourced"?"Sourced record":"ADG-created record"}</p><H>{record.name}</H><div className="card mb-4"><p className="mb-1 text-sm font-bold">SKILL</p><p>{record.skill||"No primary mapping"}</p><p className="mt-3 mb-1 text-sm font-bold">OBJECTIVE IN THE WORKBOOK</p><p>{record.objective||"Not provided"}</p></div><div className="card mb-4"><h2 className="mb-2 text-xl font-bold">Workbook instructions</h2><p className="whitespace-pre-line">{record.instructions||"No instructions provided."}</p></div>{record.materials&&<div className="card mb-4"><h2 className="mb-2 text-xl font-bold">Materials / setup</h2><p>{record.materials}</p></div>}{record.outcome&&<div className="card mb-4"><h2 className="mb-2 text-xl font-bold">Workbook outcome field</h2><p>{record.outcome}</p></div>}<p className="rounded-2xl bg-sun px-4 py-3 font-bold">Draft — not clinically reviewed. This library preview is not a recommendation.</p></Shell>;
}

function HowPage() {
  const [interest,setInterest]=useState("Bubbles"); const [time,setTime]=useState(15); const [sensory,setSensory]=useState("Some sounds feel hard"); const [step,setStep]=useState(0);
  const stages=[{title:"1. Start with your family’s context",body:`You share what your child enjoys, what feels comfortable, and how much time fits your day (${time} minutes).`},{title:"2. Look at skill notes",body:"The planner considers recorded skill information and goals. It does not diagnose, and a grown-up or clinician can update the notes."},{title:"3. Check safety and fit",body:`Activities with a safety concern, a difficult sensory match (${sensory.toLowerCase()}), or a poor time fit should be filtered out. These checks are never skipped.`},{title:"4. Rank reviewed activities",body:`Among eligible, clinician-approved activities, the planner can consider a child’s interests (for example, ${interest.toLowerCase()}), skill fit, effort, and recent experience.`},{title:"5. Make a small plan",body:"The planner builds a manageable set of ideas. You choose what works, skip anything, and can share observations with your clinician."}];
  return <Shell><p className="font-bold text-moss">A CLEAR, GENTLE PROCESS</p><H>How ideas are chosen</H><p className="mb-5 text-lg">Take a little tour. This explains the planned recommendation flow; the current preview does not run a clinical recommendation engine.</p>
    <div className="card mb-5 space-y-4"><label className="block font-bold">What does your child enjoy?<select className="inp mt-1" value={interest} onChange={e=>setInterest(e.target.value)}>{["Bubbles","Music","Animals","Books","Cars"].map(x=><option key={x}>{x}</option>)}</select></label><label className="block font-bold">Time that fits today: {time} minutes<input className="mt-2 w-full accent-moss" type="range" min="5" max="30" step="5" value={time} onChange={e=>setTime(+e.target.value)}/></label><label className="block font-bold">Sensory comfort<select className="inp mt-1" value={sensory} onChange={e=>setSensory(e.target.value)}><option>Some sounds feel hard</option><option>Some textures feel hard</option><option>Bright lights feel hard</option><option>No main concern today</option></select></label></div>
    <div className="mb-4 flex gap-2 overflow-x-auto">{stages.map((s,i)=><button key={i} onClick={()=>setStep(i)} aria-pressed={step===i} className={`min-h-[48px] shrink-0 rounded-full px-4 font-bold ${step===i?"bg-moss text-white":"bg-moss/10"}`}>Step {i+1}</button>)}</div>
    <article className="mb-5 rounded-[2rem] border-2 border-moss/20 bg-white p-6 shadow-lg"><p className="mb-3 text-4xl">{["🏡","🌱","🛡️","💛","🗓️"][step]}</p><h2 className="mb-2 text-2xl font-extrabold">{stages[step].title}</h2><p className="text-lg">{stages[step].body}</p><div className="mt-4 flex justify-between"><button className="font-bold underline" disabled={step===0} onClick={()=>setStep(Math.max(0,step-1))}>Back</button><button className="font-bold underline" onClick={()=>setStep((step+1)%stages.length)}>{step===stages.length-1?"Start again":"Next step →"}</button></div></article>
    <p className="rounded-2xl bg-sky px-4 py-3 font-semibold">People stay in charge. Preview content is draft, and the live app should show only activities approved for caregiver release.</p>
  </Shell>;
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(DEMO_MODE ? ({ access_token: "preview-only" } as Session) : undefined);
  const [consented, setConsented] = useState(false); const [child, setChild] = useState<Child | null>(null);
  const [tab, setTab] = useState<Tab>("home"); const [item, setItem] = useState<PlanItem | null>(null); const [libraryItem,setLibraryItem]=useState<LibraryRecord|null>(null); const [step, setStep] = useState<"view" | "detail" | "log">("view");
  const [boot, setBoot] = useState("");
  const [chatOpen,setChatOpen]=useState(false);
  useEffect(() => {
    if (DEMO_MODE) { setConsented(true); setChild({ id: "preview-child", nickname: "Aarav" }); return; }
    supabase.auth.getSession().then(r => setSession(r.data.session)); const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s)); return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (!session || DEMO_MODE) return; (async () => { try { await api("/me"); const kids = await api<Child[]>("/children"); setConsented(kids.length > 0); setChild(kids[0] ?? null); } catch (e) { setBoot((e as Error).message); } })(); }, [session]);
  const out = async () => { if (DEMO_MODE) return; await supabase.auth.signOut(); setChild(null); setConsented(false); };
  if (session === undefined) return <Shell><p>Loading…</p></Shell>;
  if (!session) return <Login />;
  if (boot) return <Shell><H>Something went wrong</H><Err m={boot} /><button className="btn" onClick={() => location.reload()}>Try again</button></Shell>;
  if (!child) return consented ? <ChildSetup done={setChild} /> : <Consent done={() => setConsented(true)} />;
  if (libraryItem) return <LibraryDetail record={libraryItem} back={()=>setLibraryItem(null)} />;
  if (step === "detail" && item) return <Activity item={item} back={() => setStep("view")} log={() => setStep("log")} />;
  if (step === "log" && item) return <Log child={child} item={item} done={() => { setStep("view"); setTab("progress"); }} />;
  return <><div className="min-h-screen pb-24">{tab === "home" ? <HomePage child={child} openLibrary={()=>setTab("library")} openActivity={i=>{setItem(i);setStep("detail");}} /> : tab === "library" ? <LibraryPage open={setLibraryItem} /> : tab === "how" ? <HowPage /> : tab === "progress" ? <ProgressView child={child} /> : <Settings child={child} signOut={out} />}</div>
    {chatOpen&&<HelperChat close={()=>setChatOpen(false)} />}<button onClick={()=>setChatOpen(v=>!v)} className="fixed bottom-[5.5rem] right-4 z-10 min-h-[56px] rounded-full border-2 border-white bg-sun px-5 font-extrabold text-ink shadow-lg" aria-expanded={chatOpen}>💬 Help</button>
    <nav className="fixed inset-x-0 bottom-0 border-t border-moss/20 bg-mint pb-[env(safe-area-inset-bottom)] dark:bg-[#0F1F18]"><div className="mx-auto grid max-w-md grid-cols-5">{(["home","library","how","progress","settings"] as Tab[]).map(t=><button key={t} aria-current={tab===t} onClick={()=>setTab(t)} className={`min-h-[64px] px-1 text-xs font-bold sm:text-sm ${tab===t?"text-moss underline decoration-sun decoration-4 underline-offset-8 dark:text-white":"opacity-70"}`}>{({home:"🏡 Home",library:"🌿 Library",how:"✨ How it works",progress:"📈 Progress",settings:"⚙ Settings"})[t]}</button>)}</div></nav>
  </>;
}
