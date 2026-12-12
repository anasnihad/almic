/* لعبة أنس الدراسية — لعبة امتحانات الإعلام | تصميم: أنس أبو سنينة
   الهوية: أحمر، أخضر، أزرق، أبيض + وضع داكن، ومشاهد ثلاثية الأبعاد متحركة */
import { mount, unmount, thumb, TOPIC_SCENE } from './world3d.js?v=7';
const CFG = window.APP_CONFIG || {};
const FB_ON = !!(CFG.firebase && CFG.firebase.apiKey);
const ADMINS = (CFG.adminEmails || []).map(e => e.trim().toLowerCase());
const $app = document.getElementById('app');
const S = { user: null, content: null, fb: null, sound: true };
const SUBJ_SCENE = { spec: 'newsroom', digital: 'office' };
const tScene = (t) => TOPIC_SCENE[t.id] || 'village';
const DIFF = { 1: { n: 'سهل', c: 'e', time: 1.5, hearts: 5, d: 'وقت أطول و5 قلوب' }, 2: { n: 'متوسط', c: 'm', time: 1, hearts: 3, d: 'وقت عادي و3 قلوب' }, 3: { n: 'صعب', c: 'h', time: .65, hearts: 2, d: 'وقت أقصر وقلبان' } };

/* ---------------- أدوات ---------------- */
const h = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = (s) => String(s || '').replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^ء-ي0-9a-z\s]/gi, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
const kwHit = (text, kws) => kws.split('|').some(k => { const toks = norm(k).split(' ').filter(Boolean); return toks.length && toks.every(tok => text.includes(tok)); });
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const LV_PTS = { 1: 200, 2: 400, 3: 600 };
const TYPE_NAME = { mcq: 'اختر الإجابة الأقرب', list: 'اذكر / عدد', essay: 'اشرح / ناقش / قيم', fix: 'اكتشف الأخطاء', write: 'أعد الكتابة / اكتب الخبر' };
const TYPE_TIME = { mcq: 60, list: 150, essay: 300, fix: 180, write: 420 };


/* ---------------- السمة: فاتح / داكن ---------------- */
function themeLabel() { return document.documentElement.dataset.theme === 'dark' ? '<i>☀️</i><span>فاتح</span>' : '<i>🌙</i><span>داكن</span>'; }
function applyTheme(t) { document.documentElement.classList.add('themefx'); document.documentElement.dataset.theme = t; store.set('amk:theme', t); const b = document.getElementById('thbtn'); if (b) b.innerHTML = themeLabel(); setTimeout(() => document.documentElement.classList.remove('themefx'), 500); }
applyTheme(store.get('amk:theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
(function bg() { const sk = document.getElementById('sky'); sk.innerHTML = '<div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div>'; })();
const getDiff = () => store.get('amk:diff', 2);

/* ---------------- الأصوات ---------------- */
let actx;
function beep(notes, type = 'square', dur = 0.09, vol = 0.06) {
  if (!S.sound) return; try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)(); let t = actx.currentTime;
    notes.forEach(f => { const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur); t += dur * 0.9; });
  } catch (e) {}
}
const SFX = { coin: () => beep([988, 1319], 'square', .08), bad: () => beep([392, 330, 262], 'sawtooth', .14, .05), jump: () => beep([523, 784], 'square', .06), up: () => beep([523, 659, 784, 1047, 1319], 'square', .07), tick: () => beep([1200], 'triangle', .03, .03) };

function coinFx(x, y, pts) {
  for (let i = 0; i < 3; i++) { const c = document.createElement('div'); c.className = 'coinfx'; c.style.left = (x - 14 + (i - 1) * 26) + 'px'; c.style.top = (y - 14) + 'px'; c.style.animationDelay = (i * .08) + 's'; document.body.appendChild(c); setTimeout(() => c.remove(), 1200); }
  if (pts) { const b = document.createElement('div'); b.className = 'score-burst'; b.textContent = '+' + pts; b.style.left = (x - 30) + 'px'; b.style.top = (y - 40) + 'px'; document.body.appendChild(b); setTimeout(() => b.remove(), 1200); }
}

/* ---------------- فك تشفير المحتوى ---------------- */
async function decryptContent(pass) {
  const res = await fetch('content.enc.json?v=' + (window.CONTENT_V || '1'), { cache: 'no-cache' }); const pkg = await res.json();
  const b = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b(pkg.salt), iterations: pkg.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b(pkg.iv) }, key, b(pkg.data));
  return JSON.parse(new TextDecoder().decode(plain));
}

/* ---------------- Firebase ---------------- */
async function fbInit() {
  const V = '10.12.2', base = `https://www.gstatic.com/firebasejs/${V}/`;
  const [appM, authM, fsM] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
  const app = appM.initializeApp(CFG.firebase); const auth = authM.getAuth(app); const db = fsM.getFirestore(app);
  try { auth.languageCode = 'ar'; } catch (e) {}
  S.fb = { auth, db, A: authM, F: fsM };
}
const isAdminEmail = (e) => ADMINS.includes(String(e || '').toLowerCase());


/* ---------------- التقدم ---------------- */
const progKey = () => 'amk:prog:' + (S.user?.uid || 'guest');
function prog() { return store.get(progKey(), { coins: 0, xp: 0, ans: {}, best: {} }); }
function saveProg(p) { store.set(progKey(), p); hud(); if (FB_ON && S.fb && S.user && S.user.uid !== 'preview') { const { F, db } = S.fb; F.updateDoc(F.doc(db, 'users', S.user.uid), { progress: { coins: p.coins, xp: p.xp, answered: Object.keys(p.ans).length }, lastSeen: F.serverTimestamp() }).catch(() => {}); } }
function addReward(qid, ok, pts) { const p = prog(); const prev = p.ans[qid]; p.ans[qid] = { ok, t: Date.now() }; if (ok) { p.coins += Math.round(pts / 100); p.xp += pts; } saveProg(p); return !prev; }
function subjProgress(sub) { const p = prog(); let tot = 0, ok = 0; sub.topics.forEach(t => t.questions.forEach((q, i) => { tot++; if (p.ans[`${sub.id}:${t.id}:${i}`]?.ok) ok++; })); return { tot, ok, pct: tot ? Math.round(ok * 100 / tot) : 0 }; }


/* ---------------- إطار الصفحة ---------------- */
function frame(inner, opts = {}) {
  unmount(); const p = prog();
  $app.innerHTML = `
  <header class="topbar">
    <div class="brand" data-go="#/home"><span class="logo"><i>🎙️</i></span><b>${h(CFG.appName || 'لعبة أنس الدراسية')}</b></div>
    <div class="hud">
      ${S.user ? `<span class="pill"><span class="coin3d"></span><b id="hcoins">${p.coins}</b></span><span class="pill">⭐ <b id="hxp">${p.xp}</b></span>` : ''}
      <button class="themebtn" id="thbtn" title="التبديل بين الوضع الفاتح والداكن">${themeLabel()}</button>
      <button class="iconbtn" id="sndbtn" title="الصوت">${S.sound ? '🔊' : '🔇'}</button>
      ${S.user?.isAdmin ? '<button class="iconbtn" data-go="#/admin" title="لوحة المصمم">🛡️</button>' : ''}
      ${S.user ? '<button class="iconbtn" id="outbtn" title="خروج">🚪</button>' : ''}
    </div>
  </header>
  ${!FB_ON && S.user ? '<div class="banner">🧪 وضع المعاينة على هذا الجهاز.</div>' : ''}
  ${inner}
  <div class="footer">🎮 تصميم اللعبة: ${h(CFG.designer || 'أنس أبو سنينة')}</div>`;
  $app.querySelectorAll('[data-go]').forEach(el => el.onclick = (e) => { e.stopPropagation(); SFX.jump(); location.hash = el.dataset.go; });
  const sb = document.getElementById('sndbtn'); sb.onclick = () => { S.sound = !S.sound; store.set('amk:snd', S.sound); sb.textContent = S.sound ? '🔊' : '🔇'; };
  document.getElementById('thbtn').onclick = () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  const ob = document.getElementById('outbtn'); if (ob) ob.onclick = logout;
  window.scrollTo(0, 0);
  if (opts.scene && opts.stage) mount(document.getElementById(opts.stage), opts.scene, opts);
}
function hud() { const p = prog(); const c = document.getElementById('hcoins'), x = document.getElementById('hxp'); if (c) c.textContent = p.coins; if (x) x.textContent = p.xp; }
const ICONS = { book: '📚', school: '🏫', atom: '⚛️', shield: '🛡️', flag: '🎖️', dome: '🏛️', leaf: '🌿', plane: '✈️', abc: '🔤', hash: '🔢', quill: '🪶', check: '✅', screen: '💻', bug: '🐞', target: '🎯', bolt: '⚡', edit: '📝', mic: '🎙️', pen: '✍️' };
const icon = (k) => ICONS[k] || '⭐';

/* ---------------- شاشات الدخول ---------------- */
function authScreen(mode = 'login', msg = '') {
  stopSpeech();
  frame(`
  <section class="hero">
    <div>
      <h1 class="title3d">لعبة أنس الدراسية</h1>
      <p class="sub">لعبة امتحانات ومراجعة تفاعلية لمادتي «الإعلام المتخصص» و«الكتابة للإعلام الرقمي»</p>
      <span class="credit">🎮 مصمم اللعبة: ${h(CFG.designer)}</span>
      <div class="panel glass" style="margin-top:18px">
        ${FB_ON ? `
        <div class="seg"><button class="${mode === 'login' ? 'on' : ''}" data-m="login">تسجيل الدخول</button><button class="${mode === 'signup' ? 'on' : ''}" data-m="signup">حساب جديد</button></div>
        <form class="form" id="authf">
          ${mode === 'signup' ? '<label>الاسم الكامل<input class="input" name="name" required minlength="3" autocomplete="name"></label>' : ''}
          <label>البريد الإلكتروني<input class="input" name="email" type="email" required autocomplete="email" dir="ltr"></label>
          <label>كلمة المرور<input class="input" name="pass" type="password" required minlength="6" autocomplete="${mode === 'signup' ? 'new-password' : 'current-password'}" dir="ltr"></label>
          <button class="btn ${mode === 'signup' ? 'green' : 'blue'}" type="submit">${mode === 'signup' ? '✨ إنشاء الحساب' : '▶ ابدأ اللعب'}</button>
          ${mode === 'login' ? '<button class="btn ghost small" type="button" id="forgot">نسيت كلمة المرور؟</button>' : '<p class="msg info">بعد إنشاء الحساب يصلك رابط تأكيد على بريدك، اضغطه ثم ادخل مباشرة.</p>'}
        </form>` : `
        <h2>🧪 دخول المعاينة</h2><p>أدخل «رمز المحتوى» لتجربة اللعبة على هذا الجهاز.</p>
        <form class="form" id="prevf"><input class="input" name="pass" placeholder="رمز المحتوى" dir="ltr" required><button class="btn green" type="submit">▶ دخول</button></form>`}
        <div id="amsg">${msg}</div>
      </div>
    </div>
    <div class="stage3d hero" id="hero3d"></div>
  </section>`, { scene: 'village', stage: 'hero3d', sway: .6 });
  $app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => authScreen(b.dataset.m));
  const am = (t, c = 'err') => document.getElementById('amsg').innerHTML = `<div class="msg ${c}">${t}</div>`;
  const pf = document.getElementById('prevf');
  if (pf) pf.onsubmit = async (e) => { e.preventDefault(); const pass = pf.pass.value.trim(); try { S.content = await decryptContent(pass); store.set('amk:pv', pass); S.user = { uid: 'preview', name: CFG.designer, email: '', isAdmin: false }; SFX.up(); route(); } catch (err) { am('الرمز غير صحيح.'); SFX.bad(); } };
  const f = document.getElementById('authf'); if (!f) return;
  const fg = document.getElementById('forgot');
  if (fg) fg.onclick = async () => { const em = f.email.value.trim(); if (!em) return am('اكتب بريدك أولا ثم اضغط «نسيت كلمة المرور».'); try { await S.fb.A.sendPasswordResetEmail(S.fb.auth, em); am('أرسلنا رابط تعيين كلمة المرور إلى بريدك.', 'ok'); } catch (e) { am(fbErr(e)); } };
  f.onsubmit = async (e) => {
    e.preventDefault(); const { A, F, auth, db } = S.fb; const em = f.email.value.trim(), pw = f.pass.value;
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      if (mode === 'signup') {
        const cred = await A.createUserWithEmailAndPassword(auth, em, pw);
        await A.updateProfile(cred.user, { displayName: f.name.value.trim() });
        try { await F.setDoc(F.doc(db, 'users', cred.user.uid), { name: f.name.value.trim(), email: em.toLowerCase(), createdAt: F.serverTimestamp() }, { merge: true }); } catch (e2) {}
        await A.sendEmailVerification(cred.user);
        waitScreen(cred.user);
      } else await A.signInWithEmailAndPassword(auth, em, pw);
    } catch (err) { am(fbErr(err)); btn.disabled = false; SFX.bad(); }
  };
}
function fbErr(e) {
  const c = e?.code || ''; const m = { 'auth/email-already-in-use': 'هذا البريد مسجل مسبقا، سجل الدخول.', 'auth/invalid-email': 'البريد غير صحيح.', 'auth/weak-password': 'كلمة المرور ضعيفة (6 أحرف على الأقل).', 'auth/invalid-credential': 'البريد أو كلمة المرور غير صحيحة.', 'auth/wrong-password': 'كلمة المرور غير صحيحة.', 'auth/user-not-found': 'لا يوجد حساب بهذا البريد.', 'auth/too-many-requests': 'محاولات كثيرة، انتظر قليلا ثم حاول.', 'auth/network-request-failed': 'تحقق من اتصال الإنترنت.' };
  return m[c] || ('حدث خطأ: ' + (e?.message || c));
}
function waitScreen(user) {
  frame(`<div class="panel center" style="max-width:620px;margin:30px auto">
    <div style="font-size:64px">📧</div><h2>أكد بريدك الإلكتروني</h2>
    <p>أرسلنا رابط التأكيد إلى <b dir="ltr">${h(user.email)}</b>. افتح بريدك (وتفقد الرسائل غير المرغوب فيها) واضغط الرابط، ثم ارجع واضغط الزر.</p>
    <div class="row" style="justify-content:center"><button class="btn green" id="recheck">🔄 أكدت بريدي، ادخل</button><button class="btn ghost" id="resend">إعادة إرسال الرابط</button><button class="btn ghost" id="out2">خروج</button></div><div id="wmsg"></div></div>`);
  const wm = (t, c) => document.getElementById('wmsg').innerHTML = `<div class="msg ${c}">${t}</div>`;
  document.getElementById('recheck').onclick = async () => { const u = S.fb.auth.currentUser; if (!u) return authScreen(); await S.fb.A.reload(u); if (!u.emailVerified) { wm('لم يتأكد البريد بعد. اضغط الرابط في الرسالة أولا.', 'err'); SFX.bad(); return; } afterLogin(u); };
  document.getElementById('resend').onclick = async () => { try { await S.fb.A.sendEmailVerification(S.fb.auth.currentUser); wm('تم إرسال الرابط مجددا.', 'ok'); } catch (e) { wm(fbErr(e), 'err'); } };
  document.getElementById('out2').onclick = logout;
}
async function afterLogin(u) {
  if (!u) { S.user = null; S.content = null; authScreen(); return; }
  const { F, db } = S.fb;
  if (!u.emailVerified) { try { await S.fb.A.reload(u); } catch (e) {} if (!u.emailVerified) return waitScreen(u); }
  frame('<div class="panel center" style="max-width:520px;margin:40px auto"><h2>⏳ جار تجهيز اللعبة...</h2></div>');
  try { await u.getIdToken(true); } catch (e) {}
  const admin = isAdminEmail(u.email);
  const ref = F.doc(db, 'users', u.uid); let d = {};
  try { const snap = await F.getDoc(ref); if (!snap.exists()) await F.setDoc(ref, { name: u.displayName || '', email: (u.email || '').toLowerCase(), createdAt: F.serverTimestamp() }); else d = snap.data(); } catch (e) {}
  if (d.blocked && !admin) return frame('<div class="panel center" style="max-width:520px;margin:40px auto"><h2>⛔ تم إيقاف هذا الحساب</h2><p>تواصل مع مصمم اللعبة.</p></div>');
  S.user = { uid: u.uid, name: d.name || u.displayName || '', email: u.email, isAdmin: admin };
  if (!S.content) {
    try { const ks = await F.getDoc(F.doc(db, 'secrets', 'content')); const pass = ks.exists() ? ks.data().key : null; if (!pass) throw new Error('nokey'); S.content = await decryptContent(pass); }
    catch (e) { return frame(`<div class="panel center" style="max-width:560px;margin:30px auto"><h2>⚠️ تعذر تحميل المحتوى</h2><p>${h(e.code || e.message)}</p><button class="btn blue" id="retry">🔄 حاول مجددا</button></div>`), document.getElementById('retry').onclick = () => afterLogin(S.fb.auth.currentUser); }
  }
  route();
}
async function logout() { stopSpeech(); if (FB_ON && S.fb) await S.fb.A.signOut(S.fb.auth); store.set('amk:pv', null); S.user = null; S.content = null; location.hash = '#/'; authScreen(); }

/* ---------------- لوحة المصمم ---------------- */
async function adminScreen() {
  if (!S.user?.isAdmin) return route('#/home');
  frame(`<div class="panel"><h2>🛡️ لوحة المصمم: الطلاب ونقاطهم</h2><p class="sub">الدخول مفتوح لكل من يؤكد بريده. يمكنك إيقاف أي حساب.</p><div id="plist">جار التحميل...</div></div>`);
  const { F, db } = S.fb;
  async function load() {
    const qs = await F.getDocs(F.collection(db, 'users')); const rows = []; qs.forEach(d => rows.push({ id: d.id, ...d.data() }));
    rows.sort((a, b) => (b.progress?.xp || 0) - (a.progress?.xp || 0));
    const el = document.getElementById('plist');
    el.innerHTML = rows.length ? rows.map((r, i) => `<div class="admin-row"><div><b>${i + 1}. ${h(r.name || '—')}</b> <span dir="ltr">${h(r.email)}</span><br><small>${r.blocked ? '⛔ موقوف' : '✅ فعال'} ${r.progress ? `· ⭐ ${r.progress.xp} · أجاب عن ${r.progress.answered} سؤالا` : ''}</small></div>
      <button class="btn small ${r.blocked ? 'green' : 'red'}" data-id="${r.id}" data-b="${r.blocked ? 0 : 1}">${r.blocked ? 'تفعيل' : 'إيقاف'}</button></div>`).join('') : '<p>لا يوجد طلاب بعد.</p>';
    el.querySelectorAll('[data-id]').forEach(b => b.onclick = async () => { await F.updateDoc(F.doc(db, 'users', b.dataset.id), { blocked: b.dataset.b === '1' }); SFX.coin(); load(); });
  }
  load().catch(e => { document.getElementById('plist').innerHTML = `<div class="msg err">${h(e.message)}</div>`; });
}

/* ---------------- الرئيسية ---------------- */
function homeScreen() {
  const subs = S.content.subjects;
  frame(`<section class="hero">
    <div><h1 class="title3d">لعبة أنس الدراسية</h1><p class="sub">أهلا ${h(S.user.name || '')} 👋 اختر المادة وابدأ التحدي</p><span class="credit">🎮 تصميم: ${h(CFG.designer)}</span></div>
    <div class="stage3d hero" id="hero3d"></div></section><br>
  <div class="menu3d">
    ${subs.map((s, i) => { const pr = subjProgress(s); return `<div class="card3d ${i ? 'green' : 'red'}" data-go="#/s/${s.id}/exam"><span class="orb">${s.id === 'spec' ? '🎙️' : '✍️'}</span><small>🎮 الامتحانات</small><h3>${h(s.name)}</h3><p>${pr.tot} سؤالا · أتقنت ${pr.pct}%</p></div>`; }).join('')}
    ${subs.map(s => `<div class="card3d blue" data-go="#/s/${s.id}/learn"><span class="orb">📖</span><small>🎧 الشرح</small><h3>شرح ${h(s.short)}</h3><p>حكاية صوتية ومشاهد متحركة</p></div>`).join('')}
  </div>
  <div class="panel" style="margin-top:20px"><div class="row" style="justify-content:space-around">${subs.map(s => { const pr = subjProgress(s); return `<div style="flex:1;min-width:220px"><b>${h(s.short)}</b><div class="progress"><i style="width:${pr.pct}%"></i></div><small class="sub" style="font-size:13px">أتقنت ${pr.ok} من ${pr.tot}</small></div>`; }).join('')}</div></div>`, { scene: 'village', stage: 'hero3d', sway: .6 });
}

/* ---------------- صفحة المادة ---------------- */
function subjScreen(sid, tab) {
  const s = S.content.subjects.find(x => x.id === sid); if (!s) return route('#/home');
  tab = tab || 'exam';
  frame(`<div class="center"><h1 class="title3d sm solid">${h(s.name)}</h1></div>
    <div class="seg" style="max-width:640px;margin:14px auto 20px"><button class="${tab === 'exam' ? 'on' : ''}" data-go="#/s/${sid}/exam">🎮 الامتحانات</button><button class="${tab === 'learn' ? 'on' : ''}" data-go="#/s/${sid}/learn">📖 الشرح</button><button data-go="#/home">🏠 الرئيسية</button></div>
    <div id="sbody"></div>`);
  const b = document.getElementById('sbody');
  if (tab === 'exam') {
    b.innerHTML = `<div class="levels">${s.levels.map(l => `<div class="card3d lvl ${l.open ? 'blue' : 'white locked'}" data-l="${l.id}"><span class="orb">${l.open ? '🏁' : '🔒'}</span><small>${h(l.world)}</small><h3>${h(l.name)}</h3><p>${l.open ? 'مفتوح الآن' : 'يفتح لاحقا'}</p></div>`).join('')}</div><div id="lvl"></div>`;
    b.querySelectorAll('.lvl').forEach(w => w.onclick = () => { const l = s.levels.find(x => x.id === w.dataset.l); if (!l.open) { SFX.bad(); toast('مستوى النهائي يفتح بعد إضافة مادته'); return; } SFX.jump(); levelMenu(s, l); });
    levelMenu(s, s.levels[0]);
  } else learnList(s, b);
}
function diffPicker(el, onChange) {
  const d = getDiff();
  el.innerHTML = `<h2 class="center" style="margin:4px 0 6px">اختر مستوى الصعوبة</h2><div class="diff">${[1, 2, 3].map(k => `<button class="${DIFF[k].c} ${d === k ? 'on' : ''}" data-d="${k}">${['🟢', '🔵', '🔴'][k - 1]} ${DIFF[k].n}<small>${DIFF[k].d}</small></button>`).join('')}</div>`;
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { store.set('amk:diff', +b.dataset.d); SFX.jump(); diffPicker(el, onChange); onChange && onChange(); });
}
function amodePicker(el) {
  const m = getAMode();
  el.innerHTML = `<h2 class="center" style="margin:10px 0 6px">طريقة الإجابة</h2><div class="amode"><button class="${m === 'choice' ? 'on' : ''}" data-am="choice"><span class="ic">🔘</span>اختيارات<small>اختر الإجابة الأقرب من بين عدة خيارات</small></button><button class="${m === 'write' ? 'on' : ''}" data-am="write"><span class="ic">✍️</span>إجابة بالكتابة<small>اكتب بأسلوبك، ويحتسب المعنى الأقرب</small></button></div>`;
  el.querySelectorAll('[data-am]').forEach(b => b.onclick = () => { store.set('amk:amode', b.dataset.am); SFX.jump(); amodePicker(el); });
}
function levelMenu(s, l) {
  const el = document.getElementById('lvl');
  el.innerHTML = `<div class="panel"><div id="diffbox"></div><div id="amodebox"></div>
  <div class="menu3d">
    <div class="card3d red" data-mode="board"><span class="orb">🎯</span><h3>لوحة الأسئلة</h3><p>على طريقة سين جيم: فردي أو فريقان</p></div>
    <div class="card3d blue" data-mode="quick"><span class="orb">⚡</span><h3>تحدي البرق</h3><p>10 أسئلة «الإجابة الأقرب» بالقلوب</p></div>
    <div class="card3d green" data-mode="written"><span class="orb">📝</span><h3>الامتحان المكتوب</h3><p>اذكر واشرح وناقش${s.id === 'digital' ? ' وأعد الصياغة' : ''}</p></div>
    <div class="card3d white" data-mode="topic"><span class="orb">🗺️</span><h3>أماكن المحطات</h3><p>تدرب على محطة واحدة</p></div>
  </div></div><div id="places"></div>`;
  diffPicker(document.getElementById('diffbox'));
  amodePicker(document.getElementById('amodebox'));
  el.querySelectorAll('[data-mode]').forEach(c => c.onclick = () => { SFX.jump(); const m = c.dataset.mode; if (m === 'topic') return topicPicker(s); location.hash = `#/s/${s.id}/${m}`; });
}
function placeCard(t, i, go, extra = '') { return `<div class="place" data-go="${go}"><img alt="" loading="lazy" src="${thumb(tScene(t))}"><span class="badge">${extra}</span><div class="cap"><span class="num">${i + 1}</span><span class="icon3d" style="width:34px;height:34px;font-size:18px">${icon(t.icon)}</span>${h(t.title)}</div></div>`; }
function topicPicker(s) {
  const el = document.getElementById('places');
  el.innerHTML = `<div class="center"><h2 class="title3d sm">أماكن المحطات</h2></div><br><div class="places">${s.topics.map((t, i) => placeCard(t, i, `#/s/${s.id}/topic/${t.id}`, t.questions.filter(q => q.lv === getDiff()).length + ' سؤالا ' + DIFF[getDiff()].n)).join('')}</div>`;
  el.querySelectorAll('[data-go]').forEach(c => c.onclick = () => { SFX.jump(); location.hash = c.dataset.go; });
  el.scrollIntoView({ behavior: 'smooth' });
}

/* ---------------- لوحة سين جيم ---------------- */
function buildBoard(s) {
  return s.topics.map(t => {
    const pick = (lv) => shuffle(t.questions.map((q, i) => ({ q, i })).filter(x => x.q.lv === lv));
    const out = [];
    [1, 2, 3].forEach(lv => { let c = pick(lv); if (c.length < 2) c = c.concat(pick(lv === 3 ? 2 : lv + 1)).concat(pick(lv === 1 ? 2 : lv - 1)); c.slice(0, 2).forEach(x => out.push({ i: x.i, pts: LV_PTS[lv], lv, done: 0 })); });
    return { tid: t.id, tiles: out };
  });
}
function boardScreen(sid, fresh) {
  const s = S.content.subjects.find(x => x.id === sid); const key = 'amk:board:' + sid + ':' + (S.user.uid);
  let B = fresh ? null : store.get(key, null);
  if (!B || B.v !== 3) {
    frame(`<div class="center"><h1 class="title3d sm">لوحة الأسئلة</h1></div><div class="panel" style="max-width:640px;margin:16px auto"><h2>🎯 ${h(s.short)}</h2>
      <div id="diffbox"></div><p>كيف تريد اللعب؟</p>
      <form class="form" id="setf"><div class="seg"><button type="button" class="on" data-p="solo">👤 لاعب واحد</button><button type="button" data-p="teams">👥 فريقان</button></div>
      <div id="tn" class="row hidden"><input class="input" name="a" value="الفريق الأحمر" style="flex:1"><input class="input" name="b" value="الفريق الأزرق" style="flex:1"></div>
      <div class="row"><button class="btn green">ابدأ اللوحة ▶</button><button type="button" class="btn ghost small" data-go="#/s/${sid}/exam">↩ رجوع</button></div></form></div>`);
    diffPicker(document.getElementById('diffbox'));
    const f = document.getElementById('setf'); let mode = 'solo';
    f.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { mode = b.dataset.p; f.querySelectorAll('[data-p]').forEach(x => x.classList.toggle('on', x === b)); document.getElementById('tn').classList.toggle('hidden', mode !== 'teams'); });
    f.onsubmit = (e) => { e.preventDefault(); const teams = mode === 'teams' ? [{ n: f.a.value || 'الفريق الأول', s: 0 }, { n: f.b.value || 'الفريق الثاني', s: 0 }] : null; store.set(key, { v: 3, cols: buildBoard(s), teams, turn: 0, score: 0 }); SFX.up(); boardScreen(sid); };
    return;
  }
  const cols = B.cols.length; const remaining = B.cols.reduce((a, c) => a + c.tiles.filter(t => !t.done).length, 0);
  frame(`<div class="row" style="justify-content:space-between"><h1 class="title3d sm" style="margin:0">لوحة ${h(s.short)}</h1><div class="row"><button class="btn small ghost" id="newb">🔄 لوحة جديدة</button><button class="btn small ghost" data-go="#/s/${sid}/exam">↩ رجوع</button></div></div>
    ${B.teams ? `<div class="teams">${B.teams.map((t, i) => `<div class="team ${B.turn === i ? 'turn' : ''}">${i === 0 ? '🔴' : '🔵'} ${h(t.n)}<b>${t.s}</b>${B.turn === i ? '<small>الدور الآن</small>' : ''}</div>`).join('')}</div>` : `<div class="teams"><div class="team turn">⭐ نقاط اللوحة<b>${B.score}</b><small>الصعوبة: ${DIFF[getDiff()].n}</small></div></div>`}
    ${remaining === 0 ? `<div class="msg ok center">🏁 انتهت اللوحة! ${B.teams ? 'الفائز: ' + h(B.teams[0].s >= B.teams[1].s ? B.teams[0].n : B.teams[1].n) : 'مجموعك ' + B.score}</div>` : ''}
    <div class="board-wrap"><div class="board" style="grid-template-columns:repeat(${cols},1fr)">
      ${B.cols.map((c, ci) => { const t = s.topics.find(x => x.id === c.tid); return `<div><div class="cat"><img alt="" src="${thumb(tScene(t))}"><div class="lbl">${icon(t.icon)} ${h(t.title)}</div></div><div class="tiles-row">${c.tiles.map((tl, ti) => `<div class="tile ${tl.done ? 'done ' + (tl.done === 1 ? 'ok' : 'bad') : ''}" data-lv="${tl.lv || 2}" data-c="${ci}" data-t="${ti}">${tl.done ? (tl.done === 1 ? '✔' : '✘') : tl.pts}</div>`).join('')}</div></div>`; }).join('')}
    </div></div>
    <p class="center sub" style="font-size:14px">🟢 200 سهل · 🔵 400 متوسط · 🔴 600 صعب</p>`);
  document.getElementById('newb').onclick = () => { if (confirm('بدء لوحة جديدة؟')) { store.set(key, null); boardScreen(sid, true); } };
  $app.querySelectorAll('.tile:not(.done)').forEach(el => el.onclick = () => {
    SFX.jump(); const c = B.cols[+el.dataset.c], tl = c.tiles[+el.dataset.t]; const t = s.topics.find(x => x.id === c.tid);
    openQuestion(s, t, tl.i, { pts: tl.pts, teams: B.teams, turn: B.turn, onDone: (res) => {
      tl.done = res.ok ? 1 : 2;
      if (B.teams) { if (res.award != null && res.award >= 0) B.teams[res.award].s += tl.pts; B.turn = 1 - B.turn; } else if (res.ok) B.score += tl.pts;
      store.set(key, B); boardScreen(sid);
    } });
  });
}

/* ---------------- السلاسل: البرق والمكتوب والمحطة ---------------- */
function byDiff(pool, n) { const d = getDiff(); const a = shuffle(pool.filter(x => x.q.lv === d)); if (a.length >= n) return a.slice(0, n); const near = shuffle(pool.filter(x => x.q.lv !== d && Math.abs(x.q.lv - d) === 1)); return a.concat(near).slice(0, n); }
function runSeries(s, list, title, opts = {}) {
  let i = 0, score = 0, correct = 0; const maxH = opts.hearts || 0; let hearts = maxH;
  const next = () => {
    if (i >= list.length || (maxH && hearts <= 0)) {
      const win = correct >= Math.max(1, i) * .6; win ? SFX.up() : SFX.bad();
      frame(`<div class="panel gameover"><div class="stage3d" id="go3d"></div>
        ${maxH ? `<div class="hearts">${'❤️'.repeat(Math.max(0, hearts))}${'🤍'.repeat(Math.max(0, maxH - hearts))}</div>` : ''}
        <h1 class="title3d sm">${win ? 'أحسنت! 🏆' : 'انتهت الجولة'}</h1><div class="bigscore">${score}</div>
        <p class="sub">${h(title)} · ${DIFF[getDiff()].n}: أصبت ${correct} من ${i}</p>
        <h2>حاول مجددا؟</h2><div class="yn"><button class="btn green" id="again">✓ نعم</button><button class="btn ghost" data-go="#/s/${s.id}/exam">✗ لا</button></div></div>`, { scene: win ? 'village' : (opts.scene || SUBJ_SCENE[s.id]), stage: 'go3d', sway: .8 });
      document.getElementById('again').onclick = () => route(); return;
    }
    const it = list[i];
    openQuestion(s, it.t, it.i, { pts: LV_PTS[it.t.questions[it.i].lv], series: `${title} · ${i + 1}/${list.length}${maxH ? ' · ' + '❤️'.repeat(hearts) : ''}`, onDone: (r) => { if (r.ok) { correct++; score += LV_PTS[it.t.questions[it.i].lv]; } else if (maxH) hearts--; i++; next(); } });
  };
  frame(`<div class="center"><h1 class="title3d sm">${h(title)}</h1><p class="sub">المستوى: ${DIFF[getDiff()].n}</p></div><div class="stage3d hero" id="ser3d"></div>`, { scene: opts.scene || SUBJ_SCENE[s.id], stage: 'ser3d' });
  if (!list.length) { toast('لا توجد أسئلة بهذا المستوى هنا'); return; }
  next();
}
function poolOf(s, filter) { const out = []; s.topics.forEach(t => t.questions.forEach((q, i) => { if (filter(q, t)) out.push({ t, i, q }); })); return out; }

/* ---------------- مطابقة المعنى: الإجابة الأقرب ---------------- */
const STOP = new Set('في من الى على عن ان او ثم و ما لا هو هي هم هذا هذه ذلك التي الذي الذين كل بعد قبل مع عند حتى قد لم لن كان كانت به بها له لها فيه فيها منه منها انه انها اي بين حيث اذا اذ تلك هناك هنا اما الا غير بل لكن لكي كي ايضا جدا يكون تكون يتم تم مثل اكثر'.split(' '));
function stem(w) {
  if (w.length > 4) w = w.replace(/^(وال|بال|فال|كال|لل)/, '');
  if (w.length > 3) w = w.replace(/^ال/, '');
  if (w.length > 4) w = w.replace(/^[وفب]/, '');
  if (w.length > 4) w = w.replace(/(يات|ات|ون|ين|ان|يه|ها|هم)$/, '');
  if (w.length > 3) w = w.replace(/[هي]$/, '');
  return w;
}
const SYN = [['استثمار', 'توظيف', 'استخدام', 'استغلال', 'تسخير'], ['وسائل', 'ادوات', 'قنوات', 'وسيله'], ['اهداف', 'غايات', 'اغراض', 'هدف'], ['دوله', 'حكومه'],
  ['جمهور', 'الناس', 'متلقي', 'جماهير', 'قراء', 'قارئ', 'مواطن', 'مواطنين', 'متلقين'], ['اخبار', 'انباء', 'خبر', 'نبا'], ['معلومات', 'معلومه', 'بيانات'], ['نقل', 'ايصال', 'نشر', 'توصيل', 'بث'],
  ['تحليل', 'تفسير'], ['كبير', 'ضخم', 'كبر', 'واسع'], ['محدود', 'قليل', 'صغير'], ['لان', 'بسبب', 'نظرا', 'لكون'], ['تطوير', 'تحسين', 'تنميه', 'رفع'], ['مبالغه', 'تهويل', 'تضخيم'],
  ['سريع', 'سرعه', 'بسرعه'], ['دقيق', 'دقه', 'بدقه'], ['اعلامي', 'صحفي', 'محرر', 'اعلاميين'], ['مجتمع', 'المجتمعات'], ['يجب', 'لابد', 'ينبغي', 'يلزم'], ['خطا', 'غلط'], ['صحيح', 'صواب', 'سليم'],
  ['حياد', 'حياديه', 'محايد'], ['موضوعيه', 'موضوعي'], ['مدرسه', 'مدارس'], ['طلاب', 'طلبه', 'تلاميذ'], ['حرب', 'حروب', 'قتال'], ['جيش', 'قوات', 'عسكري'], ['برلمان', 'مجلس النواب', 'نواب'],
  ['سائح', 'سياح', 'زائر', 'زوار'], ['مشكله', 'قضيه', 'مشكلات'], ['تعريف', 'مفهوم'], ['زياده', 'ارتفاع'], ['سلبي', 'ضار']];
const SYNMAP = {}; SYN.forEach(g => { const c = stem(norm(g[0])); g.forEach(w => { SYNMAP[stem(norm(w))] = c; }); });
const toks = (s) => norm(s).split(' ').filter(w => w && !STOP.has(w)).map(stem).map(t => SYNMAP[t] || t).filter(t => t.length >= 2);
function lev(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
function tm(a, b) { if (a === b) return 1; const m = Math.min(a.length, b.length); if (m >= 3 && (a.startsWith(b) || b.startsWith(a))) return .85; if (m >= 4 && lev(a, b) <= 1) return .8; return 0; }
function simTxt(ans, ref) {
  const A = toks(ans), R = [...new Set(toks(ref))]; if (!A.length || !R.length) return 0;
  const rec = R.reduce((s, r) => s + Math.max(...A.map(a => tm(r, a))), 0) / R.length;
  const pre = A.reduce((s, a) => s + Math.max(...R.map(r => tm(r, a))), 0) / A.length;
  return .75 * rec + .25 * pre;
}
const strictT = (s) => String(s || '').replace(/[ً-ْٰـ]/g, '').replace(/[^ء-ي0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
function charSim(a, b) { const m = Math.max(a.length, b.length); if (!m) return 1; const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return 1 - d[a.length][b.length] / m; }
/* نوع سؤال الاختيار: مفهوم يكتب بالمعنى، أو صيغة لغوية، أو فراغ، أو مقارنة بين خيارات */
function qKind(q) {
  if (q.t !== 'mcq') return q.t;
  if (q._k) return q._k;
  const c = q.o[q.a];
  let k = 'concept';
  if (/_{2,}/.test(q.q)) k = 'blank';
  else if (Math.min(...q.o.filter((o, i) => i !== q.a).map(o => charSim(c, o))) >= .5) k = 'form';
  else if (/(^|\s|«)(أي|اي)\s/.test(q.q) || /ليس من|لا يعد|تخالف/.test(q.q)) k = 'pick';
  q._k = k; return k;
}
const getAMode = () => store.get('amk:amode', 'choice');
function judgeConcept(ans, q) {
  const refs = [q.o[q.a], ...(q.alts || [])]; const na = norm(ans);
  if (refs.some(r => norm(r) && na.includes(norm(r)) && norm(r).length > 3)) return { ok: true, best: 1 };
  const best = Math.max(...refs.map(r => simTxt(ans, r)));
  const dmax = Math.max(0, ...q.o.filter((o, i) => i !== q.a).map(o => simTxt(ans, o)));
  const ok = best >= .55 && best > dmax + .05; const near = !ok && best >= .33 && best >= dmax;
  return { ok, near, best };
}

/* ---------------- الإجابة الصحيحة بصيغة السؤال ---------------- */
function verbOf(q) {
  const t = q.q.trim();
  if (/وجهة نظرك|رأيك|برأيك/.test(t)) return 'view';
  if (/^(قيّم|قيم)\s/.test(t)) return 'eval';
  if (/^ناقش/.test(t)) return 'disc';
  if (/^(اذكر|عدد|عدّد|سم|عد)\s/.test(t) || q.t === 'list') return 'list';
  if (/^(اشرح|وضح|بين|فسر|علل)/.test(t)) return 'expl';
  return q.t === 'essay' ? 'expl' : q.t;
}
const VERB_HEAD = { list: '📋 الإجابة كما وردت في الكتاب', expl: '📖 الشرح الصحيح', disc: '🗣️ عناصر النقاش', eval: '⚖️ التقييم الصحيح', view: '💭 وجهة نظر نموذجية', mcq: '✅ الإجابة الصحيحة', fix: '🛠️ النص بعد التصحيح', write: '📰 الصياغة النموذجية' };
function fixedText(q) { return q.text.replace(/\[\[([^\]]+)\]\]/g, (m, x) => { const [w, c] = x.split('|'); return (c === '—' || c === '(تحذف)') ? '' : c; }).replace(/\s+/g, ' ').replace(/\s+([،.:؛])/g, '$1').trim(); }
function answerCard(q, ok) {
  const v = verbOf(q); let b = '';
  if (q.t === 'mcq') {
    const alts = (q.alts || []).filter(a => norm(a) !== norm(q.o[q.a]));
    b = `<p class="abig">${h(q.o[q.a])}</p>${q.ex ? `<p>💡 ${h(q.ex)}</p>` : ''}${alts.length ? `<p><b>إجابات أخرى تعد صحيحة لأنها بالمعنى نفسه:</b></p><ul>${alts.map(a => `<li>${h(a)}</li>`).join('')}</ul>` : ''}`;
  } else if (q.t === 'list') {
    b = `<p class="sub">المطلوب ذكر ${q.need} على الأقل، والمسميات ثابتة كما في الكتاب، أما الشرح فيقبل بأسلوبك:</p><ol class="ans">${q.items.map(it => `<li><b>${h(it[0])}</b>${it[1] ? ': ' + h(it[1]) : ''}</li>`).join('')}</ol>${q.ex ? `<p>💡 ${h(q.ex)}</p>` : ''}`;
  } else if (q.t === 'essay') {
    const pts = `<ol class="ans">${q.pts.map(p => `<li>${h(p[0])}</li>`).join('')}</ol>`;
    if (v === 'view') b = `<div class="model">${h(q.model)}</div><p><b>نقاط يمكن أن تبني عليها رأيك:</b></p>${pts}`;
    else if (v === 'eval') b = `<p><b>جوانب التقييم:</b></p>${pts}<p><b>الحكم النهائي بصياغة نموذجية:</b></p><div class="model">${h(q.model)}</div>`;
    else if (v === 'disc') b = `${pts}<p><b>النقاش بصياغة نموذجية:</b></p><div class="model">${h(q.model)}</div>`;
    else b = `<div class="model">${h(q.model)}</div><p><b>النقاط الأساسية في الشرح:</b></p>${pts}`;
    if (q.alts?.length) b += `<p><b>${v === 'view' ? 'وجهات نظر أخرى مقبولة' : 'صيغ أخرى مقبولة'}:</b></p><ul>${q.alts.map(a => `<li>${h(a)}</li>`).join('')}</ul>`;
  } else if (q.t === 'fix') {
    const errs = []; q.text.replace(/\[\[([^\]]+)\]\]/g, (m, x) => { errs.push(x.split('|')); return m; });
    b = `<div class="model">${h(fixedText(q))}</div><ul>${errs.map(([w, c, why]) => `<li><span class="strike">${h(w)}</span> ← <b class="corr">${c === '—' || c === '(تحذف)' ? '(تحذف)' : h(c)}</b>${why ? ': ' + h(why) : ''}</li>`).join('')}</ul>`;
  } else if (q.t === 'write') {
    b = `<div class="model">${h(q.model)}</div><small>العنوان في حدود 8 كلمات، والمقدمة بحدود 25 كلمة تبدأ بأهم معلومة، والمصدر في المقدمة أو الفقرة الثانية.</small>`;
  }
  return `<div class="anscard ${ok ? 'ok' : 'bad'}"><div class="ahead">${VERB_HEAD[v] || VERB_HEAD[q.t]}</div>${b}</div>`;
}

/* ---------------- تحويل أي سؤال إلى خيارات ---------------- */
const labelsOf = (x) => x.t === 'list' ? x.items.map(i => i[0]) : x.pts.map(p => p[0]);
function packChoices(correct, ds, prompt) { const u = [...new Set(ds.filter(d => d && d !== correct))].slice(0, 3); return { o: [correct, ...u], a: 0, prompt }; }
function makeChoices(s, q) {
  if (q._c) return q._c;
  let c;
  if (q.t === 'mcq') c = { o: q.o, a: q.a, prompt: '' };
  else if (q.t === 'list' || q.t === 'essay') {
    const n = q.t === 'list' ? Math.min(q.items.length, Math.max(q.need, 3), 7) : Math.min(q.pts.length, 4);
    const sep = q.t === 'list' ? '، ' : '؛ ';
    const mine = labelsOf(q).slice(0, n); const correct = mine.join(sep);
    let others = shuffle(poolOf(s, x => x !== q && x.t === q.t && labelsOf(x).length >= 2).map(o => o.q));
    if (others.length < 3) others = others.concat(shuffle(poolOf(s, x => x !== q && x.t !== q.t && (x.t === 'list' || x.t === 'essay')).map(o => o.q)));
    const ds = [];
    for (const o of others) { const l = labelsOf(o).slice(0, n).join(sep); if (l !== correct && !ds.includes(l)) ds.push(l); if (ds.length >= 2) break; }
    if (others[0]) { const half = Math.ceil(mine.length / 2); const mix = shuffle(mine.slice(0, half).concat(labelsOf(others[0]).slice(0, Math.max(1, n - half)))).join(sep); ds.push(mix); }
    c = packChoices(correct, ds, q.t === 'list' ? 'اختر الإجابة التي تطابق ما ورد في الكتاب:' : 'اختر النقاط الصحيحة للإجابة:');
  } else if (q.t === 'fix') {
    const n = (q.text.match(/\[\[/g) || []).length;
    const build = (on) => { let k = 0; return q.text.replace(/\[\[([^\]]+)\]\]/g, (m, x) => { const [w, cc] = x.split('|'); const i = k++; if (!on(i)) return w; return (cc === '—' || cc === '(تحذف)') ? '' : cc; }).replace(/\s+/g, ' ').replace(/\s+([،.:؛])/g, '$1').trim(); };
    const ds = [build(() => false)]; if (n > 1) { ds.push(build(i => i % 2 === 0)); ds.push(build(i => i % 2 === 1)); }
    c = packChoices(build(() => true), ds, '');
  } else if (q.t === 'write') {
    const L = q.model.split('\n').map(x => x.trim()).filter(Boolean); const correct = L[1] || L[0];
    const src1 = (q.src.match(/[^.!؟]+[.!؟]?/) || [q.src])[0].trim();
    c = packChoices(correct, [src1, L[L.length - 1], L[2]], 'اختر أفضل مقدمة لهذا الخبر وفق الهرم المقلوب:');
  }
  q._c = c; return c;
}

/* ---------------- نافذة السؤال ---------------- */
let timerId = null;
function openQuestion(s, t, qi, opts) {
  stopSpeech(); clearInterval(timerId);
  const q = t.questions[qi]; const qid = `${s.id}:${t.id}:${qi}`; const pts = opts.pts || LV_PTS[q.lv];
  let mode = getAMode(); const kind = qKind(q);
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="qbox"><div class="qbanner"><img alt="" src="${thumb(tScene(t))}"><div class="qhead"><div class="row"><span class="qtag">${icon(t.icon)} ${h(t.title)}</span><span class="qtag r" id="qtype"></span><span class="qtag ${['', 'g', '', 'r'][q.lv]}">${DIFF[q.lv].n}</span>${opts.series ? `<span class="qtag k">${h(opts.series)}</span>` : ''}</div><div class="row"><span class="qpts">${pts}</span><button class="iconbtn" id="qth" title="الوضع الفاتح أو الداكن">${document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙'}</button><button class="iconbtn" id="qx" title="إغلاق">✖</button></div></div></div>
    <div class="qinner"><div class="timer"><i style="width:100%"></i></div><div class="row modebar"><button class="modesw" id="msw"></button></div><div class="qtext" id="qtext"></div><div id="qbody"></div><div id="qfb"></div><div id="qact" class="row" style="margin-top:12px"></div></div></div>`;
  document.body.appendChild(m);
  const $ = (id) => m.querySelector('#' + id); let finished = false;
  $('qth').onclick = () => { applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); $('qth').textContent = document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙'; };
  const close = () => { clearInterval(timerId); m.remove(); };
  $('qx').onclick = () => { if (finished || confirm('إغلاق السؤال دون إجابة؟')) { close(); if (!finished && opts.onDone) opts.onDone({ ok: false, award: -1 }); } };
  const baseT = { mcq: { choice: 60, write: kind === 'concept' ? 100 : 75 }, list: { choice: 75, write: 150 }, essay: { choice: 75, write: 300 }, fix: { choice: 75, write: 180 }, write: { choice: 75, write: 420 } }[q.t][mode];
  let total = Math.round((baseT + (q.lv - 1) * 15) * DIFF[getDiff()].time), left = total; const bar = m.querySelector('.timer');
  let submit = () => {};
  timerId = setInterval(() => { left--; bar.firstElementChild.style.width = (left / total * 100) + '%'; bar.classList.toggle('low', left < total * .25); if (left <= 5 && left > 0) SFX.tick(); if (left <= 0) { clearInterval(timerId); if (!finished) submit(true); } }, 1000);

  const finish = (ok, fbHTML, claim) => {
    finished = true; clearInterval(timerId); $('msw').style.display = 'none';
    if (ok) { SFX.coin(); const r = m.querySelector('.qbox').getBoundingClientRect(); coinFx(r.left + r.width / 2, r.top + 80, pts); } else SFX.bad();
    $('qfb').innerHTML = fbHTML;
    const act = $('qact'); act.innerHTML = '';
    const done = (okFinal, award) => { addReward(qid, okFinal, pts); close(); opts.onDone && opts.onDone({ ok: okFinal, award }); };
    if (opts.teams) {
      act.innerHTML = `<b>احتساب النقاط:</b> ${opts.teams.map((tm, i) => `<button class="btn small ${i === 0 ? 'red' : 'blue'}" data-aw="${i}">لـ ${h(tm.n)}</button>`).join('')}<button class="btn small ghost" data-aw="-1">لا أحد</button>`;
      act.querySelectorAll('[data-aw]').forEach(b => b.onclick = () => { const a = +b.dataset.aw; done(a >= 0, a); });
    } else {
      if (claim && !ok) act.innerHTML = `<button class="btn green" data-k="1">✔ إجابتي بالمعنى نفسه، احتسبها</button><button class="btn red" data-k="0">✘ لم أصب</button>`;
      else if (claim && ok) act.innerHTML = `<button class="btn green" data-k="1">التالي ⟵</button><button class="btn ghost small" data-k="0">لا، لم تكن إجابتي صحيحة</button>`;
      else act.innerHTML = `<button class="btn ${ok ? 'green' : 'blue'}" data-k="${ok ? 1 : 0}">التالي ⟵</button>`;
      act.querySelectorAll('[data-k]').forEach(b => b.onclick = () => done(b.dataset.k === '1', null));
    }
    setTimeout(() => $('qfb').scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 80);
  };
  const head = (ok, timeout, txt) => `<h4>${timeout ? '⏰ انتهى الوقت' : txt}</h4>`;
  const body = $('qbody');

  /* عرض الخيارات لأي نوع */
  const choiceUI = (note) => {
    const c = makeChoices(s, q); const L = ['أ', 'ب', 'ج', 'د'];
    const order = shuffle(c.o.map((o, i) => i));
    $('qtype').textContent = q.t === 'mcq' ? 'اختر الإجابة الأقرب' : 'اختيارات · ' + TYPE_NAME[q.t];
    $('qtext').textContent = q.t === 'write' ? 'لديك المادة الخام الآتية لخبر:' : q.t === 'fix' ? 'اختر الصيغة الصحيحة الخالية من ' + ((q.q.match(/الأخطاء[^:.]*/) || ['الأخطاء'])[0]) + ':' : q.q;
    body.innerHTML = `${note ? `<p class="hint">${note}</p>` : ''}${q.t === 'write' ? `<div class="srcbox"><b>المادة الخام:</b><br>${h(q.src)}</div>` : ''}${c.prompt ? `<p class="hint">${h(c.prompt)}</p>` : ''}<div class="opts">${order.map((oi, k) => `<button class="opt" data-o="${oi}"><span class="k">${L[k]}</span><span>${h(c.o[oi])}</span></button>`).join('')}</div>`;
    $('qact').innerHTML = '';
    submit = (timeout, pick) => {
      body.querySelectorAll('.opt').forEach(b => { b.disabled = true; if (+b.dataset.o === c.a) b.classList.add('ok'); if (pick != null && +b.dataset.o === pick && pick !== c.a) b.classList.add('bad'); });
      const ok = pick === c.a;
      finish(ok, `<div class="feedback">${head(ok, timeout, ok ? '✅ أحسنت!' : '❌ ليست الإجابة الأقرب')}${answerCard(q, ok)}</div>`);
    };
    body.querySelectorAll('.opt').forEach(b => b.onclick = () => submit(false, +b.dataset.o));
  };

  /* سؤال اختيار يجاب بالكتابة */
  const mcqWriteUI = () => {
    $('qtype').textContent = 'أجب بالكتابة';
    let wrongShown = '';
    if (kind === 'form') { wrongShown = shuffle(q.o.filter((o, i) => i !== q.a))[0]; $('qtext').textContent = /^اختر/.test(q.q) ? 'أعد كتابة العبارة الآتية بصيغة صحيحة:' : q.q.replace(/[:؟]?\s*$/, '') + ' (أعد كتابة العبارة صحيحة)'; }
    else $('qtext').textContent = q.q;
    body.innerHTML = kind === 'form' ? `<div class="srcbox wrongbox">${h(wrongShown)}</div><textarea class="input short" id="ans" placeholder="اكتب العبارة صحيحة هنا"></textarea>`
      : kind === 'blank' ? `<p class="hint">اكتب الكلمة التي تملأ الفراغ:</p><input class="input" id="ans" autocomplete="off" placeholder="الكلمة الصحيحة">`
      : `<p class="hint">اكتب الإجابة بأسلوبك. لا يشترط أن تطابق الكتاب حرفيا، يكفي أن تحمل المعنى نفسه.</p><textarea class="input short" id="ans" placeholder="إجابتك..."></textarea>`;
    $('qact').innerHTML = '<button class="btn green" id="sub">تحقق ✔</button><button class="btn ghost" id="skip">لا أعرف</button>';
    setTimeout(() => $('ans')?.focus(), 50);
    submit = (timeout) => {
      const raw = ($('ans')?.value || '').trim();
      if (kind === 'form' || kind === 'blank') {
        const right = [q.o[q.a], ...(q.alts || [])].map(strictT); const a = strictT(raw);
        const ok = !!a && right.includes(a); const close2 = !ok && a && right.some(r => norm(r) === norm(a));
        finish(ok, `<div class="feedback">${head(ok, timeout, ok ? '✅ كتابة صحيحة!' : close2 ? '⚠️ قريبة جدا، لكن انتبه للهمزة والتاء المربوطة والألف المقصورة' : '❌ ليست الصيغة الصحيحة')}${raw ? `<p><b>كتبت:</b> ${h(raw)}</p>` : ''}${answerCard(q, ok)}</div>`);
        return;
      }
      const r = raw ? judgeConcept(raw, q) : { ok: false, near: false, best: 0 };
      const pct = Math.round(r.best * 100);
      finish(r.ok, `<div class="feedback">${head(r.ok, timeout, r.ok ? `✅ إجابة صحيحة بالمعنى (تطابق ${pct}%)` : r.near ? `🤏 إجابتك قريبة (تطابق ${pct}%)، قارنها بالإجابة الصحيحة` : '❌ لم تصب المعنى المطلوب')}${raw ? `<p><b>كتبت:</b> ${h(raw)}</p>` : ''}${answerCard(q, r.ok)}</div>`, !!raw);
    };
    $('sub').onclick = () => submit(); $('skip').onclick = () => submit();
    $('ans').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && (kind === 'blank' || e.ctrlKey)) { e.preventDefault(); submit(); } });
  };

  const writtenUI = () => {
    $('qtype').textContent = TYPE_NAME[q.t]; $('qtext').textContent = q.q;
    if (q.t === 'list') {
      body.innerHTML = `<p class="hint">اكتب كل عنصر في سطر. المسميات كما في الكتاب أو بمعناها القريب. المطلوب: <b>${q.need}</b></p><textarea class="input" id="ans" placeholder="1- ...&#10;2- ..."></textarea>`;
      $('qact').innerHTML = '<button class="btn green" id="sub">تحقق ✔</button><button class="btn ghost" id="skip">أظهر الإجابة</button>';
      submit = (timeout) => {
        const rawv = $('ans')?.value || ''; const txt = norm(rawv);
        const lines = rawv.split(/\n|،|؛/).map(x => x.replace(/^\s*[\d٠-٩]+\s*[-.)]\s*/, '').trim()).filter(x => x.length > 1);
        const res = q.items.map(it => ({ it, hit: !!txt && (kwHit(txt, it[2]) || lines.some(l => simTxt(l, it[0]) >= .7 || simTxt(l, it[0] + ' ' + it[1]) >= .5)) }));
        const got = res.filter(r => r.hit).length; const ratio = Math.min(1, got / q.need); const ok = ratio >= .6;
        finish(ok, `<div class="feedback">${head(ok, timeout, `${ratio >= 1 ? '🏆 ممتاز' : ok ? '✅ جيد' : '📘 راجع العناصر'}: ذكرت ${got} من ${q.need} مطلوبة`)}<ul class="chk">${res.map(r => `<li class="${r.hit ? 'y' : 'n'}">${h(r.it[0])}</li>`).join('')}</ul>${answerCard(q, ok)}<small>إذا كتبت المعنى بصياغة لم يتعرف عليها التصحيح الآلي فاضغط «احتسبها».</small></div>`, true);
      };
    } else if (q.t === 'essay') {
      body.innerHTML = `<p class="hint">اكتب إجابتك بأسلوبك. يحتسب المعنى القريب ولا يشترط التطابق مع الكتاب.</p><textarea class="input" id="ans" style="min-height:180px"></textarea>`;
      $('qact').innerHTML = '<button class="btn green" id="sub">صحح إجابتي ✔</button><button class="btn ghost" id="skip">أظهر الإجابة النموذجية</button>';
      submit = (timeout) => {
        const rawv = $('ans')?.value || ''; const txt = norm(rawv); const sents = rawv.split(/[.!؟\n،؛]+/).map(x => x.trim()).filter(x => x.length > 2);
        const res = q.pts.map(p => ({ p, hit: !!txt && (kwHit(txt, p[1]) || sents.some(sn => simTxt(sn, p[0]) >= .45)) }));
        const got = res.filter(r => r.hit).length, ratio = got / q.pts.length, ok = ratio >= .5;
        finish(ok, `<div class="feedback">${head(ok, timeout, `${ratio >= .75 ? '🏆 إجابة شاملة' : ok ? '✅ إجابة جيدة' : '📘 تحتاج إلى عناصر أكثر'} (${got}/${q.pts.length} من النقاط الأساسية)`)}<ul class="chk">${res.map(r => `<li class="${r.hit ? 'y' : 'n'}">${h(r.p[0])}</li>`).join('')}</ul>${answerCard(q, ok)}</div>`, true);
      };
    } else if (q.t === 'fix') {
      const parts = []; q.text.split(/(\[\[[^\]]+\]\])/).forEach(seg => { const mm = seg.match(/^\[\[(.+)\]\]$/); if (mm) { const [w, c, why] = mm[1].split('|'); parts.push({ err: true, w, c, why }); } else seg.split(/(\s+)/).forEach(x => { if (x) parts.push({ err: false, w: x }); }); });
      body.innerHTML = `<p class="hint">انقر على كل كلمة أو عبارة فيها خطأ، ثم اضغط «تحقق». (عدد الأخطاء: ${parts.filter(p => p.err).length})</p><div class="fixtext">${parts.map((p, k) => /^\s+$/.test(p.w) ? p.w : `<span class="w" data-k="${k}">${h(p.w)}</span>`).join('')}</div>`;
      body.querySelectorAll('.w').forEach(w => w.onclick = () => { if (!finished) { w.classList.toggle('mark'); SFX.tick(); } });
      $('qact').innerHTML = '<button class="btn green" id="sub">تحقق ✔</button>';
      submit = (timeout) => {
        let hit = 0, fp = 0; const errs = parts.filter(p => p.err).length;
        body.querySelectorAll('.w').forEach(w => { const p = parts[+w.dataset.k]; const mk = w.classList.contains('mark'); w.classList.remove('mark');
          if (p.err) { if (mk) hit++; w.classList.add(mk ? 'hit' : 'miss'); w.innerHTML = `<span class="strike">${h(p.w)}</span> ← <span class="corr">${p.c === '—' || p.c === '(تحذف)' ? '(تحذف)' : h(p.c)}</span>`; }
          else if (mk && /[؀-ۿ0-9]/.test(p.w)) { fp++; w.classList.add('fp'); } });
        const ratio = Math.max(0, (hit - fp * .5) / errs); const ok = ratio >= .6;
        finish(ok, `<div class="feedback">${head(ok, timeout, `${ratio >= 1 ? '🏆 اكتشفت كل الأخطاء' : ok ? '✅ جيد' : '📘 فاتتك أخطاء'}: ${hit} من ${errs}${fp ? ` · ${fp} كلمة صحيحة علمتها خطأ` : ''}`)}${answerCard(q, ok)}</div>`);
      };
    } else if (q.t === 'write') {
      body.innerHTML = `<div class="srcbox"><b>المادة الخام:</b><br>${h(q.src)}</div><p class="hint">اكتب العنوان في السطر الأول، ثم الخبر:</p><textarea class="input" id="ans" style="min-height:200px" placeholder="العنوان&#10;عمان – ..."></textarea>`;
      $('qact').innerHTML = '<button class="btn green" id="sub">افحص خبري ✔</button><button class="btn ghost" id="skip">أظهر النموذج</button>';
      submit = (timeout) => {
        const raw = ($('ans')?.value || '').trim(); const res = checkNews(raw, q.keys || []);
        const passed = res.filter(r => r.k === 'y').length, ratio = raw ? passed / res.length : 0, ok = ratio >= .7;
        finish(ok, `<div class="feedback">${head(ok, timeout, `${ok ? '✅ خبر مهني' : '📘 راجع الملاحظات'} (${passed}/${res.length})`)}<ul class="chk">${res.map(r => `<li class="${r.k}">${h(r.t)}</li>`).join('')}</ul>${answerCard(q, ok)}<small>يمكن أن تكون صياغتك مختلفة وصحيحة؛ المهم أن تبدأ بأهم معلومة وتلتزم القواعد.</small></div>`, true);
      };
    }
    $('sub') && ($('sub').onclick = () => submit());
    $('skip') && ($('skip').onclick = () => submit());
  };

  const render = () => {
    $('msw').innerHTML = mode === 'choice' ? '✍️ أجب بالكتابة بدلا من الخيارات' : '🔘 أظهر الخيارات بدلا من الكتابة';
    $('msw').style.display = (q.t === 'mcq' && kind === 'pick') ? 'none' : '';
    $('qfb').innerHTML = '';
    if (mode === 'choice') return choiceUI();
    if (q.t === 'mcq') return kind === 'pick' ? choiceUI('هذا السؤال يقارن بين عبارات، فيعرض بالخيارات دائما.') : mcqWriteUI();
    return writtenUI();
  };
  $('msw').onclick = () => { if (finished) return; mode = mode === 'choice' ? 'write' : 'choice'; SFX.jump(); render(); };
  render();
}


/* فاحص الخبر وفق قواعد الطاهات */
function checkNews(raw, keys) {
  const out = []; if (!raw) return [{ k: 'n', t: 'لم تكتب شيئا بعد' }];
  const lines = raw.split(/\n+/).map(x => x.trim()).filter(Boolean);
  const hasTitle = lines.length > 1 && !/[–-]/.test(lines[0].slice(0, 20));
  const title = hasTitle ? lines[0] : ''; const leadLine = hasTitle ? lines[1] : lines[0];
  const lead = leadLine.replace(/^[^–\-]{1,25}[–\-]\s*(\([^)]*\)\s*[–\-]?\s*)?/, '').trim();
  const lw = lead.split(/\s+/).filter(Boolean); const first = norm(lw[0] || '');
  const n = norm(raw);
  out.push(hasTitle ? { k: title.split(/\s+/).length <= 8 ? 'y' : 'n', t: `العنوان: ${title.split(/\s+/).length} كلمات (المطلوب في حدود 8 كلمات ومأخوذ من المقدمة)` } : { k: 'n', t: 'اكتب عنوانا في السطر الأول (في حدود 8 كلمات)' });
  out.push({ k: lw.length <= 25 ? 'y' : lw.length <= 30 ? 'w' : 'n', t: `المقدمة ${lw.length} كلمة (المطلوب بحدود 25 كلمة، جملة واحدة)` });
  const badStarts = ['قام', 'قامت', 'في', 'خلال', 'اجري', 'اجرت', 'عقد', 'عقدت', 'تم', 'وسط', 'بحضور', 'ضمن'];
  out.push({ k: (!badStarts.includes(first) && !/^[«"“]/.test(lead)) ? 'y' : 'n', t: badStarts.includes(first) || /^[«"“]/.test(lead) ? `لا تبدأ المقدمة بـ«${lw[0] || ''}»: ابدأ بالفعل الذي يحمل أهم معلومة، لا بالمكان أو بقام أو باقتباس` : 'المقدمة تبدأ بالمعلومة المباشرة' });
  out.push({ k: /(قال|اكد|اعلن|بحسب|وفق|افاد|ذكر|اوضح|بيان|اشار|صرح)/.test(n) || lines.length <= 1 ? 'y' : 'n', t: 'ذكر المصدر في المقدمة أو الفقرة الثانية' });
  const usage = [['اكد علي', 'أكد على ← أكد'], ['بانه', 'قال بأنه ← قال إنه'], ['كافه ال', 'كافة الطلبة ← الطلبة كافة'], ['نفس الوقت', 'في نفس الوقت ← في الوقت نفسه'], ['متواجد', 'متواجد ← موجود'], ['موخرا', 'مؤخرا ← أخيرا'], ['يتوجب', 'يتوجب ← يجب'], ['مدراء', 'مدراء ← مديرو'], ['مسيول', 'مسئول ← مسؤول'], ['امريكا', 'أمريكا ← أميركا'], ['يعتبر', 'يعتبر ← يعد'], ['قام ب', 'لا تستخدم «قام ب»'], ['قامت ب', 'لا تستخدم «قامت ب»'], ['اجتماعا له', 'احذف «اجتماعا لها/له»'], ['اجري مباحثات', 'أجرى مباحثات ← بحث'], ['اطلق', 'أطلق للصاروخ؛ البرامج والمبادرات تبدأ'], ['يافط', 'يافطات ← لافتات'], ['الاسبوع القادم', 'الأسبوع القادم ← المقبل'], ['البعض', 'البعض ← بعض']];
  const found = usage.filter(u => n.includes(u[0]));
  out.push(found.length ? { k: 'n', t: 'استعمالات غير سليمة: ' + found.map(f => f[1]).join('، ') } : { k: 'y', t: 'لا توجد استعمالات شائعة خاطئة' });
  const digits = (raw.match(/(^|[^\d٫.,])([1-9]|10)(?![\d٫.,])/g) || []).length; const roundNums = /(^|\D)(100|1000|1000000|200|300|400|500)(?!\d)/.test(raw);
  out.push({ k: digits || roundNums ? 'w' : 'y', t: digits || roundNums ? 'الأرقام: اكتب 1-10 والمئة والألف والعقود كتابة، وما فوق 10 أرقاما' : 'كتابة الأرقام وفق القاعدة' });
  if (keys.length) { const miss = keys.filter(k => !kwHit(n, k)); out.push({ k: miss.length ? (miss.length < keys.length / 2 ? 'w' : 'n') : 'y', t: miss.length ? `معلومات أساسية ناقصة في الخبر (${miss.length} من ${keys.length})` : 'الخبر يحمل المعلومات الأساسية' }); }
  return out;
}


/* ---------------- الشرح ---------------- */
/* صوت الراوي المسجل (ElevenLabs: أحمد) */
let MARKS = null;
async function loadMarks() { if (MARKS) return MARKS; try { MARKS = await fetch('marks.json?t=' + Date.now(), { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}); } catch (e) { MARKS = {}; } return MARKS; }
let narr = null; function stopNarr() { if (narr) { try { narr.pause(); } catch (e) {} narr.onended = narr.ontimeupdate = null; narr = null; } }
function learnList(s, b) {
  b.innerHTML = `<div class="places"><div class="place big" data-go="#/s/${s.id}/lesson/_all"><img alt="" src="${thumb('village')}"><span class="badge">🧙‍♂️ الراوي الحكيم</span><div class="cap"><span class="num">★</span>📜 شرح المادة ككل: ${h(s.overview.title)}</div></div>
  ${s.topics.map((t, i) => placeCard(t, i, `#/s/${s.id}/lesson/${t.id}`, t.lesson.cards.length + ' بطاقات')).join('')}</div>`;
  b.querySelectorAll('[data-go]').forEach(el => el.onclick = () => { SFX.jump(); location.hash = el.dataset.go; });
}
const CH = ['#e63946', '#1e6fd9', '#2bb673'];
function lessonScreen(sid, tid) {
  const s = S.content.subjects.find(x => x.id === sid); const all = tid === '_all'; const t = all ? null : s.topics.find(x => x.id === tid);
  const story = all ? s.overview.story : t.lesson.story; const cards = all ? s.topics.map(tp => ({ h: tp.title, items: tp.lesson.cards.map(c => c.h), go: tp.id })) : t.lesson.cards;
  const ic = all ? '🧙‍♂️' : icon(t.icon); const idx = all ? -1 : s.topics.indexOf(t);
  frame(`<div class="panel"><div class="row" style="justify-content:space-between"><h2><span class="icon3d">${ic}</span> ${h(all ? s.overview.title : t.title)}</h2><button class="btn ghost small" data-go="#/s/${sid}/learn">↩ الدروس</button></div>
    <div class="stage3d lesson" id="stage"><div class="chips" id="chips"></div><div class="pnum" id="pnum">1/${story.length}</div><div class="wave" id="wave"><i></i><i></i><i></i><i></i><i></i></div>${!all && t.id === 'breaking' ? '<div class="ticker"><b>عاجل</b><span>المستعجل في بترا: عنوان فقط لا يزيد على تسع كلمات · العاجل: عنوان ومقدمة · المعايير: المصداقية والصحة والخلو من الأخطاء</span></div>' : ''}</div>
    <div class="player"><button class="btn green" id="play">▶ احك لي الدرس</button><button class="btn ghost" id="prev">→ السابق</button><button class="btn ghost" id="next">التالي ←</button>
      <select class="input" id="vsel" style="max-width:260px"></select><label class="row" style="gap:6px">السرعة<input type="range" id="rate" min="0.6" max="1.2" step="0.05" value="${store.get('amk:rate', 0.85)}"></label></div>
    <div id="vnote"></div>
    <div class="storybox" id="story">${story.map((p, i) => `<p class="s" data-i="${i}">${h(p)}</p>`).join('')}</div></div>
    <div class="panel"><h2>🗂️ بطاقات التلخيص</h2><div id="cards"></div>
    ${all ? '' : `<div class="row" style="margin-top:12px">${idx > 0 ? `<button class="btn ghost" data-go="#/s/${sid}/lesson/${s.topics[idx - 1].id}">→ الدرس السابق</button>` : ''}${idx < s.topics.length - 1 ? `<button class="btn blue" data-go="#/s/${sid}/lesson/${s.topics[idx + 1].id}">الدرس التالي ←</button>` : ''}<button class="btn red" data-go="#/s/${sid}/topic/${tid}">🎮 اختبر نفسك هنا</button></div>`}</div>`, { scene: all ? 'village' : tScene(t), stage: 'stage' });
  const cw = document.getElementById('cards');
  cw.innerHTML = cards.map((c, ci) => `<div class="panel" style="background:var(--surface2)">${all ? `<h3 style="margin:0"><span class="icon3d" style="width:36px;height:36px;font-size:18px">${icon(s.topics[ci].icon)}</span> ${h(c.h)}</h3>` : `<div class="row" style="justify-content:space-between"><h3 style="margin:0">${h(c.h)}</h3><button class="btn small ghost" data-say="${ci}">🔊 اقرأ البطاقة</button></div>`}${vizHTML(c)}${all ? `<button class="btn small blue" data-go="#/s/${sid}/lesson/${c.go}">ادخل الدرس ←</button>` : ''}</div>`).join('');
  cw.querySelectorAll('[data-go]').forEach(el => el.onclick = () => location.hash = el.dataset.go);
  cw.querySelectorAll('[data-say]').forEach(b => b.onclick = () => { const c = cards[+b.dataset.say]; speakQueue([c.h + '.', ...c.items.map((x, i) => (i + 1) + '. ' + x + '.')], null); });
  let cur = 0; const paras = [...document.querySelectorAll('#story .s')];
  const show = (i) => { cur = i; paras.forEach((p, k) => p.classList.toggle('on', k === i)); document.getElementById('pnum').textContent = `${i + 1}/${story.length}`; const words = story[i].split(/[،,.:؛]/).map(x => x.trim()).filter(x => x.split(' ').length >= 2 && x.split(' ').length <= 5).slice(0, 3); document.getElementById('chips').innerHTML = words.map((w, k) => `<div class="chip" style="background:${CH[k]};top:${10 + k * 17}%;${k % 2 ? 'left' : 'right'}:${5 + k * 3}%;animation-delay:${k * .25}s,${k * .3}s">${h(w)}</div>`).join(''); paras[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  show(0);
  const setPlay = (v) => { playing = v; pb.textContent = v ? '⏸ إيقاف' : '▶ احك لي الدرس'; document.getElementById('wave').classList.toggle('on', v); };
  document.getElementById('next').onclick = () => { stopSpeech(); show(Math.min(story.length - 1, cur + 1)); setPlay(false); };
  document.getElementById('prev').onclick = () => { stopSpeech(); show(Math.max(0, cur - 1)); setPlay(false); };
  paras.forEach((p, i) => p.onclick = () => { stopSpeech(); show(i); setPlay(false); });
  const pb = document.getElementById('play'); let playing = false;
  pb.onclick = () => { if (playing) { stopSpeech(); setPlay(false); return; } setPlay(true); const from = cur; speakQueue(story.slice(from), (k) => show(from + k), () => setPlay(false)); };
  setTimeout(() => { if (!arVoices().length) cw.querySelectorAll('[data-say]').forEach(b => b.style.display = 'none'); }, 1500);
  setupVoices(); document.getElementById('rate').oninput = (e) => store.set('amk:rate', +e.target.value);
  loadMarks().then(M => {
    const part = M && M[sid] && M[sid][all ? '_all' : tid];
    if (!part || !document.getElementById('play') || location.hash.indexOf(`/lesson/${tid}`) < 0) return;
    const mk = part.t, end = part.d + 1, src = part.src + '?v=' + (M.v || 1);
    document.getElementById('vsel').style.display = 'none';
    document.getElementById('vnote').innerHTML = '<div class="msg ok">🎙️ الشرح بصوت الراوي «أحمد» مسجلا. اضغط «احك لي الدرس»، أو اضغط أي فقرة ليبدأ منها.</div>';
    const rate = document.getElementById('rate'); rate.min = '0.75'; rate.max = '1.5'; rate.value = store.get('amk:arate', 1);
    const at = (t) => { let k = 0; mk.forEach((m, i) => { if (t >= m - .15) k = i; }); return k; };
    const play = (from) => {
      stopSpeech(); stopNarr(); narr = new Audio(src); narr.preload = 'auto'; narr.playbackRate = +rate.value;
      const go = () => { narr.currentTime = mk[from]; narr.play().catch(() => { setPlay(false); toast('تعذر تشغيل الصوت، اضغط مرة أخرى'); }); };
      narr.addEventListener('loadedmetadata', go, { once: true });
      narr.ontimeupdate = () => { if (!narr) return; if (narr.currentTime >= end - .05) { stopNarr(); setPlay(false); return; } const k = at(narr.currentTime); if (k !== cur) show(k); };
      narr.onended = () => { stopNarr(); setPlay(false); };
      setPlay(true);
    };
    rate.oninput = (e) => { store.set('amk:arate', +e.target.value); if (narr) narr.playbackRate = +e.target.value; };
    pb.onclick = () => { if (playing) { stopNarr(); setPlay(false); return; } play(cur); };
    document.getElementById('next').onclick = () => { const n = Math.min(story.length - 1, cur + 1); if (playing) play(n); else show(n); };
    document.getElementById('prev').onclick = () => { const n = Math.max(0, cur - 1); if (playing) play(n); else show(n); };
    paras.forEach((p, i) => p.onclick = () => { show(i); play(i); });
  });
}
function vizHTML(c) {
  const cols = ['#e63946', '#1e6fd9', '#2bb673', '#c1121f', '#154fa0', '#1d8a55'];
  const it = c.items;
  switch (c.viz) {
    case 'stairs': return `<div class="viz viz-stairs">${it.map((x, i) => `<div style="height:${80 + i * (130 / Math.max(1, it.length - 1))}px;background:${cols[i % cols.length]};animation-delay:${i * .25}s">${h(x)}</div>`).join('')}</div>`;
    case 'pyramid': return `<div class="viz viz-pyr">${it.map((x, i) => `<div style="width:${100 - i * 18}%;background:${cols[i % cols.length]};animation-delay:${i * .3}s">${h(x)}</div>`).join('')}</div>`;
    case 'wheel': return `<div class="viz viz-wheel"><div class="hub">${h(c.h)}</div>${it.map((x, i) => { const a = i / it.length * Math.PI * 2 - Math.PI / 2; return `<div class="sp" style="top:${50 + Math.sin(a) * 38}%;left:${50 + Math.cos(a) * 36}%;animation-delay:${i * .15}s;border-bottom:4px solid ${cols[i % 3]}">${h(x)}</div>`; }).join('')}</div>`;
    case 'triangle': if (it.length === 3) return `<div class="viz viz-tri"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="50,12 10,88 90,88" fill="none" stroke="#1e6fd9" stroke-width="1.5" stroke-dasharray="4 3"/></svg><div class="v" style="top:0;left:50%;transform:translateX(-50%);background:${cols[0]}">${h(it[0])}</div><div class="v" style="bottom:0;right:0;animation-delay:.2s;background:${cols[1]}">${h(it[1])}</div><div class="v" style="bottom:0;left:0;animation-delay:.4s;background:${cols[2]}">${h(it[2])}</div></div>`; break;
    case 'grid': case 'bolt': return `<div class="viz viz-grid">${it.map((x, i) => `<div style="background:${cols[i % cols.length]};animation-delay:${i * .1}s">${h(x)}</div>`).join('')}</div>`;
    case 'bridge': { const p = c.h.includes('البرلماني'); return `<div class="viz"><div class="viz-bridge"><div class="end" style="background:${cols[0]}"><span>${p ? '🏛️' : '🔬'}</span>${p ? 'البرلمان' : 'العالم'}</div><div class="span"><b>${p ? 'الإعلام البرلماني' : 'الإعلام العلمي'}</b></div><div class="end" style="background:${cols[2]}"><span>👥</span>${p ? 'المواطن' : 'الجمهور'}</div></div><ul class="cardlist">${it.map(x => `<li>${h(x)}</li>`).join('')}</ul></div>`; }
  }
  return `<ol class="cardlist">${it.map((x, i) => `<li style="animation-delay:${i * .08}s">${h(x)}</li>`).join('')}</ol>`;
}

/* ---------------- الصوت العربي (الحكيم) ---------------- */
const synth = window.speechSynthesis; let speakToken = 0;
const MALE = /(hamed|naayf|shakir|fahed|taim|hamdan|omar|bassel|moaz|rami|saleh|zaki|ali|youssef|hamza|male|ذكر|maged|majed|tarik)/i;
function arVoices() { return (synth?.getVoices() || []).filter(v => /^ar/i.test(v.lang)); }
function pickVoice() { const vs = arVoices(); const saved = store.get('amk:voice', ''); return vs.find(v => v.name === saved) || vs.find(v => MALE.test(v.name) && /natural|online|neural/i.test(v.name)) || vs.find(v => MALE.test(v.name)) || vs.find(v => /ar-(jo|sa|eg)/i.test(v.lang)) || vs[0]; }
function setupVoices() {
  const sel = document.getElementById('vsel'); if (!sel) return;
  const fill = () => { const vs = arVoices(), pv = pickVoice(); sel.innerHTML = vs.length ? vs.map(v => `<option ${pv && v.name === pv.name ? 'selected' : ''}>${h(v.name)}</option>`).join('') : '<option>لا يوجد صوت عربي</option>';
    document.getElementById('vnote').innerHTML = !vs.length ? '<div class="msg info">لا يوجد صوت عربي في هذا المتصفح. على اللابتوب استخدم متصفح Edge (صوت «حامد» الطبيعي)، أو ثبت حزمة الكلام العربية من إعدادات النظام. على الهاتف ثبت صوت «العربية» من إعدادات تحويل النص إلى كلام.</div>' : (pv && !MALE.test(pv.name) ? '<div class="msg info">للحصول على صوت رجل حكيم اختر صوتا رجاليا من القائمة إن وجد (في Edge: Microsoft Hamed أو Shakir).</div>' : ''); };
  fill(); if (synth) synth.onvoiceschanged = fill; sel.onchange = () => store.set('amk:voice', sel.value);
}
function chunks(text) { const parts = text.match(/[^.!؟?:؛]+[.!؟?:؛]?/g) || [text]; const out = []; parts.forEach(p => { p = p.trim(); if (!p) return; while (p.length > 220) { const cut = p.lastIndexOf('،', 220); const k = cut > 60 ? cut + 1 : 220; out.push(p.slice(0, k)); p = p.slice(k).trim(); } if (p) out.push(p); }); return out; }
function speakQueue(paras, onPara, onEnd) {
  stopSpeech(); if (!synth) { toast('المتصفح لا يدعم القراءة الصوتية'); onEnd && onEnd(); return; }
  const tok = ++speakToken; const v = pickVoice(); const rate = store.get('amk:rate', 0.85);
  const items = []; paras.forEach((p, i) => chunks(p).forEach((c, k) => items.push({ c, i, first: k === 0 })));
  let n = 0;
  const step = () => { if (tok !== speakToken) return; if (n >= items.length) { onEnd && onEnd(); return; } const it = items[n++]; if (it.first && onPara) onPara(it.i);
    const u = new SpeechSynthesisUtterance(it.c); u.lang = v?.lang || 'ar-SA'; if (v) u.voice = v; u.rate = rate; u.pitch = 0.75; u.onend = step; u.onerror = step; synth.speak(u); };
  step();
}
function stopSpeech() { speakToken++; try { synth && synth.cancel(); } catch (e) {} }


/* ---------------- الموجه ---------------- */
function route(force) {
  if (force) { location.hash = force; return; }
  clearInterval(timerId); document.querySelectorAll('.modal').forEach(m => m.remove()); stopSpeech(); stopNarr();
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (S.user?.isAdmin && parts[0] === 'admin') return adminScreen();
  if (!S.user || !S.content) return authScreen();
  if (!parts.length || parts[0] === 'home') return homeScreen();
  if (parts[0] === 's') {
    const s = S.content.subjects.find(x => x.id === parts[1]); if (!s) return homeScreen();
    const v = parts[2];
    if (!v || v === 'exam') return subjScreen(s.id, 'exam');
    if (v === 'learn') return subjScreen(s.id, 'learn');
    if (v === 'lesson') return lessonScreen(s.id, parts[3]);
    if (v === 'board') return boardScreen(s.id);
    if (v === 'quick') return runSeries(s, byDiff(poolOf(s, q => q.t === 'mcq' && (getAMode() === 'choice' || qKind(q) !== 'pick')), 10), '⚡ تحدي البرق', { hearts: DIFF[getDiff()].hearts });
    if (v === 'written') return runSeries(s, byDiff(poolOf(s, q => q.t !== 'mcq'), 8), '📝 الامتحان المكتوب');
    if (v === 'topic') { const t = s.topics.find(x => x.id === parts[3]); if (t) { const all = t.questions.map((q, i) => ({ t, i, q })); const d = getDiff(); let l = all.filter(x => x.q.lv === d); if (!l.length) l = all; return runSeries(s, l, t.title, { scene: tScene(t) }); } }
  }
  homeScreen();
}
window.addEventListener('hashchange', () => route());

/* ---------------- الإقلاع ---------------- */
(async function boot() {
  S.sound = store.get('amk:snd', true);
  if (FB_ON) {
    try { await fbInit(); } catch (e) { $app.innerHTML = `<div class="panel">تعذر تحميل خدمة الحسابات. تحقق من الإنترنت. (${h(e.message)})</div>`; return; }
    S.fb.A.onAuthStateChanged(S.fb.auth, (u) => afterLogin(u));
  } else {
    const pv = store.get('amk:pv', null);
    if (pv) { try { S.content = await decryptContent(pv); S.user = { uid: 'preview', name: CFG.designer, email: '', isAdmin: false }; } catch (e) { store.set('amk:pv', null); } }
    route();
  }
})();
