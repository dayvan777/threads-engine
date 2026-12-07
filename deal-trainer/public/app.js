(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const SPEECH_LANG = { de: 'de-DE', en: 'en-US', ru: 'ru-RU' };

  const state = {
    lang: pickLang(),
    scenarios: [],
    selected: 'supplier',
    difficulty: 'real',
    history: [],
    busy: false,
    over: false,
    started: 0,
    timer: 0,
    rec: null,
    listening: false,
    finalText: '',
    tts: true,
  };

  function pickLang() {
    const saved = localStorage.getItem('dt_lang');
    if (saved && I18N[saved]) return saved;
    const nav = (navigator.language || 'de').slice(0, 2);
    return I18N[nav] ? nav : 'de';
  }

  const t = (key) => I18N[state.lang][key] ?? I18N.de[key] ?? key;
  const fmt = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

  // ---------- i18n + setup ----------
  function applyI18n() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    document.querySelectorAll('[data-tp]').forEach((el) => { el.placeholder = t(el.dataset.tp); });
    document.querySelectorAll('[data-tt]').forEach((el) => { el.title = t(el.dataset.tt); el.setAttribute('aria-label', t(el.dataset.tt)); });
    document.querySelectorAll('.langs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang)));
    $('voice-note').textContent = SR ? t('voiceOk') : t('voiceNo');
    $('diff-note').textContent = t(`${state.difficulty}Note`);
  }

  async function loadScenarios() {
    const res = await fetch(`api/scenarios?lang=${state.lang}`);
    const data = await res.json();
    state.scenarios = data.scenarios;
    $('mock-flag').hidden = !data.mock;
    renderCards();
  }

  function renderCards() {
    const box = $('cards');
    box.innerHTML = '';
    state.scenarios.forEach((s, i) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'card';
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', String(s.id === state.selected));
      card.innerHTML = `
        <span class="card-top"><span class="tag"></span><span class="num">0${i + 1}</span></span>
        <span class="card-who"><span class="mini-av"></span><span><b class="c-name"></b><small class="c-role"></small></span></span>
        <span class="c-title"></span>
        <span class="c-mission"></span>`;
      card.querySelector('.tag').textContent = s.tag;
      card.querySelector('.mini-av').textContent = s.persona.initials;
      card.querySelector('.c-name').textContent = s.persona.name;
      card.querySelector('.c-role').textContent = s.role;
      card.querySelector('.c-title').textContent = s.title;
      card.querySelector('.c-mission').textContent = s.mission;
      card.addEventListener('click', () => { state.selected = s.id; renderCards(); });
      box.appendChild(card);
    });
  }

  function setDifficulty(v) {
    state.difficulty = v;
    document.querySelectorAll('#difficulty button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === v)));
    $('diff-note').textContent = t(`${v}Note`);
  }

  function show(id) {
    ['setup', 'call', 'debrief'].forEach((s) => { $(s).hidden = s !== id; });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  const current = () => state.scenarios.find((s) => s.id === state.selected);

  // ---------- call ----------
  function startCall() {
    const s = current();
    state.history = [];
    state.over = false;
    state.busy = false;
    $('transcript').innerHTML = '';
    $('hint').hidden = true;
    hideErr('call-err');
    $('avatar').querySelector('span').textContent = s.persona.initials;
    $('who-name').textContent = s.persona.name;
    $('who-role').textContent = s.role;
    $('mission-text').textContent = s.mission;
    $('goal-text').textContent = s.goal;
    setGauges(null);
    show('call');
    state.started = Date.now();
    clearInterval(state.timer);
    state.timer = setInterval(tick, 1000);
    tick();
    setControls();
    addBubble('them', s.opener);
    speak(s.opener, s.openerLang || state.lang);
  }

  function tick() {
    const sec = Math.floor((Date.now() - state.started) / 1000);
    $('timer').textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  }

  function addBubble(who, text, extra) {
    const li = document.createElement('li');
    li.className = `msg ${who}${extra ? ` ${extra}` : ''}`;
    const p = document.createElement('p');
    p.textContent = text;
    li.appendChild(p);
    $('transcript').appendChild(li);
    li.scrollIntoView({ block: 'end', behavior: 'smooth' });
    return li;
  }

  function setGauges(r) {
    const set = (k, v) => {
      $(`${k}-v`).textContent = v == null ? '—' : `${v}%`;
      $(`${k}-b`).style.width = `${v ?? 0}%`;
    };
    set('trust', r?.trust);
    set('chance', r?.deal_chance);
    $('mood').textContent = r?.mood || '—';
  }

  function setControls() {
    const locked = state.busy || state.over;
    $('mic').disabled = locked || !SR;
    $('say-input').disabled = locked;
    document.querySelector('#say button').disabled = locked;
    $('hangup').classList.toggle('pulse-btn', state.over);
  }

  async function send(text) {
    text = text.trim();
    if (!text || state.busy || state.over) return;
    hideErr('call-err');
    stopSpeaking();
    state.history.push({ who: 'me', text });
    addBubble('me', text);
    state.busy = true;
    setControls();
    const typing = addBubble('them', `${current().persona.name.split(' ')[0]} ${t('thinking')}`, 'typing');
    try {
      const res = await fetch('api/turn', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ scenario: state.selected, lang: state.lang, difficulty: state.difficulty, history: state.history }),
      });
      const data = await res.json();
      typing.remove();
      if (!res.ok) throw new Error(data.error || 'generic');
      state.history.push({ who: 'them', text: data.reply });
      addBubble('them', data.reply);
      setGauges(data);
      if (data.coach_hint) { $('hint').textContent = data.coach_hint; $('hint').hidden = false; } else { $('hint').hidden = true; }
      speak(data.reply, state.lang);
      if (data.call_over) {
        state.over = true;
        addBubble('sys', `${current().persona.name} ${t('hungUp')}`);
      }
    } catch (err) {
      typing.remove();
      // Undo the unanswered line so the trainee can send it again.
      state.history.pop();
      $('transcript').lastElementChild?.remove();
      $('say-input').value = text;
      showErr('call-err', err.message);
    } finally {
      state.busy = false;
      setControls();
    }
  }

  // ---------- voice in ----------
  function toggleMic() {
    if (state.listening) { state.rec?.stop(); return; }
    stopSpeaking();
    const rec = new SR();
    rec.lang = SPEECH_LANG[state.lang];
    rec.interimResults = true;
    rec.continuous = true;
    state.finalText = '';
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) state.finalText += `${r[0].transcript} `;
        else interim += r[0].transcript;
      }
      $('say-input').value = (state.finalText + interim).trim();
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') showErr('call-err', 'mic');
    };
    rec.onend = () => {
      state.listening = false;
      micUi();
      const text = $('say-input').value.trim();
      if (text) { $('say-input').value = ''; send(text); }
    };
    state.rec = rec;
    state.listening = true;
    micUi();
    rec.start();
  }

  function micUi() {
    $('mic').setAttribute('aria-pressed', String(state.listening));
    $('mic').querySelector('.mic-label').textContent = state.listening ? t('listening') : t('talk');
  }

  // ---------- voice out ----------
  function speak(text, lang) {
    if (!state.tts || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const code = SPEECH_LANG[lang];
    u.lang = code;
    const voices = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-').startsWith(code.slice(0, 2)));
    const female = current()?.persona.voice === 'female';
    const pick = voices.find((v) => (female ? /female|anna|petra|katja|helena|samantha|milena|google/i : /male|markus|yannick|daniel|yuri|google/i).test(v.name) && !(female ? false : /female/i.test(v.name)))
      || voices.find((v) => v.lang.replace('_', '-') === code) || voices[0];
    if (pick) u.voice = pick;
    u.rate = 1.03;
    u.pitch = female ? 1.05 : 0.9;
    const av = $('avatar');
    u.onstart = () => av.classList.add('speaking');
    u.onend = u.onerror = () => av.classList.remove('speaking');
    speechSynthesis.speak(u);
  }

  function stopSpeaking() {
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    $('avatar').classList.remove('speaking');
  }

  // ---------- debrief ----------
  async function hangup() {
    if (!state.history.some((m) => m.who === 'me')) { showErr('call-err', 'short'); return; }
    state.rec?.abort();
    stopSpeaking();
    clearInterval(state.timer);
    const duration = $('timer').textContent;
    show('debrief');
    $('debrief-wait').hidden = false;
    $('debrief-body').hidden = true;
    hideErr('debrief-err');
    try {
      const res = await fetch('api/debrief', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ scenario: state.selected, lang: state.lang, difficulty: state.difficulty, history: state.history }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'generic');
      renderDebrief(data, duration);
    } catch (err) {
      $('debrief-wait').hidden = true;
      showErr('debrief-err', err.message);
    }
  }

  function renderDebrief(d, duration) {
    $('debrief-wait').hidden = true;
    $('debrief-body').hidden = false;
    const ring = $('ring');
    ring.style.setProperty('--p', 0);
    let n = 0;
    const step = () => {
      n = Math.min(d.total, n + 2);
      $('score').textContent = n;
      ring.style.setProperty('--p', n);
      if (n < d.total) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    const oc = $('outcome');
    oc.textContent = t('outcome')[d.outcome] ?? d.outcome;
    oc.dataset.o = d.outcome;
    $('headline').textContent = d.headline;
    const turns = state.history.filter((m) => m.who === 'me').length;
    $('debrief-meta').textContent = fmt(t('meta'), { turns, time: duration });

    const crit = $('criteria');
    crit.innerHTML = '';
    d.criteria.forEach((c) => {
      const row = document.createElement('div');
      row.className = 'c-row';
      row.innerHTML = '<div class="c-head"><b></b><span></span></div><div class="c-bar"><i></i></div><p></p>';
      row.querySelector('b').textContent = t('crit')[c.id] ?? c.id;
      row.querySelector('span').textContent = `${c.score}/10`;
      row.querySelector('i').style.width = `${c.score * 10}%`;
      row.querySelector('i').dataset.lvl = c.score >= 7 ? 'hi' : c.score >= 4 ? 'mid' : 'lo';
      row.querySelector('p').textContent = c.comment;
      crit.appendChild(row);
    });
    const list = (id, items) => {
      const ul = $(id);
      ul.innerHTML = '';
      items.forEach((s) => { const li = document.createElement('li'); li.textContent = s; ul.appendChild(li); });
    };
    list('strengths', d.strengths);
    list('improvements', d.improvements);
    $('you-said').textContent = d.rewrite.you_said;
    $('better').textContent = d.rewrite.better;
    $('why').textContent = d.rewrite.why;
    $('reveal-title').textContent = fmt(t('reveal'), { name: current().persona.name });
    $('hidden-agenda').textContent = d.hidden_agenda;
  }

  // ---------- errors ----------
  function showErr(id, code) {
    const el = $(id);
    el.textContent = t('errors')[code] ?? t('errors').generic;
    el.hidden = false;
  }
  function hideErr(id) { $(id).hidden = true; }

  // ---------- wiring ----------
  document.querySelectorAll('.langs button').forEach((b) => b.addEventListener('click', async () => {
    if (b.dataset.lang === state.lang) return;
    state.lang = b.dataset.lang;
    localStorage.setItem('dt_lang', state.lang);
    applyI18n();
    await loadScenarios();
    if (!$('call').hidden || !$('debrief').hidden) { stopSpeaking(); clearInterval(state.timer); show('setup'); }
  }));
  document.querySelectorAll('#difficulty button').forEach((b) => b.addEventListener('click', () => setDifficulty(b.dataset.v)));
  $('start').addEventListener('click', startCall);
  $('say').addEventListener('submit', (e) => { e.preventDefault(); const v = $('say-input').value; $('say-input').value = ''; send(v); });
  $('mic').addEventListener('click', toggleMic);
  $('tts').addEventListener('click', () => {
    state.tts = !state.tts;
    $('tts').setAttribute('aria-pressed', String(state.tts));
    if (!state.tts) stopSpeaking();
  });
  $('hangup').addEventListener('click', hangup);
  $('again').addEventListener('click', startCall);
  $('other').addEventListener('click', () => show('setup'));
  if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => {};

  applyI18n();
  setDifficulty(state.difficulty);
  loadScenarios().catch(() => showErr('call-err', 'generic'));
})();
