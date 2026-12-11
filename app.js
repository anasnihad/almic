/* عالم المايك — لعبة امتحانات الإعلام | تصميم: أنس أبو سنينة */
import { sceneSVG, TOPIC_SCENE } from './scenes.js?v=3';
const OUTDOOR = ['village', 'school', 'police', 'fort', 'parliament', 'eco', 'tourism'];
const SUBJ_SCENE = { spec: 'newsroom', digital: 'office' };
let curScene = '';
function setScene(name) { if (name === curScene) return; curScene = name; const sk = document.getElementById('sky'); sk.innerHTML = sceneSVG(name) + '<div class="veil"></div>'; if (OUTDOOR.includes(name)) for (let i = 0; i < 3; i++) { const c = document.createElement('div'); c.className = 'cloud'; c.style.top = (4 + Math.random() * 25) + '%'; c.style.animationDuration = (50 + Math.random() * 40) + 's'; c.style.animationDelay = (-Math.random() * 80) + 's'; c.style.transform = `scale(${.5 + Math.random() * .5})`; sk.appendChild(c); } }
const tScene = (t) => TOPIC_SCENE[t.id] || 'village';
const CFG = window.APP_CONFIG || {};
const FB_ON = !!(CFG.firebase && CFG.firebase.apiKey);
const ADMINS = (CFG.adminEmails || []).map(e => e.trim().toLowerCase());
const $app = document.getElementById('app');
const S = { user: null, content: null, fb: null, sound: true, team: null };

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

/* ---------------- رسومات بكسل ---------------- */
function pixelSVG(map, pal, size) {
  const rows = map.trim().split('\n').map(r => r.trim()); const w = rows[0].length, hgt = rows.length; let r = '';
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (pal[c]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${pal[c]}"/>`; }));
  return `<svg viewBox="0 0 ${w} ${hgt}" ${size ? `width="${size}" height="${size}"` : ''} shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">${r}</svg>`;
}
const MASCOT = pixelSVG(`
....kkkkkk....
...kggggggk...
..kgwgggggyk..
..kgggggggyk..
..kgkkggkkyk..
..kgkwggkwyk..
..kgggggggyk..
..kggrrrrgyk..
..kgggggggyk..
...kggggggk...
....kkkkkk....
......kk......
...kkkkkkkk...
..kbbbbbbbbk..
..kbbwbbwbbk..
..kbbbbbbbbk..
...kk....kk...
...kk....kk...
..kkkk..kkkk..`, { k: '#111', g: '#f8b800', y: '#c98a00', w: '#fff', r: '#e4572e', b: '#2e86de' });
const SAGE = pixelSVG(`
....kkkkkk....
...kwwwwwwk...
..kwwwwwwwwk..
..kssssssssk..
..kskkssskks..
..kssssssssk..
..kwwssssswwk.
..kwwwrrrwwwk.
..kwwwwwwwwwk.
...kwwwwwwk...
..kppppppppk..
.kppppppppppk.
.kppkppppkppk.
.kpppppppppbk.
..kppppppppbk.
..kk..kk...bk.`, { k: '#111', w: '#eee', s: '#f1c27d', r: '#b03a2e', p: '#6c3483', b: '#7b4a12' });
const COIN = pixelSVG(`
..kkkk..
.kyyyyk.
kyywyyyk
kyywyyyk
kyywyyyk
kyywyyyk
.kyyyyk.
..kkkk..`, { k: '#111', y: '#f8b800', w: '#fff3a0' });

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
  const c = document.createElement('div'); c.className = 'coinfx'; c.innerHTML = COIN; c.style.left = (x - 13) + 'px'; c.style.top = (y - 13) + 'px'; document.body.appendChild(c); setTimeout(() => c.remove(), 900);
  if (pts) { const b = document.createElement('div'); b.className = 'score-burst'; b.textContent = '+' + pts; b.style.left = (x - 30) + 'px'; b.style.top = (y - 40) + 'px'; document.body.appendChild(b); setTimeout(() => b.remove(), 1200); }
}

/* ---------------- الخلفية ---------------- */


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
  setScene(opts.scene || 'village');
  const p = prog();
  $app.innerHTML = `
  <header class="topbar">
    <div class="brand" data-go="#/home">${MASCOT}<span>${h(CFG.appName || 'عالم المايك')}</span></div>
    <div class="hud">
      ${S.user ? `<span class="pill">${COIN.replace('<svg', '<svg class="coin"')} <b id="hcoins">${p.coins}</b></span><span class="pill">⭐ <b id="hxp">${p.xp}</b></span>` : ''}
      <button class="iconbtn" id="sndbtn" title="الصوت">${S.sound ? '🔊' : '🔇'}</button>
      ${S.user?.isAdmin ? '<button class="iconbtn" data-go="#/admin" title="لوحة الموافقات">🛡️</button>' : ''}
      ${S.user ? '<button class="iconbtn" id="outbtn" title="خروج">🚪</button>' : ''}
    </div>
  </header>
  ${!FB_ON && S.user ? '<div class="banner">🧪 وضع المعاينة: الموقع لم يربط بعد بـ Firebase، فالحسابات والموافقة والتحقق من البريد غير مفعلة. راجع ملف «خطوات النشر».</div>' : ''}
  ${inner}
  <div class="footwrap"><div class="footer">🎮 تصميم اللعبة: ${h(CFG.designer || 'أنس أبو سنينة')} · الوصول بموافقة المصمم</div></div>`;
  $app.querySelectorAll('[data-go]').forEach(el => el.onclick = (e) => { e.stopPropagation(); SFX.jump(); location.hash = el.dataset.go; });
  const sb = document.getElementById('sndbtn'); if (sb) sb.onclick = () => { S.sound = !S.sound; store.set('amk:snd', S.sound); sb.textContent = S.sound ? '🔊' : '🔇'; };
  const ob = document.getElementById('outbtn'); if (ob) ob.onclick = logout;
  window.scrollTo(0, 0);
}
function hud() { const p = prog(); const c = document.getElementById('hcoins'), x = document.getElementById('hxp'); if (c) c.textContent = p.coins; if (x) x.textContent = p.xp; }

/* ---------------- شاشات الدخول ---------------- */
function authScreen(mode = 'login', msg = '') {
  stopSpeech();
  frame(`
  <section class="hero">
    <div>
      <h1 class="title-3d">عالم<br>المايك</h1>
      <p class="sub">لعبة امتحانات ومراجعة على طريقة لوحات الأسئلة وألعاب المغامرة: «الإعلام المتخصص» و«الكتابة للإعلام الرقمي»</p>
      <span class="credit">🎮 مصمم اللعبة: ${h(CFG.designer)}</span>
      <div class="panel" style="margin-top:16px">
        ${FB_ON ? `
        <div class="tabs"><button class="tab ${mode === 'login' ? 'on' : ''}" data-m="login">تسجيل الدخول</button><button class="tab ${mode === 'signup' ? 'on' : ''}" data-m="signup">حساب جديد</button></div>
        <form class="form" id="authf">
          ${mode === 'signup' ? '<label>الاسم الكامل<input class="input" name="name" required minlength="3" autocomplete="name"></label>' : ''}
          <label>البريد الإلكتروني<input class="input" name="email" type="email" required autocomplete="email" dir="ltr"></label>
          <label>كلمة المرور<input class="input" name="pass" type="password" required minlength="6" autocomplete="${mode === 'signup' ? 'new-password' : 'current-password'}" dir="ltr"></label>
          <button class="btn green" type="submit">${mode === 'signup' ? '🍄 إنشاء الحساب' : '▶ ابدأ اللعب'}</button>
          ${mode === 'login' ? '<button class="btn ghost small" type="button" id="forgot">نسيت كلمة المرور؟</button>' : '<p class="msg info">بعد إنشاء الحساب يصلك رابط تحقق على بريدك، ثم ينتظر حسابك موافقة المصمم.</p>'}
        </form>` : `
        <h2>🧪 دخول المعاينة</h2>
        <p>الموقع لم يربط بعد بخدمة الحسابات. أدخل «رمز المحتوى» الذي سلمه لك Claude مع الموقع لتجربته على هذا الجهاز.</p>
        <form class="form" id="prevf"><input class="input" name="pass" placeholder="رمز المحتوى" dir="ltr" required><button class="btn green" type="submit">▶ دخول المعاينة</button></form>`}
        <div id="amsg">${msg}</div>
      </div>
    </div>
    <div>${MASCOT.replace('<svg', '<svg class="mascot"')}</div>
  </section>`);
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
        await F.setDoc(F.doc(db, 'users', cred.user.uid), { name: f.name.value.trim(), email: em.toLowerCase(), approved: false, createdAt: F.serverTimestamp() });
        await A.sendEmailVerification(cred.user);
      } else await A.signInWithEmailAndPassword(auth, em, pw);
    } catch (err) { am(fbErr(err)); btn.disabled = false; SFX.bad(); }
  };
}
function fbErr(e) {
  const c = e?.code || ''; const m = { 'auth/email-already-in-use': 'هذا البريد مسجل مسبقا، سجل الدخول.', 'auth/invalid-email': 'البريد غير صحيح.', 'auth/weak-password': 'كلمة المرور ضعيفة (6 أحرف على الأقل).', 'auth/invalid-credential': 'البريد أو كلمة المرور غير صحيحة.', 'auth/wrong-password': 'كلمة المرور غير صحيحة.', 'auth/user-not-found': 'لا يوجد حساب بهذا البريد.', 'auth/too-many-requests': 'محاولات كثيرة، انتظر قليلا ثم حاول.', 'auth/network-request-failed': 'تحقق من اتصال الإنترنت.' };
  return m[c] || ('حدث خطأ: ' + (e?.message || c));
}
function waitScreen(kind, user) {
  const verify = kind === 'verify';
  frame(`<div class="panel center" style="max-width:620px;margin:40px auto">
    <div style="font-size:64px">${verify ? '📧' : '⏳'}</div>
    <h2>${verify ? 'أكد بريدك الإلكتروني' : 'حسابك بانتظار موافقة المصمم'}</h2>
    <p>${verify ? `أرسلنا رابط التحقق إلى <b dir="ltr">${h(user.email)}</b>. افتح بريدك (وتفقد مجلد الرسائل غير المرغوب فيها) واضغط الرابط، ثم ارجع هنا.` : `مرحبا ${h(user.displayName || '')}، تم تأكيد بريدك. الوصول إلى اللعبة يتم بموافقة ${h(CFG.designer)}. ستتمكن من الدخول فور الموافقة.`}</p>
    <div class="row" style="justify-content:center">
      <button class="btn green" id="recheck">🔄 تحققت، تابع</button>
      ${verify ? '<button class="btn ghost" id="resend">إعادة إرسال الرابط</button>' : ''}
      <button class="btn dark" id="out2">خروج</button>
    </div><div id="wmsg"></div></div>`);
  document.getElementById('recheck').onclick = async () => { await S.fb.A.reload(S.fb.auth.currentUser); afterLogin(S.fb.auth.currentUser); };
  const rs = document.getElementById('resend'); if (rs) rs.onclick = async () => { try { await S.fb.A.sendEmailVerification(S.fb.auth.currentUser); document.getElementById('wmsg').innerHTML = '<div class="msg ok">تم إرسال الرابط مجددا.</div>'; } catch (e) { document.getElementById('wmsg').innerHTML = `<div class="msg err">${fbErr(e)}</div>`; } };
  document.getElementById('out2').onclick = logout;
}
async function afterLogin(u) {
  if (!u) { S.user = null; S.content = null; authScreen(); return; }
  const { F, db } = S.fb;
  if (!u.emailVerified) return waitScreen('verify', u);
  const admin = isAdminEmail(u.email);
  const ref = F.doc(db, 'users', u.uid); let snap;
  try { snap = await F.getDoc(ref); } catch (e) { return frame(`<div class="panel">تعذر الوصول إلى قاعدة البيانات. تأكد من قواعد Firestore. (${h(e.message)})</div>`); }
  if (!snap.exists()) { await F.setDoc(ref, { name: u.displayName || '', email: (u.email || '').toLowerCase(), approved: false, createdAt: F.serverTimestamp() }); snap = await F.getDoc(ref); }
  let d = snap.data();
  if (admin && !d.approved) { await F.updateDoc(ref, { approved: true }); d.approved = true; }
  if (!d.approved) return waitScreen('pending', u);
  S.user = { uid: u.uid, name: d.name || u.displayName || '', email: u.email, isAdmin: admin };
  if (!S.content) {
    try { const ks = await F.getDoc(F.doc(db, 'secrets', 'content')); const pass = ks.exists() ? ks.data().key : null; if (!pass) throw new Error('nokey'); S.content = await decryptContent(pass); }
    catch (e) { if (admin) { location.hash = '#/admin'; route(); toast('ضع «رمز المحتوى» في لوحة الإدارة أولا'); return; } return frame('<div class="panel center"><h2>⚙️ المحتوى غير مفعل بعد</h2><p>لم يضع المصمم رمز المحتوى بعد. حاول لاحقا.</p></div>'); }
  }
  route();
}
async function logout() { stopSpeech(); if (FB_ON && S.fb) await S.fb.A.signOut(S.fb.auth); store.set('amk:pv', null); S.user = null; S.content = null; location.hash = '#/'; authScreen(); }

/* ---------------- لوحة الإدارة ---------------- */
async function adminScreen() {
  if (!S.user?.isAdmin) return route('#/home');
  frame(`<div class="panel"><h2>🛡️ لوحة المصمم: الموافقة على الطلاب</h2><div id="plist">جار التحميل...</div></div>
    <div class="panel"><h2>🔑 رمز المحتوى</h2><p>يحفظ مرة واحدة. يقرؤه فقط الطلاب الموافق عليهم لفتح الأسئلة والشروح.</p>
    <form class="row" id="keyf"><input class="input" name="k" dir="ltr" placeholder="رمز المحتوى" style="flex:1;min-width:220px"><button class="btn">حفظ</button></form><div id="kmsg"></div></div>`);
  const { F, db } = S.fb;
  document.getElementById('keyf').onsubmit = async (e) => { e.preventDefault(); const k = e.target.k.value.trim(); try { await decryptContent(k); await F.setDoc(F.doc(db, 'secrets', 'content'), { key: k }); document.getElementById('kmsg').innerHTML = '<div class="msg ok">تم الحفظ والتحقق ✓</div>'; S.content = null; afterLogin(S.fb.auth.currentUser); } catch (err) { document.getElementById('kmsg').innerHTML = `<div class="msg err">الرمز غير صحيح أو لا توجد صلاحية (${h(err.code || err.message)})</div>`; } };
  async function load() {
    const qs = await F.getDocs(F.collection(db, 'users')); const rows = []; qs.forEach(d => rows.push({ id: d.id, ...d.data() }));
    rows.sort((a, b) => (a.approved - b.approved));
    const el = document.getElementById('plist');
    el.innerHTML = rows.length ? rows.map(r => `<div class="admin-row"><div><b>${h(r.name || '—')}</b> <span dir="ltr">${h(r.email)}</span><br><small>${r.approved ? '✅ موافق عليه' : (r.rejected ? '⛔ مرفوض' : '⏳ بانتظار الموافقة')} ${r.progress ? `· ⭐ ${r.progress.xp} · أجاب عن ${r.progress.answered} سؤال` : ''}</small></div>
      <div class="row">${r.approved ? `<button class="btn red small" data-a="revoke" data-id="${r.id}">إلغاء الوصول</button>` : `<button class="btn green small" data-a="ok" data-id="${r.id}">موافقة</button><button class="btn red small" data-a="no" data-id="${r.id}">رفض</button>`}</div></div>`).join('') : '<p>لا يوجد مستخدمون بعد.</p>';
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => { const a = b.dataset.a; await F.updateDoc(F.doc(db, 'users', b.dataset.id), { approved: a === 'ok', rejected: a !== 'ok' }); SFX.coin(); load(); });
  }
  load().catch(e => { document.getElementById('plist').innerHTML = `<div class="msg err">${h(e.message)}</div>`; });
}

/* ---------------- الرئيسية ---------------- */
function homeScreen() {
  const subs = S.content.subjects;
  frame(`<div class="hero-home"><h1 class="title-3d">عالم<br>المايك</h1><p class="sub">أهلا ${h(S.user.name || '')} 👋 اختر المادة وابدأ المغامرة</p></div><br>
  <div class="planks">${subs.map((s, i) => { const pr = subjProgress(s); return `<div class="plank ${i ? 'green' : 'teal'}" data-go="#/s/${s.id}/exam">${s.id === 'spec' ? '🎙️' : '✍️'} ${h(s.name)} <small style="font-size:13px">(${pr.pct}%)</small></div>`; }).join('')}
    <div class="plank orange" data-go="#/s/spec/learn">📖 شرح الإعلام المتخصص</div>
    <div class="plank red" data-go="#/s/digital/learn">📖 شرح الكتابة الرقمية</div>
  </div>
  <div class="panel" style="max-width:560px;margin:22px auto 0"><div class="row" style="justify-content:space-around">${subs.map(s => { const pr = subjProgress(s); return `<div style="flex:1;min-width:200px"><b>${h(s.short)}</b><div class="progress"><i style="width:${pr.pct}%"></i></div><small>أتقنت ${pr.ok} من ${pr.tot} سؤالا</small></div>`; }).join('')}</div></div>`, { scene: 'village' });
}

/* ---------------- صفحة المادة ---------------- */
function subjScreen(sid, tab) {
  const s = S.content.subjects.find(x => x.id === sid); if (!s) return route('#/home');
  tab = tab || 'exam';
  frame(`<div class="center"><h1 class="title-3d small">${h(s.name)}</h1></div>
    <div class="tabs" style="margin:14px 0 18px;gap:14px"><div class="plank green ${tab === 'exam' ? 'on' : ''}" data-go="#/s/${sid}/exam">🎮 خانة الامتحانات</div><div class="plank orange ${tab === 'learn' ? 'on' : ''}" data-go="#/s/${sid}/learn">📖 خانة الشرح</div><div class="plank wood small" data-go="#/home" style="flex:0 0 auto">↩</div></div>
    <div id="sbody"></div>`, { scene: SUBJ_SCENE[sid] });
  const b = document.getElementById('sbody');
  if (tab === 'exam') {
    b.innerHTML = `<div class="map">${s.levels.map(l => `<div class="world ${l.open ? '' : 'locked'}" data-l="${l.id}"><span class="flagw">${l.open ? '🚩' : '🔒'}</span><div class="plank ${l.open ? 'teal' : 'wood'} small">${h(l.world)}: ${h(l.name)}</div><div class="post"></div>${l.open ? '' : '<small style="color:#fff;text-shadow:2px 2px 0 #000">يفتح لاحقا</small>'}</div>`).join('')}</div><div id="lvl"></div>`;
    b.querySelectorAll('.world').forEach(w => w.onclick = () => { const l = s.levels.find(x => x.id === w.dataset.l); if (!l.open) { SFX.bad(); toast('مستوى النهائي يفتح بعد إضافة مادته'); return; } SFX.jump(); levelMenu(s, l); });
    levelMenu(s, s.levels[0]);
  } else learnList(s, b);
}
function levelMenu(s, l) {
  const el = document.getElementById('lvl');
  el.innerHTML = `<div class="planks" style="max-width:640px">
    <div class="plank teal" data-mode="board">🟨 لوحة الأسئلة (سين جيم)</div>
    <div class="plank green" data-mode="quick">⚡ تحدي البرق: 10 أسئلة و3 قلوب</div>
    <div class="plank orange" data-mode="written">📝 محاكاة الامتحان المكتوب</div>
    <div class="plank red" data-mode="topic">🗺️ أماكن المحطات: تدرب على محطة</div>
  </div><div id="places"></div>`;
  el.querySelectorAll('[data-mode]').forEach(c => c.onclick = () => { SFX.jump(); const m = c.dataset.mode; if (m === 'board') location.hash = `#/s/${s.id}/board`; else if (m === 'quick') location.hash = `#/s/${s.id}/quick`; else if (m === 'written') location.hash = `#/s/${s.id}/written`; else topicPicker(s); });
}
function placeCard(s, t, i, go, extra = '') { return `<div class="place" data-go="${go}">${sceneSVG(tScene(t))}<span class="badge">${extra}</span><div class="plank sign small"><span class="n">${i + 1}</span>${icon(t.icon)} ${h(t.title)}</div></div>`; }
function topicPicker(s) {
  const el = document.getElementById('places');
  el.innerHTML = `<br><div class="center"><h2 class="title-3d small white">أماكن المحطات</h2></div><br><div class="places">${s.topics.map((t, i) => placeCard(s, t, i, `#/s/${s.id}/topic/${t.id}`, t.questions.length + ' سؤالا')).join('')}</div>`;
  el.querySelectorAll('[data-go]').forEach(c => c.onclick = () => { SFX.jump(); location.hash = c.dataset.go; });
  el.scrollIntoView({ behavior: 'smooth' });
}
const ICONS = { book: '📚', school: '🏫', atom: '⚛️', shield: '🛡️', flag: '🎖️', dome: '🏛️', leaf: '🌿', plane: '✈️', abc: '🔤', hash: '🔢', quill: '🪶', check: '✅', screen: '💻', bug: '🐞', target: '🎯', bolt: '⚡', edit: '📝', mic: '🎙️', pen: '✍️' };
const icon = (k) => ICONS[k] || '⭐';

/* ---------------- لوحة سين جيم ---------------- */
function buildBoard(s) {
  return s.topics.map(t => {
    const pick = (lv) => shuffle(t.questions.map((q, i) => ({ q, i })).filter(x => x.q.lv === lv));
    const out = [];
    [1, 2, 3].forEach(lv => { let c = pick(lv); if (c.length < 2) c = c.concat(pick(lv === 3 ? 2 : lv + 1)).concat(pick(lv === 1 ? 2 : lv - 1)); c.slice(0, 2).forEach(x => out.push({ i: x.i, pts: LV_PTS[lv], done: 0 })); });
    return { tid: t.id, tiles: out };
  });
}
function boardScreen(sid, fresh) {
  const s = S.content.subjects.find(x => x.id === sid); const key = 'amk:board:' + sid + ':' + (S.user.uid);
  let B = fresh ? null : store.get(key, null);
  if (!B || B.v !== 2) {
    return frame(`<div class="center"><h1 class="title-3d small">لوحة الأسئلة</h1></div><div class="panel" style="max-width:620px;margin:20px auto"><h2>🟨 ${h(s.short)}</h2><p>كيف تريد اللعب؟</p>
      <form class="form" id="setf"><label><input type="radio" name="m" value="solo" checked> لاعب واحد</label><label><input type="radio" name="m" value="teams"> فريقان (مثل سين جيم)</label>
      <div id="tn" class="row hidden"><input class="input" name="a" value="الفريق الأحمر" style="flex:1"><input class="input" name="b" value="الفريق الأزرق" style="flex:1"></div>
      <button class="btn green">ابدأ اللوحة</button><button type="button" class="btn ghost small" data-go="#/s/${sid}/exam">↩ رجوع</button></form></div>`, { scene: SUBJ_SCENE[sid] }, setTimeout(() => {
      const f = document.getElementById('setf'); f.querySelectorAll('[name=m]').forEach(r => r.onchange = () => document.getElementById('tn').classList.toggle('hidden', f.m.value !== 'teams'));
      f.onsubmit = (e) => { e.preventDefault(); const teams = f.m.value === 'teams' ? [{ n: f.a.value || 'الفريق الأول', s: 0 }, { n: f.b.value || 'الفريق الثاني', s: 0 }] : null; store.set(key, { v: 2, cols: buildBoard(s), teams, turn: 0, score: 0 }); SFX.up(); boardScreen(sid); };
    }));
  }
  const cols = B.cols.length; const remaining = B.cols.reduce((a, c) => a + c.tiles.filter(t => !t.done).length, 0);
  frame(`<div class="board-panel"><div class="row" style="justify-content:space-between"><h2 class="title-3d small" style="margin:0">لوحة ${h(s.short)}</h2><div class="row"><button class="btn small ghost" id="newb">🔄 لوحة جديدة</button><button class="btn small ghost" data-go="#/s/${sid}/exam">↩ رجوع</button></div></div>
    ${B.teams ? `<div class="teams">${B.teams.map((t, i) => `<div class="team ${B.turn === i ? 'turn' : ''}">${i === 0 ? '🔴' : '🔵'} ${h(t.n)}<b>${t.s}</b>${B.turn === i ? '<small>الدور الآن</small>' : ''}</div>`).join('')}</div>` : `<div class="teams"><div class="team turn">⭐ نقاط اللوحة<b>${B.score}</b></div></div>`}
    ${remaining === 0 ? `<div class="msg ok center">🏁 انتهت اللوحة! ${B.teams ? 'الفائز: ' + h(B.teams[0].s >= B.teams[1].s ? B.teams[0].n : B.teams[1].n) : 'مجموعك ' + B.score}</div>` : ''}
    <div class="board-wrap"><div class="board" style="grid-template-columns:repeat(${cols},1fr)">
      ${B.cols.map((c, ci) => { const t = s.topics.find(x => x.id === c.tid); return `<div><div class="cat">${sceneSVG(tScene(t))}<span class="e">${icon(t.icon)}</span><div class="lbl">${h(t.title)}</div></div><div class="tiles-row" style="display:grid;gap:6px;margin-top:6px">${c.tiles.map((tl, ti) => `<div class="tile ${tl.done ? 'done ' + (tl.done === 1 ? 'ok' : 'bad') : ''}" data-c="${ci}" data-t="${ti}">${tl.done ? (tl.done === 1 ? '✔' : '✘') : tl.pts}</div>`).join('')}</div></div>`; }).join('')}
    </div></div></div>`, { scene: SUBJ_SCENE[sid] });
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

/* ---------------- تحدي البرق والمكتوب والمحطة ---------------- */
function runSeries(s, list, title, opts = {}) {
  let i = 0, score = 0, hearts = opts.hearts || 0, correct = 0;
  const next = () => {
    if (i >= list.length || (opts.hearts && hearts <= 0)) {
      const win = correct >= list.length * .6; win ? SFX.up() : SFX.bad();
      frame(`<div class="gameover"><div class="score">SCORE: <i>${score}</i></div>${opts.hearts ? `<div class="hearts">${'❤️'.repeat(Math.max(0, hearts))}${'🤍'.repeat(Math.max(0, opts.hearts - hearts))}</div>` : ''}<h1 class="title-3d ${win ? 'green' : 'orange'}">${win ? 'أحسنت!' : 'انتهت الجولة'}</h1><div class="score" style="font-family:Changa;font-weight:800">${h(title)}: أصبت ${correct} من ${i}</div><div class="ask">حاول مجددا؟</div><div class="yn"><button class="yesno y" id="again">نعم ✓</button><button class="yesno n" data-go="#/s/${s.id}/exam">لا ✗</button></div></div>`, { scene: win ? 'village' : 'fort' });
      document.getElementById('again').onclick = () => route(); return;
    }
    const it = list[i];
    openQuestion(s, it.t, it.i, { pts: LV_PTS[it.t.questions[it.i].lv], series: `${title} · ${i + 1}/${list.length}${opts.hearts ? ' · ' + '❤️'.repeat(hearts) + '🖤'.repeat(Math.max(0, opts.hearts - hearts)) : ''}`, onDone: (r) => { if (r.ok) { correct++; score += LV_PTS[it.t.questions[it.i].lv]; } else if (opts.hearts) hearts--; i++; next(); } });
  };
  frame(`<div class="center"><h1 class="title-3d small">${h(title)}</h1></div>`, { scene: opts.scene || SUBJ_SCENE[s.id] }); next();
}
function poolOf(s, filter) { const out = []; s.topics.forEach(t => t.questions.forEach((q, i) => { if (filter(q, t)) out.push({ t, i }); })); return out; }

/* ---------------- نافذة السؤال ---------------- */
let timerId = null;
function openQuestion(s, t, qi, opts) {
  stopSpeech(); clearInterval(timerId);
  const q = t.questions[qi]; const qid = `${s.id}:${t.id}:${qi}`; const pts = opts.pts || LV_PTS[q.lv];
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="qbox"><div class="qbanner">${sceneSVG(tScene(t))}<div class="qhead"><div class="row"><span class="qtag">${icon(t.icon)} ${h(t.title)}</span><span class="qtag" style="background:#8e44ad">${TYPE_NAME[q.t]}</span>${opts.series ? `<span class="qtag" style="background:#000">${h(opts.series)}</span>` : ''}</div><div class="row"><span class="qpts">${pts}</span><button class="iconbtn" style="color:#fff;filter:drop-shadow(2px 2px 0 #000)" id="qx" title="إغلاق">✖</button></div></div>
    </div><div class="qinner"><div class="timer"><i style="width:100%"></i></div><div class="qtext">${h(q.q)}</div><div id="qbody"></div><div id="qfb"></div><div id="qact" class="row" style="margin-top:12px"></div></div></div>`;
  document.body.appendChild(m);
  const $ = (id) => m.querySelector('#' + id); let finished = false;
  const close = () => { clearInterval(timerId); m.remove(); };
  $('qx').onclick = () => { if (finished || confirm('إغلاق السؤال دون إجابة؟')) { close(); if (!finished && opts.onDone) opts.onDone({ ok: false, award: -1 }); } };
  // المؤقت
  let total = TYPE_TIME[q.t] + (q.lv - 1) * 15, left = total; const bar = m.querySelector('.timer');
  timerId = setInterval(() => { left--; bar.firstElementChild.style.width = (left / total * 100) + '%'; bar.classList.toggle('low', left < total * .25); if (left <= 5 && left > 0) SFX.tick(); if (left <= 0) { clearInterval(timerId); if (!finished) submit(true); } }, 1000);

  let submit;
  const finish = (ok, fbHTML, partial) => {
    finished = true; clearInterval(timerId);
    if (ok) { SFX.coin(); const r = m.querySelector('.qbox').getBoundingClientRect(); coinFx(r.left + r.width / 2, r.top + 60, pts); } else SFX.bad();
    $('qfb').innerHTML = fbHTML;
    const act = $('qact'); act.innerHTML = '';
    const done = (okFinal, award) => { addReward(qid, okFinal, pts); close(); opts.onDone && opts.onDone({ ok: okFinal, award }); };
    if (opts.teams) {
      act.innerHTML = `<b>احتساب النقاط:</b> ${opts.teams.map((tm, i) => `<button class="btn small ${i === 0 ? 'red' : 'blue'}" data-aw="${i}">لـ ${h(tm.n)}</button>`).join('')}<button class="btn small dark" data-aw="-1">لا أحد</button>`;
      act.querySelectorAll('[data-aw]').forEach(b => b.onclick = () => { const a = +b.dataset.aw; done(a >= 0, a); });
    } else {
      if (partial !== undefined && q.t !== 'mcq') act.innerHTML = `<button class="btn green" data-k="1">✔ إجابتي قريبة، احتسبها</button><button class="btn red" data-k="0">✘ لم أصب</button>`;
      else act.innerHTML = `<button class="btn ${ok ? 'green' : ''}" data-k="${ok ? 1 : 0}">التالي ⟵</button>`;
      act.querySelectorAll('[data-k]').forEach(b => b.onclick = () => done(b.dataset.k === '1', null));
    }
  };

  const body = $('qbody');
  if (q.t === 'mcq') {
    const order = shuffle(q.o.map((o, i) => i)); const L = ['أ', 'ب', 'ج', 'د'];
    body.innerHTML = `<div class="opts">${order.map((oi, k) => `<button class="opt" data-o="${oi}"><span class="k">${L[k]}</span><span>${h(q.o[oi])}</span></button>`).join('')}</div>`;
    submit = (timeout, pick) => {
      body.querySelectorAll('.opt').forEach(b => { b.disabled = true; if (+b.dataset.o === q.a) b.classList.add('ok'); if (pick != null && +b.dataset.o === pick && pick !== q.a) b.classList.add('bad'); });
      const ok = pick === q.a;
      finish(ok, `<div class="feedback"><h4>${ok ? '✅ أحسنت!' : timeout ? '⏰ انتهى الوقت' : '❌ ليست الأقرب'}</h4><p><b>الإجابة:</b> ${h(q.o[q.a])}</p>${q.ex ? `<p>💡 ${h(q.ex)}</p>` : ''}${q.alts ? `<p><b>صيغ أخرى مقبولة بالمعنى نفسه:</b></p><ul>${q.alts.map(a => `<li>${h(a)}</li>`).join('')}</ul>` : ''}</div>`);
    };
    body.querySelectorAll('.opt').forEach(b => b.onclick = () => submit(false, +b.dataset.o));
  } else if (q.t === 'list') {
    body.innerHTML = `<p>اكتب كل عنصر في سطر (يقبل المعنى القريب). المطلوب: <b>${q.need}</b></p><textarea class="input" id="ans" placeholder="1- ...&#10;2- ..."></textarea>`;
    $('qact').innerHTML = '<button class="btn green" id="sub">تحقق ✔</button><button class="btn ghost" id="skip">أظهر الإجابة</button>';
    submit = () => {
      const txt = norm($('ans')?.value || ''); const res = q.items.map(it => ({ it, hit: txt && kwHit(txt, it[2]) }));
      const got = res.filter(r => r.hit).length; const ratio = Math.min(1, got / q.need); const ok = ratio >= .6;
      finish(ok, `<div class="feedback"><h4>${ratio >= 1 ? '🏆 ممتاز' : ok ? '✅ جيد' : '📘 راجع العناصر'}: ذكرت ${got} من ${q.need} مطلوبة</h4><p><b>الإجابة كما في الكتاب (المسميات ثابتة):</b></p><ul class="chk">${res.map(r => `<li class="${r.hit ? 'y' : 'n'}"><b>${h(r.it[0])}</b>${r.it[1] ? ' — ' + h(r.it[1]) : ''}</li>`).join('')}</ul>${q.ex ? `<p>💡 ${h(q.ex)}</p>` : ''}<small>التصحيح الآلي يبحث عن الكلمات المفتاحية، فإن كتبت المعنى بصياغة مختلفة احتسبها بنفسك.</small></div>`, ratio);
    };
    $('sub').onclick = () => submit(); $('skip').onclick = () => submit();
  } else if (q.t === 'essay') {
    body.innerHTML = `<p>اكتب إجابتك بلغتك (يقبل المعنى القريب):</p><textarea class="input" id="ans" style="min-height:180px"></textarea>`;
    $('qact').innerHTML = '<button class="btn green" id="sub">صحح إجابتي ✔</button><button class="btn ghost" id="skip">أظهر الإجابة النموذجية</button>';
    submit = () => {
      const txt = norm($('ans')?.value || ''); const res = q.pts.map(p => ({ p, hit: txt && kwHit(txt, p[1]) }));
      const got = res.filter(r => r.hit).length, ratio = got / q.pts.length, ok = ratio >= .5;
      finish(ok, `<div class="feedback"><h4>${ratio >= .75 ? '🏆 إجابة شاملة' : ok ? '✅ إجابة جيدة' : '📘 تحتاج إلى عناصر أكثر'} (${got}/${q.pts.length} من النقاط الأساسية)</h4><ul class="chk">${res.map(r => `<li class="${r.hit ? 'y' : 'n'}">${h(r.p[0])}</li>`).join('')}</ul><b>الإجابة النموذجية:</b><div class="model">${h(q.model)}</div>${q.alts ? `<p><b>صيغ قريبة مقبولة:</b></p><ul>${q.alts.map(a => `<li>${h(a)}</li>`).join('')}</ul>` : ''}</div>`, ratio);
    };
    $('sub').onclick = () => submit(); $('skip').onclick = () => submit();
  } else if (q.t === 'fix') {
    const parts = []; q.text.split(/(\[\[[^\]]+\]\])/).forEach(seg => { const mm = seg.match(/^\[\[(.+)\]\]$/); if (mm) { const [w, c, why] = mm[1].split('|'); parts.push({ err: true, w, c, why }); } else seg.split(/(\s+)/).forEach(x => { if (x) parts.push({ err: false, w: x }); }); });
    body.innerHTML = `<p>انقر على كل كلمة أو عبارة فيها خطأ، ثم اضغط «تحقق». (عدد الأخطاء: ${parts.filter(p => p.err).length})</p><div class="fixtext">${parts.map((p, k) => /^\s+$/.test(p.w) ? p.w : `<span class="w" data-k="${k}">${h(p.w)}</span>`).join('')}</div>`;
    body.querySelectorAll('.w').forEach(w => w.onclick = () => { if (!finished) { w.classList.toggle('mark'); SFX.tick(); } });
    $('qact').innerHTML = '<button class="btn green" id="sub">تحقق ✔</button>';
    submit = () => {
      let hit = 0, fp = 0; const errs = parts.filter(p => p.err).length;
      body.querySelectorAll('.w').forEach(w => { const p = parts[+w.dataset.k]; const mk = w.classList.contains('mark'); w.classList.remove('mark');
        if (p.err) { if (mk) hit++; w.classList.add(mk ? 'hit' : 'miss'); w.innerHTML = `<span class="strike">${h(p.w)}</span> ← <span class="corr">${p.c === '—' || p.c === '(تحذف)' ? '(تحذف)' : h(p.c)}</span>`; }
        else if (mk && /[؀-ۿ0-9]/.test(p.w)) { fp++; w.classList.add('fp'); } });
      const ratio = Math.max(0, (hit - fp * .5) / errs); const ok = ratio >= .6;
      finish(ok, `<div class="feedback"><h4>${ratio >= 1 ? '🏆 اكتشفت كل الأخطاء' : ok ? '✅ جيد' : '📘 فاتتك أخطاء'}: ${hit} من ${errs}${fp ? ` · ${fp} كلمة صحيحة علمتها خطأ` : ''}</h4><ul>${parts.filter(p => p.err).map(p => `<li><span class="strike">${h(p.w)}</span> ← <b class="corr">${p.c === '—' || p.c === '(تحذف)' ? '(تحذف)' : h(p.c)}</b>: ${h(p.why || '')}</li>`).join('')}</ul></div>`, ratio);
    };
    $('sub').onclick = () => submit();
  } else if (q.t === 'write') {
    body.innerHTML = `<div class="srcbox"><b>المادة الخام:</b><br>${h(q.src)}</div><p>اكتب العنوان في السطر الأول، ثم الخبر:</p><textarea class="input" id="ans" style="min-height:200px" placeholder="العنوان&#10;عمان – ..."></textarea>`;
    $('qact').innerHTML = '<button class="btn green" id="sub">افحص خبري ✔</button><button class="btn ghost" id="skip">أظهر النموذج</button>';
    submit = () => {
      const raw = ($('ans')?.value || '').trim(); const res = checkNews(raw, q.keys || []);
      const passed = res.filter(r => r.k === 'y').length, ratio = raw ? passed / res.length : 0, ok = ratio >= .7;
      finish(ok, `<div class="feedback"><h4>${ok ? '✅ خبر مهني' : '📘 راجع الملاحظات'} (${passed}/${res.length})</h4><ul class="chk">${res.map(r => `<li class="${r.k}">${h(r.t)}</li>`).join('')}</ul><b>صياغة نموذجية بأسلوب الطاهات / بترا:</b><div class="model">${h(q.model)}</div><small>يمكن أن تكون صياغتك مختلفة وصحيحة؛ المهم أن تبدأ بأهم معلومة وتلتزم القواعد.</small></div>`, ratio);
    };
    $('sub').onclick = () => submit(); $('skip').onclick = () => submit();
  }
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
function learnList(s, b) {
  b.innerHTML = `<div class="places"><div class="place big" data-go="#/s/${s.id}/lesson/_all">${sceneSVG('village', { sage: true })}<span class="badge">🧙‍♂️ الحكيم يحكي</span><div class="plank sign">📜 شرح المادة ككل: ${h(s.overview.title)}</div></div>
  ${s.topics.map((t, i) => placeCard(s, t, i, `#/s/${s.id}/lesson/${t.id}`, t.lesson.cards.length + ' بطاقات')).join('')}</div>`;
  b.querySelectorAll('[data-go]').forEach(el => el.onclick = () => { SFX.jump(); location.hash = el.dataset.go; });
}
function lessonScreen(sid, tid) {
  const s = S.content.subjects.find(x => x.id === sid); const all = tid === '_all'; const t = all ? null : s.topics.find(x => x.id === tid);
  const story = all ? s.overview.story : t.lesson.story; const cards = all ? s.topics.map(tp => ({ h: tp.title, items: tp.lesson.cards.map(c => c.h), go: tp.id })) : t.lesson.cards;
  const ic = all ? '🧙‍♂️' : icon(t.icon); const idx = all ? -1 : s.topics.indexOf(t);
  const orbitIcons = all ? s.topics.map(x => icon(x.icon)) : ['💡', '📌', '⭐', '🔑', '📣', '🧠'];
  frame(`<div class="panel"><div class="row" style="justify-content:space-between"><h2>${ic} ${h(all ? s.overview.title : t.title)}</h2><button class="btn ghost small" data-go="#/s/${sid}/learn">↩ الأماكن</button></div>
    <div class="stage" id="stage">${sceneSVG(all ? 'village' : tScene(t), { sage: true, fit: 'xMidYMax slice' })}${!all && t.id === 'breaking' ? '<div class="ticker"><b>عاجل</b><span>المستعجل في بترا: عنوان فقط لا يزيد على تسع كلمات · العاجل: عنوان ومقدمة · المعايير: المصداقية والصحة والخلو من الأخطاء</span></div>' : ''}
      <div class="orbit">${orbitIcons.slice(0, 8).map((o, i, a) => { const ang = i / a.length * Math.PI * 2; return `<span style="left:${Math.cos(ang) * 130}px;top:${Math.sin(ang) * 95}px">${o}</span>`; }).join('')}</div>
      <div class="hero-icon">${ic}</div><div class="pnum" id="pnum">1/${story.length}</div><div id="chips"></div></div>
    <div class="player"><button class="btn green" id="play">▶ احك لي الدرس</button><button class="btn ghost" id="prev">→ السابق</button><button class="btn ghost" id="next">التالي ←</button>
      <select class="input" id="vsel" style="max-width:260px"></select><label class="row" style="gap:4px">السرعة<input type="range" id="rate" min="0.6" max="1.2" step="0.05" value="${store.get('amk:rate', 0.85)}"></label></div>
    <div id="vnote"></div>
    <div class="storybox" id="story">${story.map((p, i) => `<p class="s" data-i="${i}">${h(p)}</p>`).join('')}</div></div>
    <div class="panel"><h2>🗂️ بطاقات التلخيص</h2><div id="cards"></div>
    ${all ? '' : `<div class="row" style="margin-top:12px">${idx > 0 ? `<button class="btn ghost" data-go="#/s/${sid}/lesson/${s.topics[idx - 1].id}">→ الدرس السابق</button>` : ''}${idx < s.topics.length - 1 ? `<button class="btn" data-go="#/s/${sid}/lesson/${s.topics[idx + 1].id}">الدرس التالي ←</button>` : ''}<button class="btn blue" data-go="#/s/${sid}/topic/${tid}">🎮 اختبر نفسك في هذه المحطة</button></div>`}</div>`, { scene: all ? SUBJ_SCENE[sid] : tScene(t) });
  // البطاقات
  const cw = document.getElementById('cards');
  cw.innerHTML = cards.map((c, ci) => `<div class="panel" style="background:#fff;box-shadow:0 4px 0 #000">${all ? `<h3 style="margin:0">${icon(s.topics[ci].icon)} ${h(c.h)}</h3>` : `<div class="row" style="justify-content:space-between"><h3 style="margin:0">${h(c.h)}</h3><button class="btn small ghost" data-say="${ci}">🔊 اقرأ البطاقة</button></div>`}${vizHTML(c)}${all ? `<button class="btn small blue" data-go="#/s/${sid}/lesson/${c.go}">ادخل الدرس ←</button>` : ''}</div>`).join('');
  cw.querySelectorAll('[data-go]').forEach(el => el.onclick = () => location.hash = el.dataset.go);
  cw.querySelectorAll('[data-say]').forEach(b => b.onclick = () => { const c = cards[+b.dataset.say]; speakQueue([c.h + '.', ...c.items.map((x, i) => (i + 1) + '. ' + x + '.')], null); });
  // الراوي
  let cur = 0; const paras = [...document.querySelectorAll('#story .s')];
  const show = (i) => { cur = i; paras.forEach((p, k) => p.classList.toggle('on', k === i)); document.getElementById('pnum').textContent = `${i + 1}/${story.length}`; const words = story[i].split(/[،,.:؛]/).map(x => x.trim()).filter(x => x.split(' ').length >= 2 && x.split(' ').length <= 5).slice(0, 3); const ch = document.getElementById('chips'); ch.innerHTML = words.map((w, k) => `<div class="chip" style="top:${12 + k * 22}%;${k % 2 ? 'left' : 'right'}:${6 + k * 3}%;animation-delay:${k * .25}s">${h(w)}</div>`).join(''); const hi = document.querySelector('.hero-icon'); hi.style.animation = 'none'; void hi.offsetWidth; hi.style.animation = ''; paras[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  show(0);
  document.getElementById('next').onclick = () => { stopSpeech(); show(Math.min(story.length - 1, cur + 1)); setPlay(false); };
  document.getElementById('prev').onclick = () => { stopSpeech(); show(Math.max(0, cur - 1)); setPlay(false); };
  paras.forEach((p, i) => p.onclick = () => { stopSpeech(); show(i); setPlay(false); });
  const pb = document.getElementById('play'); let playing = false;
  const setPlay = (v) => { playing = v; pb.textContent = v ? '⏸ إيقاف' : '▶ احك لي الدرس'; };
  pb.onclick = () => { if (playing) { stopSpeech(); setPlay(false); return; } setPlay(true); const from = cur; speakQueue(story.slice(from), (k) => show(from + k), () => setPlay(false)); };
  setupVoices(); document.getElementById('rate').oninput = (e) => store.set('amk:rate', +e.target.value);
}
function vizHTML(c) {
  const cols = ['#e4572e', '#2e86de', '#2fb344', '#8e44ad', '#f39c12', '#16a085', '#d35400', '#c0392b', '#2c3e50', '#27ae60', '#7d3c98', '#1f618d'];
  const it = c.items;
  switch (c.viz) {
    case 'stairs': return `<div class="viz viz-stairs">${it.map((x, i) => `<div style="height:${70 + i * (130 / Math.max(1, it.length - 1))}px;--c:${cols[i % cols.length]};animation-delay:${i * .25}s">${h(x)}</div>`).join('')}</div>`;
    case 'pyramid': return `<div class="viz viz-pyr">${it.map((x, i) => `<div style="width:${100 - i * 18}%;--c:${cols[i]};animation-delay:${i * .3}s">${h(x)}</div>`).join('')}</div>`;
    case 'wheel': return `<div class="viz viz-wheel"><div class="hub">${h(c.h)}</div>${it.map((x, i) => { const a = i / it.length * Math.PI * 2 - Math.PI / 2; return `<div class="sp" style="top:${50 + Math.sin(a) * 38}%;left:${50 + Math.cos(a) * 36}%;animation-delay:${i * .15}s">${h(x)}</div>`; }).join('')}</div>`;
    case 'triangle': if (it.length === 3) return `<div class="viz viz-tri"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="50,12 10,88 90,88" fill="#fff7d6" stroke="#000" stroke-width="1.5"/></svg><div class="v" style="top:0;left:50%;transform:translateX(-50%)">${h(it[0])}</div><div class="v" style="bottom:0;right:0;animation-delay:.2s">${h(it[1])}</div><div class="v" style="bottom:0;left:0;animation-delay:.4s">${h(it[2])}</div></div>`; break;
    case 'grid': return `<div class="viz viz-grid">${it.map((x, i) => `<div style="--c:${cols[i % cols.length]};animation-delay:${i * .1}s">${h(x)}</div>`).join('')}</div>`;
    case 'bridge': return `<div class="viz"><div class="viz-bridge"><div class="end"><span>${c.h.includes('البرلماني') ? '🏛️' : '🔬'}</span>${c.h.includes('البرلماني') ? 'البرلمان' : 'العالم'}</div><div class="span"><b>${c.h.includes('البرلماني') ? 'الإعلام البرلماني' : 'الإعلام العلمي'}</b></div><div class="end"><span>👥</span>${c.h.includes('البرلماني') ? 'المواطن' : 'الجمهور'}</div></div><ul class="cardlist">${it.map(x => `<li>${h(x)}</li>`).join('')}</ul></div>`;
    case 'bolt': return `<div class="viz viz-grid">${it.map((x, i) => `<div style="--c:${i ? '#2e86de' : '#e4572e'};font-size:17px">${i ? '📰' : '⚡'} ${h(x)}</div>`).join('')}</div>`;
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
  clearInterval(timerId); document.querySelectorAll('.modal').forEach(m => m.remove()); stopSpeech();
  if (!S.user || !S.content) return authScreen();
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (!parts.length || parts[0] === 'home') return homeScreen();
  if (parts[0] === 'admin') return adminScreen();
  if (parts[0] === 's') {
    const s = S.content.subjects.find(x => x.id === parts[1]); if (!s) return homeScreen();
    const v = parts[2];
    if (!v || v === 'exam') return subjScreen(s.id, 'exam');
    if (v === 'learn') return subjScreen(s.id, 'learn');
    if (v === 'lesson') return lessonScreen(s.id, parts[3]);
    if (v === 'board') return boardScreen(s.id);
    if (v === 'quick') return runSeries(s, shuffle(poolOf(s, q => q.t === 'mcq')).slice(0, 10), '⚡ تحدي البرق', { hearts: 3 });
    if (v === 'written') return runSeries(s, shuffle(poolOf(s, q => q.t !== 'mcq')).slice(0, 8), '📝 الامتحان المكتوب');
    if (v === 'topic') { const t = s.topics.find(x => x.id === parts[3]); if (t) return runSeries(s, t.questions.map((q, i) => ({ t, i })), t.title, { scene: tScene(t) }); }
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
