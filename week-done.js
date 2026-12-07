/* ============================================================
   THE WEEK, FINISHED — a small celebration. Ticking the last
   unread reading of a week (just the New Testament with "New
   Testament only") plays two moments, one after the other, so
   only one thing moves at a time:

   1. A burst (12 kinds): squares, dashes or outlines burst out of
      the tick box that finished the week. When the week was finished some other
      way, they burst from the top of the weekend "all caught up"
      card instead. Pieces slow to a stop before the screen's
      edges, and before the card's words.
   2. The slip (13 kinds), arriving as the burst ends: a small slip
      of paper just above the tab bar holds the week as 15 squares
      in the reading colors (5 with "New Testament only") and
      "Week 12, read." The squares do a trick.

   Each is picked at random (156 pairs), never the same as last
   time, and each varies a little every time (direction, order,
   count, reach). About three seconds in all; they never cover the
   screen and never block a tap. The year's own celebration is
   much bigger; this stays small on purpose.

   Everything is made of the app's own pieces: squares in the
   three reading inks, ruled lines, ink flashes, and stepped (not smooth)
   motion, like the tick box's e-ink refresh. With Reduce Motion
   there's no burst, and the slip simply shows, still, for a moment.
   ============================================================ */

const WD_SQ = 14, WD_GAP = 4, WD_STEP = WD_SQ + WD_GAP; // the slip's week squares
const WD_INK = 'var(--ink)';
const WD_INKS = ['var(--nt)', 'var(--ot)', 'var(--wis)'];
// ms. handOff: how long before the burst ends the slip arrives. afterTick: the wait after the
// tick, for the tick box's own refresh. afterCard: from the weekend card, the wait for the
// card's own arrival (its refresh, then its title pressing in).
const WD_TIME = { start: 160, hold: 520, least: 1500, out: 110, still: 2400, handOff: 120, afterTick: 300, afterCard: 600 };

const weekDoneWords = week => `Week ${week}, read.`;
const wdPick = (rnd, list) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];

function wdShuffle(rnd, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// The week's squares in an order: by day (Monday's first), by reading, snaking, or at random.
function wdOrder(sq, how, rnd) {
  if (how === 'day') return sq.slice().sort((a, b) => a.c - b.c || a.r - b.r);
  if (how === 'reading') return sq.slice().sort((a, b) => a.r - b.r || a.c - b.c);
  if (how === 'snake') return sq.slice().sort((a, b) => a.c - b.c || (a.c % 2 ? b.r - a.r : a.r - b.r));
  return wdShuffle(rnd, sq);
}

// n points evenly spaced along a line through pts (first and last included).
function wdAlong(pts, n) {
  const segs = pts.slice(1).map((p, i) => ({ a: pts[i], b: p, len: Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]) }));
  const total = segs.reduce((s, g) => s + g.len, 0);
  return Array.from({ length: n }, (_, i) => {
    let d = n > 1 ? total * i / (n - 1) : 0;
    for (let k = 0; k < segs.length; k++) {
      const g = segs[k];
      if (d <= g.len || k === segs.length - 1) {
        const t = g.len ? Math.min(1, d / g.len) : 0;
        return [g.a[0] + (g.b[0] - g.a[0]) * t, g.a[1] + (g.b[1] - g.a[1]) * t];
      }
      d -= g.len;
    }
    return pts[0];
  });
}

// n points on a check mark, one always on its corner so even 5 squares read as a check.
function wdCheckPoints(n) {
  const a = [0, 28], corner = [28, 56], b = [94, -18];
  const short = Math.hypot(28, 28), long = Math.hypot(66, 74);
  const k = Math.max(1, Math.round((n - 1) * short / (short + long))); // steps on the short arm
  return wdAlong([a, corner], k + 1).concat(wdAlong([corner, b], n - k).slice(1));
}

const wdHide = (el, until) => { if (until > 0) el.animate([{ visibility: 'hidden' }, { visibility: 'hidden' }], { duration: until }); };
const wdFlash = (el, at, duration = 100, color = WD_INK) => el.animate([{ background: color }, { background: color }], { duration, delay: at });

/* ---------- On the slip: thirteen tricks for the week's squares ----------
   Each gets { sq: [{ el, r, c, color }], rows, rnd, at } and returns when it's done (ms). */

const SLIP_TRICKS = [
  { id: 'fill', play({ sq, rnd, at }) {
    // The squares start empty and fill one by one, each with a little ink flash, like ticking.
    const order = wdOrder(sq, wdPick(rnd, ['day', 'reading', 'snake', 'random']), rnd);
    const pace = 48 + rnd() * 22;
    const empty = { background: 'transparent', boxShadow: 'inset 0 0 0 1.5px var(--rule)' };
    order.forEach((s, k) => {
      const t = at + k * pace;
      s.el.animate([empty, empty], { duration: t });
      wdFlash(s.el, t, 90);
    });
    return at + order.length * pace + 90;
  } },
  { id: 'wave', play({ sq, rnd, at }) {
    // The days hop up in a wave, Monday to Friday or back (sometimes there and back).
    const rtl = rnd() < 0.5, lift = 5 + Math.round(rnd() * 4), passes = rnd() < 0.4 ? 2 : 1, gap = 65;
    let end = at;
    for (let p = 0; p < passes; p++) {
      sq.forEach(s => {
        const col = rtl !== (p === 1) ? 4 - s.c : s.c;
        const t = at + p * (5 * gap + 120) + col * gap;
        s.el.animate([{ transform: 'none' }, { transform: `translateY(-${lift}px)` }, { transform: 'none' }], { duration: 260, delay: t, easing: 'steps(4, end)' });
        end = Math.max(end, t + 260);
      });
    }
    return end;
  } },
  { id: 'flip', play({ sq, rows, rnd, at }) {
    // Each square flips over to ink and back, in a sweep from one corner.
    const c0 = rnd() < 0.5 ? 0 : 4, r0 = rnd() < 0.5 ? 0 : rows - 1, axis = rnd() < 0.5 ? 'scaleX' : 'scaleY', gap = 55, dur = 420;
    let end = at;
    sq.forEach(s => {
      const t = at + (Math.abs(s.c - c0) + Math.abs(s.r - r0)) * gap;
      const f = (v, bg, offset) => ({ transform: `${axis}(${v})`, background: bg, offset });
      s.el.animate([f(1, s.color, 0), f(0, s.color, 0.24), f(0, WD_INK, 0.25), f(1, WD_INK, 0.5), f(0, WD_INK, 0.74), f(0, s.color, 0.75), f(1, s.color, 1)],
        { duration: dur, delay: t, easing: 'steps(8, end)' });
      end = Math.max(end, t + dur);
    });
    return end;
  } },
  { id: 'check', play({ sq, rnd, at }) {
    // The week's squares fly into a big check mark, flash ink like a tick box, and fly home.
    // It's sized and centered to stay inside the slip's border (one row of 5 has less room).
    const n = sq.length, size = n > 5 ? 0.74 + rnd() * 0.07 : 0.4;
    const pts = wdCheckPoints(n).map(([x, y]) => [x * size, y * size]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const dx0 = (5 * WD_STEP - WD_GAP) / 2 - (Math.min(...xs) + Math.max(...xs)) / 2;
    const dy0 = (n > 5 ? 25 : 7) - (Math.min(...ys) + Math.max(...ys)) / 2;
    const order = rnd() < 0.5 ? wdOrder(sq, 'day', rnd) : wdShuffle(rnd, sq);
    const dur = 1150, half = WD_SQ / 2;
    order.forEach((s, k) => {
      const x = pts[k][0] + dx0 - (s.c * WD_STEP + half), y = pts[k][1] + dy0 - (s.r * WD_STEP + half);
      const there = { transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(.72)` };
      s.el.animate([{ transform: 'none' }, Object.assign({ offset: 0.34 }, there), Object.assign({ offset: 0.78 }, there), { transform: 'none' }],
        { duration: dur, delay: at, easing: 'steps(12, end)' });
      wdFlash(s.el, at + dur * 0.45, 120);
    });
    return at + dur;
  } },
  { id: 'stack', play({ sq, rows, rnd, at }) {
    // The squares drop in and stack up, a column at a time, bottom first.
    const cols = wdPick(rnd, [[0, 1, 2, 3, 4], [4, 3, 2, 1, 0], wdShuffle(rnd, [0, 1, 2, 3, 4])]);
    const fall = 34 + Math.round(rnd() * 18), pace = 46;
    const order = [];
    cols.forEach(c => { for (let r = rows - 1; r >= 0; r--) order.push(sq.find(s => s.c === c && s.r === r)); });
    order.forEach((s, k) => {
      const t = at + k * pace;
      wdHide(s.el, t);
      s.el.animate([{ transform: `translateY(-${fall}px)` }, { transform: 'none' }], { duration: 160, delay: t, easing: 'steps(4, end)' });
      wdFlash(s.el, t + 160, 70);
    });
    return at + order.length * pace + 230;
  } },
  { id: 'spin', play({ sq, rnd, at }) {
    // Each square turns, a step at a time, one after another.
    const dir = rnd() < 0.5 ? 1 : -1, turn = wdPick(rnd, [90, 180]), pace = 42;
    const order = wdOrder(sq, wdPick(rnd, ['day', 'reading', 'random']), rnd);
    const dur = turn === 90 ? 200 : 320;
    order.forEach((s, k) => s.el.animate([{ transform: 'none' }, { transform: `rotate(${dir * turn}deg)` }],
      { duration: dur, delay: at + k * pace, easing: `steps(${turn / 45}, end)` }));
    return at + (order.length - 1) * pace + dur;
  } },
  { id: 'ripple', play({ sq, rows, rnd, at }) {
    // An ink ripple spreads out from one day, sometimes twice.
    const waves = rnd() < 0.45 ? 2 : 1, gap = 85;
    let end = at;
    for (let w = 0; w < waves; w++) {
      const r0 = Math.floor(rnd() * rows), c0 = Math.floor(rnd() * 5), start = at + w * 380;
      sq.forEach(s => {
        const t = start + Math.max(Math.abs(s.r - r0), Math.abs(s.c - c0)) * gap;
        const ink = { background: WD_INK, transform: 'scale(1.18)' };
        s.el.animate([ink, ink], { duration: 95, delay: t });
        end = Math.max(end, t + 95);
      });
    }
    return end;
  } },
  { id: 'shuffle', rowsOnly: true, play({ sq, rnd, at }) {
    // The squares jumble up, then sort themselves back into their readings (twice, quicker).
    const rounds = rnd() < 0.4 ? 2 : 1, dur = rounds > 1 ? 540 : 700;
    let t = at;
    for (let k = 0; k < rounds; k++) {
      const to = wdShuffle(rnd, sq);
      sq.forEach((s, i) => {
        const there = { transform: `translate(${(to[i].c - s.c) * WD_STEP}px, ${(to[i].r - s.r) * WD_STEP}px)` };
        s.el.animate([{ transform: 'none' }, Object.assign({ offset: 0.3 }, there), Object.assign({ offset: 0.7 }, there), { transform: 'none' }],
          { duration: dur, delay: t, easing: `steps(${rounds > 1 ? 6 : 7}, end)` });
      });
      t += dur + 60;
    }
    return t - 60;
  } },
  { id: 'twinkle', play({ sq, rnd, at }) {
    // Squares blink here and there, then the whole week flashes once, like a tick.
    const n = 9 + Math.floor(rnd() * 6), pace = 62;
    for (let k = 0; k < n; k++) wdFlash(wdPick(rnd, sq).el, at + k * pace, 85, rnd() < 0.25 ? 'var(--field)' : WD_INK);
    const all = at + n * pace + 80;
    sq.forEach(s => wdFlash(s.el, all, 120));
    return all + 120;
  } },
  { id: 'dominoes', play({ sq, rnd, at }) {
    // Each reading's row tips over like dominoes, then the week stands back up with an ink flash.
    const rtl = rnd() < 0.5, pace = 70, rowLag = rnd() < 0.5 ? 0 : 55, fall = 140;
    const starts = sq.map(s => at + s.r * rowLag + (rtl ? 4 - s.c : s.c) * pace);
    const up = Math.max(...starts) + fall + 200;
    sq.forEach((s, i) => {
      const t = starts[i], dur = up - t, lie = { transform: `rotate(${rtl ? -90 : 90}deg)` };
      s.el.style.transformOrigin = rtl ? 'left bottom' : 'right bottom';
      s.el.animate([{ transform: 'none', easing: 'steps(2, end)' }, Object.assign({ offset: fall / dur }, lie), Object.assign({ offset: 0.999 }, lie), { transform: 'none' }],
        { duration: dur, delay: t });
      wdFlash(s.el, up, 110);
    });
    return up + 110;
  } },
  { id: 'roll', rowsOnly: true, play({ sq, rnd, at }) {
    // Each day's column rolls through the readings' colors like a reel, and stops back in
    // place with an ink flash, a day at a time.
    const down = rnd() < 0.5, turns = 3 * wdPick(rnd, [2, 3]), pace = 46, lag = 80 + Math.round(rnd() * 30);
    const days = rnd() < 0.5 ? [0, 1, 2, 3, 4] : [4, 3, 2, 1, 0];
    let end = at;
    sq.forEach(s => {
      const t = at + days.indexOf(s.c) * lag;
      const frames = Array.from({ length: turns + 1 }, (_, k) => ({ background: WD_INKS[(((down ? s.r - k : s.r + k) % 3) + 3) % 3] }));
      s.el.animate(frames, { duration: turns * pace, delay: t, easing: `steps(${turns}, end)` });
      wdFlash(s.el, t + turns * pace, 80);
      end = Math.max(end, t + turns * pace + 80);
    });
    return end;
  } },
  { id: 'bloom', play({ sq, rows, rnd, at }) {
    // The squares grow out of nothing, from the middle of the week outward (or from one day).
    const middle = rnd() < 0.65, r0 = middle ? Math.floor(rows / 2) : Math.floor(rnd() * rows), c0 = middle ? 2 : Math.floor(rnd() * 5);
    const pace = 70 + Math.round(rnd() * 20), grow = 210;
    let end = at;
    sq.forEach(s => {
      const t = at + (Math.abs(s.r - r0) + Math.abs(s.c - c0)) * pace;
      s.el.animate([{ transform: 'scale(0)' }, { transform: 'scale(0)' }], { duration: t });
      s.el.animate([{ transform: 'scale(.4)', background: WD_INK }, { transform: 'scale(.8)', background: WD_INK }, { transform: 'scale(1.2)', background: s.color }, { transform: 'none', background: s.color }],
        { duration: grow, delay: t, easing: 'steps(3, end)' });
      end = Math.max(end, t + grow);
    });
    return end;
  } },
  { id: 'strike', play({ sq, rows, rnd, at }) {
    // Each reading's row is crossed off with a ruled ink line, like a list (and stays crossed off).
    const grid = sq[0].el.parentNode, rtl = rnd() < 0.3, draw = 230, lag = 150 + Math.round(rnd() * 40);
    const order = rnd() < 0.7 ? [...Array(rows).keys()] : wdShuffle(rnd, [...Array(rows).keys()]);
    order.forEach((r, k) => {
      const line = h('b', { class: 'wd-strike', style: `top:${r * WD_STEP + WD_SQ / 2 - 1.5}px;left:-5px;width:${5 * WD_STEP - WD_GAP + 10}px;transform-origin:${rtl ? 'right' : 'left'}` });
      grid.append(line);
      line.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: draw, delay: at + k * lag, easing: 'steps(6, end)', fill: 'both' });
    });
    return at + (rows - 1) * lag + draw;
  } },
];

/* ---------- From the box: twelve ways to burst out ----------
   Each gets { bit, move, echo, trace, check, rnd, at, size, lean, card } and returns when
   it's done (ms). bit(width, color, height) makes one piece (a square, or a dash), centered on where they come from; it's hidden
   except while it animates. move(x, y) is the transform for a piece that far from
   there: it slows a piece to a stop before the screen's edges (and, from the weekend
   card, before the card), so nothing is cut off or lands on the card's words.
   size: the tick box's. lean: degrees to tip the one-sided ones to the right, since a
   tick box sits near the screen's left edge (0 from the weekend card, which is centered). */

const wdVis = (frame = {}) => Object.assign({ visibility: 'visible' }, frame);
const wdMove = (x, y, extra = '') => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)${extra}`;
const WD_EDGE = 10; // the closest a piece comes to the screen's edge

// d, or less when it nears room: unchanged up to 60% of room, then easing to a stop at room.
function wdEase(d, room) {
  const knee = room * 0.6;
  return d <= knee ? d : knee + (room - knee) * (1 - Math.exp(-(d - knee) / (room - knee)));
}

// Keeps an offset (dx, dy) from (x, y) inside the given room on each side.
function wdKeepIn(dx, dy, room) {
  const fx = dx < 0 ? -wdEase(-dx, room.left) : wdEase(dx, room.right);
  const fy = dy < 0 ? -wdEase(-dy, room.up) : wdEase(dy, room.down);
  return [fx, fy];
}

const BOX_BURSTS = [
  { id: 'burst', fromCard: true, play({ bit, move, rnd, at, lean }) {
    // Squares in the reading colors fly up and out in a fan.
    const n = 10 + Math.floor(rnd() * 5), mid = -90 + lean + (rnd() - 0.5) * 30, spread = 130 + rnd() * 40;
    for (let i = 0; i < n; i++) {
      const a = (mid - spread / 2 + i * spread / (n - 1)) * Math.PI / 180;
      const reach = i % 2 ? 70 + rnd() * 20 : 104 + rnd() * 20;
      bit(8, WD_INKS[i % 3]).animate([wdVis({ transform: 'none' }), wdVis({ transform: move(Math.cos(a) * reach, Math.sin(a) * reach) })],
        { duration: 640, delay: at + (i % 4) * 45, easing: 'steps(6, end)' });
    }
    return at + 3 * 45 + 640;
  } },
  { id: 'ring', fromCard: true, play({ bit, move, rnd, at }) {
    // A ring of squares bursts out all around, sometimes with a smaller ring inside it.
    const n = 8 + Math.floor(rnd() * 7), a0 = rnd() * Math.PI * 2, reach = 52 + rnd() * 18, inner = rnd() < 0.5;
    for (let i = 0; i < n; i++) {
      const a = a0 + i * Math.PI * 2 / n;
      bit(8, WD_INKS[i % 3]).animate([wdVis({ transform: 'none' }), wdVis({ transform: move(Math.cos(a) * reach, Math.sin(a) * reach) })],
        { duration: 560, delay: at, easing: 'steps(5, end)' });
      if (inner) {
        const b = a + Math.PI / n;
        bit(5, WD_INK).animate([wdVis({ transform: 'none' }), wdVis({ transform: move(Math.cos(b) * reach * 0.55, Math.sin(b) * reach * 0.55) })],
          { duration: 480, delay: at + 90, easing: 'steps(4, end)' });
      }
    }
    return at + 570;
  } },
  { id: 'fountain', fromCard: true, play({ bit, move, rnd, at, lean }) {
    // Squares shoot up and fall away to either side.
    const n = 9 + Math.floor(rnd() * 5);
    for (let i = 0; i < n; i++) {
      const vx = (rnd() * 2 - 1) * 80 + lean * 1.6, peak = 70 + rnd() * 45, drop = 30 + rnd() * 25;
      const a = 4 * peak + 2 * drop, b = drop - a;
      const frames = [0, 0.2, 0.4, 0.6, 0.8, 1].map(t => wdVis({ transform: move(vx * t, a * t * t + b * t) }));
      bit(i % 3 ? 8 : 6, WD_INKS[i % 3]).animate(frames, { duration: 820, delay: at + i * 28, easing: 'steps(10, end)' });
    }
    return at + (n - 1) * 28 + 820;
  } },
  { id: 'echo', fromCard: false, play({ echo, rnd, at }) {
    // The tick box's own outline ripples out, two to four times, in the reading colors.
    const n = 2 + Math.floor(rnd() * 3), colors = wdShuffle(rnd, WD_INKS), grow = 2.2 + rnd() * 0.8;
    for (let k = 0; k < n; k++) echo(colors[k % 3], grow, at + k * 120);
    return at + (n - 1) * 120 + 480;
  } },
  { id: 'spiral', fromCard: true, play({ bit, move, rnd, at }) {
    // Squares whirl out from the middle like a pinwheel.
    const n = 10 + Math.floor(rnd() * 5), dir = rnd() < 0.5 ? 1 : -1, turns = 0.6 + rnd() * 0.5, a0 = rnd() * Math.PI * 2, reach = 80 + rnd() * 30;
    for (let i = 0; i < n; i++) {
      const ai = a0 + i * Math.PI * 2 / n;
      const frames = [0, 1, 2, 3, 4, 5, 6].map(j => {
        const t = j / 6, th = ai + dir * turns * Math.PI * 2 * t, r = 10 + reach * t;
        return wdVis({ transform: move(Math.cos(th) * r, Math.sin(th) * r) });
      });
      bit(i % 2 ? 6 : 8, WD_INKS[i % 3]).animate(frames, { duration: 700, delay: at + i * 22, easing: 'steps(9, end)' });
    }
    return at + (n - 1) * 22 + 700;
  } },
  { id: 'checks', fromCard: true, play({ check, rnd, at, lean }) {
    // A few small check marks draw themselves around the box and drift up.
    const n = 3 + Math.floor(rnd() * 3), colors = wdShuffle(rnd, WD_INKS);
    for (let k = 0; k < n; k++) {
      const a = (-90 + lean + (k - (n - 1) / 2) * (140 / Math.max(1, n - 1)) + (rnd() - 0.5) * 16) * Math.PI / 180;
      const dist = 40 + rnd() * 22;
      check(colors[k % 3], 20 + Math.round(rnd() * 6), Math.cos(a) * dist, Math.sin(a) * dist, at + k * 110);
    }
    return at + (n - 1) * 110 + 760;
  } },
  { id: 'pop', fromCard: true, play({ bit, move, rnd, at }) {
    // Four ink squares shoot out from the corners and each pops into three colored ones.
    const jitter = () => (rnd() - 0.5) * 30 * Math.PI / 180;
    for (let k = 0; k < 4; k++) {
      const a = (45 + 90 * k) * Math.PI / 180 + jitter(), reach = 38 + rnd() * 12;
      const x = Math.cos(a) * reach, y = Math.sin(a) * reach;
      bit(10, WD_INK).animate([wdVis({ transform: 'none' }), wdVis({ transform: move(x, y) })], { duration: 200, delay: at, easing: 'steps(3, end)' });
      for (let j = 0; j < 3; j++) {
        const b = a + (j - 1) * 35 * Math.PI / 180, more = 26 + rnd() * 14;
        bit(6, WD_INKS[(j + k) % 3]).animate([wdVis({ transform: move(x, y) }), wdVis({ transform: move(x + Math.cos(b) * more, y + Math.sin(b) * more) })],
          { duration: 320, delay: at + 200, easing: 'steps(4, end)' });
      }
    }
    return at + 520;
  } },
  { id: 'streamers', fromCard: true, play({ bit, move, rnd, at, lean }) {
    // Little strings of three squares (one of each reading) fan up from the box.
    const n = 3 + Math.floor(rnd() * 3), fan = 24 + rnd() * 12;
    for (let k = 0; k < n; k++) {
      const a = (-90 + lean + (k - (n - 1) / 2) * (2 * fan / Math.max(1, n - 1)) + (rnd() - 0.5) * 8) * Math.PI / 180;
      const dist = 85 + rnd() * 30;
      WD_INKS.forEach((color, j) => {
        const back = j * 9;
        bit(6, color).animate([wdVis({ transform: move(-Math.cos(a) * back, -Math.sin(a) * back) }), wdVis({ transform: move(Math.cos(a) * (dist - back), Math.sin(a) * (dist - back)) })],
          { duration: 600, delay: at + k * 40 + j * 40, easing: 'steps(7, end)' });
      });
    }
    return at + (n - 1) * 40 + 80 + 600;
  } },
  // Four more in Echo's family, drawn in lines rather than squares.
  { id: 'sparks', fromCard: true, play({ bit, move, rnd, at, size, card }) {
    // Short dashes fly out all around, pointing the way they go (from the card, upward only).
    const n = 12 + Math.floor(rnd() * 5), a0 = rnd() * 360, start = card ? 8 : size / 2 + 6, reach = 38 + rnd() * 16, twice = rnd() < 0.5;
    const volley = (count, offset, long, color, delay) => {
      for (let i = 0; i < count; i++) {
        const deg = card ? -165 + i * 150 / (count - 1) : a0 + offset + i * 360 / count, a = deg * Math.PI / 180;
        const len = i % 2 ? long - 4 : long, out = r => move(Math.cos(a) * r, Math.sin(a) * r, ` rotate(${deg.toFixed(1)}deg)`);
        bit(len, color(i), 2.5).animate([wdVis({ transform: `${out(start)} scaleX(.5)` }), wdVis({ transform: `${out(start + reach * 0.6)} scaleX(1)` }), wdVis({ transform: `${out(start + reach)} scaleX(.4)` })],
          { duration: 520, delay, easing: 'steps(6, end)' });
      }
    };
    volley(n, 0, 14, i => WD_INKS[i % 3], at);
    if (twice) volley(card ? 6 : 8, 180 / n, 10, () => WD_INK, at + 120);
    return at + (twice ? 120 : 0) + 520;
  } },
  { id: 'corners', fromCard: false, play({ echo, rnd, at }) {
    // Just the corners of the box's outline (like a print's crop marks) spread out, two or three times.
    const n = 2 + Math.floor(rnd() * 2), colors = wdShuffle(rnd, WD_INKS), grow = 2.1 + rnd() * 0.7;
    for (let k = 0; k < n; k++) echo(colors[k % 3], grow, at + k * 130, { corners: true });
    return at + (n - 1) * 130 + 480;
  } },
  { id: 'turn', fromCard: false, play({ echo, rnd, at }) {
    // The box's outline grows and turns a quarter turn, two or three times, back and forth.
    const n = 2 + Math.floor(rnd() * 2), colors = wdShuffle(rnd, WD_INKS), grow = 2 + rnd() * 0.6, dir = rnd() < 0.5 ? 1 : -1, sway = rnd() < 0.5;
    for (let k = 0; k < n; k++) echo(colors[k % 3], grow, at + k * 130, { turn: (sway && k % 2 ? -dir : dir) * 90 });
    return at + (n - 1) * 130 + 480;
  } },
  { id: 'trace', fromCard: false, play({ trace, rnd, at }) {
    // Outlines draw themselves around the box, a size bigger each time, like a pen going round it.
    const n = 2 + Math.floor(rnd() * 2), colors = wdShuffle(rnd, WD_INKS), corner = Math.floor(rnd() * 4), dir = rnd() < 0.5 ? 1 : -1;
    for (let k = 0; k < n; k++) trace(colors[k % 3], 1.5 + k * 0.6, at + k * 140, { corner: corner + k, dir: k % 2 ? -dir : dir });
    return at + (n - 1) * 140 + 520;
  } },
];

/* ---------- Choosing ---------- */

// The last pair shown, as { burst, slip } ids, or null. It's kept as "ring+wave" ("+wave" with no burst).
function wdLast() {
  const s = lastWeekCelebration();
  if (typeof s !== 'string' || !s.includes('+')) return null;
  const [burst, slip] = s.split('+');
  return { burst: burst || null, slip };
}

/* A pair to play: { burst, slip }, each picked at random and never the same as last
   time. from: 'box', 'card' or null. There's no burst from nowhere or with Reduce
   Motion (still); from the card, only the ones that suit its edge. */
function pickWeekCelebration({ last = null, from = null, ntOnly = false, still = false, random = Math.random } = {}) {
  const fresh = (list, id) => {
    const pool = list.filter(c => c.id !== id);
    return pool.length ? pool : list;
  };
  const bursts = still || !from ? [] : BOX_BURSTS.filter(b => from === 'box' || b.fromCard);
  const tricks = SLIP_TRICKS.filter(t => !(ntOnly && t.rowsOnly));
  return {
    burst: bursts.length ? wdPick(random, fresh(bursts, last && last.burst)) : null,
    slip: wdPick(random, fresh(tricks, last && last.slip)),
  };
}

/* ---------- Building and playing them ---------- */

function weekDoneSlip(week, ntOnly) {
  const tracks = ntOnly ? ['nt'] : ['nt', 'ot', 'wis'];
  const squares = [];
  tracks.forEach((t, r) => {
    for (let c = 0; c < 5; c++) squares.push(h('i', { class: t, dataset: { r: String(r), c: String(c) }, style: `left:${c * WD_STEP}px;top:${r * WD_STEP}px` }));
  });
  return h('div', { class: 'week-done wd-slip', 'aria-hidden': 'true' },
    h('div', { class: 'wd-grid', style: `width:${5 * WD_STEP - WD_GAP}px;height:${tracks.length * WD_STEP - WD_GAP}px` }, squares),
    h('p', { class: 'wd-words', text: weekDoneWords(week) }));
}

// Just above the tab bar (or the bottom of the screen if there isn't one).
function placeSlip(slip) {
  const bar = document.querySelector('nav.tabs');
  const top = bar ? bar.getBoundingClientRect().top : window.innerHeight;
  slip.style.bottom = `${Math.max(12, window.innerHeight - top + 12)}px`;
}

// Says it for screen readers too (the pieces themselves are hidden from them).
function wdAnnounce(text) {
  let live = document.getElementById('wd-status');
  if (!live) {
    live = h('p', { id: 'wd-status', class: 'sr-only', role: 'status' });
    document.body.append(live);
  }
  live.textContent = '';
  setTimeout(() => { live.textContent = text; }, 60);
}

/* A piece's whole life as one animation, then it's removed: hidden while it waits its
   turn (wait ms), then like an e-ink refresh, a moment of solid ink as it arrives (inkIn
   ms) and again as it clears (inkOut ms), with what's inside it (inner) hidden during
   the ink. Paper is the field color. */
function wdLife(el, total, { wait = 0, inkIn = 0, inkOut = 0, inner = [] } = {}) {
  const w = wait / total, a = (wait + inkIn) / total, b = 1 - inkOut / total;
  const kf = (offset, frame) => Object.assign({ offset }, frame);
  const phases = (gone, during, after) => [
    ...(wait ? [kf(0, gone), kf(w, gone)] : []),
    kf(w, inkIn ? during : after), kf(a, inkIn ? during : after), kf(a, after),
    kf(b, after), kf(b, inkOut ? during : after), kf(1, inkOut ? during : after)];
  const inked = inkIn > 0 || inkOut > 0; // without ink it's only a timer (the sky has no paper of its own)
  const shown = wait ? { visibility: 'visible' } : {};
  const life = el.animate(inked
    ? phases({ visibility: 'hidden', background: WD_INK }, Object.assign({ background: WD_INK }, shown), Object.assign({ background: 'var(--field)' }, shown))
    : [{ opacity: 1 }, { opacity: 1 }], { duration: total });
  if (inked) inner.forEach(x => x.animate(phases({ visibility: 'hidden' }, { visibility: 'hidden' }, { visibility: 'visible' }), { duration: total }));
  life.finished.then(() => el.remove(), () => {});
  return life;
}

// The slip, arriving after wait ms, with its squares doing the trick.
function playOnSlip(week, trick, { ntOnly = false, still = false, random = Math.random, wait = 0 } = {}) {
  const slip = weekDoneSlip(week, ntOnly);
  document.body.append(slip);
  placeSlip(slip);
  const grid = slip.querySelector('.wd-grid'), words = slip.querySelector('.wd-words');
  if (still) {
    wdLife(slip, WD_TIME.still);
    return slip;
  }
  const sq = [...grid.children].map(el => ({ el, r: Number(el.dataset.r), c: Number(el.dataset.c), color: WD_INKS[Number(el.dataset.r)] }));
  const end = trick.play({ sq, rows: ntOnly ? 1 : 3, rnd: random, at: wait + WD_TIME.start }) - wait;
  wdLife(slip, wait + Math.max(end + WD_TIME.hold, WD_TIME.least) + WD_TIME.out, { wait, inkIn: WD_TIME.start - 50, inkOut: WD_TIME.out, inner: [grid, words] });
  return slip;
}

// The burst, from a tick box (kind 'box') or the weekend card's top edge (kind 'card').
// Gives back the layer it plays in (sky) and when it ends (ms).
function playFromBox(burst, rect, { kind = 'box', random = Math.random } = {}) {
  const sky = h('div', { class: 'week-done wd-sky', 'aria-hidden': 'true' });
  document.body.append(sky);
  const card = kind === 'card';
  // From a box, its middle; from the card, just above its top edge (pieces land on its top rule).
  const x = rect.left + rect.width / 2, y = card ? rect.top - 4 : rect.top + rect.height / 2;
  const size = card ? 36 : rect.width;
  const roomFor = half => ({
    left: Math.max(2, x - WD_EDGE - half), right: Math.max(2, window.innerWidth - x - WD_EDGE - half),
    up: Math.max(2, y - WD_EDGE - half), down: card ? 2 : Math.max(2, window.innerHeight - y - WD_EDGE - half),
  });
  const space = roomFor(5); // for the biggest square
  const move = (dx, dy, extra = '') => wdMove(...wdKeepIn(dx, dy, space), extra);
  // A square (or, with a height, a dash) w wide.
  const bit = (w, color, tall = w) => {
    const el = h('i', { class: 'wd-bit', style: `left:${(x - w / 2).toFixed(1)}px;top:${(y - tall / 2).toFixed(1)}px;width:${w}px;height:${tall}px;background:${color}` });
    sky.append(el);
    return el;
  };
  // A square of side s centered on the box (turned deg), slid over so it doesn't pass the screen's edge.
  const around = (s, deg = 0) => {
    const th = deg * Math.PI / 180, ext = s / 2 * (Math.abs(Math.cos(th)) + Math.abs(Math.sin(th)));
    const cx = Math.min(Math.max(WD_EDGE + ext, x), window.innerWidth - WD_EDGE - ext), cy = Math.max(WD_EDGE + ext, y);
    return { left: cx - s / 2, top: cy - s / 2 };
  };
  // The box's outline growing grow times bigger; turned turn degrees as it grows, or just its corners.
  const echo = (color, grow, at, { turn = 0, corners = false } = {}) => {
    const el = h('i', { class: corners ? 'wd-frame' : 'wd-echo', style: corners ? `color:${color}` : `border-color:${color}` });
    if (corners) ['tl', 'tr', 'bl', 'br'].forEach(c => el.append(h('i', { class: `wd-corner ${c}` })));
    sky.append(el);
    const steps = 5;
    const frame = p => {
      const s = size * (1 + (grow - 1) * p), { left, top } = around(s, turn * p);
      return Object.assign({ visibility: 'visible', left: `${left.toFixed(1)}px`, top: `${top.toFixed(1)}px`, width: `${s.toFixed(1)}px`, height: `${s.toFixed(1)}px` },
        turn ? { transform: `rotate(${(turn * p).toFixed(1)}deg)` } : {});
    };
    el.animate(Array.from({ length: steps + 1 }, (_, j) => frame(j / steps)), { duration: 480, delay: at, easing: `steps(${steps}, end)` });
  };
  // An outline grow times the box's size drawing itself around it, from one corner, either way round.
  const trace = (color, grow, at, { corner = 0, dir = 1 } = {}) => {
    const s = size * grow, { left, top } = around(s), w = 2.5, side = s - w;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'wd-trace');
    svg.setAttribute('viewBox', `0 0 ${s.toFixed(1)} ${s.toFixed(1)}`);
    svg.setAttribute('style', `left:${left.toFixed(1)}px;top:${top.toFixed(1)}px;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;stroke:${color};transform:rotate(${(corner % 4) * 90}deg) scaleX(${dir})`);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const o = w / 2, e = o + side;
    path.setAttribute('d', `M${o} ${o}H${e.toFixed(1)}V${e.toFixed(1)}H${o}Z`);
    path.style.strokeDasharray = path.style.strokeDashoffset = (4 * side).toFixed(1);
    svg.append(path);
    sky.append(svg);
    svg.animate([wdVis(), wdVis()], { duration: 520, delay: at });
    path.animate([{ strokeDashoffset: 4 * side }, { strokeDashoffset: 0 }], { duration: 300, delay: at, easing: 'steps(6, end)', fill: 'forwards' });
  };
  const check = (color, s, dx, dy, at) => {
    const keep = roomFor(s / 2);
    keep.up = Math.max(2, keep.up - 18); // it drifts up 18px
    const [fx, fy] = wdKeepIn(dx, dy, keep);
    const mark = icon('check', 'wd-check');
    mark.setAttribute('style', `left:${(x + fx - s / 2).toFixed(1)}px;top:${(y + fy - s / 2).toFixed(1)}px;width:${s}px;height:${s}px;stroke:${color}`);
    sky.append(mark);
    mark.animate([wdVis({ transform: 'none' }), wdVis({ transform: 'none', offset: 0.45 }), wdVis({ transform: 'translateY(-18px)' })], { duration: 760, delay: at, easing: 'steps(8, end)' });
    mark.querySelector('path').animate([{ strokeDashoffset: 24 }, { strokeDashoffset: 0 }], { duration: 200, delay: at, easing: 'steps(4, end)', fill: 'forwards' });
  };
  const end = burst.play({ bit, move, echo, trace, check, rnd: random, at: 0, size, lean: card ? 0 : 25, card });
  wdLife(sky, end + 40);
  return { sky, end };
}

/* Plays the celebration for a finished week: a burst from where it came from, then the
   slip as the burst ends. from: { kind: 'box' | 'card', rect }, or nothing (just the
   slip). With still (Reduce Motion) it's only the slip, still. burst and slip pick one
   by id (for trying them out; burst 'none' for no burst); otherwise they're random.
   Gives back { burst, slip } (the ids played) and the parts on screen. */
function celebrateWeek(week, { ntOnly = false, from = null, still = false, random = Math.random, burst = null, slip = null } = {}) {
  document.querySelectorAll('.week-done').forEach(el => el.remove());
  wdAnnounce(weekDoneWords(week));
  const picked = pickWeekCelebration({ last: wdLast(), from: from && from.kind, ntOnly, still, random });
  const asked = from && BOX_BURSTS.find(b => b.id === burst && (from.kind === 'box' || b.fromCard));
  const choice = {
    burst: !picked.burst || burst === 'none' ? null : asked || picked.burst,
    slip: SLIP_TRICKS.find(t => t.id === slip && !(ntOnly && t.rowsOnly)) || picked.slip,
  };
  saveLastWeekCelebration(`${choice.burst ? choice.burst.id : ''}+${choice.slip.id}`);
  const parts = [];
  let wait = 0;
  if (choice.burst) {
    const played = playFromBox(choice.burst, from.rect, { kind: from.kind, random });
    parts.push(played.sky);
    wait = Math.max(0, played.end - WD_TIME.handOff);
  }
  parts.push(playOnSlip(week, choice.slip, { ntOnly, still, random, wait }));
  return { burst: choice.burst ? choice.burst.id : null, slip: choice.slip.id, parts };
}
