/* The week, finished: the little celebration in week-done.js (a burst, then the slip), and when it plays. */

const wdDone = (...ids) => Object.fromEntries(ids.map(id => [id, { done: true, t: 1 }]));
const BOX = { left: 20, top: 300, right: 56, bottom: 336, width: 36, height: 36 };

// A repeatable "random": the same numbers every run.
function seeded(seed = 1) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

test('week: ticking the last reading of a week is noticed', () => {
  const ids = weekItemIds(2027, 2);
  assertEqual(justFinishedWeek(ids[ids.length - 1], wdDone(...ids)), { year: 2027, week: 2 });
  assertEqual(justFinishedWeek(ids[0], wdDone(...ids)), { year: 2027, week: 2 }, 'whichever reading was the last one left');
  assertEqual(justFinishedWeek(ids[1], wdDone(...ids.slice(1))), null, 'something still unread');
  assertEqual(justFinishedWeek(ids[0], wdDone(...ids.slice(1))), null, 'that reading was just unticked');
  const nt = ids.filter(id => id.endsWith('-nt'));
  assertEqual(nt.length, 5);
  assertEqual(justFinishedWeek(nt[4], wdDone(...nt), ['nt']), { year: 2027, week: 2 }, 'New Testament only: the New Testament is the week');
  assertEqual(justFinishedWeek(nt[4], wdDone(...nt)), null);
  assertEqual(justFinishedWeek(ids.find(id => id.endsWith('-ot')), wdDone(...ids), ['nt']), null, 'an Old Testament tick under New Testament only');
  assertEqual(weekComplete(wdDone(...ids), 2027, 2), true);
  assertEqual(weekComplete(wdDone(...ids), 2027, 3), false);
});

test('week: thirteen tricks for the slip and twelve bursts, 156 pairs', () => {
  assertEqual(SLIP_TRICKS.length, 13);
  assertEqual(BOX_BURSTS.length, 12);
  assertEqual(new Set(SLIP_TRICKS.concat(BOX_BURSTS).map(c => c.id)).size, 25, 'all different');
});

test('week: picking is random, never repeats either half, and fits where it comes from', () => {
  const rnd = seeded(7);
  const bursts = new Set(), slips = new Set();
  let last = null;
  for (let i = 0; i < 400; i++) {
    const c = pickWeekCelebration({ last, from: 'box', random: rnd });
    assert(c.burst && c.slip, 'from a box: a burst and a slip');
    assert(!last || (c.burst.id !== last.burst && c.slip.id !== last.slip), `${c.burst.id}+${c.slip.id} repeats half of ${last && `${last.burst}+${last.slip}`}`);
    bursts.add(c.burst.id);
    slips.add(c.slip.id);
    last = { burst: c.burst.id, slip: c.slip.id };
  }
  assertEqual([bursts.size, slips.size], [12, 13], 'every one comes up');
  for (let i = 0; i < 100; i++) {
    assertEqual(pickWeekCelebration({ from: null, random: rnd }).burst, null, 'with nothing to burst from, just the slip');
    assertEqual(pickWeekCelebration({ from: 'box', still: true, random: rnd }).burst, null, 'with Reduce Motion, just the slip');
    const fromCard = pickWeekCelebration({ from: 'card', random: rnd }).burst;
    assert(fromCard.fromCard, `${fromCard.id} can't come from the card`);
    assert(!pickWeekCelebration({ from: 'box', ntOnly: true, random: rnd }).slip.rowsOnly, 'no shuffling or rolling a single row');
  }
});

test('week: the slip holds the week as squares in the reading colors, and says which week', () => {
  const slip = weekDoneSlip(12, false);
  const squares = [...slip.querySelectorAll('.wd-grid i')];
  assertEqual(squares.length, 15);
  assertEqual(squares.map(s => s.className).join(' '), 'nt nt nt nt nt ot ot ot ot ot wis wis wis wis wis');
  assertEqual(slip.querySelector('.wd-words').textContent, 'Week 12, read.');
  assertEqual(slip.getAttribute('aria-hidden'), 'true', 'screen readers hear it from the status line instead');
  assertEqual(weekDoneSlip(3, true).querySelectorAll('.wd-grid i').length, 5, 'New Testament only: one row');
});

const wdPutAway = async played => {
  played.parts.forEach(p => p.getAnimations({ subtree: true }).forEach(a => a.finish()));
  await new Promise(r => setTimeout(r, 0));
};

// When the slip itself first shows (ms): the end of its hidden wait.
const wdSlipArrives = slip => {
  const life = slip.getAnimations().find(a => a.effect.getKeyframes().some(k => k.visibility));
  if (!life) return 0;
  const frames = life.effect.getKeyframes();
  return frames.find(k => k.visibility === 'visible').computedOffset * life.effect.getComputedTiming().duration;
};

test('week: every pair plays, the slip arriving as the burst ends, then puts itself away', async () => {
  const pairs = [];
  BOX_BURSTS.forEach((b, i) => pairs.push([b.id, SLIP_TRICKS[i % SLIP_TRICKS.length].id]));
  SLIP_TRICKS.forEach((t, i) => pairs.push([BOX_BURSTS[(i + 3) % BOX_BURSTS.length].id, t.id]));
  for (const [burst, slip] of pairs) {
    for (const ntOnly of [false, true]) {
      if (ntOnly && SLIP_TRICKS.find(t => t.id === slip).rowsOnly) continue;
      const played = withStorage({ 'br27.weekDone': '{}' }, () =>
        celebrateWeek(12, { burst, slip, ntOnly, from: { kind: 'box', rect: BOX }, random: seeded(3) }));
      const name = `${burst}+${slip}`;
      assertEqual([played.burst, played.slip], [burst, slip]);
      const [sky, paper] = played.parts;
      assert(sky.classList.contains('wd-sky') && sky.children.length > 0, `${name}: a burst with pieces`);
      assert(paper.classList.contains('wd-slip') && paper.isConnected, `${name}: then the slip`);
      assertEqual(played.parts.length, 2, `${name}: nothing else (the slip says the words)`);
      const burstEnds = sky.getAnimations()[0].effect.getComputedTiming().endTime - 40;
      const arrives = wdSlipArrives(paper);
      assert(Math.abs(arrives - (burstEnds - WD_TIME.handOff)) < 1, `${name}: the slip arrives at ${Math.round(arrives)}ms, as the burst ends (${Math.round(burstEnds)}ms)`);
      const anims = played.parts.flatMap(p => p.getAnimations({ subtree: true }));
      const longest = Math.max(...anims.map(a => a.effect.getComputedTiming().endTime));
      assert(longest <= 3100, `${name} takes ${Math.round(longest)}ms; it should be quick`);
      await wdPutAway(played);
      assert(played.parts.every(p => !p.isConnected), `${name} cleans up after itself`);
    }
  }
});

test('week: the slip waits its turn hidden, and shows nothing of itself until then', async () => {
  const played = withStorage({ 'br27.weekDone': '{}' }, () =>
    celebrateWeek(7, { burst: 'fountain', slip: 'wave', from: { kind: 'box', rect: BOX }, random: seeded(2) }));
  const paper = played.parts[1];
  const arrives = wdSlipArrives(paper);
  assert(arrives > 400, 'it waits for the burst');
  const seek = t => played.parts.forEach(p => p.getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = t; }));
  seek(arrives / 2);
  assertEqual(getComputedStyle(paper).visibility, 'hidden', 'the slip, while it waits');
  [...paper.querySelectorAll('.wd-grid, .wd-words')].forEach(el => assertEqual(getComputedStyle(el).visibility, 'hidden', `its ${el.className}, while it waits`));
  seek(arrives + 300);
  assertEqual(getComputedStyle(paper).visibility, 'visible', 'then it shows');
  await wdPutAway(played);
});

// Takes one off the screen at once (for tests that stay synchronous inside withStorage,
// which puts the saved values back as soon as its callback returns).
const wdClear = played => played.parts.forEach(p => p.remove());

test('week: without a burst the slip comes at once; asked-for ones that can\'t play there are swapped', () => {
  withStorage({ 'br27.weekDone': '{}' }, () => {
    const alone = celebrateWeek(3, { slip: 'flip' });
    assertEqual([alone.burst, alone.parts.length, wdSlipArrives(alone.parts[0])], [null, 1, 0], 'from nowhere');
    wdClear(alone);
    const none = celebrateWeek(3, { burst: 'none', from: { kind: 'box', rect: BOX } });
    assertEqual([none.burst, none.parts.length], [null, 1], '"none" plays just the slip');
    wdClear(none);
    const card = { left: 20, top: 260, right: 360, bottom: 380, width: 340, height: 120 };
    const echo = celebrateWeek(3, { burst: 'echo', from: { kind: 'card', rect: card }, random: seeded(5) });
    assert(echo.burst && echo.burst !== 'echo', `Echo can't come from the card, so another burst plays (${echo.burst})`);
    wdClear(echo);
    const shuffle = celebrateWeek(3, { slip: 'shuffle', ntOnly: true, random: seeded(5) });
    assert(shuffle.slip !== 'shuffle', 'no shuffling a single row, even by name');
    wdClear(shuffle);
  });
});

test('week: the last pair shown is remembered, and neither half comes straight back', () => {
  withStorage({ 'br27.weekDone': '{}' }, () => {
    let last = null;
    for (let i = 0; i < 30; i++) {
      const p = celebrateWeek(9, { from: { kind: 'box', rect: BOX }, random: seeded(i + 1) });
      assertEqual(lastWeekCelebration(), `${p.burst}+${p.slip}`);
      assert(!last || (p.burst !== last.burst && p.slip !== last.slip), `${p.burst}+${p.slip} right after ${last && `${last.burst}+${last.slip}`}`);
      last = p;
      wdClear(p);
    }
  });
});

// Every place a burst's pieces reach, as boxes in screen pixels (at each keyframe; the
// stepped motion only ever lands between them).
function wdReach(sky) {
  const boxes = [];
  const px = v => parseFloat(v) || 0;
  sky.querySelectorAll('.wd-bit').forEach(el => {
    const w = px(el.style.width), tall = px(el.style.height);
    const cx = px(el.style.left) + w / 2, cy = px(el.style.top) + tall / 2;
    el.getAnimations().forEach(a => a.effect.getKeyframes().forEach(k => {
      const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(k.transform || '');
      const x = m ? Number(m[1]) : 0, y = m ? Number(m[2]) : 0;
      // A turned dash could point any way: allow its full length both ways.
      const hx = /rotate/.test(k.transform || '') ? Math.max(w, tall) / 2 : w / 2, hy = /rotate/.test(k.transform || '') ? hx : tall / 2;
      boxes.push({ left: cx + x - hx, top: cy + y - hy, right: cx + x + hx, bottom: cy + y + hy });
    }));
  });
  sky.querySelectorAll('.wd-echo, .wd-frame').forEach(el => el.getAnimations().forEach(a => a.effect.getKeyframes().forEach(k => {
    const s = px(k.width), turn = /rotate\((-?[\d.]+)deg\)/.exec(k.transform || ''), th = turn ? Number(turn[1]) * Math.PI / 180 : 0;
    const grow = (s / 2) * (Math.abs(Math.cos(th)) + Math.abs(Math.sin(th)) - 1); // how far a turned square reaches past its own box
    boxes.push({ left: px(k.left) - grow, top: px(k.top) - grow, right: px(k.left) + s + grow, bottom: px(k.top) + px(k.height) + grow });
  })));
  sky.querySelectorAll('.wd-trace').forEach(el => {
    const left = px(el.style.left), top = px(el.style.top), s = px(el.style.width);
    boxes.push({ left, top, right: left + s, bottom: top + s });
  });
  sky.querySelectorAll('.wd-check').forEach(el => {
    const left = px(el.style.left), top = px(el.style.top), size = px(el.style.width);
    boxes.push({ left, top: top - 18, right: left + size, bottom: top + size }); // it drifts up 18px
  });
  return boxes;
}

test('week: bursts from a tick box by the screen edge stay on the screen', async () => {
  for (const c of BOX_BURSTS) {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const played = withStorage({ 'br27.weekDone': '{}' }, () =>
        celebrateWeek(12, { burst: c.id, from: { kind: 'box', rect: BOX }, random: seeded(seed) }));
      const reach = wdReach(played.parts[0]);
      assert(reach.length > 0, `${c.id} has pieces`);
      reach.forEach(b => assert(b.left >= 0 && b.top >= 0 && b.right <= window.innerWidth,
        `${c.id} (seed ${seed}) goes off the screen: ${Object.values(b).map(Math.round).join(', ')}`));
      await wdPutAway(played);
    }
  }
});

test('week: from the weekend card, the pieces stay above its words', async () => {
  const card = { left: 20, top: 260, right: 360, bottom: 380, width: 340, height: 120 };
  for (const c of BOX_BURSTS.filter(b => b.fromCard)) {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const played = withStorage({ 'br27.weekDone': '{}' }, () =>
        celebrateWeek(12, { burst: c.id, from: { kind: 'card', rect: card }, random: seeded(seed) }));
      assertEqual(played.burst, c.id);
      wdReach(played.parts[0]).forEach(b => assert(b.bottom <= card.top + 4,
        `${c.id} (seed ${seed}) lands on the card: its bottom at ${Math.round(b.bottom)}`));
      await wdPutAway(played);
    }
  }
});

test('week: the big check mark stays inside its slip', async () => {
  // In the slip: 12px padding around the grid; with one row the 22px-tall words set its height.
  for (const ntOnly of [false, true]) {
    const rows = ntOnly ? 1 : 3, gridH = rows * WD_STEP - WD_GAP, contentH = Math.max(gridH, 22);
    const inside = { top: -12 - (contentH - gridH) / 2, bottom: gridH + 12 + (contentH - gridH) / 2, left: -14 };
    for (const seed of [1, 2, 3, 4, 5]) {
      const played = withStorage({ 'br27.weekDone': '{}' }, () => celebrateWeek(12, { slip: 'check', ntOnly, random: seeded(seed) }));
      played.parts[0].querySelectorAll('.wd-grid i').forEach(el => {
        const move = el.getAnimations().find(a => a.effect.getKeyframes().some(k => /translate/.test(k.transform || '')));
        const there = move.effect.getKeyframes().find(k => /translate/.test(k.transform));
        const [x, y] = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(there.transform).slice(1).map(Number);
        const cx = Number(el.dataset.c) * WD_STEP + WD_SQ / 2 + x, cy = Number(el.dataset.r) * WD_STEP + WD_SQ / 2 + y, half = WD_SQ * 0.72 / 2;
        assert(cy - half >= inside.top && cy + half <= inside.bottom && cx - half >= inside.left,
          `${ntOnly ? 'one row' : 'three rows'} (seed ${seed}): a square at ${Math.round(cx)}, ${Math.round(cy)} crosses the slip's edge`);
      });
      await wdPutAway(played);
    }
  }
});

test('week: crossed off, each reading\'s row gets a line through it, drawn in after the slip arrives', async () => {
  for (const ntOnly of [false, true]) {
    const played = withStorage({ 'br27.weekDone': '{}' }, () =>
      celebrateWeek(12, { burst: 'ring', slip: 'strike', ntOnly, from: { kind: 'box', rect: BOX }, random: seeded(4) }));
    const paper = played.parts[1], lines = [...paper.querySelectorAll('.wd-grid .wd-strike')];
    assertEqual(lines.length, ntOnly ? 1 : 3, 'a line a row');
    assertEqual(paper.querySelectorAll('.wd-grid i').length, ntOnly ? 5 : 15, 'and the squares are still all there');
    const arrives = wdSlipArrives(paper);
    lines.forEach(l => {
      const draw = l.getAnimations()[0];
      assert(draw.effect.getComputedTiming().delay >= arrives, 'drawn once the slip is there');
      assertEqual(draw.effect.getKeyframes()[0].transform, 'scaleX(0)', 'from nothing');
    });
    await wdPutAway(played);
  }
});

test('week: with Reduce Motion it is the slip, holding still', () => {
  const played = withStorage({ 'br27.weekDone': '{}' }, () => celebrateWeek(4, { burst: 'burst', still: true, from: { kind: 'box', rect: BOX } }));
  assertEqual(played.parts.length, 1, 'no burst');
  const slip = played.parts[0];
  assert(slip.classList.contains('wd-slip'), 'the slip');
  assertEqual(slip.getAnimations({ subtree: true }).length, 1, 'nothing moves (just the timer that puts it away)');
  slip.remove();
});

test('week: a new one takes the place of one still playing', () => {
  withStorage({ 'br27.weekDone': '{}' }, () => {
    const a = celebrateWeek(1, { burst: 'ring', from: { kind: 'box', rect: BOX } });
    const b = celebrateWeek(2, { slip: 'flip' });
    assert(a.parts.every(p => !p.isConnected) && b.parts[0].isConnected);
    b.parts[0].remove();
  });
});

test('week: each finished week is celebrated once, and the last one shown is remembered', () => {
  withStorage({ 'br27.weekDone': '{}' }, () => {
    assertEqual(weekCelebrated(2027, 12), false);
    noteWeekCelebrated(2027, 12);
    assertEqual(weekCelebrated(2027, 12), true);
    assertEqual(weekCelebrated(2028, 12), false, 'each year has its own weeks');
    saveLastWeekCelebration('check');
    assertEqual(lastWeekCelebration(), 'check');
    assertEqual(weekCelebrated(2027, 12), true, 'saving the last one keeps the weeks');
    for (let y = 2026; y <= 2029; y++) for (let w = 1; w <= 52; w++) noteWeekCelebrated(y, w);
    assertEqual(JSON.parse(localStorage.getItem('br27.weekDone')).weeks.length, 120, 'only the newest 120 are kept');
    assertEqual(weekCelebrated(2029, 52), true);
  });
  withStorage({ 'br27.weekDone': 'not json' }, () => assertEqual([weekCelebrated(2027, 1), lastWeekCelebration()], [false, null], 'a damaged record is ignored'));
});

test('week: the weekend card arriving for a week not yet celebrated celebrates it, once', () => {
  withStorage({ 'br27.weekDone': '{}' }, () => {
    const card = attrs => h('div', null, h('section', { class: attrs, dataset: { year: '2027', week: '2' } }));
    celebrateArrivingCard(card('caught-up'), {});
    assertEqual(weekCelebrated(2027, 2), false, 'only a card that is arriving');
    celebrateArrivingCard(card('caught-up arrive'), {}); // not on the page, so nothing actually plays
    assertEqual(weekCelebrated(2027, 2), true);
  });
});
