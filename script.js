/* al_witify · Parasitology — app logic (vanilla JS, no dependencies) */
(() => {
'use strict';
const DOCS = window.QUIZ_DATA.doctors, KEY = 'wit_parasitology_v1';
const app = document.getElementById('app');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

/* ---------- storage ---------- */
let S = null;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!S || !S.p) S = { p: {}, last: null, snd: 1 };
let st;
const flush = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const save = () => { clearTimeout(st); st = setTimeout(flush, 250); };
const P = (d, l) => S.p[d + ':' + l] || (S.p[d + ':' + l] = { a: {}, y: 0 });
const done = (d, l) => (S.p[d + ':' + l] ? Object.keys(S.p[d + ':' + l].a).length : 0);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad = n => String(n).padStart(2, '0');
const doc = id => DOCS.find(d => d.id === id);
const lec = (d, l) => doc(d).lectures.find(x => x.id === l);

/* ---------- sound (synthesised: no audio files, no downloads) ---------- */
let AC;
function tone(f, t, d, v, type, f2) {
  if (!S.snd) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime + t;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, n);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d);
    g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(v, n + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, n + d);
    o.connect(g); g.connect(AC.destination); o.start(n); o.stop(n + d + 0.03);
  } catch (e) {}
}
const SFX = {
  tap: () => { tone(1800, 0, .035, .05, 'triangle', 900); tone(240, 0, .05, .04); },          // soft mechanical click
  slide: () => { tone(900, 0, .05, .04, 'triangle', 1300); tone(2400, .03, .03, .02, 'triangle'); tone(300, .02, .08, .03); }, // glass slide
  ok: () => { tone(1400, 0, .03, .04, 'triangle', 800); tone(523, .02, .14, .05); tone(784, .09, .2, .045); }, // focus dial, rising
  bad: () => { tone(1400, 0, .03, .04, 'triangle', 800); tone(300, .02, .22, .055, 'sine', 190); }          // focus dial, falling
};
const VIB = { tap: 8, slide: 12, ok: 16, bad: [24, 40, 18] };
const fx = k => { SFX[k](); try { navigator.vibrate && navigator.vibrate(VIB[k]); } catch (e) {} };

/* ---------- touch effect (🤍🖤) ---------- */
let sx = 0, sy = 0, lastFx = 0;
addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; }, { passive: true });
addEventListener('pointerup', e => {
  if (reduce || Math.hypot(e.clientX - sx, e.clientY - sy) > 10) return;   // ignore scroll gestures
  const n = performance.now(); if (n - lastFx < 140) return; lastFx = n;
  burst(e.clientX, e.clientY, e.target.closest('.opt') ? 2 : 3, !!e.target.closest('.doc,.slide'));
}, { passive: true });
function burst(x, y, k, dots) {
  const add = (el, kf, dur) => { document.body.appendChild(el); el.animate(kf, { duration: dur, easing: 'ease-out' }).onfinish = () => el.remove(); };
  for (let i = 0; i < k; i++) {
    const s = document.createElement('span'); s.className = 'fx';
    s.textContent = Math.random() < .5 ? '🤍' : '🖤';
    s.style.cssText = `left:${x}px;top:${y}px;font-size:${10 + Math.random() * 9}px`;
    const dx = (Math.random() - .5) * 70, dy = -(18 + Math.random() * 42), r = (Math.random() - .5) * 50;
    add(s, [{ transform: 'translate(-50%,-50%) scale(.6)', opacity: .9 }, { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${r}deg)`, opacity: 0 }], 650 + Math.random() * 250);
  }
  if (dots) for (let i = 0; i < 5; i++) {
    const d = document.createElement('i'); d.className = 'dot'; d.style.cssText = `left:${x}px;top:${y}px`;
    const a = Math.random() * 6.28, m = 14 + Math.random() * 26;
    add(d, [{ transform: 'translate(0,0)', opacity: .8 }, { transform: `translate(${Math.cos(a) * m}px,${Math.sin(a) * m}px)`, opacity: 0 }], 500);
  }
}

/* ---------- background motes (few, slow, CSS-only motion) ---------- */
if (!reduce) {
  const m = document.getElementById('motes');
  for (let i = 0; i < 12; i++) {
    const e = document.createElement('i'), s = 2 + Math.random() * 3;
    e.style.cssText = `left:${Math.random() * 100}%;width:${s}px;height:${s}px;animation-duration:${30 + Math.random() * 30}s;animation-delay:-${Math.random() * 40}s`;
    m.appendChild(e);
  }
}

/* ---------- views ---------- */
const sndBtn = () => `<button class="btn snd" data-act="snd">${S.snd ? 'SOUND ON' : 'SOUND OFF'}</button>`;
const brand = sm => `<header class="brand${sm ? ' sm' : ''}"><h1 class="logo">al_witify</h1><div class="sci">PARASITOLOGY</div><div class="sci dim">MICROSCOPE MODE</div></header>`;
const back = () => `<button class="btn" data-act="back">← Back</button>`;

function homeHTML() {
  let c = '';
  const L = S.last && doc(S.last.d) && lec(S.last.d, S.last.l);
  if (L) c = `<button class="btn cont" data-act="resume">Continue · ${esc(doc(S.last.d).name)} · L${pad(L.number)} · ${done(S.last.d, S.last.l)}/${L.questions.length}</button>`;
  return `<section class="view"><div class="bar"><span></span>${sndBtn()}</div>${brand()}
  <h2 class="sci head">CHOOSE YOUR DOCTOR</h2><div class="stack">${DOCS.map(d =>
    `<button class="doc" data-doc="${d.id}"><b>${esc(d.name)}</b><span class="sci">${d.lectures.length} Lecture${d.lectures.length > 1 ? 's' : ''}</span></button>`).join('')}</div>${c}</section>`;
}
function lectHTML(d) {
  const D = doc(d);
  return `<section class="view"><div class="bar">${back()}${sndBtn()}</div>${brand(true)}
  <h2 class="sci head" style="animation-delay:.2s">${esc(D.name).toUpperCase()}</h2><div class="grid">${D.lectures.map(l => {
    const n = done(d, l.id), t = l.questions.length;
    return `<button class="slide" data-lec="${l.id}"><span class="num">L${pad(l.number)}</span><span class="sci">LECTURE ${pad(l.number)}</span><span class="ttl">${esc(l.title)}</span>${n ? `<span class="pt">${n}/${t}</span><span class="pg"><i style="transform:scaleX(${n / t})"></i></span>` : ''}</button>`;
  }).join('')}</div></section>`;
}
function cardHTML(q, i) {
  const open = q.type === 'open';
  let o = '';
  if (open) {
    if (q.options.length) o = `<div class="opts">${q.options.map(t => `<div class="optS">${esc(t)}</div>`).join('')}</div>`;
    o += `<button class="btn reveal">Reveal lab note</button>`;
  } else o = `<div class="opts">${q.options.map((t, k) => `<button class="opt" data-k="${k}"><span class="l">${'ABCDE'[k]}</span><span class="t">${esc(t)}</span><span class="mk"></span></button>`).join('')}</div>`;
  const flag = open && q.partial ? 'OPTIONS INCOMPLETE IN SOURCE FILE' : (!open && q.answer == null ? 'NO CLEAR ANSWER KEY IN SOURCE FILE' : '');
  const lab = `<div class="lab" hidden><div class="sci">LAB NOTE</div>${q.explanation ? `<p lang="ar">${esc(q.explanation)}</p>` : ''}
    ${(q.notes || []).map(n => `<div class="x warn" lang="ar">${esc(n)}</div>`).join('')}
    ${flag ? `<div class="sci s warn">${flag}</div>` : ''}${q.source ? `<div class="sci s">SOURCE · ${esc(q.source)}</div>` : ''}</div>`;
  return `<article class="card" data-i="${i}"><div class="sci qn">QUESTION ${pad(i + 1)}</div><p class="qt" dir="auto">${esc(q.q)}</p>${o}${lab}</article>`;
}
function quizHTML(d, l) {
  const L = lec(d, l), n = done(d, l), t = L.questions.length;
  return `<section class="view" style="min-height:0"><div class="qbar"><div class="qrow">${back()}<span class="qlab">${esc(doc(d).name)} • L${L.number}</span><span class="qcnt">${n} / ${t}</span>${sndBtn().replace('SOUND ON', 'SND').replace('SOUND OFF', 'MUTE')}</div>
  <div class="track"><i style="transform:scaleX(${n / t})"></i></div></div>
  <div class="feed">${L.questions.map(cardHTML).join('')}</div>
  <div class="end"><button class="btn" data-act="reset">Reset progress</button></div></section>`;
}

function paint(card, q, c, live) {
  if (q.type === 'open') card.querySelector('.reveal').remove();
  else card.querySelectorAll('.opt').forEach((b, k) => {
    b.disabled = true; const m = b.lastElementChild;
    if (q.answer == null) { if (k === c) { b.classList.add('pick'); m.textContent = '●'; } }
    else if (k === q.answer) { b.classList.add('ok'); m.textContent = '✓'; }
    else if (k === c) { b.classList.add('bad'); m.textContent = '×'; }
  });
  const lab = card.querySelector('.lab'); lab.hidden = false; if (live) lab.classList.add('anim');
}
function bar() {
  const { d, l } = st_, L = lec(d, l), n = done(d, l);
  app.querySelector('.qcnt').textContent = n + ' / ' + L.questions.length;
  app.querySelector('.track i').style.transform = `scaleX(${n / L.questions.length})`;
}

/* ---------- navigation ---------- */
let st_ = { v: 'home' };
function render(s) {
  st_ = s; document.body.className = s.v === 'quiz' ? 'quiz' : '';
  if (s.v === 'home') app.innerHTML = homeHTML();
  else if (s.v === 'lect') app.innerHTML = lectHTML(s.d);
  else {
    S.last = { d: s.d, l: s.l }; save();
    app.innerHTML = quizHTML(s.d, s.l);
    const L = lec(s.d, s.l), p = P(s.d, s.l);
    app.querySelectorAll('.card').forEach((c, i) => { if (p.a[i] !== undefined) paint(c, L.questions[i], p.a[i], false); });
    requestAnimationFrame(() => scrollTo(0, p.y || 0));
    return;
  }
  scrollTo(0, 0);
}
function go(s, push) { leave(); render(s); if (push) history.pushState(s, ''); }
function leave() { if (st_.v === 'quiz') { P(st_.d, st_.l).y = scrollY; flush(); } }
addEventListener('popstate', e => { leave(); render(e.state || { v: 'home' }); });
addEventListener('pagehide', leave);
addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
let tk = false;
addEventListener('scroll', () => {
  if (st_.v !== 'quiz' || tk) return; tk = true;
  requestAnimationFrame(() => { P(st_.d, st_.l).y = scrollY; save(); tk = false; });
}, { passive: true });

/* ---------- one delegated click handler ---------- */
app.addEventListener('click', e => {
  const t = e.target, el = t.closest('button'); if (!el) return;
  if (el.classList.contains('opt')) {
    const card = el.closest('.card'), i = +card.dataset.i, q = lec(st_.d, st_.l).questions[i], p = P(st_.d, st_.l);
    if (p.a[i] !== undefined) return;
    const c = +el.dataset.k; p.a[i] = c; save(); paint(card, q, c, true); bar();
    fx(q.answer == null ? 'tap' : (c === q.answer ? 'ok' : 'bad')); return;
  }
  if (el.classList.contains('reveal')) {
    const card = el.closest('.card'), i = +card.dataset.i, p = P(st_.d, st_.l);
    p.a[i] = 1; save(); paint(card, lec(st_.d, st_.l).questions[i], 1, true); bar(); fx('tap'); return;
  }
  if (el.dataset.doc) { fx('slide'); go({ v: 'lect', d: el.dataset.doc }, true); return; }
  if (el.dataset.lec) { fx('slide'); go({ v: 'quiz', d: st_.d, l: el.dataset.lec }, true); return; }
  const a = el.dataset.act; if (!a) return;
  if (a === 'snd') { S.snd = S.snd ? 0 : 1; save(); document.querySelectorAll('.snd').forEach(b => b.textContent = st_.v === 'quiz' ? (S.snd ? 'SND' : 'MUTE') : (S.snd ? 'SOUND ON' : 'SOUND OFF')); fx('tap'); }
  else if (a === 'back') { fx('tap'); if (history.state && history.state.v !== 'home') history.back(); else go(st_.v === 'quiz' ? { v: 'lect', d: st_.d } : { v: 'home' }, false); }
  else if (a === 'resume') { fx('slide'); history.pushState({ v: 'lect', d: S.last.d }, ''); go({ v: 'quiz', d: S.last.d, l: S.last.l }, true); }
  else if (a === 'reset') {
    if (!confirm('Reset progress for this lecture?')) return;
    delete S.p[st_.d + ':' + st_.l]; flush(); fx('tap'); render(st_);
  }
});

history.replaceState(history.state || { v: 'home' }, '');
const init = history.state;
if (init.v === 'quiz' && !(doc(init.d) && lec(init.d, init.l))) render({ v: 'home' }); else render(init);
})();
