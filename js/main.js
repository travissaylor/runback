/* Runback: game flow. Owns the loop, menus, HUD, scoring across a run, and saved progress. */
(function (RB) {
  'use strict';

  const T = RB.TUNE, STEP = T.step, SAVE_KEY = 'runback.save.v1';
  const $ = function (id) { return document.getElementById(id); };

  const save = loadSave();
  let mode = 'title';            // title | stages | howto | play | paused | result
  let sim = null;                // the play being shown (a bot-driven one behind the menus)
  let run = null;                // { stage, attempt, possessions, score, salt }
  let acc = 0, last = 0, attractSeed = Math.floor(Math.random() * 1000);
  let bannerTimer = 0, resultAction = null;
  const hudCache = {};
  // Dev aid: open index.html#bot=7 to watch the bot play stage 7.
  const BOT = /[#&]bot(?:=(\d+))?/.exec(location.hash);

  function loadSave() {
    const base = { unlocked: 0, stars: [], best: 0, muted: false, scheme: 'wasd' };
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      if (raw && typeof raw === 'object') {
        base.unlocked = Math.max(0, Math.min(RB.STAGES.length - 1, raw.unlocked | 0));
        base.stars = Array.isArray(raw.stars) ? raw.stars.map(function (n) { return n | 0; }) : [];
        base.best = raw.best | 0;
        base.muted = !!raw.muted;
        if (raw.scheme === 'arrows') base.scheme = 'arrows';
      }
    } catch (e) { /* storage unavailable or corrupt: start fresh */ }
    return base;
  }
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  }

  // ---------------------------------------------------------------- screens

  const SCREENS = { title: 'screen-title', stages: 'screen-stages', howto: 'screen-howto', paused: 'overlay-pause', result: 'overlay-result' };

  function setMode(next) {
    mode = next;
    Object.keys(SCREENS).forEach(function (key) { $(SCREENS[key]).hidden = key !== next; });
    const inGame = next === 'play' || next === 'paused' || next === 'result';
    $('hud').hidden = !inGame;
    document.body.dataset.mode = next;
    RB.Input.clear();
    if (next === 'title') {
      $('title-best').textContent = save.best ? 'Best run: ' + save.best.toLocaleString() + ' points' : '';
      $('btn-play').textContent = save.unlocked > 0 ? 'Continue: stage ' + (save.unlocked + 1) : 'Play';
    }
    if (next === 'stages') buildStageList();
    if (!inGame && (!sim || !sim.attract)) startAttract();
    const focus = { title: 'btn-play', paused: 'btn-resume', result: 'btn-result-next' }[next];
    if (focus) $(focus).focus({ preventScroll: true });
  }

  function starText(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }

  function buildStageList() {
    const list = $('stage-list');
    list.textContent = '';
    function el(tag, cls, text) {
      const node = document.createElement(tag);
      if (cls) node.className = cls;
      if (text) node.textContent = text;
      return node;
    }
    RB.CHAPTERS.forEach(function (ch, tier) {
      const team = RB.TEAMS[tier], open = tier * 5 <= save.unlocked;
      let cleared = 0;
      for (let n = 0; n < 5; n++) if (save.stars[tier * 5 + n]) cleared++;
      const group = el('div', 'stage-group' + (open ? '' : ' locked') + (cleared === 5 ? ' complete' : ''));
      group.dataset.chapter = String(tier + 1);
      group.style.setProperty('--team-primary', team.primary);
      group.style.setProperty('--team-secondary', team.secondary);
      const head = el('div', 'chapter-head');
      const unlock = el('span', 'chapter-unlock' + (open ? ' got' : ''));
      unlock.dataset.unlock = ch.unlock;
      unlock.append(el('span', 'unlock-label', open ? 'Unlocked' : 'Unlocks'), el('strong', 'unlock-name', ch.unlockName));
      head.append(
        el('span', 'chapter-num', 'Chapter ' + (tier + 1)),
        el('h3', 'chapter-name', ch.name),
        el('span', 'venue', 'vs ' + team.name + ' at ' + team.venue),
        unlock,
        el('p', 'chapter-about', ch.about),
        el('span', 'chapter-progress', open ? cleared + ' of 5 cleared' : 'Clear chapter ' + tier + ' to open')
      );
      const row = document.createElement('div');
      row.className = 'stage-row';
      for (let n = 0; n < 5; n++) {
        const i = tier * 5 + n, st = RB.STAGES[i], locked = i > save.unlocked;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'stage-card' + (locked ? ' locked' : '') + (save.stars[i] ? ' cleared' : '') + (i === save.unlocked ? ' current' : '');
        btn.disabled = locked;
        btn.dataset.stage = String(i);
        btn.dataset.weather = st.weather;
        btn.setAttribute('aria-label', 'Stage ' + st.number + ', ' + st.name + (locked ? ', locked' : ''));
        const num = document.createElement('span');
        num.className = 'stage-num';
        num.textContent = String(st.number);
        const wx = document.createElement('span');
        wx.className = 'stage-weather';
        wx.textContent = st.weather;
        const stars = document.createElement('span');
        stars.className = 'stage-stars';
        stars.textContent = locked ? 'Locked' : starText(save.stars[i] || 0);
        btn.append(num, el('span', 'stage-name', st.name), wx, stars);
        btn.addEventListener('click', function () { RB.Audio.ui(); startRun(i); });
        row.appendChild(btn);
      }
      group.append(head, row);
      list.appendChild(group);
    });
  }

  // ---------------------------------------------------------------- plays

  function startAttract() {
    const top = Math.max(1, save.unlocked + 1);
    sim = RB.Sim.createPlay(attractSeed % Math.min(top, RB.STAGES.length), attractSeed);
    sim.attract = true;
    attractSeed++;
    RB.Render.reset(sim);
  }

  function startRun(stage) {
    RB.Audio.unlock();
    // The last chapter's perk is a fifth possession.
    const perk = RB.CHAPTERS[RB.STAGES[stage].chapter].unlock === 'possession';
    run = { stage: stage, attempt: 0, possessions: perk ? T.maxPossessions : T.startPossessions, score: 0, salt: Math.floor(Math.random() * 5000) };
    startPlay();
  }

  function startPlay() {
    sim = RB.Sim.createPlay(run.stage, run.salt + run.attempt);
    acc = 0;
    RB.Render.reset(sim);
    setMode('play');
    const st = sim.stage;
    $('hud-stage-num').textContent = 'Stage ' + st.number;
    $('hud-opponent').textContent = 'vs ' + st.team.name;
    document.querySelectorAll('#moves .move').forEach(function (btn) {
      const mv = sim.moves[btn.dataset.move];
      btn.classList.toggle('locked', !mv.unlocked);
      btn.disabled = !mv.unlocked;
    });
    const ch = RB.CHAPTERS[st.chapter], opener = st.index % 5 === 0 && run.attempt === 0;
    showBanner(
      opener ? 'Chapter ' + (st.chapter + 1) + ': ' + ch.name : 'Stage ' + st.number + ': ' + st.name,
      opener ? 'New: ' + ch.unlockName + '. ' + st.hint : st.hint, opener ? 4.2 : 3.2);
    updateHud(true);
  }

  function showBanner(title, sub, seconds) {
    $('banner-title').textContent = title;
    $('banner-sub').textContent = sub || '';
    $('hud-banner').hidden = false;
    bannerTimer = seconds;
  }

  function toast(text, kind) {
    const box = $('hud-toasts'), el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = text;
    box.appendChild(el);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { el.classList.add('out'); }, 1100);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1500);
  }

  const TOASTS = {
    catch: function (ev) { return ev.clean ? ['Clean catch +' + T.score.cleanCatch, 'good'] : ['Caught it', '']; },
    scoop: function () { return ['Scooped it up', '']; },
    bounce: function () { return ['Loose ball!', 'bad']; },
    lungeMiss: function () { return ['Made them miss +' + T.score.evade, 'good']; },
    breakTackle: function () { return ['Broken tackle +' + T.score.breakTackle, 'good']; },
    pancake: function () { return ['Pancake block', '']; },
    exhausted: function () { return ['Out of breath', 'bad']; }
  };

  function yardText(y) {
    const yd = Math.max(0, Math.min(100, Math.round(y)));
    if (yd <= 0) return 'OWN GOAL LINE';
    if (yd >= 100) return 'END ZONE';
    if (yd === 50) return 'MIDFIELD';
    return yd < 50 ? 'OWN ' + yd : 'OPP ' + (100 - yd);
  }

  function setText(id, text) {
    if (hudCache[id] !== text) { hudCache[id] = text; $(id).textContent = text; }
  }

  function updateHud(force) {
    if (!run || !sim) return;
    if (force) for (const k in hudCache) delete hudCache[k];
    setText('hud-score', run.score.toLocaleString());
    setText('hud-yard', yardText(sim.returner.y));
    const possKey = String(run.possessions);
    if (hudCache.poss !== possKey) {
      hudCache.poss = possKey;
      const box = $('hud-possessions');
      box.textContent = '';
      for (let i = 0; i < T.maxPossessions; i++) {
        const pip = document.createElement('i');
        pip.className = 'pip' + (i < run.possessions ? ' on' : '');
        box.appendChild(pip);
      }
      box.setAttribute('aria-label', run.possessions + ' possessions left');
    }
    const r = sim.returner;
    $('stamina-fill').style.width = (r.stamina * 100).toFixed(1) + '%';
    $('stamina').classList.toggle('exhausted', r.exhausted);
    document.querySelectorAll('#moves .move').forEach(function (btn) {
      const mv = sim.moves[btn.dataset.move];
      const cd = mv.unlocked ? mv.cooldown / mv.max : 0;
      btn.style.setProperty('--cd', cd.toFixed(3));
      btn.classList.toggle('cooling', cd > 0);
      btn.classList.toggle('ready', mv.unlocked && cd <= 0 && sim.phase === 'run');
    });
  }

  function endPlay() {
    const res = sim.result, st = sim.stage, bonuses = res.bonuses.slice();
    let stars = 0, title, sub, kicker, nextLabel;
    if (res.type === 'touchdown') {
      const first = run.attempt === 0;
      if (first) bonuses.push({ label: 'First try', pts: T.score.firstTry });
      stars = 1 + (first ? 1 : 0) + (first && res.time <= st.par ? 1 : 0);
      save.stars[run.stage] = Math.max(save.stars[run.stage] || 0, stars);
      const last = run.stage === RB.STAGES.length - 1;
      if (!last) save.unlocked = Math.max(save.unlocked, run.stage + 1);
      kicker = 'Stage ' + st.number + ' cleared';
      title = last ? 'Champions!' : 'Touchdown!';
      sub = 'Returned in ' + res.time.toFixed(1) + ' seconds.';
      if (!last && (run.stage + 1) % 5 === 0 && run.possessions < T.maxPossessions) {
        run.possessions++;
        sub += ' Bonus possession earned.';
      }
      if (!last && (run.stage + 1) % 5 === 0) {
        const next = RB.CHAPTERS[st.chapter + 1];
        sub += ' Chapter ' + (st.chapter + 2) + ' opens: ' + next.name + '. New: ' + next.unlockName + '.';
      }
      nextLabel = last ? 'Play again' : 'Next stage';
      resultAction = last ? function () { startRun(0); } : function () { run.stage++; run.attempt = 0; startPlay(); };
    } else {
      run.possessions--;
      kicker = 'Stage ' + st.number;
      title = res.type === 'tackled' ? 'Tackled' : res.type === 'oob' ? 'Out of bounds' : 'Muffed kick';
      sub = res.type === 'muff' ? 'You have to be inside the ring when the ball comes down.' : 'Down at ' + yardText(res.yardLine).toLowerCase() + '.';
      if (run.possessions > 0) {
        sub += ' ' + run.possessions + (run.possessions === 1 ? ' possession' : ' possessions') + ' left.';
        nextLabel = 'Try again';
        resultAction = function () { run.attempt++; startPlay(); };
      } else {
        kicker = 'Game over';
        sub += ' No possessions left.';
        nextLabel = 'Retry stage ' + st.number;
        const stage = run.stage;
        resultAction = function () { startRun(stage); };
      }
    }
    run.score += bonuses.reduce(function (sum, b) { return sum + b.pts; }, 0);
    save.best = Math.max(save.best, run.score);
    persist();

    $('result-kicker').textContent = kicker;
    $('result-title').textContent = title;
    $('result-sub').textContent = sub;
    $('result-stars').textContent = stars ? starText(stars) : '';
    $('result-stars').hidden = !stars;
    const list = $('result-bonuses');
    list.textContent = '';
    bonuses.forEach(function (b) {
      const li = document.createElement('li'), name = document.createElement('span'), pts = document.createElement('span');
      name.textContent = b.label;
      pts.textContent = '+' + b.pts;
      li.append(name, pts);
      list.appendChild(li);
    });
    $('result-score').textContent = run.score.toLocaleString();
    $('btn-result-next').textContent = nextLabel;
    $('overlay-result').dataset.result = res.type;
    $('hud-banner').hidden = true;
    updateHud(true);
    setMode('result');
  }

  // ---------------------------------------------------------------- loop

  function handleEvents() {
    const evs = sim.events;
    if (!evs.length) return;
    for (let i = 0; i < evs.length; i++) {
      const ev = evs[i];
      RB.Render.onEvent(ev, sim);
      if (sim.attract) continue;
      RB.Audio.event(ev);
      if (ev.type === 'juke' || ev.type === 'spin' || ev.type === 'hurdle') RB.Input.consume(ev.type);
      if (TOASTS[ev.type]) { const t = TOASTS[ev.type](ev); toast(t[0], t[1]); }
    }
    evs.length = 0;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    const paused = mode === 'paused';

    if (sim && !paused) {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        if (sim.attract) {
          RB.Sim.step(sim, RB.Sim.autopilot(sim), STEP);
        } else if (mode === 'play' || mode === 'result') {
          RB.Input.tick(STEP);
          RB.Sim.step(sim, mode !== 'play' ? null : BOT ? RB.Sim.autopilot(sim) : RB.Input.read(), STEP);
        }
        handleEvents();
        if (sim.done) break;
      }
      if (sim.done) {
        if (sim.attract) startAttract();
        else if (mode === 'play') endPlay();
      }
    }

    if (mode === 'play') {
      updateHud(false);
      if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) $('hud-banner').hidden = true; }
      const r = sim.returner;
      RB.Audio.setCrowd(sim.phase === 'touchdown' ? 1 : sim.phase === 'run' ? 0.35 + 0.5 * Math.max(0, r.y) / 100 : 0.25);
    } else {
      RB.Audio.setCrowd(mode === 'result' && sim && sim.phase === 'touchdown' ? 0.6 : 0.08);
    }

    RB.Render.draw(sim, {
      dt: dt, time: now / 1000, paused: paused,
      mode: sim && sim.attract ? 'attract' : 'play',
      home: RB.HOME, away: sim ? sim.stage.team : RB.TEAMS[0]
    });
  }

  // ---------------------------------------------------------------- wiring

  function togglePause() {
    if (mode === 'play') setMode('paused');
    else if (mode === 'paused') setMode('play');
  }

  function toggleMute() {
    save.muted = !save.muted;
    RB.Audio.setMuted(save.muted);
    $('btn-mute').setAttribute('aria-pressed', String(save.muted));
    $('btn-mute').classList.toggle('off', save.muted);
    persist();
  }

  // Which hand runs. The HUD shows the keys for the layout in use, and CSS can mirror itself on
  // body[data-scheme].
  function showScheme(name, labels) {
    document.body.dataset.scheme = name;
    document.querySelectorAll('[data-key]').forEach(function (kbd) { kbd.textContent = labels[kbd.dataset.key] || kbd.textContent; });
    document.querySelectorAll('[data-scheme-set]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.schemeSet === name));
    });
    if (save.scheme !== name) { save.scheme = name; persist(); }
  }

  function onKey(e) {
    if (e.code === 'KeyM') { toggleMute(); return true; }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (mode === 'play' || mode === 'paused') togglePause();
      else if (mode === 'stages' || mode === 'howto') setMode('title');
      return true;
    }
    return false;                                         // everything else goes to RB.Input or the focused button
  }

  function click(id, fn) {
    $(id).addEventListener('click', function () { RB.Audio.unlock(); RB.Audio.ui(); fn(); });
  }

  function boot() {
    const canvas = $('field');
    RB.Render.init(canvas);
    RB.Render.resize();
    window.addEventListener('resize', function () { RB.Render.resize(); });
    RB.Input.init({
      onKey: onKey, onScheme: showScheme,
      isPlaying: function () { return mode === 'play'; },
      onBlur: function () { if (mode === 'play') setMode('paused'); }
    });
    RB.Input.setScheme(save.scheme);
    showScheme(RB.Input.scheme, RB.Input.labels());
    document.querySelectorAll('[data-scheme-set]').forEach(function (btn) {
      btn.addEventListener('click', function () { RB.Audio.ui(); RB.Input.setScheme(btn.dataset.schemeSet); });
    });
    RB.Audio.setMuted(save.muted);
    $('btn-mute').setAttribute('aria-pressed', String(save.muted));
    $('btn-mute').classList.toggle('off', save.muted);

    click('btn-play', function () { startRun(save.unlocked); });
    click('btn-stages', function () { setMode('stages'); });
    click('btn-howto', function () { setMode('howto'); });
    click('btn-pause', togglePause);
    click('btn-mute', toggleMute);
    click('btn-resume', function () { setMode('play'); });
    click('btn-restart', function () { startRun(run.stage); });
    click('btn-quit', function () { run = null; setMode('title'); });
    click('btn-result-next', function () { if (resultAction) resultAction(); });
    click('btn-result-menu', function () { run = null; setMode('title'); });
    document.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () { RB.Audio.ui(); setMode(btn.dataset.nav); });
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden && mode === 'play') setMode('paused'); });

    setMode('title');
    if (BOT) startRun(Math.max(0, Math.min(RB.STAGES.length - 1, (Number(BOT[1]) || 1) - 1)));
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  RB.Game = { get sim() { return sim; }, get run() { return run; }, get mode() { return mode; }, startRun: startRun };
})(globalThis.RB = globalThis.RB || {});
