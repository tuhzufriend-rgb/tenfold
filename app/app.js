// Tenfold: sessions, games, progress and saving. Problems come from skills.js.
{
  const { SK, BY, GROUPS, make, check, N, rng } = TF;
  const $ = id => document.getElementById(id), num = (x, d = 0, lo = -1e9, hi = 1e9) => Number.isFinite(+x) ? Math.min(hi, Math.max(lo, +x)) : d;
  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), any = a => a[rand(0, a.length - 1)], seed = () => rand(1, 2 ** 31 - 2);
  const ROD = ['#f3efe3', '#d2483c', '#86b94e', '#b0588f', '#e9bd3a', '#2f8a5b', '#6a6a7c', '#97603a', '#3f69b8', '#e8893a'];
  const native = typeof window.appSave === 'function';                // true inside the Windows app
  const day = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const tray = (part, color, label = '', free = '') => `<span class="tray ${free}" ${label ? `role="img" aria-label="${label}"` : ''}><span class="rod" style="width:${part * 100}%;--c:${color}"></span></span>`;
  const plural = (n, w) => `${N(n)} ${w}${n === 1 ? '' : 's'}`;

  const okTopic = t => t === 'mix' || !!BY[t] || /^g[0-8]$/.test(t);

  // ---------- saved progress ----------
  const KEY = 'tenfold.v1';
  const blank = epoch => ({ v: 1, epoch: epoch || 0, n: 0, ok: 0, xp: 0, sec: 0, sk: {}, days: {}, miss: [], fx: {}, best: {}, bad: {}, daily: { d: '', s: 0 }, c: { target: 0, review: 0, combo: 0 }, placed: 0, last: 'mix', o: { goal: 20, auto: 1, snd: 1, key: 'auto', look: 'auto', zoom: 1, quiet: 0, pad: 0, groups: GROUPS.map((_, i) => i) } });
  // Rebuild from whatever was stored, keeping only values of the right shape.
  const clean = r => {
    const s = blank(num(r?.epoch)); if (!r || typeof r !== 'object') return s;
    for (const k of ['n', 'ok', 'xp', 'sec', 'placed']) s[k] = num(r[k], 0, 0);
    for (const k in r.sk || {}) if (BY[k]) { const z = r.sk[k]; s.sk[k] = { l: Math.round(num(z.l, 1, 1, 10)), u: num(z.u), d: num(z.d), n: num(z.n), ok: num(z.ok), t: num(z.t) }; }
    for (const k in r.days || {}) if (/^\d{4}-\d\d-\d\d$/.test(k)) s.days[k] = { n: num(r.days[k].n), ok: num(r.days[k].ok) };
    for (const m of Array.isArray(r.miss) ? r.miss : []) if (BY[m.i] && /^\d{4}-\d\d-\d\d$/.test(m.d)) s.miss.push({ i: m.i, l: Math.round(num(m.l, 1, 1, 10)), s: num(m.s, 1), b: num(m.b), d: m.d });
    for (const k in r.fx || {}) if (/^\d+x\d+$/.test(k) && Array.isArray(r.fx[k])) s.fx[k] = r.fx[k].slice(0, 3).map(z => num(z));
    for (const k in r.best || {}) if (/^[\w|:-]+$/.test(k)) s.best[k] = num(r.best[k]);
    for (const k in r.bad || {}) if (/^\w+$/.test(k)) s.bad[k] = 1;
    if (r.daily && /^[\d-]*$/.test(r.daily.d)) s.daily = { d: r.daily.d, s: num(r.daily.s) };
    for (const k in s.c) s.c[k] = num(r.c?.[k]);
    if (okTopic(r.last)) s.last = r.last;
    const o = r.o || {}; s.o = { goal: num(o.goal, 20, 1, 1000), auto: o.auto ? 1 : 0, snd: o.snd ? 1 : 0, key: ['auto', 'on', 'off'].includes(o.key) ? o.key : 'auto', look: ['paper', 'white', 'night', 'dusk'].includes(o.look) ? o.look : 'auto', zoom: [.9, 1, 1.15, 1.3].includes(+o.zoom) ? +o.zoom : 1, quiet: o.quiet ? 1 : 0, pad: o.pad ? 1 : 0, groups: (Array.isArray(o.groups) ? o.groups : []).filter(g => GROUPS[g]) }; if (!s.o.groups.length) s.o.groups = GROUPS.map((_, i) => i);
    return s;
  };
  let S; try { S = clean(native ? window.appBoot : JSON.parse(localStorage.getItem(KEY))); } catch { S = blank(); }
  let cloud = null, cloudOn = false, timer = 0, busy = false, dirty = false;
  const newer = (a, b) => a.epoch !== b.epoch ? a.epoch > b.epoch : a.n > b.n;
  const push = async () => { if (!cloudOn || busy) return; busy = true; dirty = false; try { await cloud.set(JSON.parse(JSON.stringify(S))); where('Saved to your account, so it follows you to other devices.'); } catch { where('Saved in this browser. Your account copy could not be updated just now.'); } busy = false; if (dirty) save(); };
  const save = () => { if (native) { appSave(JSON.stringify(S)).catch(() => where('Your progress could not be saved. Check that your disk has free space.')); return; } try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } dirty = true; clearTimeout(timer); timer = setTimeout(push, 1200); };
  const where = t => { $('where').textContent = t; };
  where(native ? `Saved on this ${window.appCopy ? 'iPad' : 'PC'}, in a small file that survives updates to the app.` : 'Saved in this browser.');
  (async () => {
    try {
      const use = window.claude?.use; if (!use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); const id = db && user && await user.id(); if (!id) return;
      cloud = db.doc(`data/users/${id}/progress`);
      cloud.onSnapshot(snap => {                                    // another device may be ahead of this one
        if (snap.metadata?.fromCache) return; const first = !cloudOn; cloudOn = true;
        const r = snap.exists ? clean(snap.data()) : null;
        if (r && newer(r, S)) { S = r; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } readOptions(); draw(); if (first && !ses.used && ses.mode === 'practice') start('practice', {}, 1); where('Saved to your account, so it follows you to other devices.'); }
        else if (first && (!r || newer(S, r))) push(); else if (first) where('Saved to your account, so it follows you to other devices.');
      }, () => { });
    } catch { }
  })();

  const lvl = id => S.sk[id]?.l || (S.placed ? 1 : 2);
  const sk = id => S.sk[id] ||= { l: lvl(id), u: 0, d: 0, n: 0, ok: 0, t: 0 };
  const streak = () => { let i = S.days[day()]?.n ? 0 : -1, c = 0; while (S.days[day(i)]?.n) { c++; i--; } return c; };
  const rank = () => Math.floor(Math.sqrt(S.xp / 60)) + 1;
  const due = () => S.miss.filter(m => m.d <= day());
  const today = () => S.days[day()] ||= { n: 0, ok: 0 };

  // ---------- sound and notices ----------
  let ac; const tone = (fs, len = .11, type = 'triangle') => { if (!S.o.snd) return; try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); fs.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * len * .8; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + len * 1.5); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len * 1.6); }); } catch { } };
  const SND = { ok: () => tone([660, 880]), no: () => tone([220, 175], .14), up: () => tone([523, 659, 784, 1047], .1), tick: () => tone([500], .05) };
  let tq = [], tOn = false; const toast = t => { tq.push(t); if (!tOn) nextToast(); }; const nextToast = () => { const t = tq.shift(); tOn = !!t; $('toast').hidden = !t; if (t) { $('toast').textContent = t; setTimeout(nextToast, 2600); } };

  const BADGES = [
    ['first', 'First step', 'Answer a question', () => S.n >= 1], ['c100', 'Century', 'Answer 100 questions', () => S.n >= 100], ['c500', 'Five hundred', 'Answer 500 questions', () => S.n >= 500], ['c2000', 'Two thousand', 'Answer 2000 questions', () => S.n >= 2000],
    ['combo', 'On a roll', 'Get 10 in a row', () => S.c.combo >= 10], ['combo25', 'Unbroken', 'Get 25 in a row', () => S.c.combo >= 25], ['d3', 'Three days', 'Practice 3 days in a row', () => streak() >= 3], ['d7', 'Full week', 'Practice 7 days in a row', () => streak() >= 7], ['d30', 'Full month', 'Practice 30 days in a row', () => streak() >= 30],
    ['ten', 'Full rod', 'Take a skill to level 10', () => Object.values(S.sk).some(s => s.l === 10 && s.n > 4)], ['wide', 'All-rounder', 'Try a skill in every topic', () => GROUPS.every((_, g) => SK.some(s => s.group === g && S.sk[s.id]?.n))],
    ['daily', 'Clean sheet', 'Get 10 out of 10 on a daily set', () => S.daily.s >= 10], ['sprint', 'Sprinter', 'Score 20 in a sprint', () => Object.keys(S.best).some(k => k.startsWith('sprint') && S.best[k] >= 20)], ['live', 'Survivor', 'Reach 20 in survival', () => Object.keys(S.best).some(k => k.startsWith('survive') && S.best[k] >= 20)],
    ['race', 'Photo finish', 'Beat the fast rival', () => S.best['race|fast'] > 0], ['fix', 'Second look', 'Clear 10 old mistakes', () => S.c.review >= 10], ['target', 'Bullseye', 'Hit 10 target numbers', () => S.c.target >= 10], ['chain', 'Long memory', 'Hold a chain of 10 steps', () => S.best.chain >= 10]];
  const award = () => { for (const [k, n, , f] of BADGES) if (!S.bad[k] && f()) { S.bad[k] = 1; toast(`Badge earned: ${n}`); SND.up(); } };

  // ---------- sessions ----------
  let ses = { mode: 'practice' }, cur = null, phase = 'ask', wait = 0, view = 'home', recent = [];
  const topicPool = t => t === 'mix' ? SK.filter(s => S.o.groups.includes(s.group)) : /^g\d$/.test(t) ? SK.filter(s => s.group === +t[1]) : [BY[t]];
  const topicName = t => t === 'mix' ? 'Smart mix' : /^g\d$/.test(t) ? GROUPS[+t[1]] : BY[t]?.name || '';
  const smart = pool => { const w = pool.map(s => { const z = S.sk[s.id]; return (z?.n ? 1 + 3 * (1 - z.ok / z.n) : 1.6) * (recent.slice(-3).includes(s.id) ? .1 : 1); }); let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < pool.length; i++) if ((r -= w[i]) <= 0) return pool[i].id; return pool[0].id; };

  const MODES = {
    practice: { title: 'Practice', init: o => ({ topic: o.topic || S.last }), pick: s => { const id = smart(topicPool(s.topic)); return [id, lvl(id), seed()]; }, adapt: 1, hints: 1, tries: 2 },
    daily: { title: 'Daily 10', total: 10, hints: 1, tries: 2, init: () => { const r = rng(+day().replace(/-/g, '')), ids = []; while (ids.length < 10) { const i = SK[r(0, SK.length - 1)].id; if (!ids.includes(i)) ids.push(i); } return { items: ids.map(i => [i, lvl(i), r(1, 2e9)]) }; }, pick: s => s.items[s.done] },
    custom: { title: 'Your set', hints: 1, tries: 2, init: o => o, pick: s => { const id = s.ids[s.done % s.ids.length]; return [id, s.level || lvl(id), seed()]; } },
    review: { title: 'Mistake review', hints: 1, tries: 2, init: () => { const items = due().slice(0, 15); return { items, total: items.length }; }, pick: s => { const m = s.items[s.done]; return [m.i, m.l, m.s]; } },
    facts: { title: 'Times tables', total: 20, tries: 1, quick: 1, init: o => ({ table: o.table || 0 }), pick: s => {
      const a = []; for (let x = 2; x < 13; x++) for (let y = 2; y < 13; y++) if (!s.table || x === s.table) { const f = S.fx[`${x}x${y}`], st = factState(f); a.push([x, y, [3, 6, 3.5, .6][st]]); }
      let r = Math.random() * a.reduce((t, z) => t + z[2], 0), p = a[0]; for (const z of a) if ((r -= z[2]) <= 0) { p = z; break; } const flip = !s.table && Math.random() < .5; return ['fact', p[0], p[1], flip]; } },
    sprint: { title: 'Sprint', tries: 1, quick: 1, init: o => ({ topic: o.topic, left: o.secs, secs: o.secs, key: `sprint|${o.topic}|${o.secs}` }), pick: s => { const id = smart(topicPool(s.topic)); return [id, lvl(id), seed()]; } },
    survive: { title: 'Survival', tries: 1, init: o => ({ topic: o.topic, lives: 3, key: `survive|${o.topic}` }), pick: s => { const id = smart(topicPool(s.topic)); return [id, Math.min(10, 1 + (s.score >> 1)), seed()]; } },
    race: { title: 'Race', tries: 1, quick: 1, init: o => ({ topic: o.topic, bot: 0, pace: { easy: 15, steady: 9, fast: 5 }[o.pace], paceName: o.pace, key: `race|${o.pace}` }), pick: s => { const id = smart(topicPool(s.topic)); return [id, lvl(id), seed()]; } },
    place: { title: 'Find my level', total: GROUPS.length * 2, tries: 1, quick: 1, init: () => ({ got: [] }), pick: s => { const g = s.done >> 1, second = s.done % 2, pool = SK.filter(k => k.group === g), k = pool[(second ? 1 : 0) + rand(0, Math.max(0, (pool.length >> 1) - 1)) * 2] || pool[0]; return [k.id, second ? (s.got[s.done - 1] ? 7 : 2) : 4, seed()]; } }
  };
  const factState = f => !f || !f[0] ? 0 : f[1] < .75 ? 1 : f[2] > 3.5 ? 2 : 3;
  const factQ = (_, a, b, flip) => ({ id: 'fact', level: 1, seed: 0, q: `${flip ? b : a} × ${flip ? a : b}`, a: a * b, shown: N(a * b), h: ['', ''], s: [`${a} × ${b} = ${a * b}`], fact: [a, b] });

  function start(mode, o = {}, stay) {
    clearTimeout(wait); stopChain(); const M = MODES[mode]; ses = { mode, o, score: 0, done: 0, combo: 0, missed: [], total: M.total, ...M.init(o) };
    if (mode === 'practice') { S.last = okTopic(ses.topic) ? ses.topic : 'mix'; save(); }
    recent = []; next(); if (!stay) go('practice');
  }
  function next() {
    clearTimeout(wait); const M = MODES[ses.mode];
    if (ses.over || ses.total && ses.done >= ses.total) return finish();
    let p, tries = 0; do { const a = M.pick(ses); p = a[0] === 'fact' ? factQ(...a) : make(...a); } while (cur && p.q + (p.f || '') === cur.q + (cur.f || '') && tries++ < 6);
    cur = p; cur.try = 0; cur.hint = 0; cur.sec = 0; phase = 'ask'; recent.push(p.id); strokes = []; paint(); drawStage();
  }
  function submit(raw) {
    if (phase !== 'ask') return; const M = MODES[ses.mode], r = check(cur, raw);
    if (r === 'bad') return note(cur.k === 'bin' ? 'Use only 0s and 1s.' : cur.k === 'hex' ? 'Use digits and the letters A to F.' : 'Type a number, like 12, −3, 0.5 or 3/4.');
    if (r === 'low') return note('Right value. Now write it in lowest terms.');
    if (r === 'dec') return note('Right value. Now write it as a decimal.');
    ses.used = 1;
    if (r === 'right') return settle(true);
    if (M.tries > 1 && !cur.try) { cur.try = 1; cur.tried = raw; SND.no(); ses.combo = 0; note(cur.hint ? 'Not yet. Have one more go.' : 'Not yet. Have one more go, or take a hint first.', 1); return; }
    settle(false);
  }
  function settle(ok) {
    phase = 'done'; const M = MODES[ses.mode], clean1 = ok && !cur.try, d = today(), fact = cur.id === 'fact';
    S.n++; d.n++; S.sec += Math.min(300, cur.sec); if (clean1) { S.ok++; d.ok++; }
    if (d.n === S.o.goal) toast('Daily goal reached'), SND.up();
    S.xp += ok ? Math.round((4 + 2 * cur.level) * (clean1 && !cur.hint ? 1 : .5)) : 1;
    ses.combo = clean1 ? ses.combo + 1 : 0; S.c.combo = Math.max(S.c.combo, ses.combo);
    if (cur.fact) { const k = cur.fact.join('x'), f = S.fx[k] || [0, clean1 ? 1 : 0, 4]; S.fx[k] = [f[0] + 1, +(f[1] * .6 + (clean1 ? .4 : 0)).toFixed(3), +(f[2] * .5 + Math.min(12, cur.sec) * .5).toFixed(2)]; }
    let moved = 0;
    if (!fact) {
      const z = sk(cur.id); if (ses.mode !== 'place') { z.n++; if (clean1) z.ok++; z.t += Math.min(300, Math.round(cur.sec)); }
      if (M.adapt) {
        if (clean1 && !cur.hint) { z.u++; z.d = 0; if (z.u >= 3 && z.l < 10) { z.l++; z.u = 0; moved = 1; } } else if (!ok) { z.d++; z.u = 0; if (z.d >= 2 && z.l > 1) { z.l--; z.d = 0; moved = -1; } } else z.u = 0;
      }
      if (ses.mode === 'review') {
        const m = ses.items[ses.done], i = S.miss.findIndex(x => x.i === m.i && x.s === m.s && x.l === m.l);
        if (i >= 0) { if (clean1) { const e = S.miss[i]; e.b++; if (e.b >= 3) { S.miss.splice(i, 1); S.c.review++; } else e.d = day([0, 2, 6][e.b]); } else { S.miss[i].b = 0; S.miss[i].d = day(1); } }
      } else if (!clean1 && ses.mode !== 'place') { S.miss.push({ i: cur.id, l: cur.level, s: cur.seed, b: 0, d: day() }); if (S.miss.length > 80) S.miss.shift(); }
    }
    if (clean1) ses.score++; else ses.missed.push(cur);
    if (ses.mode === 'survive' && !ok && --ses.lives <= 0) ses.over = 1;
    if (ses.mode === 'race' && ses.score >= 10) { ses.over = 1; ses.won = 1; }
    if (ses.mode === 'place') ses.got[ses.done] = ok;
    ses.done++; cur.ok = ok; cur.moved = moved; ok ? (moved > 0 ? SND.up : SND.ok)() : SND.no(); award(); save(); drawStage(); drawSoon();
    if (ses.over || M.quick || ok && S.o.auto) wait = setTimeout(next, M.quick ? (ok ? 350 : ses.mode === 'place' ? 500 : 1700) : ses.over ? 2600 : moved ? 1900 : 1150);
  }
  function skip() {
    if (phase !== 'ask') return; const m = ses.mode; ses.used = 1;
    if (m === 'practice') return next();
    if (m === 'sprint' || m === 'race') { ses.missed.push(cur); ses.done++; return next(); }
    settle(false);
  }
  function hint() { if (phase !== 'ask' || !MODES[ses.mode].hints || cur.hint >= 2) return; cur.hint++; ses.used = 1; note(''); }
  function finish() {
    phase = 'result'; const m = ses.mode, key = ses.key, r = { title: MODES[m].title, big: `${ses.score}/${ses.total || ses.done}`, line: '' }; let isBest = false;
    if (m === 'race') { r.big = ses.won ? 'You won' : 'Rival won'; r.line = `${ses.score} to ${Math.min(10, Math.floor(ses.bot))}.`; if (ses.won) S.best[key] = (S.best[key] || 0) + 1; }
    else if (key) { r.big = N(ses.score); isBest = ses.score > (S.best[key] || 0); r.line = isBest ? (S.best[key] ? `New best. The old one was ${S.best[key]}.` : 'That is your first score here, so it is the one to beat.') : S.best[key] ? `Your best is ${S.best[key]}.` : 'No points this time.'; if (isBest) S.best[key] = ses.score; }
    else if (m === 'daily') { if (S.daily.d !== day()) { S.daily = { d: day(), s: ses.score }; r.line = `Done for today. ${plural(streak(), 'day')} in a row.`; } else r.line = `Your first score today was ${S.daily.s}/10.`; }
    else if (m === 'place') { const L = GROUPS.map((_, g) => { const [a, b] = [ses.got[2 * g], ses.got[2 * g + 1]]; return a ? (b ? 8 : 5) : b ? 3 : 1; }); SK.forEach(s => { sk(s.id).l = L[s.group]; sk(s.id).u = sk(s.id).d = 0; }); S.placed = 1; r.big = 'Levels set'; r.line = GROUPS.map((g, i) => `${g} ${L[i]}`).join(', ') + '. They keep moving as you practice.'; }
    else if (m === 'review') r.line = 'Get one right three times, a few days apart, and it leaves the list.';
    else if (m === 'custom') r.line = ses.over && ses.done < ses.total ? 'Time ran out.' : '';
    ses.result = r; if (ses.won || isBest || ses.score && ses.score === ses.total) SND.up(); award(); save(); drawStage(); draw();
  }
  // one clock for timers, the rival and thinking time; it stands still while you look elsewhere
  let last = performance.now(); setInterval(() => {
    const t = performance.now(), dt = Math.min(1, (t - last) / 1000); last = t; if (view !== 'practice' || document.hidden || phase === 'result' || phase === 'side' || !cur) return;
    if (phase === 'ask') cur.sec += dt;
    if (ses.left > 0) { ses.left -= dt; if (ses.left <= 0) { ses.left = 0; ses.over = 1; clearTimeout(wait); return finish(); } drawLive(); }
    if (ses.mode === 'race' && !ses.over) { ses.bot += dt / ses.pace * (.6 + .8 * Math.random()); if (ses.bot >= 10) { ses.over = 1; clearTimeout(wait); return finish(); } drawLive(); }
  }, 100);

  // ---------- the practice screen ----------
  const clock = s => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;
  const topicOptions = '<option value="mix">Smart mix</option>' + GROUPS.map((g, i) => `<option value="g${i}">${g}</option>`).join('');
  const gcol = id => ROD[1 + (BY[id]?.group ?? 0)], wide = () => $('v-practice').clientWidth >= 880;
  const padBtn = () => `<button id="padt" aria-pressed="${!!S.o.pad}">Scratch pad</button>`;
  function drawBar() {
    const m = ses.mode; let h = '';
    if (m === 'practice') {
      const id = cur.id, l = lvl(id), single = BY[ses.topic];
      h = `<button class="chip" id="topic"><i style="--c:${gcol(id)}"></i><span>${BY[id].name}<small>${single ? GROUPS[BY[id].group] : topicName(ses.topic)}</small></span><svg viewBox="0 0 16 16"><path d="M3 6l5 5 5-5"/></svg></button><div class="lv"><button id="dn" aria-label="Lower the level" ${l < 2 ? 'disabled' : ''}>−</button><span>Level ${l}</span>${tray(l / 10, gcol(id), `Level ${l} of 10`)}<button id="upl" aria-label="Raise the level" ${l > 9 ? 'disabled' : ''}>+</button></div><span class="stat sp cnt soft">${ses.combo > 1 ? `${ses.combo} in a row` : ''}</span>${padBtn()}`;
    } else {
      const name = (m === 'facts' && ses.table ? `${ses.table} times table` : MODES[m].title) + (ses.topic ? `, ${topicName(ses.topic)}` : ''), at = `${Math.min(ses.done + (phase === 'ask' ? 1 : 0), ses.total)} of ${ses.total}`;
      const mid = m === 'race' ? '' : ses.left != null ? `<div class="time"><span id="live" style="display:flex;flex:1">${tray(ses.left / ses.secs, ROD[4], '', 'free')}</span><span class="stat" id="clk">${clock(ses.left)}</span></div>` : m === 'survive' ? `<div class="time">${tray(ses.lives / 3, ROD[1], '', 'free')}<span class="stat">${ses.lives === 1 ? '1 life' : ses.lives + ' lives'}</span></div>` : `<div class="time">${tray(ses.done / ses.total, ROD[2], '', 'free')}<span class="stat">${at}</span></div>`;
      h = `<strong>${name}</strong>${mid}<span class="stat ${m === 'race' ? 'sp' : ''} ${ses.total ? 'cnt' : ''}">${m === 'race' ? 'First to 10' : ses.total ? `${ses.score} right` : `Score ${ses.score}`}</span>${padBtn()}<button id="quit">End</button>`;
      if (m === 'race') h += `<div class="race"><span>You</span>${tray(ses.score / 10, ROD[8], `You have ${ses.score}`)}<span>Rival</span><span id="live" style="display:flex">${tray(Math.min(1, ses.bot / 10), ROD[1])}</span></div>`;
    }
    $('bar').innerHTML = `<div class="bar">${h}</div>`;
  }
  function drawLive() { const r = document.querySelector('#live .rod'); if (!r) return; if (ses.mode === 'race') r.style.width = Math.min(100, Math.floor(ses.bot) * 10) + '%'; else { r.style.width = 100 * ses.left / ses.secs + '%'; const c = $('clk'); if (c) c.textContent = clock(ses.left); } }
  const size = q => { if (/class="(say|code)/.test(q)) return ''; const n = q.replace(/<[^>]+>/g, '').length; return n > 30 ? 'small' : n > 13 || /class="(mat|sys)/.test(q) ? 'mid' : ''; };
  const steps = p => `<ol>${p.s.map(x => `<li>${x}</li>`).join('')}</ol>`;
  const keysOn = () => S.o.key === 'on' || S.o.key === 'auto' && matchMedia('(pointer:coarse)').matches;
  const padShown = () => { const on = !!S.o.pad && (phase === 'ask' || phase === 'done'); $('play').classList.toggle('pad', on); $('pad').hidden = !on; if (on) paint(); };
  function drawStage() {
    if (phase === 'side') return; padShown();
    if (phase === 'result') return drawResult(); drawBar(); const M = MODES[ses.mode], p = cur, done = phase === 'done';
    // a plain sum gets an equals sign, so the answer box sits where you would write it
    const says = p.lead && !['expr', 'fun', 'der', 'trig', 'sci', 'fsim', 'dec'].includes(p.id), words = /class="(say|code)/.test(p.q), pre = p.pre || (!p.ch && !says && !words && !/[=?]/.test(p.q.replace(/<[^>]*>/g, '')) ? '=' : '');
    const box = p.ch ? '' : `<span class="ans">${pre ? `<span>${pre}</span>` : ''}<label class="vh" for="a">Your answer</label><input type="text" id="a" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="${keysOn() ? 'none' : 'text'}" ${done ? 'readonly' : ''}>${p.suf ? `<small>${p.suf}</small>` : ''}</span>`;
    const chs = p.ch ? `<div class="chs">${p.ch.map((c, i) => `<button type="button" data-ch="${i}" class="${done && String(c) === String(p.a) ? 'yes' : ''}" ${done ? 'disabled' : ''}>${typeof c === 'number' ? N(c) : c}</button>`).join('')}</div>` : '';
    const quitWord = ses.mode === 'place' ? "I don't know" : ses.mode === 'practice' || M.quick ? 'Skip' : 'Give up';
    const acts = done ? (M.quick || ses.over || p.ok && S.o.auto ? '' : '<button type="button" class="go" id="next">Next</button>') : `${p.ch ? '' : '<button class="go">Check</button>'}${M.hints ? '<button type="button" class="txt" id="hint">Hint</button>' : ''}<button type="button" class="txt" id="skip">${quitWord}</button>`;
    $('card').innerHTML = `<form id="form">${p.lead ? `<p class="lead">${p.lead}</p>` : ''}${p.f || ''}<div class="line"><div class="q ${size(p.q)}">${p.q}</div>${box}</div>${chs}<div class="fb" id="fb" role="status"></div><div class="acts">${acts}</div>${!p.ch && !done && keysOn() ? keypad(p) : ''}</form>`;
    const a = $('a'); if (a) { if (done) a.value = cur.typed || ''; else if (!matchMedia('(pointer:coarse)').matches && view === 'practice') a.focus({ preventScroll: true }); }
    if (done) { feedback(); $('next')?.focus({ preventScroll: true }); }
  }
  const keypad = p => `<div id="keys">${(p.k === 'hex' ? [...'ABCDEF'] : []).concat(['7', '8', '9', '⌫', '4', '5', '6', '/', '1', '2', '3', '.', '−', '0', 'space', 'clear']).map(k => `<button type="button" data-k="${k}" aria-label="${{ '⌫': 'Delete', '/': 'Fraction bar', '−': 'Minus', '.': 'Decimal point' }[k] || k}" style="${k.length > 1 ? 'font-size:.95rem' : ''}">${k}</button>`).join('')}</div>`;
  function note(t, wrong) {
    const f = $('fb'); f.className = 'fb' + (wrong ? ' no' : ''); f.innerHTML = (t ? `<p class="hd">${t}</p>` : '') + cur.h.slice(0, cur.hint).map((h, i) => `<p>${i ? 'Next hint' : 'Hint'}: ${h}</p>`).join('');
    const b = $('hint'); if (b) { b.textContent = cur.hint === 1 ? 'Another hint' : 'Hint'; b.disabled = cur.hint >= 2; }
    if (wrong) { const x = document.querySelector('.chs') || $('a'); x.classList.remove('shake'); void x.offsetWidth; x.classList.add('shake'); if (cur.ch) document.querySelectorAll('[data-ch]').forEach(b => { if (String(cur.ch[b.dataset.ch]) === String(cur.tried)) b.disabled = true; }); }
    const a = $('a'); if (a && !keysOn()) { a.focus({ preventScroll: true }); if (wrong) a.select(); }
  }
  function feedback() {
    const M = MODES[ses.mode], f = $('fb'), up = cur.moved > 0 ? ` You reached level ${lvl(cur.id)}.` : cur.moved < 0 ? ` Dropping to level ${lvl(cur.id)} for now.` : '';
    f.className = 'fb ' + (cur.ok ? 'ok' : ses.mode === 'place' ? '' : 'no');
    if (ses.mode === 'place') { f.innerHTML = `<p class="hd">${cur.ok ? 'Right' : 'Noted'}</p>`; return; }
    if (cur.ok) f.innerHTML = `<p class="hd">${cur.try ? 'Right on the second try.' : 'Correct.'}${up}</p>` + (M.quick || S.o.auto ? '' : steps(cur));
    else f.innerHTML = `<p class="hd">The answer is ${cur.pre && cur.pre !== '$' ? cur.pre + ' ' : cur.pre || ''}${cur.shown}${cur.suf ? ' ' + cur.suf : ''}.${up}</p>` + (M.quick ? '' : steps(cur));
  }
  function drawResult() {
    const r = ses.result, seen = new Set(), mis = ses.mode === 'place' ? [] : ses.missed.filter(p => !seen.has(p.q + p.shown) && seen.add(p.q + p.shown)).slice(0, 12); $('bar').innerHTML = '';
    $('card').innerHTML = `<div class="res"><p class="lead">${r.title}${ses.topic ? `, ${topicName(ses.topic)}` : ''}</p><p class="big">${r.big}</p>${r.line ? `<p style="max-width:60ch">${r.line}</p>` : ''}<div class="row">${ses.mode === 'place' || ses.mode === 'review' && !due().length ? '' : '<button class="go" id="again">Play again</button>'}<button id="home">Back to practice</button></div>${mis.length ? `<div class="fb"><p class="hd">Look these over</p><div class="misses">${mis.map(p => `<div>${p.lead ? `<span class="soft">${p.lead}</span><br>` : ''}${p.f || ''}${p.q}<br><b>${p.pre === '$' ? '$' : ''}${p.shown}</b></div>`).join('')}</div></div>` : ''}</div>`;
    $('again')?.focus({ preventScroll: true });
  }
  const togglePad = () => { S.o.pad = S.o.pad ? 0 : 1; save(); padShown(); $('padt')?.setAttribute('aria-pressed', !!S.o.pad); };

  $('v-practice').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const id = b.id, k = b.dataset.k;
    if (b.dataset.ch != null) return submit(cur.ch[b.dataset.ch]);
    if (k) { const a = $('a'); if (k === '⌫') a.value = a.value.slice(0, -1); else if (k === 'clear') a.value = ''; else a.value += k === 'space' ? ' ' : k; a.scrollLeft = 1e4; return SND.tick(); }
    if (id === 'hint') hint(); else if (id === 'skip') skip(); else if (id === 'next') next(); else if (id === 'topic') openPicker(); else if (id === 'quit') { clearTimeout(wait); ses.done ? finish() : (start('practice'), go('games')); }
    else if (id === 'dn' || id === 'upl') { const z = sk(cur.id); z.l = Math.min(10, Math.max(1, z.l + (id === 'dn' ? -1 : 1))); z.u = z.d = 0; save(); clearTimeout(wait); cur = make(cur.id, z.l, seed()); Object.assign(cur, { try: 0, hint: 0, sec: 0 }); phase = 'ask'; drawStage(); $(id)?.focus(); }
    else if (id === 'again') start(ses.mode, ses.o); else if (id === 'home') start('practice'); else if (id === 'padt') togglePad();
    else if (id === 'rub') { rub = !rub; b.setAttribute('aria-pressed', rub); } else if (id === 'undo') { strokes.pop(); paint(); } else if (id === 'wipe') { strokes = []; paint(); } else side(b);
  });
  $('v-practice').addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'chf') return chainAnswer(); const v = $('a')?.value; if (v == null || phase !== 'ask') return; if (!v.trim()) return note('Type your answer first.'); cur.typed = v; submit(v); });
  addEventListener('keydown', e => {
    const t = e.target, k = e.key.toLowerCase(); if (k === 'f11' && window.appFull) { e.preventDefault(); return appFull(); }
    if ((e.ctrlKey || e.metaKey) && k === 'k') { e.preventDefault(); return openPicker(); }
    if (view !== 'practice' || $('dlg').open || e.ctrlKey || e.metaKey || e.altKey || phase === 'side' || phase === 'result') return; const typing = t.matches?.('input,select,textarea');
    if (typing && t.id !== 'a') return;
    if (k === 'p') { e.preventDefault(); togglePad(); }
    else if (phase === 'ask' && (k === 'h' || k === 's')) { e.preventDefault(); k === 'h' ? hint() : skip(); }
    else if (phase === 'ask' && cur.ch && +k >= 1 && +k <= cur.ch.length) { e.preventDefault(); submit(cur.ch[k - 1]); }
    else if (phase === 'done' && k === 'enter' && t.id !== 'next' && !MODES[ses.mode].quick) { e.preventDefault(); if (!e.repeat) next(); }
  });

  // ---------- skill picker ----------
  function drawPicker() {
    const t = $('dq').value.trim().toLowerCase(), hit = s => !t || (s.name + ' ' + GROUPS[s.group]).toLowerCase().includes(t);
    $('dl').innerHTML = (t ? '' : `<section><button class="t" data-p="mix">Smart mix</button></section>`) + GROUPS.map((g, i) => { const l = SK.filter(s => s.group === i && hit(s)); return l.length ? `<section>${`<button class="t" data-p="g${i}"><i style="--c:${ROD[1 + i]}"></i>${g}<em>All</em></button>`}${l.map(s => `<button data-p="${s.id}">${s.name}<em>${S.sk[s.id]?.n || S.placed ? lvl(s.id) : ''}</em></button>`).join('')}</section>` : ''; }).join('') || '<p>Nothing matches that. Try a shorter word.</p>';
  }
  const openPicker = () => { $('dq').value = ''; drawPicker(); $('dlg').showModal(); $('dq').focus(); };
  const pickTopic = t => { $('dlg').close(); start('practice', { topic: t }); };
  $('dq').addEventListener('input', drawPicker); $('dx').addEventListener('click', () => $('dlg').close());
  $('dq').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const b = $('dl').querySelector('button:not(.t)') || $('dl').querySelector('button'); if (b) pickTopic($('dq').value.trim() ? b.dataset.p : 'mix'); } });
  $('dlg').addEventListener('click', e => { if (e.target === $('dlg')) return $('dlg').close(); const b = e.target.closest('[data-p]'); if (b) pickTopic(b.dataset.p); });

  // ---------- scratch pad ----------
  let strokes = [], pen = null, rub = false; const cv = $('cv'), cx = cv.getContext('2d');
  function paint() { const w = cv.clientWidth, h = cv.clientHeight, d = devicePixelRatio || 1; if (!w) return; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, w, h); cx.strokeStyle = getComputedStyle(cv).color; cx.lineWidth = 2.4; cx.lineCap = cx.lineJoin = 'round'; for (const s of strokes) { cx.beginPath(); s.forEach((p, i) => i ? cx.lineTo(...p) : cx.moveTo(...p)); if (s.length === 1) cx.lineTo(s[0][0] + .1, s[0][1]); cx.stroke(); } }
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const wipeAt = p => { strokes = strokes.filter(s => !s.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 12)); paint(); };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); pen = [pos(e)]; if (rub) wipeAt(pen[0]); else { strokes.push(pen); paint(); } });
  cv.addEventListener('pointermove', e => { if (!pen) return; if (rub) wipeAt(pos(e)); else { pen.push(pos(e)); paint(); } });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { pen = null; });
  const cvSize = new ResizeObserver(paint); cvSize.observe(cv);

  // ---------- side games: target number and mental chain ----------
  let tg = null, ch = null, chT = 0;
  const op = (a, o, b) => o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : a / b;
  const okOp = (a, o, b) => o === '−' ? a > b : o === '÷' ? b && a % b === 0 : true;
  function newTarget(hard) {
    let nums, goal, sol; const cnt = hard ? 6 : 4;
    do {
      nums = hard ? [...[25, 50, 75, 100].sort(() => Math.random() - .5).slice(0, 2), ...Array.from({ length: 4 }, () => rand(1, 10))] : Array.from({ length: cnt }, () => rand(2, 12));
      let t = nums.slice(); sol = []; const use = hard ? rand(4, 6) : rand(3, 4);
      for (let i = 1; i < use; i++) { let a, b, o, n = 0; do { const p = t.slice().sort(() => Math.random() - .5); [a, b] = [Math.max(p[0], p[1]), Math.min(p[0], p[1])]; o = any(['+', '−', '×', '×', '÷']); } while ((!okOp(a, o, b) || op(a, o, b) > 2000 || o === '÷' && b === 1 || o === '×' && b === 1) && n++ < 60); if (n > 60) break; const v = op(a, o, b); sol.push([a, o, b, v]); t.splice(t.indexOf(a), 1); t.splice(t.indexOf(b), 1); t.push(v); goal = v; }
    } while (!(hard ? goal > 100 && goal < 1000 : goal > 9 && goal < 101) || nums.includes(goal) || sol.length < 2);
    // keep only the steps that lead to the goal
    const keep = []; let need = [goal]; for (let i = sol.length - 1; i >= 0; i--) { const j = need.indexOf(sol[i][3]); if (j >= 0 && (i === sol.length - 1 || keep.length)) { keep.unshift(sol[i]); need.splice(j, 1, sol[i][0], sol[i][2]); } }
    tg = { hard, start: nums, tiles: nums.slice(), goal, sol: keep, hist: [], a: null, o: null, end: '' };
  }
  function openTarget(hard) { clearTimeout(wait); stopChain(); phase = 'side'; newTarget(hard); drawTarget(); go('practice'); }
  function sideShell(html) { padShown(); $('card').innerHTML = html; }
  function drawTarget() {
    $('bar').innerHTML = `<div class="bar"><strong>Target number</strong><span class="stat sp">${plural(S.c.target, 'hit')} so far</span><button id="t-quit">End</button></div>`;
    sideShell(`<div class="res"><p>Combine the tiles to make this number. You don't have to use them all.</p><p class="goal">${tg.goal}</p><div class="tiles">${tg.tiles.map((n, i) => `<button data-t="${i}" aria-pressed="${tg.a === i}" ${tg.end ? 'disabled' : ''}>${n}</button>`).join('')}</div><div class="tiles ops">${['+', '−', '×', '÷'].map(o => `<button data-o="${o}" aria-pressed="${tg.o === o}" ${tg.a == null || tg.end ? 'disabled' : ''}>${o}</button>`).join('')}</div><p role="status" id="t-msg" style="min-height:1.6em;font-weight:500">${tg.msg || (tg.a == null ? 'Pick a tile.' : tg.o ? 'Pick the second tile.' : 'Pick + − × or ÷.')}</p><div class="row"><button id="t-undo" ${tg.hist.length && !tg.end ? '' : 'disabled'}>Undo</button>${tg.end ? '' : '<button id="t-show">Show a way</button>'}<button class="go" id="t-new">New number</button></div>${tg.end || tg.hist.length ? `<div class="fb ${tg.end === 'hit' ? 'ok' : ''}"><p class="hd">${tg.end === 'hit' ? 'You hit it.' : tg.end ? 'One way to do it' : 'Your steps'}</p><ol>${(tg.end === 'show' ? tg.sol : tg.hist.map(h => h.step)).map(s => `<li>${s[0]} ${s[1]} ${s[2]} = ${s[3]}</li>`).join('')}</ol></div>` : ''}</div>`);
  }
  function side(b) {
    if (b.id === 't-quit' || b.id === 'ch-quit') { stopChain(); start('practice', {}, 1); return go('games'); }
    if (b.id === 't-new') { newTarget(tg.hard); return drawTarget(); }
    if (b.id === 't-show') { tg.end = 'show'; tg.msg = ' '; return drawTarget(); }
    if (b.id === 't-undo') { const h = tg.hist.pop(); tg.tiles = h.tiles; tg.a = tg.o = null; tg.msg = ''; return drawTarget(); }
    if (b.dataset.o) { tg.o = b.dataset.o; tg.msg = ''; drawTarget(); return document.querySelector(`[data-o="${tg.o}"]`).focus(); }
    if (b.dataset.t != null) {
      const i = +b.dataset.t; tg.msg = '';
      if (tg.a == null || tg.o == null) tg.a = tg.a === i ? null : i; else if (tg.a !== i) {
        const x = tg.tiles[tg.a], y = tg.tiles[i];
        if (!okOp(x, tg.o, y)) { tg.msg = tg.o === '÷' ? `${x} ÷ ${y} isn't a whole number.` : `${x} − ${y} isn't above zero.`; tg.o = null; SND.no(); }
        else { const v = op(x, tg.o, y); tg.hist.push({ tiles: tg.tiles.slice(), step: [x, tg.o, y, v] }); tg.tiles = tg.tiles.filter((_, j) => j !== tg.a && j !== i).concat(v); tg.a = tg.tiles.length - 1; tg.o = null; if (v === tg.goal) { tg.end = 'hit'; tg.msg = ' '; S.c.target++; S.xp += tg.hard ? 25 : 12; award(); save(); SND.up(); drawSoon(); } else SND.tick(); }
      }
      drawTarget(); return document.querySelector(`[data-t="${tg.a ?? i}"]:not(:disabled)`)?.focus();
    }
    if (b.id === 'ch-go') chainRun();
  }
  const stopChain = () => { clearTimeout(chT); chT = 0; if (phase === 'side') phase = 'ask'; };
  function openChain(speed) { clearTimeout(wait); stopChain(); phase = 'side'; ch = { len: 3, ms: { slow: 2600, normal: 1700, fast: 1000 }[speed], ok: 0 }; go('practice'); chainRun(); }
  function chainRun() {
    let v = rand(2, 12); const seq = [String(v)], lines = []; for (let i = 0; i < ch.len; i++) { const o = v > 60 ? any(['−', '÷']) : any(['+', '−', '×', '+', '÷']); let b; if (o === '×' && v < 26) b = rand(2, 4); else if (o === '÷') { const d = [2, 3, 4, 5, 6].filter(z => v % z === 0 && v / z > 1); b = d.length ? any(d) : 0; } else if (o === '−' && v > 3) b = rand(1, Math.min(v - 1, 20)); if (!b) { const z = rand(2, 15), w = v + z; seq.push(`+ ${z}`); lines.push(`${v} + ${z} = ${w}`); v = w; } else { const w = op(v, o, b); seq.push(`${o} ${b}`); lines.push(`${v} ${o} ${b} = ${w}`); v = w; } }
    ch.v = v; ch.lines = lines; let i = 0; chainBar(); sideShell('<div class="res"><p>Keep the running total in your head.</p><p class="chain" id="chn" aria-live="assertive"></p></div>');
    const step = () => { if (phase !== 'side') return; const el = $('chn'); if (!el) return; if (i < seq.length) { el.textContent = seq[i++]; SND.tick(); chT = setTimeout(step, ch.ms); } else { sideShell('<div class="res"><p>What is the total?</p><form class="row" id="chf" style="flex-direction:row"><span class="ans"><label class="vh" for="cha">Your answer</label><input type="text" id="cha" inputmode="numeric" autocomplete="off"></span><button class="go" style="min-height:3.7rem">Check</button></form></div>'); $('cha').focus({ preventScroll: true }); } }; chT = setTimeout(step, 500);
  }
  const chainBar = () => { $('bar').innerHTML = `<div class="bar"><strong>Mental chain</strong><span class="stat sp">${ch.len} steps, best ${S.best.chain || 0}</span><button id="ch-quit">End</button></div>`; };
  function chainAnswer() {
    const t = $('cha').value.trim(); if (!/^-?\d+$/.test(t)) return $('cha').focus(); const ok = +t === ch.v; if (ok) { S.best.chain = Math.max(S.best.chain || 0, ch.len); S.xp += ch.len * 2; ch.len++; SND.ok(); } else { ch.len = Math.max(2, ch.len - 1); SND.no(); }
    award(); save(); chainBar(); sideShell(`<div class="res"><p class="big">${ok ? 'Right' : ch.v}</p><p>${ok ? `Next one has ${ch.len} steps.` : `You said ${t}. Here is how it went:`}</p>${ok ? '' : `<div class="fb"><ol>${ch.lines.map(l => `<li>${l}</li>`).join('')}</ol></div>`}<button class="go" id="ch-go">Next chain</button></div>`); $('ch-go').focus({ preventScroll: true });
  }

  // ---------- pages ----------
  function drawHome() {
    const h = new Date().getHours(), t = S.last, n = today().n, d = due().length, done = S.daily.d === day(), st = streak();
    const line = !S.n ? 'Answer a few questions to find your feet, or let the app work out your level first.' : n >= S.o.goal ? `Daily goal done, ${plural(n, 'question')} today.` : `${plural(S.o.goal - n, 'question')} to go for today's goal.${st > 1 ? ` ${st} days in a row so far.` : ''}`;
    $('hi').innerHTML = `<h2>${h < 5 || h > 21 ? 'Up late?' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}</h2><p>${line}</p><div class="row"><button class="go" data-go="${t}">${S.n ? 'Continue' : 'Start'}: ${topicName(t)}</button><button class="alt" data-go="pick">Choose a skill</button></div>`;
    $('stair').innerHTML = GROUPS.map((g, i) => { const z = SK.filter(s => s.group === i), a = z.reduce((x, s) => x + lvl(s.id), 0) / z.length; return `<button data-go="g${i}" aria-label="Practice ${g}, average level ${a.toFixed(1)}"><span>${g}</span>${tray(a / 10, ROD[1 + i])}</button>`; }).join('');
    $('quick').innerHTML = [['daily', 'Daily 10', done ? `Done today, ${S.daily.s} of 10. Come back tomorrow.` : 'Ten mixed questions, new every day.'], ['place', S.placed ? 'Find my level again' : 'Find my level', `${GROUPS.length * 2} questions set a starting level for every topic.`], ['review', 'Mistake review', d ? `${plural(d, 'question')} you missed ${d === 1 ? 'is' : 'are'} ready.` : 'Questions you miss come back here.']].map(([m, t, s]) => `<button data-start="${m}" ${m === 'review' && !d ? 'disabled' : ''}><b>${t}</b><span>${s}</span></button>`).join('');
    drawBoard();
  }
  function drawBoard() {
    const t = $('filter').value.trim().toLowerCase();
    $('board').innerHTML = GROUPS.map((g, i) => { const l = SK.filter(s => s.group === i && (!t || (s.name + ' ' + g).toLowerCase().includes(t))); return l.length ? `<section class="panel"><h3>${g}</h3>${l.map(s => { const v = lvl(s.id); return `<button class="sk" data-go="${s.id}"><span><span>${s.name}</span><em>${S.sk[s.id]?.n || S.placed ? `Level ${v}` : 'New'}</em></span>${tray(v / 10, ROD[1 + i])}</button>`; }).join('')}</section>` : ''; }).join('') || '<p>Nothing matches that. Try a shorter word.</p>';
  }
  $('filter').addEventListener('input', drawBoard);
  $('v-home').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.start) start(b.dataset.start); else if (b.dataset.go === 'pick') openPicker(); else if (b.dataset.go) start('practice', { topic: b.dataset.go }); });

  const best = f => Object.entries(S.best).filter(([k]) => f(k)).reduce((a, [, v]) => Math.max(a, v), 0);
  const rods = a => `<svg viewBox="0 0 260 92" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${a}</svg>`, rr = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${ROD[c]}"/><rect x="${x}" y="${y + h - 4}" width="${w}" height="4" rx="2" fill="rgba(0,0,0,.2)"/>`, tx = (x, y, t, s = 20, f = 'var(--ink)') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Lexend,sans-serif" font-weight="600" font-size="${s}" fill="${f}">${t}</text>`;
  const ART = {
    sprint: rods(`<circle cx="60" cy="49" r="29" fill="${ROD[4]}"/><path d="M60 49V20A29 29 0 0 1 85 63Z" fill="rgba(0,0,0,.25)"/><path d="M54 10h12v8H54z" fill="var(--ink)"/>` + rr(112, 20, 116, 14, 9) + rr(112, 40, 88, 14, 1) + rr(112, 60, 52, 14, 2)),
    survive: rods([0, 1, 2].map(i => rr(52 + i * 56, 26, 44, 40, 1)).join('') + `<path d="M170 32l28 28M198 32l-28 28" stroke="var(--well)" stroke-width="6" stroke-linecap="round"/>`),
    race: rods(rr(24, 20, 168, 22, 8) + rr(24, 52, 126, 22, 1) + `<path d="M222 12v70" stroke="var(--ink)" stroke-width="3" stroke-dasharray="7 6"/>`),
    target: rods(tx(62, 60, '64', 40) + [['8', 4], ['3', 2], ['5', 3], ['9', 9]].map(([n, c], i) => rr(116 + (i % 2) * 54, 10 + (i >> 1) * 38, 46, 32, c) + tx(139 + (i % 2) * 54, 32 + (i >> 1) * 38, n, 18, '#1d2a20')).join('')),
    facts: rods([0, 1, 2].map(y => [0, 1, 2, 3, 4, 5, 6].map(x => rr(60 + x * 21, 11 + y * 25, 17, 21, x < 6 - y * 2 ? 5 : x < 7 - y ? 4 : 0)).join('')).join('')),
    chain: rods(['7', '× 3', '− 5', '?'].map((n, i) => (i ? `<path d="M${18 + i * 60} 46h14" stroke="var(--soft)" stroke-width="4"/>` : '') + rr(32 + i * 60, 26, 46, 40, [2, 9, 3, 4][i]) + tx(55 + i * 60, 52, n, 17, '#1d2a20')).join('')) };
  const GAMES = [
    ['sprint', 'Sprint', 'As many as you can before the clock runs out. One try each.', [['topic'], ['secs', 'Time', [[60, '1 minute'], [120, '2 minutes'], [300, '5 minutes']]]], () => best(k => k.startsWith('sprint')) && `Best ${best(k => k.startsWith('sprint'))}`],
    ['survive', 'Survival', 'Three lives. It starts easy and goes up a level every two right answers.', [['topic']], () => best(k => k.startsWith('survive')) && `Best ${best(k => k.startsWith('survive'))}`],
    ['race', 'Race', 'First to ten right answers. The rival never gets one wrong.', [['topic'], ['pace', 'Rival', [['easy', 'Relaxed'], ['steady', 'Steady'], ['fast', 'Fast']]]], () => { const w = ['easy', 'steady', 'fast'].reduce((a, p) => a + (S.best['race|' + p] || 0), 0); return w && plural(w, 'win'); }],
    ['target', 'Target number', 'Add, subtract, multiply and divide the tiles until you land on the target.', [['hard', 'Tiles', [['', '4 tiles'], ['1', '6 tiles']]]], () => S.c.target && plural(S.c.target, 'hit')],
    ['chain', 'Mental chain', 'Steps flash by one at a time. Hold the running total and type where it ends.', [['speed', 'Speed', [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']]]], () => S.best.chain && `Best ${S.best.chain} steps`],
    ['facts', 'Times tables', 'Twenty quick facts, picked from the ones you are slow on or from one table.', [['table', 'Table', [['0', 'Weak facts'], ...Array.from({ length: 11 }, (_, i) => [i + 2, `${i + 2} times`])]]], () => { const n = Object.values(S.fx).filter(f => factState(f) === 3).length; return n && `${n} quick`; }]];
  const picked = {};
  function drawGames() {
    $('games').innerHTML = GAMES.map(([id, t, d, ctl, b]) => `<section class="game panel">${ART[id]}<div class="tt"><h3>${t}</h3>${b() ? `<span class="best">${b()}</span>` : ''}</div><p>${d}</p><div class="row">${ctl.map(([k, l, o]) => `<label for="g-${id}-${k}">${l || 'Topic'}<select id="g-${id}-${k}">${o ? o.map(([v, n]) => `<option value="${v}">${n}</option>`).join('') : topicOptions}</select></label>`).join('')}<button class="go" data-g="${id}">Start</button></div></section>`).join('');
    $('games').querySelectorAll('select').forEach(s => { if (picked[s.id] != null) s.value = picked[s.id]; });
    let h = '<span></span>'; for (let y = 2; y < 13; y++) h += `<span aria-hidden="true" style="font-weight:600">${y}</span>`; for (let x = 2; x < 13; x++) { h += `<button data-tb="${x}" aria-label="Drill the ${x} times table">${x}</button>`; for (let y = 2; y < 13; y++) { const s = factState(S.fx[`${x}x${y}`]); h += `<span class="f${s}" title="${x} × ${y}">${x * y}</span>`; } } $('facts').innerHTML = h;
  }
  $('games').addEventListener('change', e => { picked[e.target.id] = e.target.value; });
  $('v-games').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const g = b.dataset.g, v = k => $(`g-${g}-${k}`)?.value;
    if (b.dataset.tb) return start('facts', { table: +b.dataset.tb }); if (b.id === 'drill') return start('facts');
    if (g === 'target') return openTarget(!!v('hard')); if (g === 'chain') return openChain(v('speed')); if (g === 'facts') return start('facts', { table: +v('table') }); if (g) return start(g, { topic: v('topic'), secs: +v('secs') || 0, pace: v('pace') });
    if (b.id === 'c-go') { const ids = [...document.querySelectorAll('#picks input:checked')].map(i => i.value); if (!ids.length) { $('c-msg').textContent = 'Tick at least one skill first.'; return; } $('c-msg').textContent = ''; const n = Math.round(num($('c-n').value, 12, 3, 50)), t = +$('c-t').value; start('custom', { ids: ids.sort(() => Math.random() - .5), total: n, level: +$('c-l').value, ...(t ? { left: t * 60, secs: t * 60 } : {}) }); }
  });
  function drawProgress() {
    const d = S.days[day()]?.n || 0, r = rank(), lo = 60 * (r - 1) ** 2, hi = 60 * r * r, h = Math.floor(S.sec / 3600), m = Math.round(S.sec % 3600 / 60);
    $('nums').innerHTML = [[plural(streak(), 'day'), 'in a row'], [`${d}/${S.o.goal}`, "today's goal"], [N(S.n), 'questions answered'], [S.n ? Math.round(100 * S.ok / S.n) + '%' : '0%', 'right first try'], [h ? `${h}h ${m}m` : `${m}m`, 'time thinking'], [`Rank ${r}`, `${N(hi - S.xp)} points to rank ${r + 1}`]].map(([b, t]) => `<div><b>${b}</b>${t}</div>`).join('');
    const wd = new Date().getDay(); let c = '', act = 0; for (let i = 17 * 7 + wd; i > -(7 - wd); i--) { const k = day(-i), n = S.days[k]?.n || 0; if (n) act++; c += `<i class="${i < 0 ? 'off' : n ? 'c' + (n < 10 ? 1 : n < 25 ? 2 : n < 60 ? 3 : 4) : ''}" title="${k}: ${plural(n, 'question')}"></i>`; } $('cal').innerHTML = c; $('calt').textContent = act ? `You practiced on ${plural(act, 'day')}. Darker squares are bigger days.` : 'Answer a question and today lights up.';
    $('acc').innerHTML = GROUPS.map((g, i) => { const z = SK.filter(s => s.group === i).map(s => S.sk[s.id]).filter(Boolean), n = z.reduce((a, b) => a + b.n, 0), p = n ? z.reduce((a, b) => a + b.ok, 0) / n : 0; return `<span>${g}</span>${tray(p, ROD[1 + i], '', 'free')}<em>${n ? Math.round(p * 100) + '%' : 'New'}</em>`; }).join('');
    const weak = SK.filter(s => S.sk[s.id]?.n > 1).sort((a, b) => S.sk[a.id].ok / S.sk[a.id].n - S.sk[b.id].ok / S.sk[b.id].n).filter(s => S.sk[s.id].ok < S.sk[s.id].n).slice(0, 5);
    $('weak').innerHTML = weak.map(s => `<div><span>${s.name}<br><span class="soft">${S.sk[s.id].ok} of ${S.sk[s.id].n} right first try</span></span><button data-sk="${s.id}">Practice</button></div>`).join('') || '<div class="soft">Nothing stands out yet. Your weakest skills show up here after a few questions.</div>';
    const q = due().length; $('miss').innerHTML = S.miss.length ? `<div><span>${q ? `${plural(q, 'question')} ready now` : 'None ready today'}<br><span class="soft">${S.miss.length} on the list</span></span><button class="go" data-rv ${q ? '' : 'disabled'}>Review</button></div>` + S.miss.slice(-4).reverse().map(x => `<div><span>${BY[x.i].name}, level ${x.l}</span><span class="soft">${x.d <= day() ? 'Ready' : 'Back on ' + x.d.slice(5).replace('-', '/')}</span></div>`).join('') : '<div class="soft">No mistakes waiting.</div>';
    const label = k => { const [m0, t, z] = k.split('|'); return m0 === 'chain' ? 'Mental chain, steps' : m0 === 'race' ? `Race wins, ${{ easy: 'relaxed', steady: 'steady', fast: 'fast' }[t]} rival` : `${MODES[m0]?.title || m0}, ${topicName(t || 'mix')}${z ? `, ${z / 60} min` : ''}`; };
    $('bests').innerHTML = Object.entries(S.best).filter(([, v]) => v).map(([k, v]) => `<div><span>${label(k)}</span><b>${v}</b></div>`).join('') || '<div class="soft">Play a game to set your first score.</div>';
    $('badges').innerHTML = BADGES.map(([k, n, t], i) => `<div class="${S.bad[k] ? '' : 'no'}" style="--c:${ROD[1 + i % 9]}"><b>${n}</b><br><span class="soft">${t}</span></div>`).join('');
  }
  $('v-progress').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.dataset.sk ? start('practice', { topic: b.dataset.sk }) : start('review'); });

  const example = id => { const l = Math.min(10, Math.max(3, lvl(id))), p = make(id, l, seed()); return `${p.lead ? `<p class="soft">${p.lead}</p>` : ''}${p.f || ''}<div class="q ${size(p.q)}">${p.q}</div>${steps(p)}<p><b>Answer: ${p.pre === '$' ? '$' : ''}${p.shown}${p.suf ? ' ' + p.suf : ''}</b></p>`; };
  let open = 'add';
  function drawToc() {
    const t = $('find').value.trim().toLowerCase(), hit = s => !t || (s.name + ' ' + s.how + ' ' + GROUPS[s.group]).toLowerCase().includes(t);
    $('tocl').innerHTML = GROUPS.map((g, i) => { const l = SK.filter(s => s.group === i && hit(s)); return l.length ? `<h3>${g}</h3>` + l.map(s => `<button data-l="${s.id}" ${s.id === open ? 'aria-current="true"' : ''}>${s.name}</button>`).join('') : ''; }).join('') || '<p style="margin-top:1rem">Nothing matches that. Try a shorter word.</p>';
  }
  function drawArt() { const s = BY[open]; $('art').innerHTML = `<button id="back" style="margin-bottom:1rem">All skills</button><h2>${s.name}</h2><p>${s.how}</p><h3>Worked example</h3><div class="ex">${example(open)}</div><div class="row"><button class="go" id="l-go">Practice this</button><button id="l-ex">Another example</button></div>`; }
  $('v-learn').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.l) { open = b.dataset.l; $('learn').classList.add('open'); drawToc(); drawArt(); if (innerWidth < 900) scrollTo(0, 0); } else if (b.id === 'back') $('learn').classList.remove('open'); else if (b.id === 'l-go') start('practice', { topic: open }); else if (b.id === 'l-ex') document.querySelector('.ex').innerHTML = example(open); });
  $('find').addEventListener('input', drawToc);

  // ---------- options ----------
  const root = document.documentElement, dark = matchMedia('(prefers-color-scheme:dark)');
  const LOOKS = { auto: ['Match system', 'linear-gradient(115deg,#e2ebd9 50%,#1d2623 50%)', '#7b8a80'], paper: ['Ledger green', '#e2ebd9', '#1f2b22'], white: ['White', '#fff', '#1f2b22'], night: ['Night', '#1d2623', '#e3ebe4'], dusk: ['Dusk', '#372c26', '#f1e4d5'] };
  function applyLook() {
    const sys = root.dataset.theme || (dark.matches ? 'dark' : 'light'), l = S.o.look === 'auto' ? (sys === 'dark' ? 'night' : 'paper') : S.o.look; root.dataset.look = l; root.style.setProperty('--z', S.o.zoom); S.o.quiet ? root.dataset.quiet = 1 : delete root.dataset.quiet;
    if (window.appTheme) { const c = getComputedStyle(root).getPropertyValue('--side').trim(); appTheme(c, l === 'night' || l === 'dusk'); } paint();
  }
  dark.addEventListener('change', applyLook); const themeWatch = new MutationObserver(applyLook); themeWatch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  function drawGoal() { const n = today().n; $('goal').innerHTML = `<span><b>${n}</b> of ${S.o.goal} today</span>${tray(Math.min(1, n / S.o.goal), ROD[9], `${n} of ${S.o.goal} questions today`, 'free')}`; }
  function readOptions() {
    $('looks').innerHTML = Object.entries(LOOKS).map(([k, [n, bg, fg]]) => `<label><input type="radio" name="look" value="${k}" id="look-${k}" ${S.o.look === k ? 'checked' : ''}><span style="background:${bg};color:${fg}">7 × 8</span>${n}</label>`).join('');
    $('o-zoom').value = String(S.o.zoom); $('o-quiet').checked = !!S.o.quiet; $('o-goal').value = S.o.goal; $('o-auto').checked = !!S.o.auto; $('o-snd').checked = !!S.o.snd; $('o-key').value = S.o.key;
    $('o-groups').innerHTML = GROUPS.map((g, i) => `<label class="ck"><input type="checkbox" id="og-${i}" value="${i}" ${S.o.groups.includes(i) ? 'checked' : ''}>${g}</label>`).join(''); resetBtn(0); applyLook(); drawGoal();
  }
  const resetBtn = ask => { $('reset').innerHTML = ask ? '<button id="r-yes">Erase everything</button> <button class="txt" id="r-no">Keep it</button>' : '<button id="r-ask">Reset progress</button>'; };
  $('v-options').addEventListener('change', e => {
    const t = e.target; if (t.id === 'x-in') return; if (t.name === 'look') S.o.look = t.value; else if (t.id === 'o-zoom') S.o.zoom = +t.value; else if (t.id === 'o-quiet') S.o.quiet = +t.checked;
    else if (t.id === 'o-goal') t.value = S.o.goal = Math.round(num(t.value, 20, 1, 1000)); else if (t.id === 'o-auto') S.o.auto = +t.checked; else if (t.id === 'o-snd') { S.o.snd = +t.checked; SND.ok(); } else if (t.id === 'o-key') S.o.key = t.value;
    else { const g = [...document.querySelectorAll('#o-groups input:checked')].map(i => +i.value); if (!g.length) { t.checked = true; return toast('Keep at least one topic'); } S.o.groups = g; }
    save(); applyLook(); drawGoal(); if (phase !== 'side') drawStage();
  });
  const replaceAll = s => { S = s; S.epoch = Date.now(); save(); readOptions(); start('practice'); go('options'); };
  $('v-options').addEventListener('click', async e => {
    const id = e.target.id; if (id === 'r-ask') resetBtn(1); else if (id === 'r-no') resetBtn(0); else if (id === 'r-yes') { const o = S.o; S = blank(); S.o = o; replaceAll(S); toast('Progress erased'); }
    else if (id === 'x-copy') { const t = 'TENFOLD1.' + btoa(JSON.stringify(S)); try { await (window.appCopy ? appCopy(t) : navigator.clipboard.writeText(t)); toast('Progress code copied'); } catch { $('x-box').hidden = false; $('x-in').value = t; $('x-in').select(); toast('Press Ctrl C to copy the code'); } }
    else if (id === 'x-open') { $('x-box').hidden = !$('x-box').hidden; $('x-in').value = ''; $('x-in').focus(); }
    else if (id === 'x-go') { try { const m = $('x-in').value.trim().match(/^TENFOLD1\.([\w+/=]+)$/); replaceAll(clean(JSON.parse(atob(m[1])))); $('x-box').hidden = true; toast('Progress loaded'); } catch { toast("That isn't a full progress code. Copy it again and paste all of it."); } }
  });

  // ---------- navigation ----------
  const VIEWS = ['home', 'practice', 'games', 'progress', 'learn', 'options'], PAGE = { home: drawHome, practice: () => { }, games: drawGames, progress: drawProgress, learn: () => { drawToc(); if (!$('art').innerHTML) drawArt(); }, options: () => resetBtn(0) };
  const draw = () => { drawGoal(); PAGE[view](); }; let soon = 0; const drawSoon = () => { clearTimeout(soon); soon = setTimeout(draw, 60); };
  function show(v) { view = VIEWS.includes(v) ? v : 'home'; for (const x of VIEWS) $('v-' + x).hidden = x !== view; document.querySelectorAll('nav a').forEach(a => a.hash === '#' + view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); draw(); if (view === 'practice') { paint(); if (!matchMedia('(pointer:coarse)').matches) $('a')?.focus({ preventScroll: true }); } }
  function go(v) { if (location.hash.slice(1) !== v) { if (view !== v) show(v); location.hash = v; } else show(v); scrollTo(0, 0); }
  addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v !== view) show(v); scrollTo(0, 0); });

  $('picks').innerHTML = GROUPS.map((g, i) => `<fieldset><legend>${g}</legend><div class="cks">${SK.filter(s => s.group === i).map(s => `<label class="ck"><input type="checkbox" id="p-${s.id}" value="${s.id}">${s.name}</label>`).join('')}</div></fieldset>`).join('');
  $('c-l').innerHTML = '<option value="0">My level</option>' + Array.from({ length: 10 }, (_, i) => `<option>${i + 1}</option>`).join('');
  function boot(was) {
    const v = location.hash.slice(1); readOptions(); start('practice', {}, 1); if (!S.n && ses.topic === 'mix') { cur = Object.assign(make('mul', 2, seed()), { try: 0, hint: 0, sec: 0 }); drawStage(); }
    show(v); if (was?.cur && BY[was.cur.i]) { ses.topic = okTopic(was.topic) ? was.topic : 'mix'; cur = Object.assign(make(was.cur.i, num(was.cur.l, 1, 1, 10), num(was.cur.s, 1)), { try: 0, hint: 0, sec: 0 }); drawStage(); if ($('a')) $('a').value = String(was.a || ''); }
  }
  if (native) { $('f11').hidden = !window.appFull; let rs = 0; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => window.appRemember?.(), 400); }); }
  // keep the open question when a new version of the page loads
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ topic: ses.topic, cur: ses.mode === 'practice' && phase === 'ask' && cur ? { i: cur.id, l: cur.level, s: cur.seed } : null, a: $('a')?.value }));
  hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {}); window.appReady?.();
}
