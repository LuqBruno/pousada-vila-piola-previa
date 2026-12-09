(() => {
  const d = document, root = d.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WA = '5548996006180';

  /* entrada do hero */
  requestAnimationFrame(() => requestAnimationFrame(() => d.body.classList.add('is-in')));

  /* topo sólido + dock no celular */
  const top = d.querySelector('[data-top]'), dock = d.querySelector('[data-dock]');
  const book = d.getElementById('reservar');
  let bookVisible = false;
  new IntersectionObserver(es => es.forEach(e => { bookVisible = e.isIntersecting; onScroll(); }), { threshold: 0.05 }).observe(book);

  /* revelação */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('is-vis'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: [0, 1] });
  d.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* rota da Guarda: linha desenhada pela rolagem */
  const route = d.querySelector('[data-route]'), path = d.querySelector('[data-route-path]');
  const stops = [...d.querySelectorAll('.stop')];
  let len = 0;
  if (path) { len = path.getTotalLength(); path.style.strokeDasharray = len; path.style.strokeDashoffset = reduce ? 0 : len; }

  const drift = d.querySelector('[data-drift]');
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = scrollY, vh = innerHeight;
      top.classList.toggle('is-solid', y > 30);
      d.querySelectorAll('.reveal:not(.is-vis)').forEach(el => { if (el.getBoundingClientRect().top < vh * 0.95) { el.classList.add('is-vis'); io.unobserve(el); } });
      if (dock) dock.classList.toggle('is-on', y > vh * 0.7 && !bookVisible);
      if (!reduce && drift && y < vh * 1.2) drift.style.setProperty('--dy', (y * -0.12).toFixed(1) + 'px');
      if (route && path) {
        const r = route.querySelector('.route').getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (vh * 0.62 - r.top) / r.height));
        if (!reduce) path.style.strokeDashoffset = (len * (1 - p)).toFixed(1);
        stops.forEach(s => { const b = s.getBoundingClientRect(); s.classList.toggle('is-on', b.top + b.height / 2 < vh * 0.62 || reduce); });
      }
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* galeria da suíte */
  const rail = d.querySelector('[data-rail]');
  if (rail) {
    const figs = [...rail.children], count = d.querySelector('[data-rail-count]');
    const prev = d.querySelector('[data-rail-prev]'), next = d.querySelector('[data-rail-next]');
    const idx = () => { const x = rail.scrollLeft; let best = 0, bd = 1e9; figs.forEach((f, i) => { const dd = Math.abs(f.offsetLeft - rail.offsetLeft - x); if (dd < bd) { bd = dd; best = i; } }); return best; };
    const atEnd = () => rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
    const upd = () => { const i = atEnd() ? figs.length - 1 : idx(); count.textContent = `${i + 1} / ${figs.length}`; prev.disabled = rail.scrollLeft < 4; next.disabled = atEnd(); };
    const go = dir => { const i = Math.max(0, Math.min(figs.length - 1, idx() + dir)); rail.scrollTo({ left: figs[i].offsetLeft - rail.offsetLeft, behavior: reduce ? 'auto' : 'smooth' }); };
    prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
    rail.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true });
    rail.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
    upd();
  }

  /* ---------- simulador de reserva ---------- */
  const state = { in: null, out: null, adultos: 2, criancas: 0, suite: 'Quero uma indicação', motivo: new Set(), obs: '' };
  const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const DOW = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let view = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthsEl = d.querySelector('[data-cal-months]'), hint = d.querySelector('[data-cal-hint]');
  const calPrev = d.querySelector('[data-cal-prev]'), calNext = d.querySelector('[data-cal-next]');
  const same = (a, b) => a && b && a.getTime() === b.getTime();
  const fmt = dt => `${DOW[dt.getDay()]}, ${dt.getDate()} de ${MES[dt.getMonth()]}`;
  const fmtNum = dt => `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
  const nights = () => state.in && state.out ? Math.round((state.out - state.in) / 864e5) : 0;

  function month(base) {
    const wrap = d.createElement('div'); wrap.className = 'cal-month';
    const y = base.getFullYear(), m = base.getMonth();
    wrap.innerHTML = `<p class="cal-title">${MES[m]} ${y}</p>`;
    const g = d.createElement('div'); g.className = 'cal-grid';
    DOW.forEach(w => { const s = d.createElement('span'); s.className = 'cal-dow'; s.textContent = w[0]; s.setAttribute('aria-hidden', 'true'); g.appendChild(s); });
    const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    for (let i = 0; i < first; i++) g.appendChild(d.createElement('span'));
    for (let n = 1; n <= days; n++) {
      const dt = new Date(y, m, n), b = d.createElement('button');
      b.type = 'button'; b.className = 'day'; b.textContent = n; b.dataset.t = dt.getTime();
      b.setAttribute('aria-label', `${fmt(dt)} de ${y}`);
      if (dt < today) b.disabled = true;
      if (same(dt, today)) b.classList.add('is-today');
      if (same(dt, state.in)) { b.classList.add('is-start'); if (state.out) b.classList.add('has-end'); b.setAttribute('aria-pressed', 'true'); }
      if (same(dt, state.out)) { b.classList.add('is-end'); b.setAttribute('aria-pressed', 'true'); }
      if (state.in && state.out && dt > state.in && dt < state.out) b.classList.add('in-range');
      g.appendChild(b);
    }
    wrap.appendChild(g); return wrap;
  }
  function renderCal(focusT) {
    monthsEl.replaceChildren(month(view), month(new Date(view.getFullYear(), view.getMonth() + 1, 1)));
    calPrev.disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1);
    hint.textContent = !state.in ? 'Toque no dia da chegada' : !state.out ? 'Agora, o dia da saída' : `${nights()} ${nights() === 1 ? 'noite' : 'noites'} · toque para refazer`;
    if (focusT) monthsEl.querySelector(`[data-t="${focusT}"]`)?.focus();
  }
  monthsEl.addEventListener('click', e => {
    const b = e.target.closest('.day'); if (!b || b.disabled) return;
    const dt = new Date(+b.dataset.t);
    if (!state.in || state.out || dt <= state.in) { state.in = dt; state.out = null; }
    else state.out = dt;
    renderCal(b.dataset.t); paint();
  });
  calPrev.addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); renderCal(); });
  calNext.addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); renderCal(); });
  renderCal();

  d.querySelectorAll('[data-stepper]').forEach(s => {
    const k = s.dataset.stepper, min = +s.dataset.min, max = +s.dataset.max, out = s.querySelector('output');
    const dec = s.querySelector('[data-dec]'), inc = s.querySelector('[data-inc]');
    const sync = () => { out.textContent = state[k]; dec.disabled = state[k] <= min; inc.disabled = state[k] >= max; };
    const set = v => { state[k] = Math.max(min, Math.min(max, v)); sync(); paint(); };
    dec.addEventListener('click', () => set(state[k] - 1)); inc.addEventListener('click', () => set(state[k] + 1));
    sync();
  });

  const suiteGroup = d.querySelector('[data-chips="suite"]');
  const setSuite = v => { state.suite = v; suiteGroup.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === v))); paint(); };
  suiteGroup.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setSuite(b.dataset.v); });
  suiteGroup.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const bs = [...suiteGroup.querySelectorAll('button')], i = bs.findIndex(b => b.dataset.v === state.suite);
    const n = bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length]; setSuite(n.dataset.v); n.focus(); e.preventDefault();
  });
  d.querySelectorAll('[data-pick-suite]').forEach(b => b.addEventListener('click', () => {
    setSuite(b.dataset.pickSuite);
    book.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  d.querySelector('[data-chips="motivo"]').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on));
    on ? state.motivo.add(b.dataset.v) : state.motivo.delete(b.dataset.v); paint();
  });
  d.querySelector('[data-obs]').addEventListener('input', e => { state.obs = e.target.value.trim(); paint(); });

  const T = k => d.querySelector(`[data-t="${k}"]`);
  const send = d.querySelector('[data-send]'), sendLabel = d.querySelector('[data-send-label]');
  const setT = (k, v) => { const el = T(k); if (el.textContent !== v) { el.textContent = v; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } };
  function guests() {
    const a = `${state.adultos} ${state.adultos === 1 ? 'adulto' : 'adultos'}`;
    return state.criancas ? `${a} e ${state.criancas} ${state.criancas === 1 ? 'criança' : 'crianças'}` : a;
  }
  function paint() {
    setT('in', state.in ? fmt(state.in) : '—');
    setT('out', state.out ? fmt(state.out) : '—');
    setT('nights', nights() ? String(nights()) : '—');
    setT('guests', guests());
    setT('suite', state.suite);
    const ok = !!(state.in && state.out);
    send.classList.toggle('is-off', !ok);
    send.setAttribute('aria-disabled', String(!ok));
    sendLabel.textContent = ok ? 'Enviar pedido pelo WhatsApp' : 'Escolha as datas para enviar';
    const linhas = [
      'Olá, Vila Piola! Vi a página de vocês e gostaria de verificar disponibilidade:',
      '',
      `• Chegada: ${state.in ? fmtNum(state.in) + ' (' + DOW[state.in.getDay()] + ')' : '—'}`,
      `• Saída: ${state.out ? fmtNum(state.out) + ' (' + DOW[state.out.getDay()] + ')' : '—'}${nights() ? ` · ${nights()} ${nights() === 1 ? 'noite' : 'noites'}` : ''}`,
      `• Hóspedes: ${guests()}`,
      `• Suíte: ${state.suite}`
    ];
    if (state.motivo.size) linhas.push(`• Motivo: ${[...state.motivo].join(', ')}`);
    if (state.obs) linhas.push(`• Observação: ${state.obs}`);
    send.href = `https://wa.me/${WA}?text=${encodeURIComponent(linhas.join('\n'))}`;
  }
  send.addEventListener('click', e => {
    if (send.classList.contains('is-off')) { e.preventDefault(); hint.textContent = 'Escolha a chegada e a saída no calendário'; monthsEl.querySelector('.day:not(:disabled)')?.focus(); }
  });
  paint();
})();
