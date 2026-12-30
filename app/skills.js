// Tenfold: every problem in the app is generated here.
// A skill is {id, group, name, how, gen(level, R)}; gen returns
//   q: question html   a: answer (number, fraction {n,d}, or string)   h: hints   s: worked steps
//   optional: f figure svg, ch choices, pre/suf text round the answer box, tol tolerance, k kind
(function (root) {
  'use strict';

  // ---------- numbers ----------
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const lcm = (a, b) => a / gcd(a, b) * b;
  const rd = (x, p = 10) => +x.toFixed(p);
  const F = (n, d = 1) => { const g = gcd(n, d) || 1; if (d < 0) { n = -n; d = -d; } n /= g; d /= g; return d === 1 ? n + 0 : { n, d }; };
  const val = a => typeof a === 'object' ? a.n / a.d : a;
  const isPrime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  const factor = n => { const o = []; for (let p = 2; p * p <= n; p++) while (n % p === 0) { o.push(p); n /= p; } if (n > 1) o.push(n); return o; };
  const fact = n => n < 2 ? 1 : n * fact(n - 1);
  const nCk = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };

  // ---------- maths as html ----------
  const group = s => { const [i, d] = s.split('.'); return (i.length > 4 ? i.replace(/\B(?=(\d{3})+$)/g, ',') : i) + (d ? '.' + d : ''); };
  const N = x => { x = rd(x); return (x < 0 ? '−' : '') + group(String(Math.abs(x))); };
  const P = x => x < 0 ? `(${N(x)})` : N(x);                       // brackets round negatives
  const V = x => `<var>${x}</var>`;
  const X = V('x'), Y = V('y');
  const fr = (a, b) => `<span class="fr"><span>${typeof a === 'number' ? N(a) : a}</span><i>/</i><span>${typeof b === 'number' ? N(b) : b}</span></span>`;
  const show = a => typeof a === 'object' ? (a.n < 0 ? '−' : '') + fr(Math.abs(a.n), a.d) : typeof a === 'number' ? N(a) : a;
  const up = (b, e) => `${b}<sup>${typeof e === 'number' ? N(e) : e}</sup>`;
  const rt = (x, i = '') => `${i ? `<sup class="ri">${i}</sup>` : ''}√<span class="rt">${x}</span>`;
  const mat = m => `<span class="mat" style="--c:${m[0].length}">${m.flat().map(x => `<b>${N(x)}</b>`).join('')}</span>`;
  const vec = v => `(${v.map(N).join(', ')})`;
  // coefficients from the highest power down, e.g. [2,-3,1] is 2x² − 3x + 1
  const poly = (c, x = X) => {
    let o = ''; const top = c.length - 1;
    c.forEach((k, i) => {
      if (!k) return; const e = top - i, m = Math.abs(k);
      o += o ? (k < 0 ? ' − ' : ' + ') : (k < 0 ? '−' : '');
      o += (m === 1 && e ? '' : N(m)) + (e ? (e > 1 ? up(x, e) : x) : '');
    });
    return o || '0';
  };
  const at = (c, x) => c.reduce((s, k) => s * x + k, 0);
  const diff = c => c.slice(0, -1).map((k, i) => k * (c.length - 1 - i));
  const code = t => `<pre class="code">${t}</pre>`;
  const say = t => `<span class="say">${t}</span>`;                // a sentence, set smaller than a formula

  // ---------- figures ----------
  const svg = (inner, label, w = 280, h = 180) => `<svg class="fig" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${inner}</svg>`;
  const T = (x, y, t, c = /^[xθ]$/.test(t) ? 'it' : '') => `<text x="${rd(x, 1)}" y="${rd(y, 1)}" class="${c}">${t}</text>`;
  function shape(pts, o = {}, label = 'Diagram') {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    const k = Math.min(190 / w, 112 / h), ox = 140 - k * (Math.min(...xs) + w / 2), oy = 90 + k * (Math.min(...ys) + h / 2);
    const p = pts.map(([x, y]) => [ox + k * x, oy - k * y]);
    const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cy = p.reduce((s, q) => s + q[1], 0) / p.length;
    let g = `<path class="fill" d="M${p.map(q => q.map(z => rd(z, 1)).join(' ')).join('L')}Z"/>`;
    const nx = i => p[(i + 1) % p.length], pv = i => p[(i + p.length - 1) % p.length];
    const unit = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
    if (o.right != null) for (const i of [].concat(o.right)) {
      const u = unit(p[i], nx(i)), v = unit(p[i], pv(i)), q = p[i];
      g += `<path class="line" d="M${q[0] + 12 * u[0]} ${q[1] + 12 * u[1]}l${12 * v[0]} ${12 * v[1]}L${q[0] + 12 * v[0]} ${q[1] + 12 * v[1]}"/>`;
    }
    if (o.height != null) {                                        // dashed drop from vertex to the base line
      const q = p[o.height], by = Math.max(...p.map(z => z[1]));
      g += `<path class="dash" d="M${q[0]} ${q[1]}V${by}"/>` + T(q[0] + 16, (q[1] + by) / 2 + 6, o.hl);
    }
    (o.e || []).forEach((t, i) => {
      if (t == null) return; const a = p[i], b = nx(i), u = unit(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      let n = [u[1], -u[0]]; if (o.flip ? !o.flip[i] : (m[0] + n[0] - cx) ** 2 + (m[1] + n[1] - cy) ** 2 < (m[0] - cx) ** 2 + (m[1] - cy) ** 2) n = [-n[0], -n[1]];
      const L = String(t).length; g += T(m[0] + n[0] * (13 + 3.6 * L * Math.abs(n[0])), m[1] + n[1] * 15 + 6, t);
    });
    (o.v || []).forEach((t, i) => {
      if (t == null) return; const a = unit(p[i], nx(i)), b = unit(p[i], pv(i)); let d = [a[0] + b[0], a[1] + b[1]]; const m = Math.hypot(...d) || 1;
      const half = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 2, r = Math.max(24, Math.min(52, 15 / Math.sin(half)));
      g += T(p[i][0] + d[0] / m * r, p[i][1] + d[1] / m * r + 5, t);
    });
    return svg(g, label);
  }
  const triBy = (A, B) => { const r = Math.PI / 180, C = 180 - A - B, b = Math.sin(B * r) / Math.sin(C * r); return [[0, 0], [1, 0], [b * Math.cos(A * r), b * Math.sin(A * r)]]; };
  function rays(degs, labels, full) {
    const c = [140, full ? 90 : 140], L = full ? 72 : 105, r = Math.PI / 180;
    let g = '', a = 0;
    if (!full) g += `<path class="line" d="M25 140H255"/>`;
    degs.forEach((d, i) => {
      const m = (a + d / 2) * r; g += T(c[0] + Math.cos(m) * (full ? 40 : 52), c[1] - Math.sin(m) * (full ? 40 : 46) + 6, labels[i]);
      if (full || i) g += `<path class="line" d="M${c[0]} ${c[1]}L${rd(c[0] + L * Math.cos(a * r), 1)} ${rd(c[1] - L * Math.sin(a * r), 1)}"/>`;
      a += d;
    });
    return svg(g, 'Angles meeting at a point');
  }
  function plot(pts, line) {
    const m = Math.max(5, ...pts.flat().map(Math.abs)) + 1, s = 100 / m, c = 110, Z = (x, y) => [rd(c + x * s, 1), rd(c - y * s, 1)];
    let g = ''; const st = m > 12 ? 5 : m > 7 ? 2 : 1;
    for (let i = -Math.floor(m / st) * st; i <= m; i += st) g += `<path class="grid" d="M${Z(i, -m)}V${Z(i, m)[1]}M${Z(-m, i)}H${Z(m, i)[0]}"/>`;
    g += `<path class="line" d="M${c} 10V210M10 ${c}H210"/>`;
    if (line) g += `<path class="hot" d="M${Z(...pts[0])}L${Z(...pts[1])}"/>`;
    pts.forEach((p, i) => { const q = Z(...p), low = i && Math.abs(Z(...pts[0])[1] - q[1]) < 22, left = q[0] > 140; g += `<circle class="dot" cx="${q[0]}" cy="${q[1]}" r="5"/><text class="pt" style="text-anchor:${left ? 'end' : 'start'}" x="${q[0] + (left ? -9 : 9)}" y="${low ? Math.min(212, q[1] + 21) : Math.max(16, q[1] - 8)}">${vec(p)}</text>`; });
    return svg(g, 'Points on a grid: ' + pts.map(vec).join(' and '), 220, 220);
  }
  const circ = (r, t) => svg(`<circle class="fill" cx="140" cy="90" r="72"/><path class="line" d="M140 90H212"/><circle class="dot" cx="140" cy="90" r="4"/>` + T(176, 82, t), 'Circle with radius ' + r);

  // ---------- step writers ----------
  const places = n => { const s = String(n), o = []; for (let i = 0; i < s.length; i++) if (s[i] !== '0') o.push(+s[i] * 10 ** (s.length - 1 - i)); return o; };
  const addUp = (a, b) => { const o = []; for (const p of places(b)) { o.push(`${N(a)} + ${N(p)} = ${N(a + p)}`); a += p; } return o; };
  const takeOff = (a, b) => { const o = []; for (const p of places(b)) { o.push(`${N(a)} − ${N(p)} = ${N(a - p)}`); a -= p; } return o; };
  const timesOut = (a, b) => { const p = places(b); return p.length < 2 ? [`${N(a)} × ${N(b)} = ${N(a * b)}`] : [...p.map(q => `${N(a)} × ${N(q)} = ${N(a * q)}`), `${p.map(q => N(a * q)).join(' + ')} = ${N(a * b)}`]; };

  const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25], [15, 20, 25], [10, 24, 26], [20, 21, 29], [12, 35, 37], [9, 40, 41]];
  const GROUPS = ['Arithmetic', 'Fractions and percents', 'Number sense', 'Algebra', 'Geometry', 'Functions', 'Calculus', 'Data and chance', 'Math for code'];
  const SK = [];
  const S = (group, id, name, how, gen) => SK.push({ id, group, name, how, gen });

  // ==================== Arithmetic ====================
  S(0, 'add', 'Addition', 'Break the smaller number into hundreds, tens and ones, then add one piece at a time, biggest piece first. Your running total only changes a digit or two at each step.', (l, R) => {
    const [a0, b0, k] = [[1, 9, 2], [5, 20, 2], [11, 59, 2], [25, 99, 2], [15, 60, 3], [100, 699, 2], [100, 499, 3], [1000, 8999, 2], [1000, 9999, 3], [10000, 89999, 3]][l - 1];
    const t = Array.from({ length: k }, () => R(a0, b0)), s = []; let run = t[0];
    for (const x of t.slice(1)) { s.push(...addUp(run, x)); run += x; }
    return { q: t.map(N).join(' + '), a: run, h: ['Start with the biggest place value and work down to the ones.', s[0]], s };
  });
  S(0, 'sub', 'Subtraction', 'Take away in pieces: hundreds, then tens, then ones. Another way is to count up from the smaller number to the bigger one, which is quick when they are close together.', (l, R) => {
    const [a, b] = [[2, 10], [8, 20], [20, 60], [30, 99], [100, 200], [200, 999], [1000, 3000], [2000, 9999], [10000, 50000], [20000, 99999]][l - 1];
    const x = R(a, b), lo = l < 3 ? 1 : 10 ** (String(a).length - 1), y = R(Math.min(lo + 1, x - 1), x - 1);
    return { q: `${N(x)} − ${N(y)}`, a: x - y, h: ['Take away the biggest place value first.', takeOff(x, y)[0]], s: [...takeOff(x, y), `Check: ${N(x - y)} + ${N(y)} = ${N(x)}`] };
  });
  S(0, 'mul', 'Multiplication', 'Split one number by place value, multiply each piece, then add the pieces. For example 14 × 6 is 10 × 6 plus 4 × 6.', (l, R) => {
    const c = [[2, 5, 2, 5], [2, 9, 2, 9], [3, 12, 3, 12], [11, 19, 2, 9], [12, 99, 3, 9], [101, 999, 3, 9], [11, 25, 11, 25], [12, 99, 12, 99], [101, 999, 12, 99], [101, 999, 101, 999]][l - 1];
    const a = R(c[0], c[1]), b = R(c[2], c[3]);
    return { q: `${N(a)} × ${N(b)}`, a: a * b, h: [b > 10 ? `Split ${N(b)} into ${places(b).map(N).join(' and ')}.` : a > 12 ? `Split ${N(a)} into ${places(a).map(N).join(' and ')}.` : `Think of ${b} groups of ${a}.`, b > 10 ? timesOut(a, b)[0] : timesOut(b, a)[0].replace(/ = .*/, ' is the first piece.')], s: b > 10 || a < 13 ? timesOut(a, b) : timesOut(b, a), fact: a <= 12 && b <= 12 ? [a, b] : null };
  });
  S(0, 'div', 'Division', 'Ask "how many of these fit?" and remove easy chunks: ten groups, twenty groups, and so on. Check by multiplying back.', (l, R) => {
    const c = [[2, 5, 2, 5], [2, 9, 2, 9], [3, 12, 3, 12], [11, 25, 2, 6], [12, 99, 3, 9], [101, 499, 3, 9], [11, 30, 11, 19], [21, 99, 12, 39], [101, 499, 12, 49], [101, 999, 21, 99]][l - 1];
    const q = R(c[0], c[1]), d = R(c[2], c[3]); let left = q * d; const s = [];
    for (const p of places(q)) { s.push(`${N(d)} × ${N(p)} = ${N(d * p)}, leaving ${N(left - d * p)}`); left -= d * p; }
    return { q: `${N(q * d)} ÷ ${N(d)}`, a: q, h: [`What times ${N(d)} makes ${N(q * d)}?`, s[0]], s: places(q).length > 1 ? [...s, `${places(q).map(N).join(' + ')} = ${N(q)}`] : s };
  });
  S(0, 'ord', 'Order of operations', 'Brackets first, then powers, then × and ÷ from left to right, then + and − from left to right.', (l, R) => {
    const a = R(2, 9), b = R(2, 9), c = R(2, 9), d = R(2, 6), h = ['Multiply and divide before you add and subtract. Brackets beat everything.'];
    const f = (q, v, ...s) => ({ q, a: v, h: [...h, 'Do this part first: ' + s[0]], s });
    switch (l) {
      case 1: return f(`${a} + ${b} × ${c}`, a + b * c, `${b} × ${c} = ${b * c}`, `${a} + ${b * c} = ${a + b * c}`);
      case 2: { const z = R(1, a * b - 1); return f(`${a} × ${b} − ${z}`, a * b - z, `${a} × ${b} = ${a * b}`, `${a * b} − ${z} = ${a * b - z}`); }
      case 3: return f(`(${a} + ${b}) × ${c}`, (a + b) * c, `${a} + ${b} = ${a + b}`, `${a + b} × ${c} = ${(a + b) * c}`);
      case 4: return f(`${a} × ${b} + ${c} × ${d}`, a * b + c * d, `${a} × ${b} = ${a * b} and ${c} × ${d} = ${c * d}`, `${a * b} + ${c * d} = ${a * b + c * d}`);
      case 5: { const x = b + R(1, 7), y = x * d + R(1, 30); return f(`${y} − (${x} − ${b}) × ${d}`, y - (x - b) * d, `${x} − ${b} = ${x - b}`, `${x - b} × ${d} = ${(x - b) * d}`, `${y} − ${(x - b) * d} = ${y - (x - b) * d}`); }
      case 6: return f(`${a} + ${b * c} ÷ ${c} × ${d}`, a + b * d, `${b * c} ÷ ${c} = ${b}`, `${b} × ${d} = ${b * d} (left to right)`, `${a} + ${b * d} = ${a + b * d}`);
      case 7: return f(`${up(a, 2)} + ${b} × ${c}`, a * a + b * c, `${up(a, 2)} = ${a * a}`, `${b} × ${c} = ${b * c}`, `${a * a} + ${b * c} = ${a * a + b * c}`);
      case 8: return f(`(${a} + ${d})<sup>2</sup> − ${b} × ${c}`, (a + d) ** 2 - b * c, `${a} + ${d} = ${a + d}`, `${up(a + d, 2)} = ${(a + d) ** 2}`, `${b} × ${c} = ${b * c}`, `${(a + d) ** 2} − ${b * c} = ${N((a + d) ** 2 - b * c)}`);
      case 9: { const x = b + R(2, 6); return f(`${a} × (${x} − ${b})<sup>2</sup> + ${c}`, a * (x - b) ** 2 + c, `${x} − ${b} = ${x - b}`, `${up(x - b, 2)} = ${(x - b) ** 2}`, `${a} × ${(x - b) ** 2} = ${a * (x - b) ** 2}`, `${a * (x - b) ** 2} + ${c} = ${a * (x - b) ** 2 + c}`); }
      default: { const x = R(2, 6), y = b + x, k = R(2, 9), t = d * (k + x * x) - x * x, B = t > 0 ? t : d * 9, S0 = B + x * x, A = R(40, 99); const r = F(S0, d); if (typeof r === 'object') return this_ord(R); return f(`${A} − [${B} + (${y} − ${b})<sup>2</sup>] ÷ ${d}`, A - r, `${y} − ${b} = ${x}`, `${up(x, 2)} = ${x * x}`, `${B} + ${x * x} = ${S0}`, `${S0} ÷ ${d} = ${r}`, `${A} − ${r} = ${N(A - r)}`); }
    }
  });
  const this_ord = R => SK.find(s => s.id === 'ord').gen(9, R);
  S(0, 'neg', 'Negative numbers', 'Subtracting a negative is the same as adding. When you multiply or divide, matching signs give a positive and different signs give a negative.', (l, R) => {
    const m = 5 + l * 3, a = R(2, m), b = R(2, m), c = R(2, 9);
    const f = (q, v, h, ...s) => ({ q, a: v, h: [h, 'Next: ' + s[0]], s });
    switch (l) {
      case 1: { const y = a + R(1, 9); return f(`${a} − ${y}`, a - y, 'You go past zero. How far?', `${y} − ${a} = ${y - a}, so the answer is ${N(a - y)}`); }
      case 2: return f(`−${a} + ${b}`, b - a, 'Start at the negative number and move right.', `−${a} + ${b} is the same as ${b} − ${a}`, `${b} − ${a} = ${N(b - a)}`);
      case 3: return f(`${a} − (−${b})`, a + b, 'Two minus signs side by side make a plus.', `${a} − (−${b}) = ${a} + ${b}`, `= ${a + b}`);
      case 4: return f(`−${a} − ${b}`, -a - b, 'Both steps go left on the number line.', `${a} + ${b} = ${a + b}, and the sign is negative`, `−${a} − ${b} = ${N(-a - b)}`);
      case 5: return f(`−${a} × ${c}`, -a * c, 'Different signs: what sign is the answer?', `${a} × ${c} = ${a * c}`, `Different signs give a negative: ${N(-a * c)}`);
      case 6: return f(`−${a} × (−${c})`, a * c, 'Same signs: what sign is the answer?', `${a} × ${c} = ${a * c}`, `Same signs give a positive: ${a * c}`);
      case 7: { const g = R(0, 1); return f(`−${a * c} ÷ ${g ? `(−${c})` : c}`, g ? a : -a, 'Divide first, then decide the sign.', `${a * c} ÷ ${c} = ${a}`, `${g ? 'Same signs' : 'Different signs'}: ${N(g ? a : -a)}`); }
      case 8: return f(`−${a} − (−${b}) + ${c}`, -a + b + c, 'Rewrite the double minus as a plus.', `−${a} + ${b} + ${c}`, `${b} + ${c} = ${b + c}`, `${b + c} − ${a} = ${N(b + c - a)}`);
      case 9: return f(`−${a} × ${c} − (−${b})`, -a * c + b, 'Multiply first, then deal with the double minus.', `−${a} × ${c} = ${N(-a * c)}`, `${N(-a * c)} + ${b} = ${N(-a * c + b)}`);
      default: return f(`−${up(c, 2)} − ${b} × (−${a})`, -c * c + a * b, `The power belongs to ${c} only, not to the minus sign.`, `−${up(c, 2)} = ${N(-c * c)}`, `${b} × (−${a}) = ${N(-a * b)}`, `${N(-c * c)} − (${N(-a * b)}) = ${N(-c * c)} + ${N(a * b)} = ${N(a * b - c * c)}`);
    }
  });

  // ==================== Fractions and percents ====================
  const coprime = (R, lo, hi) => { let n, d; do { d = R(lo, hi); n = R(1, d - 1); } while (gcd(n, d) > 1); return [n, d]; };
  S(1, 'fsim', 'Simplify fractions', 'Find a number that divides the top and the bottom, divide both by it, and repeat until nothing but 1 divides both.', (l, R) => {
    const [n, d] = coprime(R, 2 + (l > 3), 4 + l * 2), k = R(2, 2 + l * 2);
    return { q: fr(n * k, d * k), lead: 'Write in lowest terms', a: { n, d }, k: 'low', h: ['Which number divides both the top and the bottom?', `${N(factor(k)[0])} divides both.`], s: [`The biggest number dividing both is ${k}`, `${N(n * k)} ÷ ${k} = ${n} and ${N(d * k)} ÷ ${k} = ${d}`, `${fr(n * k, d * k)} = ${fr(n, d)}`] };
  });
  S(1, 'fadd', 'Add and subtract fractions', 'Pieces must be the same size before you can count them. Rewrite both fractions with a shared bottom number, then add or subtract the tops.', (l, R) => {
    let a, b, c, d, w1 = 0, w2 = 0; const minus = l > 2 && R(0, 1);
    if (l < 3) { d = b = R(3, 5 + l * 3); a = R(1, b - 1); c = R(1, d - 1); }
    else if (l < 5) { b = R(2, 6); d = b * R(2, 3); a = R(1, b - 1); c = R(1, d - 1); }
    else { [a, b] = coprime(R, 2, 3 + l); do [c, d] = coprime(R, 3, 3 + l); while (d === b); }
    if (l > 7) { w1 = R(2, 6); w2 = R(1, w1 - 1); }
    if (minus && !w1 && a / b < c / d) [a, b, c, d] = [c, d, a, b];
    const A = a + w1 * b, C = c + w2 * d, L = lcm(b, d), p = A * L / b, q = C * L / d, t = minus ? p - q : p + q, o = minus ? '−' : '+';
    const s = []; if (w1) s.push(`As top-heavy fractions: ${fr(A, b)} ${o} ${fr(C, d)}`); if (b !== d) s.push(`Shared bottom number ${L}: ${fr(p, L)} ${o} ${fr(q, L)}`);
    s.push(`${p} ${o} ${q} = ${N(t)}, so ${t === 0 ? 0 : fr(t, L)}`); const ans = F(t, L); if (typeof ans !== 'object' || ans.d !== L) s.push(`Simplify: ${show(ans)}`);
    return { q: `${w1 || ''}${fr(a, b)} ${o} ${w2 || ''}${fr(c, d)}`, a: ans, h: [b === d ? 'The pieces are the same size, so just count them.' : `Find a number that both ${b} and ${d} divide into.`, b === d ? 'Only the tops change. The bottom stays put.' : `${L} works as the shared bottom number.`], s };
  });
  S(1, 'fmul', 'Multiply and divide fractions', 'To multiply, go straight across: top times top, bottom times bottom. To divide, flip the second fraction and multiply.', (l, R) => {
    const div = l > 6 || (l > 4 && R(0, 1)), m = 3 + l;
    let [a, b] = coprime(R, 2, m), [c, d] = l < 3 ? [R(2, 6), 1] : coprime(R, 2, m), w = 0;
    if (l > 8) { w = R(1, 3); } const A = a + w * b;
    const n = div ? A * d : A * c, e = div ? b * c : b * d, ans = F(n, e), two = d === 1 ? c : fr(c, d);
    const s = []; if (w) s.push(`${w}${fr(a, b)} = ${fr(A, b)}`); if (div) s.push(`Flip the second fraction: ${fr(A, b)} × ${fr(d, c)}`);
    s.push(`${div ? `${fr(A, b)} × ${fr(d, c)}` : `${fr(A, b)} × ${two}`} = ${fr(n, e)}`); if (typeof ans !== 'object' || ans.d !== e) s.push(`Simplify: ${show(ans)}`);
    return { q: `${w || ''}${fr(a, b)} ${div ? '÷' : '×'} ${two}`, a: ans, h: [div ? 'Dividing by a fraction is multiplying by its flip.' : 'Multiply the tops together and the bottoms together.', s[0]], s };
  });
  S(1, 'dec', 'Decimals', 'Line up the decimal points to add or subtract. To multiply, ignore the points, multiply whole numbers, then put back as many decimal places as you started with.', (l, R) => {
    const f = (q, v, h, ...s) => ({ q, a: rd(v), h: [h, s[0]], s: s.length > 1 ? s : [...s, `= ${N(v)}`] });
    const nz = (a, b) => { let x; do x = R(a, b); while (x % 10 === 0); return x; };
    switch (l) {
      case 1: { const a = nz(11, 99), b = nz(11, 99); return f(`${N(a / 10)} + ${N(b / 10)}`, (a + b) / 10, 'Add the tenths first.', `${a} tenths + ${b} tenths = ${a + b} tenths`); }
      case 2: { const b = nz(11, 80), a = b + nz(5, 60); return f(`${N(a / 10)} − ${N(b / 10)}`, (a - b) / 10, 'Think in tenths.', `${a} tenths − ${b} tenths = ${a - b} tenths`); }
      case 3: { const a = nz(101, 999), b = nz(11, 99); return f(`${N(a / 100)} + ${N(b / 10)}`, (a + b * 10) / 100, 'Line up the points and pad with a zero.', `${N(b / 10)} is ${(b / 10).toFixed(2)}`, `${(a / 100).toFixed(2)} + ${(b / 10).toFixed(2)} = ${N((a + b * 10) / 100)}`); }
      case 4: { const a = nz(101, 9999), k = P2(R, [10, 100, 1000]); return f(`${N(a / 1000)} × ${N(k)}`, a * k / 1000, 'Each ×10 moves the point one place right.', `Move the point ${String(k).length - 1} place${k > 10 ? 's' : ''} right`, `= ${N(a * k / 1000)}`); }
      case 5: { const a = nz(11, 99), b = R(3, 9); return f(`${N(a / 10)} × ${b}`, a * b / 10, 'Multiply as whole numbers first.', `${a} × ${b} = ${a * b}`, `One decimal place: ${N(a * b / 10)}`); }
      case 6: { const a = nz(11, 99), b = nz(2, 9); return f(`${N(a / 10)} × ${N(b / 10)}`, a * b / 100, 'Count the decimal places in both numbers.', `${a} × ${b} = ${a * b}`, `Two decimal places: ${N(a * b / 100)}`); }
      case 7: { const a = nz(11, 999), k = P2(R, [10, 100, 1000]); return f(`${N(a / 10)} ÷ ${N(k)}`, a / 10 / k, 'Each ÷10 moves the point one place left.', `Move the point ${String(k).length - 1} place${k > 10 ? 's' : ''} left`, `= ${N(a / 10 / k)}`); }
      case 8: { const q = nz(11, 99), d = R(3, 9); return f(`${N(q * d / 10)} ÷ ${d}`, q / 10, 'Divide as whole numbers, then replace the point.', `${q * d} ÷ ${d} = ${q}`, `One decimal place: ${N(q / 10)}`); }
      case 9: { const d = P2(R, [4, 5, 8, 16, 20, 25, 40]); let n; do n = R(1, d - 1); while (gcd(n, d) > 1); return { ...f(fr(n, d), n / d, `Turn the bottom into 10, 100 or 1000, or divide ${n} by ${d}.`, `1 ÷ ${d} = ${N(1 / d)}`, `${n} × ${N(1 / d)} = ${N(n / d)}`), lead: 'Write as a decimal', k: 'dec' }; }
      default: { const q = nz(11, 99), d = nz(11, 59); return f(`${N(q * d / 100)} ÷ ${N(d / 10)}`, q / 10, 'Multiply both numbers by 10 so you divide by a whole number.', `${N(q * d / 10)} ÷ ${d}`, `${q * d} ÷ ${d} = ${q}, then one decimal place: ${N(q / 10)}`); }
    }
  });
  const P2 = (R, a) => a[R(0, a.length - 1)];
  S(1, 'pct', 'Percentages', 'Percent means "out of 100". Find 10% by dividing by 10, or 1% by dividing by 100, and build the rest from there. For a rise of 20%, multiply by 1.2.', (l, R) => {
    const f = (q, v, h, ...s) => ({ q: say(q), a: rd(v), h: [h, s[0]], s });
    const of = (p, n) => f(`${p}% of ${N(n)}`, p * n / 100, `Start with ${p % 10 ? '1%' : '10%'} of ${N(n)}.`, p % 10 ? `1% of ${N(n)} is ${N(n / 100)}` : `10% of ${N(n)} is ${N(n / 10)}`, `${p}% is ${N(p % 10 ? p : p / 10)} times that: ${N(p * n / 100)}`);
    switch (l) {
      case 1: return of(P2(R, [10, 20, 50]), 10 * R(2, 20));
      case 2: return of(P2(R, [5, 25, 30, 40, 75]), 20 * R(2, 20));
      case 3: return of(5 * R(3, 19), 20 * R(3, 40));
      case 4: { const n = 20 * R(1, 15), p = 5 * R(1, 19); return { ...f(`${N(n * p / 100)} is what percent of ${N(n)}?`, p, 'Divide the part by the whole.', `${N(n * p / 100)} ÷ ${N(n)} = ${N(p / 100)}`, `${N(p / 100)} × 100 = ${p}%`), suf: '%' }; }
      case 5: { const n = 20 * R(2, 40), p = 5 * R(1, 12); return f(`Increase ${N(n)} by ${p}%`, n * (100 + p) / 100, 'Find the rise, then add it on.', `${p}% of ${N(n)} is ${N(n * p / 100)}`, `${N(n)} + ${N(n * p / 100)} = ${N(n * (100 + p) / 100)}`); }
      case 6: { const n = 20 * R(2, 40), p = 5 * R(1, 15); return { ...f(`A $${N(n)} jacket is ${p}% off. What do you pay?`, n * (100 - p) / 100, `You pay ${100 - p}% of the price.`, `${p}% of ${N(n)} is ${N(n * p / 100)}`, `${N(n)} − ${N(n * p / 100)} = ${N(n * (100 - p) / 100)}`), pre: '$' }; }
      case 7: return of(R(11, 98), 50 * R(2, 30));
      case 8: { const n = 20 * R(2, 40), p = 5 * R(1, 12), up_ = R(0, 1), k = up_ ? 100 + p : 100 - p; return f(`After a ${p}% ${up_ ? 'rise' : 'cut'} a price is ${N(n * k / 100)}. What was it before?`, n, `${N(n * k / 100)} is ${k}% of the old price.`, `Divide by ${N(k / 100)}`, `${N(n * k / 100)} ÷ ${N(k / 100)} = ${N(n)}`); }
      case 9: { const n = 100 * R(2, 20), p = 10 * R(1, 5), q = 10 * R(1, 5); return f(`${N(n)} goes up ${p}%, then down ${q}%. Where does it end?`, n * (100 + p) * (100 - q) / 1e4, 'The second change acts on the new amount.', `${N(n)} × ${N(1 + p / 100)} = ${N(n * (1 + p / 100))}`, `${N(n * (1 + p / 100))} × ${N(1 - q / 100)} = ${N(n * (100 + p) * (100 - q) / 1e4)}`); }
      default: { const n = 100 * R(2, 30), p = R(2, 9), y = R(2, 3), v = n * (1 + p / 100) ** y; return { ...f(`$${N(n)} earns ${p}% interest a year, compounded yearly. How much is there after ${y} years? Round to the cent.`, rd(v, 2), 'Multiply by the same growth factor once per year.', `The growth factor is ${N(1 + p / 100)}`, `${N(n)} × ${up(N(1 + p / 100), y)} = ${N(rd(v, 2))}`), pre: '$', tol: .0051 }; }
    }
  });
  S(1, 'rat', 'Ratios and rates', 'Whatever you multiply one side of a ratio by, do the same to the other. For sharing, add the parts, find one part, then scale up.', (l, R) => {
    const a = R(2, 5 + l), k = R(2, 4 + l); let b; do b = R(2, 5 + l); while (b === a);
    if (l < 4) return { q: `${a} : ${b} = ${a * k} : ?`, a: b * k, h: [`How do you get from ${a} to ${a * k}?`, `${a} × ${k} = ${a * k}`], s: [`${a} × ${k} = ${a * k}`, `${b} × ${k} = ${b * k}`] };
    if (l < 6) { const t = (a + b) * k, m = Math.max(a, b); return { q: say(`Share ${t} in the ratio ${a} : ${b}. How big is the larger share?`), a: m * k, h: ['How many parts are there in total?', `${a} + ${b} = ${a + b} parts`], s: [`${a} + ${b} = ${a + b} parts`, `One part is ${t} ÷ ${a + b} = ${k}`, `${m} × ${k} = ${m * k}`] }; }
    if (l < 8) { const v = R(4, 9) * 10, t1 = R(2, 4), t2 = R(5, 9); return { q: say(`A train covers ${v * t1} miles in ${t1} hours. At the same speed, how far does it go in ${t2} hours?`), a: v * t2, suf: 'miles', h: ['Find the distance for one hour.', `${v * t1} ÷ ${t1} = ${v}`], s: [`${v * t1} ÷ ${t1} = ${v} miles per hour`, `${v} × ${t2} = ${v * t2} miles`] }; }
    if (l === 8) { const c = R(2, 9), t = (a + b + c) * k; return { q: say(`Three friends split $${N(t)} in the ratio ${a} : ${b} : ${c}. How much does the third get?`), a: c * k, pre: '$', h: ['Count all the parts.', `${a} + ${b} + ${c} = ${a + b + c} parts`], s: [`${a + b + c} parts in total`, `One part is ${t} ÷ ${a + b + c} = ${k}`, `${c} × ${k} = ${c * k}`] }; }
    if (l === 9) { const p = R(2, 5), q = p * R(2, 3) + 1, u = R(3, 9) * 25; return { q: say(`A recipe for ${p} people needs ${p * u} g of flour. How much for ${q} people?`), a: q * u, suf: 'g', h: ['How much is that per person?', `${p * u} ÷ ${p} = ${u}`], s: [`${p * u} ÷ ${p} = ${u} g each`, `${u} × ${q} = ${N(u * q)} g`] }; }
    const w = R(2, 6), d = R(2, 6) * R(2, 4), W = w * d, o = [2, 3, 4, 5, 6, 8, 10, 12].filter(x => W % x === 0 && x !== w); const w2 = o.length ? P2(R, o) : 1;
    return { q: say(`${w} workers finish a job in ${d} days. How many days would ${w2 === 1 ? '1 worker' : w2 + ' workers'} take?`), a: W / w2, suf: 'days', h: ['More workers means fewer days, so don\'t scale the same way.', `The whole job is ${w} × ${d} worker-days.`], s: [`${w} × ${d} = ${W} worker-days`, `${W} ÷ ${w2} = ${W / w2} days`] };
  });

  // ==================== Number sense ====================
  S(2, 'gcd', 'Factors and multiples', 'The greatest common factor is the biggest number dividing both. The least common multiple is the first number both divide into. Multiply the two numbers and divide by the GCF to get the LCM.', (l, R) => {
    const euclid = (a, b) => { const s = []; if (a < b) [a, b] = [b, a]; while (b) { s.push(`${N(a)} ÷ ${N(b)} leaves ${N(a % b)}`); [a, b] = [b, a % b]; } return [...s, `The last divisor that leaves 0 is the GCF: ${N(a)}`]; };
    if (l < 5 || l === 9) {
      const g = R(2, 2 + l * 2); let [x, y] = coprime(R, 3, 3 + l * 2); const z = l === 9 ? R(2, 9) : 0; const t = [x * g, y * g, ...(z ? [z * g] : [])], v = t.reduce(gcd);
      return { q: say(`Greatest common factor of ${t.slice(0, -1).map(N).join(', ')} and ${N(t[t.length - 1])}`), a: v, h: ['Divide the bigger by the smaller and look at the remainder. Any common factor divides that too.', euclid(t[0], t[1])[0]], s: z ? [`GCF of ${t[0]} and ${t[1]} is ${gcd(t[0], t[1])}`, `GCF of ${gcd(t[0], t[1])} and ${t[2]} is ${v}`] : euclid(x * g, y * g) };
    }
    let a, b; const hi = l < 7 ? 12 : 30; do { a = R(3, hi); b = R(3, hi); } while (a === b);
    if (l === 10) { const c = R(4, 15), m = lcm(a, b), v = lcm(m, c); return { q: say(`Least common multiple of ${a}, ${b} and ${c}`), a: v, h: ['Take them two at a time.', `LCM of ${a} and ${b} is ${m}`], s: [`LCM of ${a} and ${b} is ${m}`, `LCM of ${m} and ${c} is ${N(v)}`] }; }
    const g = gcd(a, b); return { q: say(`Least common multiple of ${a} and ${b}`), a: lcm(a, b), h: [`List multiples of ${Math.max(a, b)} until ${Math.min(a, b)} divides one.`, `The GCF is ${g}.`], s: [`The GCF of ${a} and ${b} is ${g}`, `${a} × ${b} ÷ ${g} = ${lcm(a, b)}`] };
  });
  S(2, 'prime', 'Primes', 'A prime has exactly two divisors: 1 and itself. To test a number, try dividing by 2, 3, 5, 7, 11 and so on, stopping at its square root.', (l, R) => {
    if (l < 4) {
      const lo = [2, 20, 60][l - 1], hi = [30, 99, 200][l - 1]; let p; do p = R(lo, hi); while (!isPrime(p)); const c = new Set([p]);
      while (c.size < 4) { const x = R(lo, hi) | 1; if (x > 8 && !isPrime(x)) c.add(x); }
      const ch = [...c].sort((a, b) => a - b);
      return { q: say('Which one is prime?'), ch, a: p, h: ['Try dividing each by 3: add its digits and see if 3 divides the sum.', 'Then try 5, 7 and 11.'], s: [...ch.filter(x => x !== p).map(x => `${x} = ${factor(x).join(' × ')}`), `${p} has no divisors except 1 and ${p}`] };
    }
    const top = [60, 150, 400, 60, 200, 300, 900][l - 4]; let n; do n = R(20, top); while (isPrime(n)); const f = factor(n), cnt = {}; f.forEach(x => cnt[x] = (cnt[x] || 0) + 1); const ps = Object.entries(cnt).map(([p, e]) => e > 1 ? up(p, e) : p).join(' × ');
    if (l < 7) return { q: say(`Largest prime factor of ${n}`), a: f[f.length - 1], h: ['Keep dividing by the smallest prime that fits.', `${n} = ${f[0]} × ${n / f[0]}`], s: [`${n} = ${f.join(' × ')}`, `The largest prime there is ${f[f.length - 1]}`] };
    const e = Object.values(cnt), v = e.reduce((s, x) => s * (x + 1), 1);
    if (l < 9) return { q: say(`How many divisors does ${n} have, counting 1 and ${n}?`), a: v, h: ['Factor it into primes first.', `${n} = ${ps}`], s: [`${n} = ${ps}`, 'Add 1 to each exponent and multiply', `${e.map(x => `(${x} + 1)`).join(' × ')} = ${v}`] };
    const sum = Object.keys(cnt).reduce((s, x) => s + +x, 0); return { q: say(`Add up the different prime factors of ${n}`), a: sum, h: ['Factor it, and count each prime once.', `${n} = ${f[0]} × ${n / f[0]}`], s: [`${n} = ${ps}`, `${Object.keys(cnt).join(' + ')} = ${sum}`] };
  });
  S(2, 'pow', 'Powers and roots', 'A power is repeated multiplication. A root undoes it. A negative power means "one over", and a power of 1/2 is a square root.', (l, R) => {
    const f = (q, v, h, ...s) => ({ q, a: v, h: [h, s[0]], s });
    const rep = (b, e) => `${Array(e).fill(b).join(' × ')} = ${N(b ** e)}`;
    switch (l) {
      case 1: { const a = R(2, 10); return f(up(a, 2), a * a, `Multiply ${a} by itself.`, rep(a, 2)); }
      case 2: { const a = R(2, 12); return f(rt(a * a), a, 'What number times itself gives this?', `${a} × ${a} = ${a * a}`, `So the root is ${a}`); }
      case 3: { const a = R(2, 6); return f(up(a, 3), a ** 3, 'Three copies multiplied together.', `${a} × ${a} = ${a * a}`, rep(a, 3)); }
      case 4: { const a = R(11, 25); return f(up(a, 2), a * a, `Use (10 + ${a - 10})².`, ...timesOut(a, a)); }
      case 5: { const e = R(4, 11); return f(up(2, e), 2 ** e, 'Keep doubling. 2⁵ is 32.', `${up(2, e - 1)} = ${N(2 ** (e - 1))}`, `Double it: ${N(2 ** e)}`); }
      case 6: { const a = R(2, 10); return f(rt(N(a ** 3), 3), a, 'Which number, used three times, makes this?', rep(a, 3), `So the cube root is ${a}`); }
      case 7: { const a = R(2, 9), e = R(1, 3); return f(up(a, -e), F(1, a ** e), 'A negative power means one over the positive power.', `${up(a, -e)} = ${fr(1, up(a, e))}`, `= ${fr(1, a ** e)}`); }
      case 8: { const a = R(3, 7), e = R(4, a < 5 ? 6 : 4); return f(up(a, e), a ** e, 'Square it, then keep going.', `${up(a, 2)} = ${a * a}`, rep(a, e)); }
      case 9: { const [b, d] = P2(R, [[2, 3], [3, 3], [4, 3], [5, 3], [2, 4], [3, 4], [2, 5], [4, 2], [5, 2], [6, 2]]), n = d === 2 ? 3 : P2(R, [2, 1, 4].filter(x => x !== d && b ** x < 700)); return f(up(b ** d, fr(n, d)), b ** n, `The ${d} on the bottom is a root. The ${n} on top is a power.`, `${d === 2 ? rt(b ** d) : rt(b ** d, d)} = ${b}`, `${up(b, n)} = ${b ** n}`); }
      default: { const b = P2(R, [2, 3, 5, 6, 7, 10]), a = R(2, 9); return { ...f(`${rt(a * a * b)} = ? ${rt(b)}`, a, 'Find the biggest square number that divides it.', `${a * a * b} = ${a * a} × ${b}`, `${rt(a * a)} = ${a}, so it is ${a}${rt(b)}`) }; }
    }
  });
  S(2, 'sci', 'Scientific notation', 'Write one digit before the point, then count how many places the point moved. That count is the power of 10: positive for big numbers, negative for small ones.', (l, R) => {
    const m = R(11, 99), M_ = m % 10 ? m / 10 : (m + 1) / 10;
    if (l < 4) { const e = R(2, 3 + l * 2); return { q: `${N(rd(M_ * 10 ** e))} = ${N(M_)} × ${up(10, '?')}`, a: e, h: ['Count how many places the point moves.', `Start from ${N(M_)} and move right.`], s: [`From ${N(M_)} the point moves ${e} places right`, `So the power is ${e}`] }; }
    if (l < 6) { const e = R(2, 6); return { q: `${N(M_)} × ${up(10, e)}`, lead: 'Write as an ordinary number', a: rd(M_ * 10 ** e), h: ['Move the point right once for each power of 10.', `${up(10, e)} = ${N(10 ** e)}`], s: [`${up(10, e)} = ${N(10 ** e)}`, `= ${N(M_ * 10 ** e)}`] }; }
    if (l < 8) { const e = R(2, 6); const z = (M_ / 10 ** e).toFixed(e + 1); return { q: `${z} = ${N(M_)} × ${up(10, '?')}`, a: -e, h: ['The number is less than 1, so what sign is the power?', 'Count the places the point moves left.'], s: [`From ${N(M_)} the point moves ${e} places left`, `So the power is ${N(-e)}`] }; }
    const a = R(2, 9), b = R(2, 9), p = R(3, 9), q = l > 8 ? -R(2, 8) : R(2, 9), big = a * b >= 10, r = p + q + (big ? 1 : 0);
    return { q: `(${a} × ${up(10, p)}) × (${b} × ${up(10, q)}) = ${N(big ? a * b / 10 : a * b)} × ${up(10, '?')}`, a: r, h: ['Multiply the front numbers and add the powers.', `${a} × ${b} = ${a * b}, and ${p} + ${P(q)} = ${N(p + q)}`], s: [`${a} × ${b} = ${a * b}`, `Powers: ${p} + ${P(q)} = ${N(p + q)}`, big ? `${a * b} = ${N(a * b / 10)} × 10, so the power becomes ${N(r)}` : `${a * b} is already below 10, so the power is ${N(r)}`] };
  });

  // ==================== Algebra ====================
  S(3, 'lin', 'Linear equations', 'Get x alone by undoing what was done to it, in reverse order. Whatever you do to one side, do to the other.', (l, R) => {
    const x = l > 4 ? (R(0, 1) ? 1 : -1) * R(2, 12) : R(2, 6 + l * 2), a = R(2, 9), b = R(2, 15);
    const f = (q, h, ...s) => ({ q, a: x, pre: X + ' =', lead: `Solve for ${X}`, h: [h, s[0]], s: [...s, `${X} = ${N(x)}`] });
    switch (l) {
      case 1: return f(`${X} + ${b} = ${x + b}`, 'What undoes adding?', `Take ${b} from both sides: ${x + b} − ${b}`);
      case 2: return f(`${X} − ${b} = ${N(x - b)}`, 'What undoes subtracting?', `Add ${b} to both sides: ${N(x - b)} + ${b}`);
      case 3: return f(`${a}${X} = ${a * x}`, 'What undoes multiplying?', `Divide both sides by ${a}: ${a * x} ÷ ${a}`);
      case 4: return f(`${a}${X} + ${b} = ${a * x + b}`, 'Clear the added number first.', `Take away ${b}: ${a}${X} = ${a * x}`, `Divide by ${a}`);
      case 5: return f(`${a}${X} − ${b} = ${N(a * x - b)}`, 'Clear the subtracted number first.', `Add ${b}: ${a}${X} = ${N(a * x)}`, `Divide by ${a}`);
      case 6: return f(`${a}(${X} + ${b}) = ${N(a * (x + b))}`, 'Divide away the number outside the brackets.', `Divide by ${a}: ${X} + ${b} = ${N(x + b)}`, `Take away ${b}`);
      case 7: { const c = R(1, a - 1), d = (a - c) * x + b; return f(`${poly([a, b])} = ${poly([c, d])}`, `Get every ${X} on one side.`, `Take ${poly([c, 0])} from both sides: ${poly([a - c, b])} = ${N(d)}`, `Take away ${b}: ${poly([a - c, 0])} = ${N(d - b)}`); }
      case 8: return { ...f(`${fr(X, a)} + ${b} = ${N(x + b)}`, 'Undo the addition, then the division.', `Take away ${b}: ${fr(X, a)} = ${N(x)}`, `Multiply by ${a}`), a: a * x, s: [`Take away ${b}: ${fr(X, a)} = ${N(x)}`, `Multiply by ${a}: ${X} = ${N(a * x)}`] };
      case 9: { let c; do c = R(2, 9); while (c === a); const e = R(1, 9) * a; /* a(x+b')=c x + d */ const d = a * x + e - c * x; return f(`${a}(${X} + ${e / a}) = ${poly([c, d])}`, 'Multiply out the brackets first.', `${poly([a, e])} = ${poly([c, d])}`, `Collect ${X}: ${poly([a - c, 0])} = ${N(d - e)}`); }
      default: { let c; do c = R(2, 7); while (c === a); const e = R(-6, 6), B = c * (x + e) - a * x; return f(`${fr(poly([a, B]), c)} = ${poly([1, e])}`, `Multiply both sides by ${c} to clear the fraction.`, `${poly([a, B])} = ${poly([c, c * e])}`, `Collect ${X}: ${poly([a - c, 0])} = ${N(c * e - B)}`); }
    }
  });
  S(3, 'expr', 'Evaluate expressions', 'Swap each letter for its number, with brackets round negatives, then follow the order of operations.', (l, R) => {
    const g = l > 5 ? -1 : 1, x = g * R(2, 4 + (l >> 1)), y = R(2, 6) * (l > 7 && R(0, 1) ? -1 : 1), a = R(2, 9), b = R(2, 9), c = R(1, 9);
    const f = (q, v, giv, ...s) => ({ q, lead: `Find the value when ${giv}`, a: v, h: ['Write the numbers in place of the letters before you calculate.', s[0]], s });
    const gx = `${X} = ${N(x)}`, gy = `${gx} and ${Y} = ${N(y)}`;
    if (l === 1) return f(`${X} + ${a}`, x + a, gx, `${x} + ${a} = ${x + a}`);
    if (l === 2) return f(poly([a, b]), a * x + b, gx, `${a} × ${x} = ${a * x}`, `${a * x} + ${b} = ${a * x + b}`);
    if (l === 3) return f(poly([1, 0, a]), x * x + a, gx, `${up(x, 2)} = ${x * x}`, `${x * x} + ${a} = ${x * x + a}`);
    if (l === 4) return f(`${a}${X} − ${b}${Y}`, a * x - b * y, gy, `${a} × ${x} = ${a * x} and ${b} × ${y} = ${b * y}`, `${a * x} − ${b * y} = ${N(a * x - b * y)}`);
    if (l < 7) return f(poly([a, 0, -b]), a * x * x - b, gx, `${up(P(x), 2)} = ${x * x}`, `${a} × ${x * x} = ${a * x * x}`, `${a * x * x} − ${b} = ${N(a * x * x - b)}`);
    if (l === 7) return f(poly([a, -b, c]), at([a, -b, c], x), gx, `${a} × ${up(P(x), 2)} = ${a * x * x}`, `${N(-b)} × ${P(x)} = ${N(-b * x)}`, `${a * x * x} + ${P(-b * x)} + ${c} = ${N(at([a, -b, c], x))}`);
    if (l === 8) return f(`${a}(${X} − ${Y})<sup>2</sup>`, a * (x - y) ** 2, gy, `${N(x)} − ${P(y)} = ${N(x - y)}`, `${up(P(x - y), 2)} = ${(x - y) ** 2}`, `${a} × ${(x - y) ** 2} = ${a * (x - y) ** 2}`);
    if (l === 9) return f(poly([1, a, 0, -b]), at([1, a, 0, -b], x), gx, `${up(P(x), 3)} = ${N(x ** 3)}`, `${a} × ${x * x} = ${a * x * x}`, `${N(x ** 3)} + ${a * x * x} − ${b} = ${N(at([1, a, 0, -b], x))}`);
    let k = b; if (c * x + k === 0) k++; const n = a * x + b, d = c * x + k;
    return f(fr(poly([a, b]), poly([c, k])), F(n, d), gx, `Top: ${a} × ${P(x)} + ${b} = ${N(n)}`, `Bottom: ${c} × ${P(x)} + ${k} = ${N(d)}`, `= ${show(F(n, d))}`);
  });
  S(3, 'exp', 'Exponent rules', 'Same base: multiplying adds the powers, dividing subtracts them, and a power of a power multiplies them.', (l, R) => {
    const z = n => R(2, n), a = z(5 + l), b = z(5 + l), c = z(4), xp = e => up(X, e), Q = `= ${up(X, '?')}`;
    const f = (q, v, h, ...s) => ({ q: `${q} ${Q}`, a: v, h: [h, s[0]], s });
    if (l < 3) return f(`${xp(a)} · ${xp(b)}`, a + b, 'Write it out: how many copies of x are there in total?', `Add the powers: ${a} + ${b} = ${a + b}`);
    if (l < 5) return f(fr(xp(a + b), xp(b)), a, 'Cancel matching copies of x.', `Subtract the powers: ${a + b} − ${b} = ${a}`);
    if (l < 7) return f(`(${xp(a)})<sup>${c}</sup>`, a * c, `That is ${c} copies of ${xp(a)}.`, `Multiply the powers: ${a} × ${c} = ${a * c}`);
    if (l === 7) return f(`(${xp(a)})<sup>${c}</sup> · ${xp(b)}`, a * c + b, 'Deal with the bracket first.', `(${xp(a)})<sup>${c}</sup> = ${xp(a * c)}`, `${a * c} + ${b} = ${a * c + b}`);
    if (l === 8) return f(`${xp(-a)} · ${xp(b)}`, b - a, 'The adding rule still works with negatives.', `${N(-a)} + ${b} = ${N(b - a)}`);
    if (l === 9) return f(rt(xp(a), c > 2 ? c : ''), F(a, c), 'A root is a fractional power.', `The root is the power ${fr(1, c)}`, `${a} × ${fr(1, c)} = ${show(F(a, c))}`);
    const n = a * c + b, d = z(9); return f(fr(`(${xp(a)})<sup>${c}</sup> · ${xp(b)}`, xp(-d)), n + d, 'Simplify the top, then subtract the bottom power.', `Top: ${a} × ${c} + ${b} = ${n}`, `${n} − (${N(-d)}) = ${n + d}`);
  });
  S(3, 'sys', 'Systems of equations', 'Combine the two equations so that one letter disappears. Scale one or both first if you need matching numbers, or substitute one equation into the other.', (l, R) => {
    const x = R(l > 6 ? -9 : 1, 6 + l), y = R(l > 6 ? -9 : 1, 6 + l); const L = (a, b, c) => `${a === 1 ? '' : a === -1 ? '−' : N(a)}${X} ${b < 0 ? '−' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}${Y} = ${N(c)}`;
    const wrap = (e1, e2) => `<span class="sys"><span>${e1}</span><span>${e2}</span></span>`, lead = `Find ${X}`, pre = X + ' =';
    if (l < 4) return { q: wrap(L(1, 1, x + y), L(1, -1, x - y)), lead, pre, a: x, h: ['What happens if you add the two equations?', `Adding gives 2${X} = ${N(2 * x)}`], s: [`Add them: 2${X} = ${N(x + y)} + ${P(x - y)} = ${N(2 * x)}`, `${X} = ${N(x)}`] };
    if (l < 7) { const m = R(2, 4), b = y - m * x, c = R(1, 5), d = R(1, 4); return { q: wrap(`${Y} = ${poly([m, b])}`, L(c, d, c * x + d * y)), lead, pre, a: x, h: [`You already know what ${Y} equals. Put it in the second equation.`, `${c === 1 ? '' : c}${X} + ${d === 1 ? '' : d}(${poly([m, b])}) = ${N(c * x + d * y)}`], s: [`Substitute: ${c === 1 ? '' : c}${X} + ${d === 1 ? '' : d}(${poly([m, b])}) = ${N(c * x + d * y)}`, `Collect: ${poly([c + d * m, d * b])} = ${N(c * x + d * y)}`, `${poly([c + d * m, 0])} = ${N((c + d * m) * x)}`, `${X} = ${N(x)}`] }; }
    let a, b, c, d; const nz = () => R(1, l) * (R(0, 1) ? 1 : -1); do { a = R(1, l); b = nz(); c = R(1, l); d = nz(); } while (a * d - b * c === 0); const e = a * x + b * y, f = c * x + d * y, D = a * d - b * c;
    return { q: wrap(L(a, b, e), L(c, d, f)), lead, pre, a: x, h: [`Scale the equations so the ${Y} terms match.`, `Multiply the first by ${N(d)} and the second by ${N(b)}.`], s: [`First × ${P(d)}: ${L(a * d, b * d, e * d)}`, `Second × ${P(b)}: ${L(c * b, d * b, f * b)}`, `Subtract: ${poly([D, 0])} = ${N(e * d - f * b)}`, `${X} = ${N(x)}`] };
  });
  S(3, 'quad', 'Quadratics', 'To solve x² + bx + c = 0, find two numbers that multiply to c and add to b. They give the brackets, and each bracket gives a root. When nothing fits, use the quadratic formula.', (l, R) => {
    if (l < 3) { const x = R(2, 6 + l * 4); return { q: `${up(X, 2)} = ${x * x}`, lead: 'Give the positive solution', pre: X + ' =', a: x, h: ['Which number times itself makes this?', 'Take the square root of both sides.'], s: [`${X} = ${rt(x * x)}`, `= ${x} (the other solution is ${N(-x)})`] }; }
    if (l < 8) {
      const m = 3 + l; let p = R(1, m), q = R(1, m); if (l > 5) { p = R(-m, m) || 2; q = R(-m, m) || -3; } if (p === q) q = q === 1 ? 2 : q - 1 || -1; const b = -(p + q), c = p * q, br = r => `(${poly([1, -r])})`, hi = Math.max(p, q);
      return { q: `${poly([1, b, c])} = 0`, lead: 'Give the larger solution', pre: X + ' =', a: hi, h: [`Which two numbers multiply to ${N(c)} and add to ${N(b)}?`, `${N(-p)} and ${N(-q)} do.`], s: [`${N(-p)} × ${P(-q)} = ${N(c)} and ${N(-p)} + ${P(-q)} = ${N(b)}`, `${br(p)}${br(q)} = 0`, `${X} = ${N(p)} or ${X} = ${N(q)}, and the larger is ${N(hi)}`] };
    }
    if (l === 8) { let a = R(2, 5), n, r; do n = R(-9, 9); while (!n || gcd(n, a) > 1); do r = R(-5, 5); while (!r); const c = [a, -(n + a * r), n * r], v = n / a > r ? F(n, a) : r; return { q: `${poly(c)} = 0`, lead: 'Give the larger solution', pre: X + ' =', a: v, h: [`Try brackets that start (${a}${X} …)(${X} …).`, `One bracket is (${poly([1, -r])}).`], s: [`(${poly([a, -n])})(${poly([1, -r])}) = 0`, `${X} = ${show(F(n, a))} or ${X} = ${N(r)}`, `The larger is ${show(v)}`] }; }
    if (l === 9) { const a = R(1, 5), b = R(-9, 9) || 3, c = R(-9, 9) || -2, D = b * b - 4 * a * c; return { q: `${poly([a, b, c])} = 0`, lead: 'Find the discriminant', a: D, h: [`The discriminant is ${up(V('b'), 2)} − 4${V('a')}${V('c')}.`, `${V('a')} = ${a}, ${V('b')} = ${N(b)}, ${V('c')} = ${N(c)}`], s: [`${up(P(b), 2)} − 4 × ${a} × ${P(c)}`, `= ${b * b} − ${P(4 * a * c)} = ${N(D)}`, D > 0 ? 'Positive, so there are two real solutions' : D ? 'Negative, so there are no real solutions' : 'Zero, so there is one repeated solution'] }; }
    const h = R(-7, 7) || 4, k = R(-20, 20); return { q: `${poly([1, -2 * h, h * h + k])}`, lead: 'Find the smallest possible value', a: k, h: ['Complete the square.', `Half of ${N(-2 * h)} is ${N(-h)}, so start with (${poly([1, -h])})².`], s: [`(${poly([1, -h])})<sup>2</sup> = ${poly([1, -2 * h, h * h])}`, `So this is (${poly([1, -h])})<sup>2</sup> ${k < 0 ? '−' : '+'} ${Math.abs(k)}`, `A square is never below 0, so the smallest value is ${N(k)}`] };
  });
  S(3, 'seq', 'Sequences', 'Look at the gaps between terms. Equal gaps mean you add the same amount each time. If the gaps grow, check whether each term is multiplied instead.', (l, R) => {
    const a = R(1, 12), d = R(2, 4 + l), show4 = t => t.map(N).join(', ') + ', ?';
    if (l < 5) { const D = l > 2 ? -d : d, A = l > 2 ? a + R(5, 30) : a, t = [0, 1, 2, 3].map(i => A + i * D); return { q: show4(t), a: A + 4 * D, h: ['What is the gap between neighbours?', `The gap is ${N(D)}.`], s: [`Each term changes by ${N(D)}`, `${N(t[3])} ${D < 0 ? '−' : '+'} ${Math.abs(D)} = ${N(A + 4 * D)}`] }; }
    if (l === 5) { const r = R(2, 4), A = R(1, 5), t = [0, 1, 2, 3].map(i => A * r ** i); return { q: show4(t), a: A * r ** 4, h: ['The gaps grow. Try dividing neighbours.', `Each term is ${r} times the one before.`], s: [`${t[1]} ÷ ${t[0]} = ${r}`, `${t[3]} × ${r} = ${A * r ** 4}`] }; }
    if (l === 6) { const n = P2(R, [10, 20, 25, 50, 100]); return { q: say(`${[0, 1, 2, 3].map(i => a + i * d).join(', ')}, … What is term number ${n}?`), a: a + (n - 1) * d, h: ['How many jumps are there from the first term?', `${n - 1} jumps of ${d}`], s: [`${n - 1} jumps of ${d} = ${(n - 1) * d}`, `${a} + ${(n - 1) * d} = ${a + (n - 1) * d}`] }; }
    if (l === 7) { const c = R(-3, 9), s0 = R(1, 4), t = [0, 1, 2, 3].map(i => (s0 + i) ** 2 + c); return { q: show4(t), a: (s0 + 4) ** 2 + c, h: ['Look at the gaps between the gaps.', `The gaps are ${[0, 1, 2].map(i => t[i + 1] - t[i]).join(', ')}.`], s: [`The gaps are ${[0, 1, 2].map(i => t[i + 1] - t[i]).join(', ')}, so the next is ${t[3] - t[2] + 2}`, `${N(t[3])} + ${t[3] - t[2] + 2} = ${N((s0 + 4) ** 2 + c)}`] }; }
    if (l === 8) { const n = R(8, 20), z = a + (n - 1) * d; return { q: say(`Add the first ${n} terms of ${a}, ${a + d}, ${a + 2 * d}, …`), a: n * (a + z) / 2, h: ['Pair the first term with the last.', `The last term is ${z}.`], s: [`Term ${n} is ${a} + ${n - 1} × ${d} = ${z}`, `Average of first and last: ${N((a + z) / 2)}`, `${N((a + z) / 2)} × ${n} = ${N(n * (a + z) / 2)}`] }; }
    if (l === 9) { const t = [R(1, 9), R(2, 12)]; while (t.length < 6) t.push(t[t.length - 1] + t[t.length - 2]); return { q: show4(t.slice(0, 5)), a: t[5], h: ['Each term uses the two before it.', `${t[0]} + ${t[1]} = ${t[2]}`], s: [`Each term is the sum of the two before`, `${t[3]} + ${t[4]} = ${t[5]}`] }; }
    const r = R(2, 3), n = R(5, 8), A = R(1, 5), v = A * (r ** n - 1) / (r - 1); return { q: say(`Add the first ${n} terms of ${A}, ${A * r}, ${A * r * r}, …`), a: v, h: ['Multiply the whole sum by the ratio, then subtract the original.', `The sum is ${A} × (${up(r, n)} − 1) ÷ (${r} − 1).`], s: [`${up(r, n)} = ${N(r ** n)}`, `${A} × ${N(r ** n - 1)} ÷ ${r - 1} = ${N(v)}`] };
  });

  // ==================== Geometry ====================
  S(4, 'area', 'Area and perimeter', 'Rectangle: base times height. Triangle: half of that. Trapezoid: average of the parallel sides times height. Circle: πr². Split odd shapes into these.', (l, R) => {
    const w = R(4, 8 + l), h = R(3, w), sq = 'cm²';
    const f = (q, v, fig, hint, ...s) => ({ q: say(q), a: rd(v), f: fig, suf: sq, h: [hint, s[0]], s });
    const rect = [[0, 0], [w, 0], [w, h], [0, h]];
    switch (l) {
      case 1: return f('Find the area.', w * h, shape(rect, { e: [w + ' cm', h + ' cm'], right: 0 }, `Rectangle ${w} by ${h}`), 'How many 1 cm squares fit inside?', `${w} × ${h} = ${w * h}`);
      case 2: return { ...f('Find the perimeter.', 2 * (w + h), shape(rect, { e: [w + ' cm', h + ' cm'], right: 0 }, `Rectangle ${w} by ${h}`), 'Walk all the way round the edge.', `${w} + ${h} = ${w + h}`, `Twice that: ${2 * (w + h)}`), suf: 'cm' };
      case 3: return f('Find the area.', w * h / 2, shape([[0, 0], [w, 0], [0, h]], { e: [w + ' cm', null, h + ' cm'], right: 0 }, `Right triangle with legs ${w} and ${h}`), 'It is half of a rectangle.', `${w} × ${h} = ${w * h}`, `Half of it: ${N(w * h / 2)}`);
      case 4: return f('Find the area.', w * h / 2, shape([[0, 0], [w, 0], [w * .6, h]], { e: [w + ' cm'], height: 2, hl: h }, `Triangle, base ${w}, height ${h}`), 'Use the height, not a slanted side.', `${w} × ${h} = ${w * h}`, `Half of it: ${N(w * h / 2)}`);
      case 5: return f('Find the area of the parallelogram.', w * h, shape([[0, 0], [w, 0], [w + h * .45, h], [h * .45, h]], { e: [w + ' cm'], height: 3, hl: h }, `Parallelogram, base ${w}, height ${h}`), 'Slide the slanted end across to make a rectangle.', `Base × height = ${w} × ${h}`, `= ${w * h}`);
      case 6: { const t = R(2, w - 1); return f('Find the area of the trapezoid.', (w + t) * h / 2, shape([[0, 0], [w, 0], [(w + t) / 2, h], [(w - t) / 2, h]], { e: [w + ' cm', null, t + ' cm'], height: 3, hl: h }, `Trapezoid with parallel sides ${w} and ${t}, height ${h}`), 'Average the two parallel sides.', `(${w} + ${t}) ÷ 2 = ${N((w + t) / 2)}`, `${N((w + t) / 2)} × ${h} = ${N((w + t) * h / 2)}`); }
      case 7: { const W = w + 3, H = h + 3, a = R(2, W - 2), b = R(1, H - 2); return f('Find the area of this L shape.', W * H - (W - a) * (H - b), shape([[0, 0], [W, 0], [W, b], [a, b], [a, H], [0, H]], { e: [W, b, null, null, a, H], flip: [0, 0, 0, 0, 0, 0] }, `L shape ${W} wide and ${H} tall; the foot is ${b} high and the upright is ${a} wide`), 'Split it into two rectangles.', `Bottom strip: ${W} × ${b} = ${W * b}`, `Upright above it: ${a} × ${H - b} = ${a * (H - b)}`, `${W * b} + ${a * (H - b)} = ${W * b + a * (H - b)}`); }
      case 8: { const r = R(3, 15); return { ...f('The area is what number times π?', r * r, circ(r, r + ' cm'), 'The area of a circle is πr².', `${up(r, 2)} = ${r * r}`, `Area = ${r * r}π`), suf: 'π cm²' }; }
      case 9: { const r = R(2, 9), v = 4 * r * r - Math.PI * r * r; return { ...f('A circle fits exactly in a square. Find the shaded area to 1 decimal place.', rd(v, 1), svg(`<path class="fill" d="M65 15h150v150H65z"/><circle class="hole" cx="140" cy="90" r="75"/><path class="line" d="M140 90H215"/>` + T(178, 82, r + ' cm'), `Circle of radius ${r} inside a square`), 'Square minus circle.', `Square: ${up(2 * r, 2)} = ${4 * r * r}`, `Circle: π × ${r * r} ≈ ${N(rd(Math.PI * r * r, 2))}`, `Difference ≈ ${N(rd(v, 1))}`), tol: .051 }; }
      default: { const [d, k] = P2(R, [[90, 4], [60, 6], [120, 3], [45, 8], [180, 2]]); const r = d === 120 || d === 60 ? 6 * R(1, 3) : 4 * R(1, 4); return { ...f(`A sector of a circle has radius ${r} cm and angle ${d}°. Its area is what number times π?`, r * r / k, null, 'What fraction of the full circle is it?', `${d} ÷ 360 = ${fr(1, k)}`, `Full circle: ${r * r}π`, `${r * r}π ÷ ${k} = ${N(r * r / k)}π`), suf: 'π cm²' }; }
    }
  });
  S(4, 'ang', 'Angles', 'A straight line is 180°, a full turn is 360°, a triangle adds to 180° and a quadrilateral to 360°. An n-sided polygon adds to (n − 2) × 180°.', (l, R) => {
    const f = (q, v, fig, h, ...s) => ({ q: q ? say(q) : V('x'), a: v, f: fig, suf: '°', h: [h, s[0]], s }), find = `Find angle ${X}.`;
    switch (l) {
      case 1: { const a = R(4, 14) * 10 + R(0, 5); return f(find, 180 - a, rays([180 - a, a], ['x', a + '°']), 'The two angles make a straight line.', `180 − ${a} = ${180 - a}`); }
      case 2: { const a = R(25, 65), r = Math.PI / 180; return f(find, 90 - a, svg(`<path class="line" d="M80 150H230M80 150V15M80 150L${80 + 140 * Math.cos(a * r)} ${150 - 140 * Math.sin(a * r)}M94 150v-14h-14"/>` + T(80 + 75 * Math.cos(a / 2 * r), 156 - 75 * Math.sin(a / 2 * r), a + '°') + T(80 + 60 * Math.cos((45 + a / 2) * r), 156 - 60 * Math.sin((45 + a / 2) * r), 'x'), 'Right angle split in two'), 'Together they make a right angle.', `90 − ${a} = ${90 - a}`); }
      case 3: { const a = R(35, 75), b = R(35, 70); return f(find, 180 - a - b, shape(triBy(a, b), { v: [a + '°', b + '°', 'x'] }, `Triangle with angles ${a} and ${b}`), 'The three angles add to 180°.', `${a} + ${b} = ${a + b}`, `180 − ${a + b} = ${180 - a - b}`); }
      case 4: { const a = R(35, 72); return f(`The two slanted sides are equal. Find angle ${X}.`, 180 - 2 * a, shape(triBy(a, a), { v: [a + '°', null, 'x'] }, 'Isosceles triangle'), 'Equal sides sit opposite equal angles.', `The other base angle is also ${a}°`, `180 − ${2 * a} = ${180 - 2 * a}`); }
      case 5: { const a = R(80, 130), b = R(70, 120), x = 360 - a - b; return f(find, x, rays([a, b, x], [a + '°', b + '°', 'x'], 1), 'A full turn is 360°.', `${a} + ${b} = ${a + b}`, `360 − ${a + b} = ${x}`); }
      case 6: { const a = R(60, 110), b = R(60, 110), c = R(60, 110); return f(`Three angles of a quadrilateral are ${a}°, ${b}° and ${c}°. Find the fourth.`, 360 - a - b - c, null, 'Cut it into two triangles. What do the angles add to?', `${a} + ${b} + ${c} = ${a + b + c}`, `360 − ${a + b + c} = ${360 - a - b - c}`); }
      case 7: { const a = R(35, 65), b = R(40, 70), [A, B, C] = triBy(a, b), k = 190 / 1.6, px = p => [25 + p[0] * k, 150 - p[1] * k * .95], [p, q, z] = [A, B, C].map(px); return f(find, a + b, svg(`<path class="fill" d="M${p}L${q}L${z}Z"/><path class="line" d="M${q}H255"/>` + T(p[0] + 34, p[1] - 8, a + '°') + T(z[0], z[1] + 38, b + '°') + T(q[0] + 24, q[1] - 12, 'x'), `Triangle with inside angles ${a} and ${b}; x is outside the third corner`), 'Find the inside angle next to x first.', `Third inside angle: 180 − ${a} − ${b} = ${180 - a - b}`, `180 − ${180 - a - b} = ${a + b}`); }
      case 8: { const n = R(5, 12); return f(`What do the inside angles of a ${n}-sided polygon add to?`, (n - 2) * 180, null, 'Cut it into triangles from one corner.', `${n} − 2 = ${n - 2} triangles`, `${n - 2} × 180 = ${N((n - 2) * 180)}`); }
      case 9: { const n = P2(R, [5, 6, 8, 9, 10, 12, 15, 18, 20]); return f(`How big is each inside angle of a regular ${n}-sided polygon?`, 180 - 360 / n, null, 'The outside angles always add to 360°.', `Each outside angle is 360 ÷ ${n} = ${360 / n}`, `180 − ${360 / n} = ${180 - 360 / n}`); }
      default: { const p = R(1, 3), q = R(1, 4), s = 1 + p + q, x = R(12, Math.floor(150 / s)), c = 180 - s * x; return f(`A triangle has angles ${X}, ${poly([p, 0])} and ${poly([q, c])} degrees. Find ${X}.`, x, null, 'Add all three and set them equal to 180.', `${poly([s, c])} = 180`, `${poly([s, 0])} = ${180 - c}`, `${X} = ${x}`); }
    }
  });
  S(4, 'pyt', 'Pythagorean theorem', 'In a right triangle, a² + b² = c², where c is the longest side, opposite the right angle. To find a short side, subtract instead.', (l, R) => {
    const t = TRIPLES[R(0, Math.min(11, 2 + l))], [a, b, c] = R(0, 1) ? t : [t[1], t[0], t[2]], k = Math.max(a, b) / Math.min(a, b) > 3 ? 1 : 0;
    const draw = (e) => shape([[0, 0], [k && a > b ? b * 2.6 : a, 0], [0, k && b > a ? a * 2.6 : b]], { e, right: 0 }, 'Right triangle');
    const f = (q, v, fig, h, ...s) => ({ q: say(q), a: v, f: fig, h: [h, s[0]], s });
    if (l < 4) return f(`Find the length ${X}.`, c, draw([a, 'x', b]), 'x is the longest side, so add the squares.', `${up(a, 2)} + ${up(b, 2)} = ${a * a} + ${b * b} = ${a * a + b * b}`, `${rt(c * c)} = ${c}`);
    if (l < 7) return f(`Find the length ${X}.`, a, draw(['x', c, b]), 'x is a short side, so subtract the squares.', `${up(c, 2)} − ${up(b, 2)} = ${c * c} − ${b * b} = ${a * a}`, `${rt(a * a)} = ${a}`);
    if (l < 9) { const p = R(3, 15), q = R(3, 15), v = Math.hypot(p, q); return { ...f(`Find ${X} to 1 decimal place.`, rd(v, 1), shape([[0, 0], [p, 0], [0, q]], { e: [p, 'x', q], right: 0 }, `Right triangle, legs ${p} and ${q}`), 'Add the squares, then take the root.', `${p * p} + ${q * q} = ${p * p + q * q}`, `${rt(p * p + q * q)} ≈ ${N(rd(v, 1))}`), tol: .051 }; }
    if (l === 9) return f(`A ladder ${c} ft long leans on a wall with its foot ${a} ft from the wall. How high does it reach?`, b, null, 'The ladder is the longest side.', `${up(c, 2)} − ${up(a, 2)} = ${b * b}`, `${rt(b * b)} = ${b} ft`);
    const [p, q, r, z] = P2(R, [[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [4, 4, 7, 9], [2, 6, 9, 11], [6, 6, 7, 11], [3, 4, 12, 13], [2, 5, 14, 15], [2, 10, 11, 15]]), m = R(1, 3);
    return f(`A box measures ${p * m} × ${q * m} × ${r * m}. How long is the diagonal from one corner to the opposite corner?`, z * m, null, 'Pythagoras works with three squares too.', `${(p * m) ** 2} + ${(q * m) ** 2} + ${(r * m) ** 2} = ${(z * m) ** 2}`, `${rt((z * m) ** 2)} = ${z * m}`);
  });
  S(4, 'vol', 'Volume and surface', 'A prism or cylinder is the area of its base times its height. A cone or pyramid is a third of that. A sphere is 4/3 πr³.', (l, R) => {
    const a = R(2, 5 + l), b = R(2, 5 + l), c = R(2, 5 + l), f = (q, v, suf, h, ...s) => ({ q: say(q), a: v, suf, h: [h, s[0]], s }), cu = 'cm³', cp = 'π cm³';
    switch (l) {
      case 1: return f(`Find the volume of a cube with sides of ${a} cm.`, a ** 3, cu, 'Length × width × height.', `${a} × ${a} = ${a * a}`, `${a * a} × ${a} = ${a ** 3}`);
      case 2: return f(`Find the volume of a box ${a} × ${b} × ${c} cm.`, a * b * c, cu, 'Find the area of the floor first.', `${a} × ${b} = ${a * b}`, `${a * b} × ${c} = ${a * b * c}`);
      case 3: return f(`A box has volume ${a * b * c} cm³ and a base of ${a} × ${b} cm. How tall is it?`, c, 'cm', 'Divide the volume by the area of the base.', `${a} × ${b} = ${a * b}`, `${a * b * c} ÷ ${a * b} = ${c}`);
      case 4: return f(`A prism is ${c * 2} cm long. Its ends are triangles with base ${a} cm and height ${b} cm. Find its volume.`, a * b * c, cu, 'Find the area of the triangle first.', `${a} × ${b} ÷ 2 = ${N(a * b / 2)}`, `${N(a * b / 2)} × ${2 * c} = ${a * b * c}`);
      case 5: return f(`A cylinder has radius ${a} cm and height ${b} cm. Its volume is what number times π?`, a * a * b, cp, 'Area of the circle times the height.', `${up(a, 2)} = ${a * a}`, `${a * a} × ${b} = ${a * a * b}`);
      case 6: return f(`A cone has radius ${a} cm and height ${3 * b} cm. Its volume is what number times π?`, a * a * b, cp, 'A cone is a third of its cylinder.', `Cylinder: ${a * a} × ${3 * b} = ${a * a * 3 * b}`, `÷ 3 = ${a * a * b}`);
      case 7: { const r = 3 * R(1, 4); return f(`A sphere has radius ${r} cm. Its volume is what number times π?`, 4 * r ** 3 / 3, cp, `Use ${fr(4, 3)}πr³.`, `${up(r, 3)} = ${r ** 3}`, `${r ** 3} × 4 ÷ 3 = ${N(4 * r ** 3 / 3)}`); }
      case 8: return f(`Find the total surface area of a box ${a} × ${b} × ${c} cm.`, 2 * (a * b + b * c + a * c), 'cm²', 'Six faces, in three matching pairs.', `${a * b} + ${b * c} + ${a * c} = ${a * b + b * c + a * c}`, `Twice that: ${2 * (a * b + b * c + a * c)}`);
      case 9: return f(`A closed cylinder has radius ${a} cm and height ${b} cm. Its surface area is what number times π?`, 2 * a * a + 2 * a * b, 'π cm²', 'Two circles and a rolled-up rectangle.', `Two circles: 2 × ${a * a} = ${2 * a * a}`, `Side: 2 × ${a} × ${b} = ${2 * a * b}`, `Total: ${2 * a * a + 2 * a * b}`);
      default: { const k = R(2, 5), v = R(3, 20); return f(`Every length of a shape with volume ${v} cm³ is multiplied by ${k}. What is the new volume?`, v * k ** 3, cu, 'Volume grows in three directions at once.', `${up(k, 3)} = ${k ** 3}`, `${v} × ${k ** 3} = ${N(v * k ** 3)}`); }
    }
  });
  S(4, 'cord', 'Coordinates and lines', 'Slope is rise over run: the change in y divided by the change in x. A line is y = mx + b, where b is its height at x = 0. Distance is Pythagoras on the two changes.', (l, R) => {
    const r = () => R(-6, 6), f = (q, v, fig, h, ...s) => ({ q: say(q), a: v, f: fig, h: [h, s[0]], s }); let x1 = r(), y1 = r(), x2, y2;
    if (l === 1) { x2 = x1 > 0 ? x1 - R(2, 6) : x1 + R(2, 6); return f('How far apart are the points?', Math.abs(x2 - x1), plot([[x1, y1], [x2, y1]], 1), 'They are at the same height.', `From ${N(Math.min(x1, x2))} to ${N(Math.max(x1, x2))} is ${Math.abs(x2 - x1)}`); }
    if (l === 2) { x2 = r(); if (x2 === x1) x2 = x1 - 3; if ((x1 + x2) % 2) x2 += x2 < 6 ? 1 : -1; if (x1 === x2) x2 += x2 > 0 ? -2 : 2; y2 = r(); return f(`What is the ${X} coordinate of the midpoint?`, (x1 + x2) / 2, plot([[x1, y1], [x2, y2]], 1), `Average the two ${X} values.`, `(${N(x1)} + ${P(x2)}) ÷ 2 = ${N((x1 + x2) / 2)}`); }
    if (l < 6 || l === 9) {
      const run = l > 4 ? R(2, 6) : R(1, 3), rise = l > 4 ? (R(0, 1) ? 1 : -1) * R(1, 7) : run * (l > 3 ? -1 : 1) * R(1, 3); x1 = R(-6, 0); y1 = R(-4, 4); const m = F(rise, run), steps = [`Rise: ${N(y1 + rise)} − ${P(y1)} = ${N(rise)}`, `Run: ${N(x1 + run)} − ${P(x1)} = ${run}`, `Slope = ${show(m)}`], fg = plot([[x1, y1], [x1 + run, y1 + rise]], 1);
      if (l === 9) return f('What is the slope of a line perpendicular to this one?', F(-run, rise), fg, 'Find this slope, then flip it and change its sign.', ...steps, `Flip and change sign: ${show(F(-run, rise))}`);
      return f('Find the slope of the line.', m, fg, 'Rise over run.', ...steps);
    }
    if (l === 6) { const [a, b, c] = P2(R, [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13]]); x1 = -R(1, 4); y1 = -R(1, 5); return f('How far apart are the points?', c, plot([[x1, y1], [x1 + a, y1 + b]], 1), 'Make a right triangle out of the changes.', `Changes: ${a} across and ${b} up`, `${rt(`${a * a} + ${b * b}`)} = ${c}`); }
    const m = (R(0, 1) ? 1 : -1) * R(2, 5), b = R(-9, 9), x = R(1, 6), y = m * x + b;
    if (l === 7) return f(`A line with slope ${N(m)} passes through ${vec([x, y])}. Where does it cross the ${Y} axis?`, b, null, `Put the point into ${Y} = ${V('m')}${X} + ${V('b')}.`, `${N(y)} = ${N(m)} × ${x} + ${V('b')}`, `${V('b')} = ${N(y)} − ${P(m * x)} = ${N(b)}`);
    if (l === 8) { const xb = x + R(1, 4), z = xb + R(2, 6); return f(`A line passes through ${vec([x, y])} and ${vec([xb, m * xb + b])}. What is ${Y} when ${X} = ${z}?`, m * z + b, null, 'Find the slope first.', `Slope = ${N(m * (xb - x))} ÷ ${xb - x} = ${N(m)}`, `From ${X} = ${xb}, go ${z - xb} more: ${N(m * xb + b)} + ${P(m * (z - xb))} = ${N(m * z + b)}`); }
    let p, A2; do { p = [[r(), r()], [r(), r()], [r(), r()]]; A2 = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]); } while (!A2);
    const [u, w] = [[p[1][0] - p[0][0], p[1][1] - p[0][1]], [p[2][0] - p[0][0], p[2][1] - p[0][1]]];
    return f(`Find the area of the triangle with corners ${p.map(vec).join(', ')}.`, Math.abs(A2) / 2, null, 'Measure two sides as steps from the first corner.', `Steps from ${vec(p[0])}: ${vec(u)} and ${vec(w)}`, `${N(u[0])} × ${P(w[1])} − ${P(w[0])} × ${P(u[1])} = ${N(A2)}`, `Half its size: ${N(Math.abs(A2) / 2)}`);
  });

  // ==================== Functions ====================
  S(5, 'fun', 'Functions', 'f(3) means: put 3 wherever you see x. For f(g(3)), work from the inside out. An inverse asks which input gives a certain output.', (l, R) => {
    const a = R(2, 6), b = R(-9, 9), c = R(2, 5), d = R(-6, 6), x = R(l > 3 ? -4 : 1, 6), fx = V('f'), gx = V('g'), f1 = z => a * z + b, g1 = z => c * z + d;
    const f = (q, defs, v, h, ...s) => ({ lead: defs, q, a: v, h: [h, s[0]], s }), D = `${fx}(${X}) = ${poly([a, b])}`, G = `${gx}(${X}) = ${poly([c, d])}`;
    switch (l) {
      case 1: return f(`${fx}(${x})`, D, f1(x), `Swap ${X} for ${x}.`, `${a} × ${x} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${N(f1(x))}`);
      case 2: { const k = [1, d, b]; return f(`${fx}(${x})`, `${fx}(${X}) = ${poly(k)}`, at(k, x), `Swap every ${X} for ${x}.`, `${up(x, 2)} = ${x * x}`, `${x * x} + ${P(d * x)} + ${P(b)} = ${N(at(k, x))}`); }
      case 3: return f(`${fx}(${x}) + ${gx}(${c})`, `${D} and ${G}`, f1(x) + g1(c), 'Work out each one, then add.', `${fx}(${x}) = ${N(f1(x))}`, `${gx}(${c}) = ${N(g1(c))}`, `Total: ${N(f1(x) + g1(c))}`);
      case 4: case 5: return f(`${fx}(${gx}(${N(x)}))`, `${D} and ${G}`, f1(g1(x)), 'Start with the inside function.', `${gx}(${N(x)}) = ${N(g1(x))}`, `${fx}(${N(g1(x))}) = ${N(f1(g1(x)))}`);
      case 6: return f(`${fx}(${X}) = ${N(f1(x))}`, `${D}. Find ${X} when`, x, 'Set the rule equal to the output and solve.', `${poly([a, b])} = ${N(f1(x))}`, `${a}${X} = ${N(a * x)}, so ${X} = ${N(x)}`);
      case 7: return f(`${fx}<sup>−1</sup>(${N(f1(x))})`, D, x, 'Which input gives that output?', `Undo ${b < 0 ? 'subtracting' : 'adding'} ${Math.abs(b)}: ${N(f1(x) - b)}`, `Undo multiplying by ${a}: ${N(x)}`);
      case 8: return f(`${fx}(${fx}(${N(x)}))`, D, f1(f1(x)), 'Feed the output back in.', `${fx}(${N(x)}) = ${N(f1(x))}`, `${fx}(${N(f1(x))}) = ${N(f1(f1(x)))}`);
      case 9: { const z = R(-6, 8), k = R(0, 3), lo = z < k, v = lo ? z * z : a * z + b; return f(`${fx}(${N(z)})`, `${fx}(${X}) = ${up(X, 2)} when ${X} &lt; ${k}, and ${poly([a, b])} when ${X} ≥ ${k}`, v, 'Decide which rule applies first.', `${N(z)} is ${lo ? 'less than' : 'at least'} ${k}, so use ${lo ? up(X, 2) : poly([a, b])}`, `= ${N(v)}`); }
      default: { const k = [1, d, 0]; const y = f1(x); return f(`${gx}(${fx}(${N(x)}))`, `${D} and ${gx}(${X}) = ${poly(k)}`, at(k, y), 'Start inside.', `${fx}(${N(x)}) = ${N(y)}`, `${up(P(y), 2)} + ${P(d * y)} = ${N(at(k, y))}`); }
    }
  });
  const EX = { s: { 0: '0', 30: fr(1, 2), 45: fr(rt(2), 2), 60: fr(rt(3), 2), 90: '1' }, t: { 0: '0', 30: fr(rt(3), 3), 45: '1', 60: rt(3) } };
  S(5, 'trig', 'Trigonometry', 'sin is opposite over hypotenuse, cos is adjacent over hypotenuse, tan is opposite over adjacent. In the wider circle, find the angle to the x axis, then fix the sign by quadrant.', (l, R) => {
    const fn = P2(R, ['sin', 'cos', 'tan']);
    if (l < 4) {
      const t = TRIPLES[P2(R, [0, 2, 4, 9, 0, 1])], [o, a, c] = R(0, 1) ? t : [t[1], t[0], t[2]], th = 'θ', p = { sin: [o, c, 'opposite over hypotenuse'], cos: [a, c, 'adjacent over hypotenuse'], tan: [o, a, 'opposite over adjacent'] }[fn];
      return { q: `${fn} ${V(th)}`, lead: 'Give a fraction', a: F(p[0], p[1]), f: shape([[0, 0], [a, 0], [a, o]], { e: [a, o, c], v: [th], right: 1 }, `Right triangle: adjacent ${a}, opposite ${o}, hypotenuse ${c}`), h: [`${fn} is ${p[2]}.`, `The side opposite ${th} is ${o}.`], s: [`${fn} is ${p[2]}`, `= ${fr(p[0], p[1])}${gcd(p[0], p[1]) > 1 ? ` = ${show(F(p[0], p[1]))}` : ''}`] };
    }
    if (l < 9) {
      const base = P2(R, [30, 45, 60]), qd = l < 7 ? 1 : R(2, 4), deg = [0, base, 180 - base, 180 + base, 360 - base][qd], raw = fn === 'sin' ? EX.s[base] : fn === 'cos' ? EX.s[90 - base] : EX.t[base];
      const neg = { sin: qd > 2, cos: qd === 2 || qd === 3, tan: qd === 2 || qd === 4 }[fn], v = (neg ? '−' : '') + raw;
      let pool = fn === 'tan' ? [EX.t[30], EX.t[45], EX.t[60]] : [EX.s[30], EX.s[45], EX.s[60]]; if (l > 6) pool = pool.filter(z => z !== raw).slice(0, 1).flatMap(z => [z, '−' + z]).concat(raw, '−' + raw); else pool.push(fn === 'tan' ? EX.s[30] : EX.s[90]);
      return { q: `${fn} ${deg}°`, ch: shuffle([...new Set([...pool, v])], R), a: v, h: [qd > 1 ? `The angle to the ${X} axis is ${base}°.` : base === 45 ? 'Picture half of a square cut along its diagonal.' : 'Picture half of an equilateral triangle with sides of 2.', qd > 1 ? `In quadrant ${qd}, is ${fn} positive or negative?` : base === 45 ? `The sides are 1, 1 and ${rt(2)}.` : `The sides are 1, ${rt(3)} and 2.`], s: qd > 1 ? [`${fn} ${base}° = ${raw}`, `In quadrant ${qd}, ${fn} is ${neg ? 'negative' : 'positive'}`, `So ${fn} ${deg}° = ${v}`] : [`${fn} ${base}° = ${raw}`] };
    }
    if (l === 9) { const d = P2(R, [30, 45, 60, 90, 120, 135, 150, 210, 225, 240, 270, 300, 330]), r = F(d, 180); return { q: `${d}° = ? π`, lead: 'Convert to radians', a: r, h: ['180° is π radians.', `Divide ${d} by 180.`], s: [`${fr(d, 180)} = ${show(r)}`, `So ${d}° is ${show(r)}π`] }; }
    const t = TRIPLES[P2(R, [0, 2, 4, 6, 9])], [o, a, c] = R(0, 1) ? t : [t[1], t[0], t[2]], q2 = R(0, 1); return { q: `cos ${V('θ')}`, lead: `sin ${V('θ')} = ${fr(o, c)} and ${V('θ')} is ${q2 ? 'between 90° and 180°' : 'between 0° and 90°'}`, a: F(q2 ? -a : a, c), h: ['sin² + cos² = 1, always.', `Draw a triangle with opposite ${o} and hypotenuse ${c}.`], s: [`The adjacent side is ${rt(`${c * c} − ${o * o}`)} = ${a}`, `cos has size ${fr(a, c)}`, q2 ? 'Between 90° and 180° cos is negative' : 'Between 0° and 90° cos is positive'] };
  });
  const shuffle = (a, R) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R(0, i);[a[i], a[j]] = [a[j], a[i]]; } return a; };
  S(5, 'log', 'Logarithms', 'log₂ 8 asks: 2 to what power makes 8? Adding logs multiplies the insides, subtracting divides them, and a power inside comes out in front.', (l, R) => {
    const b = P2(R, l < 3 ? [2, 10, 3] : [2, 3, 4, 5, 10]), e = R(l < 3 ? 1 : 2, b < 4 ? 5 : 3), lg = (z, B = b) => `log<sub>${B}</sub> ${z}`;
    const f = (q, v, h, ...s) => ({ q, a: v, h: [h, s[0]], s });
    if (l < 4) return f(lg(N(b ** e)), e, `${b} to what power makes ${N(b ** e)}?`, `${up(b, e)} = ${N(b ** e)}`, `So the log is ${e}`);
    if (l === 4) return f(lg(fr(1, b ** e)), -e, 'A result under 1 needs a negative power.', `${up(b, -e)} = ${fr(1, b ** e)}`, `So the log is ${N(-e)}`);
    if (l === 5) return { ...f(`${up(b, X)} = ${N(b ** e)}`, e, 'Write the right side as a power too.', `${N(b ** e)} = ${up(b, e)}`, `${X} = ${e}`), pre: X + ' =' };
    if (l === 6) return { ...f(`${lg(X)} = ${e}`, b ** e, 'Rewrite it as a power.', `${X} = ${up(b, e)}`, `= ${N(b ** e)}`), pre: X + ' =' };
    if (l === 7) { const [B, p, q] = P2(R, [[6, 4, 9], [10, 4, 25], [10, 2, 50], [12, 9, 16], [6, 2, 18], [10, 20, 5], [2, 6.4, 5], [6, 12, 3], [15, 9, 25], [10, 8, 125]]), v = Math.round(Math.log(p * q) / Math.log(B)); return f(`${lg(N(p), B)} + ${lg(q, B)}`, v, 'Adding logs multiplies what is inside.', `= ${lg(N(p * q), B)}`, `${up(B, v)} = ${N(p * q)}, so the answer is ${v}`); }
    if (l === 8) { const k = P2(R, [3, 5, 6, 7, 11].filter(z => z !== b)); return f(`${lg(N(k * b ** e))} − ${lg(k)}`, e, 'Subtracting logs divides what is inside.', `= ${lg(N(b ** e))}`, `= ${e}`); }
    if (l === 9) { const n = R(4, 20); return f(lg(up(b ** e, n)), e * n, 'The power inside can come out in front.', `= ${n} × ${lg(N(b ** e))}`, `= ${n} × ${e} = ${e * n}`); }
    const B = P2(R, [2, 3, 5]); let p = R(2, B < 3 ? 5 : B < 5 ? 4 : 3), q; do q = R(1, B < 3 ? 6 : B < 5 ? 5 : 4); while (gcd(p, q) > 1); return f(lg(N(B ** q), N(B ** p)), F(q, p), `Both numbers are powers of ${B}.`, `${N(B ** p)} = ${up(B, p)} and ${N(B ** q)} = ${up(B, q)}`, `The log is ${show(F(q, p))}`);
  });

  // ==================== Calculus ====================
  S(6, 'der', 'Derivatives', 'The derivative is the slope at a point. Bring the power down in front and lower it by one. For a function inside a function, multiply by the derivative of the inside.', (l, R) => {
    const fx = V('f'), x = R(l > 4 ? -3 : 1, 4) || 2, a = R(2, 6), b = R(-9, 9), c = R(-9, 9), run = (k, h = 'Bring each power down in front, then lower it by one.') => ({ lead: `${fx}(${X}) = ${poly(k)}`, q: `${fx}′(${N(x)})`, a: at(diff(k), x), h: [h, `${fx}′(${X}) = ${poly(diff(k))}`], s: [`${fx}′(${X}) = ${poly(diff(k))}`, `At ${X} = ${N(x)}: ${N(at(diff(k), x))}`] });
    switch (l) {
      case 1: return run([a, b], 'A straight line has the same slope everywhere.');
      case 2: return run([1, 0, b]);
      case 3: return run([a, b, c]);
      case 4: return run([1, b, 0, c]);
      case 5: { const k = Array(R(4, 5)).fill(0); k[0] = R(1, 3); k.push(b, c); return run(k); }
      case 6: { const k = [1, a + b, a * b]; return { ...run(k, 'Multiply out first, or use the product rule.'), lead: `${fx}(${X}) = (${poly([1, a])})(${poly([1, b])})` }; }
      case 7: case 8: { const n = l - 5, u = a * x + c, v = n * a * u ** (n - 1), inn = poly([a, c]), out = `${n} × ${a} × ${n === 2 ? `(${inn})` : `(${inn})<sup>${n - 1}</sup>`}`; return { lead: `${fx}(${X}) = (${inn})<sup>${n}</sup>`, q: `${fx}′(${N(x)})`, a: v, h: ['Differentiate the outside, then multiply by the derivative of the inside.', `The inside, ${inn}, has derivative ${a}.`], s: [`${fx}′(${X}) = ${out}`, `At ${X} = ${N(x)} the inside is ${N(u)}`, `= ${N(v)}`] }; }
      case 9: { const h = R(-8, 8) || 3, k = [a, -2 * a * h, c]; return { lead: `${fx}(${X}) = ${poly(k)}`, q: say(`At what ${X} is the curve flat?`), pre: X + ' =', a: h, h: [`Flat means ${fx}′(${X}) = 0.`, `${fx}′(${X}) = ${poly(diff(k))}`], s: [`${fx}′(${X}) = ${poly(diff(k))}`, `Set it to 0: ${2 * a}${X} = ${N(2 * a * h)}`, `${X} = ${N(h)}`] }; }
      default: { let q = R(1, 6); if (x + q === 0) q++; const n = a * q - b, d = (x + q) ** 2; return { lead: `${fx}(${X}) = ${fr(poly([a, b]), poly([1, q]))}`, q: `${fx}′(${N(x)})`, a: F(n, d), h: ['Quotient rule: bottom × top′ − top × bottom′, all over bottom².', `Top′ is ${a} and bottom′ is 1.`], s: [`${fx}′(${X}) = ${fr(`${a}(${poly([1, q])}) − (${poly([a, b])})`, `(${poly([1, q])})<sup>2</sup>`)}`, `= ${fr(n, `(${poly([1, q])})<sup>2</sup>`)}`, `At ${X} = ${N(x)}: ${show(F(n, d))}`] }; }
    }
  });
  const antiAt = (k, x) => { let n = 0, d = 1; const top = k.length; k.forEach((c, i) => { const e = top - i, p = c * x ** e; n = n * e + p * d; d *= e; const g = gcd(n, d) || 1; n /= g; d /= g; }); return [n, d]; };
  const antiTxt = k => { const top = k.length; let o = ''; k.forEach((c, i) => { if (!c) return; const e = top - i, v = F(Math.abs(c), e); o += o ? (c < 0 ? ' − ' : ' + ') : c < 0 ? '−' : ''; o += (v === 1 ? '' : show(v)) + (e > 1 ? up(X, e) : X); }); return o; };
  S(6, 'int', 'Integrals', 'An integral adds up area under a curve. Raise each power by one and divide by the new power, then subtract the value at the bottom limit from the value at the top.', (l, R) => {
    const I = (k, p, q, extra = {}) => { const [n1, d1] = antiAt(k, q), [n0, d0] = antiAt(k, p), A = F(n1, d1), B = F(n0, d0), v = F(n1 * d0 - n0 * d1, d1 * d0); return { q: `<span class="int"><span>∫</span><span class="lim"><b>${N(q)}</b><b>${N(p)}</b></span></span>${k.filter(Boolean).length > 1 ? `(${poly(k)})` : poly(k)} ${V('d')}${X}`, a: v, h: ['Raise each power by one and divide by the new power.', `The antiderivative is ${antiTxt(k)}.`], s: [`Antiderivative: ${antiTxt(k)}`, `At ${N(q)}: ${show(A)}. At ${N(p)}: ${show(B)}`, `Subtract: ${show(v)}`], ...extra }; };
    const a = R(1, 5), b = R(1, 6), c = R(-5, 5);
    switch (l) {
      case 1: return I([R(2, 9)], 0, R(2, 9));
      case 2: return I([2 * a, 0], 0, b);
      case 3: return I([2 * a, b], R(0, 2), R(3, 5));
      case 4: return I([1, 0, 0], 0, 3 * R(1, 3));
      case 5: return I([3 * a, 0, b], 0, R(1, 4));
      case 6: return I([3, 2 * c, b], R(0, 1), R(2, 4));
      case 7: return I([3 * R(1, 3), 2 * c, b], -R(1, 3), R(1, 3));
      case 8: return I([4, 0, a, c], 0, R(1, 3));
      case 9: { const k = R(1, 6), v = F(k ** 3, 6); return { q: say(`Find the area between ${Y} = ${poly([k, 0])} and ${Y} = ${up(X, 2)}.`), a: v, h: ['Where do they cross? Those are your limits.', `They cross at 0 and ${k}.`], s: [`They cross at ${X} = 0 and ${X} = ${k}`, `Integrate ${poly([k, 0])} − ${up(X, 2)} from 0 to ${k}`, `${fr(k ** 3, 2)} − ${fr(k ** 3, 3)} = ${show(v)}`] }; }
      default: { const q = R(2, 6), K = [3 * a, 0, c], [n, d] = antiAt(K, q), v = F(n, d * q); return { q: say(`Find the average value of ${poly(K)} from ${X} = 0 to ${X} = ${q}.`), a: v, h: ['Integrate, then divide by the width.', `The antiderivative is ${antiTxt(K)}.`], s: [`The integral from 0 to ${q} is ${show(F(n, d))}`, `Divide by ${q}: ${show(v)}`] }; }
    }
  });
  S(6, 'lim', 'Limits', 'Try plugging the number in. If you get 0/0, factor and cancel, then plug in again. As x grows without end, only the highest powers matter.', (l, R) => {
    const a = R(1, 9), b = R(-9, 9), lim = (to, e) => `<span class="limt"><span>lim</span><span>${X} → ${to}</span></span> ${e}`, f = (q, v, h, ...s) => ({ q, a: v, h: [h, s[0]], s });
    if (l === 1) { const x = R(-4, 5); return f(lim(N(x), `(${poly([1, a, b])})`), at([1, a, b], x), 'Nothing breaks here, so just plug it in.', `${x * x} + ${P(a * x)} + ${P(b)} = ${N(at([1, a, b], x))}`); }
    if (l < 5) return f(lim(a, fr(`${up(X, 2)} − ${a * a}`, `${X} − ${a}`)), 2 * a, 'Plugging in gives 0/0. Factor the top.', `${up(X, 2)} − ${a * a} = (${X} − ${a})(${X} + ${a})`, `Cancel, leaving ${X} + ${a}, which is ${2 * a}`);
    if (l < 7) { let r = b === a ? b - 1 : b; if (!r) r = -2; if (r === a) r = a + 1; return f(lim(a, fr(poly([1, -(a + r), a * r]), `${X} − ${a}`)), a - r, 'Factor the top. One bracket must match the bottom.', `Top = (${X} − ${a})(${poly([1, -r])})`, `Cancel, then plug in: ${a} − ${P(r)} = ${N(a - r)}`); }
    if (l < 9) { const p = R(2, 9), q = R(2, 9), n = l - 5; const z = Array(n - 1).fill(0); return f(lim('∞', fr(poly([p, ...z, b]), poly([q, ...z, a]))), F(p, q), 'Which terms matter when x is enormous?', `Only ${fr(poly([p, ...z, 0]), poly([q, ...z, 0]))} matters`, `= ${show(F(p, q))}`); }
    if (l === 9) { const p = R(2, 9), q = R(2, 9); return f(lim(0, fr(`sin ${p}${X}`, `${q}${X}`)), F(p, q), `Near 0, sin of a small angle is almost the angle itself.`, `sin ${p}${X} behaves like ${p}${X}`, `${fr(`${p}${X}`, `${q}${X}`)} = ${show(F(p, q))}`); }
    return f(lim(0, fr(`${rt(`${X} + ${a * a}`)} − ${a}`, X)), F(1, 2 * a), 'Multiply top and bottom by the same thing with a plus sign.', `The top becomes ${X} + ${a * a} − ${a * a} = ${X}`, `Cancel ${X}: ${fr(1, `${rt(`${X} + ${a * a}`)} + ${a}`)}`, `At 0: ${fr(1, 2 * a)}`);
  });

  // ==================== Data and chance ====================
  S(7, 'mean', 'Averages and spread', 'Mean: add up and divide by how many. Median: sort, then take the middle. Mode: the most common. Range: biggest minus smallest.', (l, R) => {
    const f = (what, t, v, h, ...s) => ({ lead: what, q: t.map(N).join(', '), a: v, h: [h, s[0]], s }), list = (n, hi) => Array.from({ length: n }, () => R(1, hi)), sum = t => t.reduce((x, y) => x + y, 0), sort = t => t.slice().sort((x, y) => x - y);
    const meanList = (n, hi) => { const t = list(n, hi), m = sum(t) % n; if (m) t[0] += n - m; return t; };
    if (l === 1 || l === 5) { const t = meanList(l === 1 ? 3 : 5, 8 + l * 6), S0 = sum(t); return f('Find the mean', t, S0 / t.length, 'Add them all up first.', `${t.join(' + ')} = ${S0}`, `${S0} ÷ ${t.length} = ${S0 / t.length}`); }
    if (l === 2 || l === 6) { const t = list(l === 2 ? 5 : 6, 30), z = sort(t), k = t.length >> 1, v = l === 2 ? z[k] : (z[k - 1] + z[k]) / 2; return f('Find the median', t, v, 'Put them in order first.', `In order: ${z.join(', ')}`, l === 2 ? `The middle one is ${v}` : `The middle two are ${z[k - 1]} and ${z[k]}, and halfway is ${N(v)}`); }
    if (l === 3) { const t = list(6, 50), v = Math.max(...t) - Math.min(...t); return f('Find the range', t, v, 'Biggest minus smallest.', `${Math.max(...t)} − ${Math.min(...t)} = ${v}`); }
    if (l === 4) { const p = new Set(); while (p.size < 5) p.add(R(1, 20)); const u = [...p], t = shuffle([u[0], u[0], u[0], u[1], u[1], u[2], u[3], u[4]], R); return f('Find the mode', t, u[0], 'Which value shows up most often?', `${u[0]} appears 3 times, more than any other`); }
    if (l === 7) { const n = 4, m = R(8, 25), t = list(n - 1, m).map(z => z + 2), x = m * n - sum(t); return { q: say(`Four numbers have a mean of ${m}. Three of them are ${t.join(', ')}. What is the fourth?`), a: x, h: ['What must the four add up to?', `${m} × 4 = ${m * 4}`], s: [`Total needed: ${m} × 4 = ${m * 4}`, `${t.join(' + ')} = ${sum(t)}`, `${m * 4} − ${sum(t)} = ${N(x)}`] }; }
    if (l === 8) { const p = R(2, 8) * 5, a = R(60, 95), b = R(60, 95), v = (p * a + (100 - p) * b) / 100; return { q: say(`Homework is worth ${p}% and the exam ${100 - p}%. You score ${a} and ${b}. What is your overall score?`), a: rd(v), h: ['Weight each score by its share.', `${N(p / 100)} × ${a} = ${N(p * a / 100)}`], s: [`${N(p / 100)} × ${a} = ${N(p * a / 100)}`, `${N(1 - p / 100)} × ${b} = ${N((100 - p) * b / 100)}`, `Total: ${N(v)}`] }; }
    if (l === 9) { const n = R(4, 9), m = R(10, 30), d = R(1, 4), x = m + d * (n + 1); return { q: say(`${n} numbers have a mean of ${m}. You add ${x} to the list. What is the new mean?`), a: m + d, h: ['Turn the mean back into a total.', `${n} × ${m} = ${n * m}`], s: [`Old total: ${n} × ${m} = ${n * m}`, `New total: ${n * m} + ${x} = ${n * m + x}`, `${n * m + x} ÷ ${n + 1} = ${m + d}`] }; }
    const o = P2(R, [[-2, -1, 0, 1, 2], [-3, -1, 1, 3], [-4, 0, 0, 4], [-4, -2, 0, 2, 4], [-1, -1, 1, 1], [-3, -1, -1, 5]]), k = R(1, 3), m = 12 + R(3, 20), t = shuffle(o.map(z => z * k + m), R), v = sum(o.map(z => (z * k) ** 2)) / o.length;
    return f('Find the population variance', t, v, 'Find the mean, then average the squared distances from it.', `Mean: ${m}`, `Squared distances: ${t.map(z => (z - m) ** 2).join(', ')}`, `Their mean: ${v}`);
  });
  S(7, 'prob', 'Probability', 'Count the ways you want and divide by all the ways. "And" multiplies, and "at least one" is easiest as 1 minus none.', (l, R) => {
    const f = (q, v, h, ...s) => ({ q: say(q), a: v, h: [h, s[0]], s }), r = R(2, 4 + l), b = R(2, 4 + l), n = r + b, bag = `A bag holds ${r} red and ${b} blue marbles.`;
    switch (l) {
      case 1: return f(`${bag} You pick one. What is the chance it is red?`, F(r, n), 'How many marbles are there altogether?', `${r} red out of ${n}`, `= ${show(F(r, n))}`);
      case 2: { const k = R(2, 5), up_ = R(0, 1), c = up_ ? 6 - k : k - 1; return f(`You roll a die. What is the chance of ${up_ ? 'more' : 'less'} than ${k}?`, F(c, 6), 'List the rolls that work.', `${c} of the 6 faces ${c === 1 ? 'works' : 'work'}`, `= ${show(F(c, 6))}`); }
      case 3: { const g = R(2, 6), t = n + g; return f(`A bag holds ${r} red, ${b} blue and ${g} green marbles. What is the chance of not picking green?`, F(n, t), 'Count everything that is not green.', `${n} are not green, out of ${t}`, `= ${show(F(n, t))}`); }
      case 4: { const k = R(2, 5); return f(`You flip ${k} coins. What is the chance that every one is heads?`, F(1, 2 ** k), 'Each coin halves the chance.', `${Array(k).fill(fr(1, 2)).join(' × ')}`, `= ${fr(1, 2 ** k)}`); }
      case 5: { const s0 = R(3, 11), w = 6 - Math.abs(7 - s0); return f(`You roll two dice. What is the chance they add to ${s0}?`, F(w, 36), 'There are 36 equally likely pairs.', `${w} of the 36 pairs add to ${s0}`, `= ${show(F(w, 36))}`); }
      case 6: return f(`${bag} You pick one, put it back and pick again. What is the chance both are red?`, F(r * r, n * n), 'The bag is the same both times.', `${fr(r, n)} × ${fr(r, n)}`, `= ${show(F(r * r, n * n))}`);
      case 7: return f(`${bag} You take two without putting any back. What is the chance both are red?`, F(r * (r - 1), n * (n - 1)), 'The second pick has one marble fewer.', `${fr(r, n)} × ${fr(r - 1, n - 1)}`, `= ${show(F(r * (r - 1), n * (n - 1)))}`);
      case 8: { const k = R(2, 3); return f(`You roll a die ${k} times. What is the chance of at least one six?`, F(6 ** k - 5 ** k, 6 ** k), 'What is the chance of no sixes at all?', `No sixes: ${up(`(${fr(5, 6)})`, k)} = ${fr(5 ** k, 6 ** k)}`, `1 − ${fr(5 ** k, 6 ** k)} = ${fr(6 ** k - 5 ** k, 6 ** k)}`); }
      case 9: { const a = R(5, 20), c = R(5, 20), d = R(2, a); return f(`${a + c} people were asked. ${a} own a dog, and ${d} of those dog owners also own a cat. Pick a dog owner. What is the chance they own a cat?`, F(d, a), 'You already know they own a dog. Who is left to pick from?', `Only the ${a} dog owners count`, `${fr(d, a)}${gcd(d, a) > 1 ? ` = ${show(F(d, a))}` : ''}`); }
      default: { const w = R(3, 12) * 6, k = R(1, 3), c = R(1, 9); return { ...f(`A game costs $${c}. You roll a die and win $${w} if it lands on ${k === 1 ? '6' : k === 2 ? '5 or 6' : '4, 5 or 6'}, otherwise nothing. What is your average gain per game?`, w * k / 6 - c, 'Average winnings minus the cost.', `Average winnings: ${fr(k, 6)} × ${w} = ${w * k / 6}`, `${w * k / 6} − ${c} = ${N(w * k / 6 - c)}`), pre: '$' }; }
    }
  });
  S(7, 'cnt', 'Counting', 'If one choice has m options and the next has n, there are m × n ways. If order does not matter, divide by the number of ways to shuffle what you picked.', (l, R) => {
    const f = (q, v, h, ...s) => ({ q: say(q), a: v, h: [h, s[0]], s }), a = R(2, 6), b = R(2, 6), c = R(2, 5), n = R(5, 6 + (l >> 1)), k = R(2, 3), down = (N0, K) => Array.from({ length: K }, (_, i) => N0 - i).join(' × ');
    const comb = (q, N0, K) => f(q, nCk(N0, K), 'Order does not matter. Count in order, then divide out the repeats.', `In order: ${down(N0, K)} = ${N(fact(N0) / fact(N0 - K))}`, `Each group is counted ${fact(K)} times`, `${N(fact(N0) / fact(N0 - K))} ÷ ${fact(K)} = ${N(nCk(N0, K))}`);
    switch (l) {
      case 1: return f(`You have ${a} shirts and ${b} pairs of pants. How many outfits can you make?`, a * b, 'Every shirt goes with every pair.', `${a} × ${b} = ${a * b}`);
      case 2: return f(`A meal is one of ${a} starters, ${b} mains and ${c} desserts. How many different meals are there?`, a * b * c, 'Multiply the choices.', `${a} × ${b} × ${c} = ${a * b * c}`);
      case 3: { const m = R(3, 7); return f(`In how many orders can ${m} people line up?`, fact(m), 'How many choices for first place? Then second?', `${down(m, m)} = ${N(fact(m))}`); }
      case 4: return f(`${n} runners race. In how many ways can the top ${k} places be filled?`, fact(n) / fact(n - k), 'Fill the places one at a time.', `${down(n, k)} = ${fact(n) / fact(n - k)}`);
      case 5: return comb(`How many ways can you choose ${k} books from ${n}?`, n, k);
      case 6: { const p = R(5, 20); return comb(`${p} people all shake hands with each other once. How many handshakes is that?`, p, 2); }
      case 7: { const [w, m, d] = P2(R, [['BANANA', 6, [3, 2]], ['LEVEL', 5, [2, 2]], ['PEPPER', 6, [3, 2]], ['BALLOON', 7, [2, 2]], ['COFFEE', 6, [2, 2]], ['MAMMAL', 6, [3, 2]], ['CHEESE', 6, [3]], ['PUZZLE', 6, [2]]]), v = fact(m) / d.reduce((x, y) => x * fact(y), 1); return f(`How many ways can you arrange the letters of ${w}?`, v, 'Swapping two identical letters changes nothing.', `${m} letters: ${N(fact(m))} orders`, `Divide by ${d.map(z => `${z}!`).join(' × ')} for the repeats: ${N(v)}`); }
      case 8: { const g = R(4, 7), h = R(4, 7); return f(`From ${g} engineers and ${h} designers, choose 2 of each. How many teams are possible?`, nCk(g, 2) * nCk(h, 2), 'Choose each pair on its own, then multiply.', `Engineers: ${nCk(g, 2)} ways. Designers: ${nCk(h, 2)} ways`, `${nCk(g, 2)} × ${nCk(h, 2)} = ${nCk(g, 2) * nCk(h, 2)}`); }
      case 9: { const x = R(2, 6), y = R(2, 5); return f(`On a grid, you walk ${x} blocks east and ${y} blocks north. How many shortest routes are there?`, nCk(x + y, y), 'Each route is a string of E and N steps.', `Choose which ${y} of the ${x + y} steps go north`, `${down(x + y, y)} ÷ ${fact(y)} = ${nCk(x + y, y)}`); }
      default: { const m = R(5, 9), z = R(2, 3); return f(`How many ${m}-bit binary strings contain exactly ${z} ones?`, nCk(m, z), 'Choose the positions of the ones.', `Choose ${z} of ${m} positions`, `${down(m, z)} ÷ ${fact(z)} = ${nCk(m, z)}`); }
    }
  });

  // ==================== Math for code ====================
  S(8, 'bin', 'Binary and hex', 'Binary places are worth 1, 2, 4, 8, 16 and so on, right to left. One hex digit is exactly four bits, so split binary into fours to convert.', (l, R) => {
    const B = (x, w = 0) => x.toString(2).padStart(w, '0'), H = x => x.toString(16).toUpperCase(), bits = l < 3 ? 4 : l < 5 ? 6 : 8, n = R(2 ** (bits - 2) + 1, 2 ** bits - 1), pw = x => [...B(x)].map((c, i, t) => c === '1' ? 2 ** (t.length - 1 - i) : 0).filter(Boolean);
    const m = t => `<span class="mono">${t}</span>`;
    if (l < 7) {
      if (l % 2) return { q: m(B(n)), lead: 'Binary to decimal', a: n, h: ['Write 1, 2, 4, 8… above the bits, from the right.', `The leftmost 1 is worth ${pw(n)[0]}.`], s: [`Bits that are on: ${pw(n).join(' + ')}`, `= ${n}`] };
      return { q: m(n), lead: 'Decimal to binary', a: B(n), k: 'bin', h: [`What is the biggest power of 2 that fits in ${n}?`, `${n} = ${pw(n).join(' + ')}`], s: [`${n} = ${pw(n).join(' + ')}`, `Put a 1 in each of those places: ${m(B(n))}`] };
    }
    const h = R(17, 255), hi = h >> 4, lo = h & 15;
    if (l === 7) return { q: m('0x' + H(h)), lead: 'Hex to decimal', a: h, h: ['The left digit counts sixteens.', `${H(hi)} is ${hi} and ${H(lo)} is ${lo}.`], s: [`${hi} × 16 = ${hi * 16}`, `${hi * 16} + ${lo} = ${h}`] };
    if (l === 8) return { q: m(h), lead: 'Decimal to hex', a: H(h), k: 'hex', h: ['Divide by 16.', `${h} ÷ 16 is ${hi}, remainder ${lo}.`], s: [`${h} = ${hi} × 16 + ${lo}`, `${hi} is ${H(hi)} and ${lo} is ${H(lo)}: ${m(H(h))}`] };
    if (l === 9) return { q: m(B(h, 8)), lead: 'Binary to hex', a: H(h), k: 'hex', h: ['Split it into two groups of four bits.', `${B(hi, 4)} is ${hi}.`], s: [`${B(hi, 4)} = ${hi} = ${H(hi)}`, `${B(lo, 4)} = ${lo} = ${H(lo)}`, `${m(H(h))}`] };
    const x = R(20, 120), y = R(20, 120), op = P2(R, ['+', 'XOR', 'AND', 'OR']), v = op === '+' ? x + y : op === 'XOR' ? x ^ y : op === 'AND' ? x & y : x | y; return { q: `<span class="sys mono"><span>${B(x, 7)}</span><span>${op} ${B(y, 7)}</span></span>`, lead: 'Answer in binary', a: B(v), k: 'bin', h: [op === '+' ? 'Work right to left. 1 + 1 is 0, carry 1.' : `Work one column at a time. ${{ XOR: 'XOR is 1 when the bits differ.', AND: 'AND is 1 only when both are 1.', OR: 'OR is 1 when either is 1.' }[op]}`, `It has ${B(v).length} digit${B(v).length > 1 ? 's' : ''}.`], s: [`${x} ${op} ${y} = ${v} in decimal`, `In binary: ${m(B(v))}`] };
  });
  S(8, 'mod', 'Modular arithmetic', 'a mod m is what is left after taking away as many m as you can. You can reduce at every step, so big powers stay small.', (l, R) => {
    const m = R(3, 6 + l), a = R(10, 20 + l * 25), md = (x, y) => ((x % y) + y) % y, f = (q, v, h, ...s) => ({ q, a: v, h: [h, s[0]], s });
    if (l < 5) return f(`${a} mod ${m}`, a % m, `What is the biggest multiple of ${m} that fits?`, `${m} × ${Math.floor(a / m)} = ${m * Math.floor(a / m)}`, `${a} − ${m * Math.floor(a / m)} = ${a % m}`);
    if (l === 5) { const h = R(1, 12), k = R(15, 90), v = (h + k) % 12 || 12; return f(say(`A 12-hour clock shows ${h} o'clock. What hour will it show in ${k} hours?`), v, 'Every 12 hours you are back where you began.', `${k} mod 12 = ${k % 12}`, `${h} + ${k % 12} = ${h + k % 12}${h + k % 12 > 12 ? `, which is ${v} on the clock` : ''}`); }
    const b = R(10, 99); if (l === 6) return f(`(${a} + ${b}) mod ${m}`, (a + b) % m, 'Reduce each number first.', `${a} mod ${m} = ${a % m} and ${b} mod ${m} = ${b % m}`, `${a % m} + ${b % m} = ${a % m + b % m}, and mod ${m} that is ${(a + b) % m}`);
    if (l === 7) return f(`(${a} × ${b}) mod ${m}`, a * b % m, 'Reduce before multiplying.', `${a} mod ${m} = ${a % m} and ${b} mod ${m} = ${b % m}`, `${a % m} × ${b % m} = ${(a % m) * (b % m)}, and mod ${m} that is ${a * b % m}`);
    if (l === 8) { const g = R(2, 5), e = R(5, 12), M_ = P2(R, [5, 7, 9, 11, 13]); let v = 1; const s = []; for (let i = 1; i <= e; i++) { v = v * g % M_; if (i === 2 || i === 4 || i === 8 || i === e) s.push(`${up(g, i)} mod ${M_} = ${v}`); } return f(`${up(g, e)} mod ${M_}`, v, 'Square, reduce, repeat.', ...s); }
    if (l === 9) { const k = Math.ceil(a / m); return f(`−${a} mod ${m}`, md(-a, m), `The answer must be from 0 to ${m - 1}.`, `Add enough ${m}s to climb above zero: ${m} × ${k} = ${m * k}`, `${m * k} − ${a} = ${md(-a, m)}`); }
    const p = P2(R, [7, 11, 13, 17]), g = R(2, p - 2); let v = 1; while (g * v % p !== 1) v++; return { ...f(`${g}${X} mod ${p} = 1`, v, `Which multiple of ${g} is one more than a multiple of ${p}?`, `${g} × ${v} = ${g * v}`, `${g * v} = ${p} × ${(g * v - 1) / p} + 1, so ${X} = ${v}`), lead: `Find the smallest positive ${X}`, pre: X + ' =' };
  });
  S(8, 'bool', 'Logic', 'AND needs both, OR needs at least one, NOT flips. XOR is true when the two differ. "If p then q" is false only when p is true and q is false.', (l, R) => {
    const TF = b => b ? 'True' : 'False', p = !!R(0, 1), q = !!R(0, 1), r = !!R(0, 1), v = x => V(x);
    if (l === 9) { const a = R(5, 31), b = R(5, 31), o = P2(R, ['&amp;', '|', '^']), z = o === '|' ? a | b : o === '^' ? a ^ b : a & b, B = x => x.toString(2).padStart(5, '0'); return { q: `<span class="mono">${a} ${o} ${b}</span>`, lead: 'Bitwise, answer in decimal', a: z, h: ['Write both in binary and compare column by column.', `${a} is ${B(a)} and ${b} is ${B(b)}.`], s: [`${B(a)} and ${B(b)}`, `Column by column: ${B(z)}`, `= ${z}`] }; }
    const E = [
      ['p AND q', (p, q) => p && q], ['p OR q', (p, q) => p || q], ['NOT p', p => !p], ['p AND NOT q', (p, q) => p && !q], ['NOT p OR q', (p, q) => !p || q], ['p XOR q', (p, q) => p !== q],
      ['NOT (p AND q)', (p, q) => !(p && q)], ['NOT (p OR q)', (p, q) => !(p || q)], ['if p then q', (p, q) => !p || q],
      ['(p OR q) AND r', (p, q, r) => (p || q) && r], ['p OR (q AND NOT r)', (p, q, r) => p || (q && !r)], ['NOT (p XOR q) AND r', (p, q, r) => p === q && r], ['(p AND q) OR (NOT p AND r)', (p, q, r) => p && q || !p && r], ['if (p OR q) then r', (p, q, r) => !(p || q) || r]];
    const pick = l === 10 ? E[R(9, 13)] : l < 3 ? E[R(0, 2)] : l < 5 ? E[R(3, 5)] : l < 7 ? E[R(6, 8)] : E[R(9, 13)], tx = pick[0].replace(/\b[pqr]\b/g, v), three = /\br\b/.test(pick[0]);
    if (l === 10) { let c = 0; const on = []; for (let i = 0; i < 8; i++) { const t = [i >> 2 & 1, i >> 1 & 1, i & 1].map(Boolean); if (pick[1](...t)) { c++; on.push(t.map(z => z ? 'T' : 'F').join('')); } } return { q: say(`Of the 8 combinations of ${v('p')}, ${v('q')} and ${v('r')}, how many make ${tx} true?`), a: c, h: ['Split it into cases on p.', `Try ${v('p')} true first and count the four rows.`], s: [`True rows (p, q, r): ${on.join(', ')}`, `That is ${c} rows`] }; }
    const z = pick[1](p, q, r), giv = [`${v('p')} is ${TF(p)}`]; if (/\bq\b/.test(pick[0])) giv.push(`${v('q')} is ${TF(q)}`); if (three) giv.push(`${v('r')} is ${TF(r)}`);
    const sub = pick[0].replace(/\bp\b/g, TF(p)).replace(/\bq\b/g, TF(q)).replace(/\br\b/g, TF(r));
    return { q: `<span class="say">${tx}</span>`, lead: giv.join(', '), ch: ['True', 'False'], a: TF(z), h: ['Put the values in, then work from the inside out.', sub], s: [sub, `= ${TF(z)}`] };
  });
  S(8, 'vec', 'Vectors and matrices', 'Dot product: multiply matching parts and add. Matrix times matrix: each entry is a row of the first dotted with a column of the second. A 2 × 2 determinant is ad − bc.', (l, R) => {
    const r = () => R(-5, 6), v = n => Array.from({ length: n }, r), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), dt = (a, b) => a.map((x, i) => `${i ? P(x) : N(x)} × ${P(b[i])}`).join(' + '), f = (q, a, h, ...s) => ({ q, a, h: [h, s[0]], s });
    const a = v(2), b = v(2), A = [v(2), v(2)], M2 = [v(2), v(2)];
    switch (l) {
      case 1: return { ...f(`${vec(a)} + ${vec(b)}`, a[1] + b[1], 'Add matching parts.', `Second parts: ${N(a[1])} + ${P(b[1])} = ${N(a[1] + b[1])}`), lead: 'Give the second part of the result' };
      case 2: { const k = R(2, 6); return { ...f(`${k}${vec(a)} − ${vec(b)}`, k * a[0] - b[0], 'Scale first, then subtract.', `${k} × ${P(a[0])} = ${N(k * a[0])}`, `${N(k * a[0])} − ${P(b[0])} = ${N(k * a[0] - b[0])}`), lead: 'Give the first part of the result' }; }
      case 3: return f(`${vec(a)} · ${vec(b)}`, dot(a, b), 'Multiply matching parts, then add.', dt(a, b), `= ${N(dot(a, b))}`);
      case 4: { const p = v(3), q = v(3); return f(`${vec(p)} · ${vec(q)}`, dot(p, q), 'Three products this time.', dt(p, q), `= ${N(dot(p, q))}`); }
      case 5: { const t = TRIPLES[R(0, 7)], s1 = R(0, 1) ? 1 : -1, s2 = R(0, 1) ? 1 : -1; return { ...f(`|${vec([t[0] * s1, t[1] * s2])}|`, t[2], 'Length is Pythagoras on the parts.', `${t[0] ** 2} + ${t[1] ** 2} = ${t[2] ** 2}`, `${rt(t[2] ** 2)} = ${t[2]}`), lead: 'Find the length' }; }
      case 6: { const i = R(0, 1); return { ...f(`${mat(A)}${mat(a.map(x => [x]))}`, dot(A[i], a), `Use only row ${i + 1} of the matrix.`, dt(A[i], a), `= ${N(dot(A[i], a))}`), lead: `Give the ${i ? 'bottom' : 'top'} entry of the result` }; }
      case 7: { const d = A[0][0] * A[1][1] - A[0][1] * A[1][0]; return { ...f(mat(A), d, 'Down-right product minus the other diagonal.', `${N(A[0][0])} × ${P(A[1][1])} − ${P(A[0][1])} × ${P(A[1][0])}`, `= ${N(d)}`), lead: 'Find the determinant' }; }
      case 8: { const i = R(0, 1), j = R(0, 1), col = [M2[0][j], M2[1][j]]; return { ...f(`${mat(A)}${mat(M2)}`, dot(A[i], col), `Row ${i + 1} of the first, column ${j + 1} of the second.`, dt(A[i], col), `= ${N(dot(A[i], col))}`), lead: `Give the entry in row ${i + 1}, column ${j + 1}` }; }
      case 9: { const p = v(3), q = v(3), i = R(0, 2), j = (i + 1) % 3, k = (i + 2) % 3, z = p[j] * q[k] - p[k] * q[j]; return { ...f(`${vec(p)} × ${vec(q)}`, z, 'Cover up that part and cross-multiply the other two.', `${N(p[j])} × ${P(q[k])} − ${P(p[k])} × ${P(q[j])}`, `= ${N(z)}`), lead: `Cross product: give the ${['first', 'second', 'third'][i]} part` }; }
      default: { const s0 = () => R(-3, 4), m = [0, 1, 2].map(() => [s0(), s0(), s0()]), mn = (x, y) => m[1][x] * m[2][y] - m[1][y] * m[2][x], c = [mn(1, 2), mn(0, 2), mn(0, 1)], d = m[0][0] * c[0] - m[0][1] * c[1] + m[0][2] * c[2]; return { ...f(mat(m), d, 'Expand along the top row with signs +, −, +.', `Small determinants: ${c.map(N).join(', ')}`, `${N(m[0][0])} × ${P(c[0])} − ${P(m[0][1])} × ${P(c[1])} + ${P(m[0][2])} × ${P(c[2])}`, `= ${N(d)}`), lead: 'Find the determinant' }; }
    }
  });
  S(8, 'loop', 'Counting loops', 'range(a, b) runs b − a times and never reaches b. Nested loops multiply. When the inner loop depends on the outer one, add up the runs.', (l, R) => {
    const n = R(4, 6 + l * 2), m = R(3, 8), a = R(1, 9), f = (t, ask, v, h, ...s) => ({ q: code(t), lead: ask, a: v, h: [h, s[0]], s }), C = 'What does it print?', wrap = (loops, add = '1') => { let o = 'total = 0\n'; loops.forEach((x, i) => o += '    '.repeat(i) + x + '\n'); return o + '    '.repeat(loops.length) + `total += ${add}\nprint(total)`; };
    switch (l) {
      case 1: return f(wrap([`for i in range(${n}):`]), C, n, 'How many times does the loop body run?', `range(${n}) goes 0 to ${n - 1}, which is ${n} values`);
      case 2: return f(wrap([`for i in range(${a}, ${a + n}):`]), C, n, 'The end value is not included.', `${a + n} − ${a} = ${n}`);
      case 3: { const st = R(2, 5), e = n * 3, v = Math.ceil(e / st); return f(wrap([`for i in range(0, ${e}, ${st}):`]), C, v, `It jumps by ${st} each time and stops before ${e}.`, `The last value is ${(v - 1) * st}`, `That makes ${v} values`); }
      case 4: return f(wrap([`for i in range(${n}):`, `for j in range(${m}):`]), C, n * m, 'The inner loop runs in full for every outer step.', `${n} × ${m} = ${n * m}`);
      case 5: return f(wrap([`for i in range(${n}):`, 'for j in range(i):']), C, n * (n - 1) / 2, 'How many inner steps when i is 0? 1? 2?', `0 + 1 + 2 + … + ${n - 1}`, `${n - 1} × ${n} ÷ 2 = ${n * (n - 1) / 2}`);
      case 6: return f(wrap([`for i in range(1, ${n + 1}):`], 'i'), C, n * (n + 1) / 2, 'It adds the values, not 1 each time.', `1 + 2 + … + ${n}`, `${n} × ${n + 1} ÷ 2 = ${n * (n + 1) / 2}`);
      case 7: { const N0 = R(20, 2000); let c = 0, x = N0; const t = [x]; while (x > 1) { x = Math.floor(x / 2); c++; t.push(x); } return f(`n = ${N0}\nsteps = 0\nwhile n &gt; 1:\n    n = n // 2\n    steps += 1\nprint(steps)`, C, c, 'Which power of 2 is just below n?', `${t.join(', ')}`, `That takes ${c} steps`); }
      case 8: { const k = R(2, 5), c = Math.floor((n * 2 - 1) / k), v = k * c * (c + 1) / 2; return f(`total = 0\nfor i in range(${n * 2}):\n    if i % ${k} == 0:\n        total += i\nprint(total)`, C, v, `Only multiples of ${k} are added.`, `The largest one is ${c * k}`, `${k} × (1 + 2 + … + ${c}) = ${v}`); }
      case 9: { const e = R(4, 9); return f(`total = 0\ni = 1\nwhile i &lt; ${2 ** e}:\n    for j in range(i):\n        total += 1\n    i = i * 2\nprint(total)`, C, 2 ** e - 1, 'The inner loop runs 1, 2, 4, 8… times.', `1 + 2 + 4 + … + ${2 ** (e - 1)}`, `= ${2 ** e} − 1 = ${2 ** e - 1}`); }
      default: { const k = R(6, 12), t = [0, 1]; while (t.length <= k) t.push(t[t.length - 1] + t[t.length - 2]); return f(`def f(n):\n    if n &lt; 2:\n        return n\n    return f(n - 1) + f(n - 2)\nprint(f(${k}))`, C, t[k], 'Build it from the bottom: f(0), f(1), f(2)…', `${t.join(', ')}`, `f(${k}) = ${t[k]}`); }
    }
  });

  // ---------- public api ----------
  const BY = Object.fromEntries(SK.map(s => [s.id, s]));
  const rng = seed => { let t = seed >>> 0; const r = () => { t = t + 0x6D2B79F5 | 0; let x = Math.imul(t ^ t >>> 15, 1 | t); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; return (a, b) => a + Math.floor(r() * (b - a + 1)); };
  // The same (skill, level, seed) always rebuilds the same problem, so a missed one can come back later.
  const make = (id, level, seed) => { const q = BY[id].gen(level, rng(seed)); return { ...q, id, level, seed, shown: q.pre === '$' && q.a % 1 ? N(q.a).replace(/\d+$/, z => z.padEnd(2, '0')) : show(q.a) }; };

  // Returns 'right', 'wrong', 'low' (right value, not lowest terms), 'dec' (needs a decimal) or 'bad' (not a number)
  function check(p, raw) {
    if (p.ch) return String(raw) === String(p.a) ? 'right' : 'wrong';
    let t = String(raw).trim().replace(/[−–—]/g, '-').replace(/^[a-z]\s*=\s*/i, '').replace(/\s*(\/)\s*/g, '$1');
    if (p.k === 'bin') { t = t.replace(/^0b/i, '').replace(/[\s_]/g, ''); return /^[01]+$/.test(t) ? (t.replace(/^0+(?=.)/, '') === p.a ? 'right' : 'wrong') : 'bad'; }
    if (p.k === 'hex') { t = t.replace(/^(0x|#)/i, '').replace(/\s/g, ''); return /^[0-9a-f]+$/i.test(t) ? (t.toUpperCase().replace(/^0+(?=.)/, '') === p.a ? 'right' : 'wrong') : 'bad'; }
    t = t.replace(/[,$%°]/g, '').replace(/\s*(π|pi)$/i, '').trim(); let v, m, slash = false;
    if ((m = t.match(/^(-?)(\d+) +(\d+)\/(\d+)$/))) { v = (m[1] ? -1 : 1) * (+m[2] + m[3] / m[4]); slash = true; }
    else if ((m = t.match(/^(-?\d*\.?\d+)\/(-?\d*\.?\d+)$/))) { v = m[1] / m[2]; slash = true; }
    else if (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(t)) v = +t; else return 'bad';
    if (!isFinite(v)) return 'bad';
    const a = val(p.a), places_ = (t.split('.')[1] || '').length, tol = p.tol || (typeof p.a === 'object' && !slash && places_ > 2 ? .0011 : 1e-9);
    if (Math.abs(v - a) > tol) return 'wrong';
    if (p.k === 'dec' && slash) return 'dec';
    if (p.k === 'low') { const z = t.match(/^(-?\d+)\/(\d+)$/); if (!z || +z[1] !== p.a.n || +z[2] !== p.a.d) return 'low'; }
    return 'right';
  }
  root.TF = { SK, BY, GROUPS, make, check, N, fr, val, rng, isPrime };
})(typeof window === 'undefined' ? globalThis : window);
