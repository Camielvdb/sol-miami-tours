{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const phone = document.body.dataset.phone; // empty while the number is a placeholder

  // Header menus close when you pick something, click elsewhere or press Escape
  const drops = $$('.drop');
  document.addEventListener('click', e => drops.forEach(d => { if (!d.contains(e.target) || e.target.closest('.drop a')) d.open = false; }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') drops.forEach(d => { if (d.open) { d.open = false; $('summary', d).focus(); } }); });

  // Tour filter
  const chips = $$('[data-filter]');
  chips.forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.filter;
    chips.forEach(x => x.setAttribute('aria-pressed', x === b));
    $$('.card').forEach(x => { x.hidden = f !== 'all' && x.dataset.time !== f; });
  }));

  // Booking form: writes the WhatsApp message, plus a Spanish copy
  const form = $('#planner');
  if (form) {
    const T = JSON.parse($('#data').textContent), KEY = 'tour-plan', el = form.elements;
    const out = $('#message'), esOut = $('#spanish'), send = $('#send'), copy = $('#copy'), err = $('#date-error');
    const pad = n => String(n).padStart(2, '0');
    const now = new Date(), today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const nice = (v, lang) => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(lang, { weekday: 'long', month: 'long', day: 'numeric' }).replace(',', lang === 'es' ? '' : ','); };
    const fill = (s, x, y) => s.replace(/\{([xy])\}/g, (_, k) => (k === 'x' ? x : y));
    el.from.min = el.to.min = today;

    const read = () => ({
      trips: $$('[name=trip]:checked', form).map(i => i.value),
      from: el.from.value, to: el.to.value, adults: +el.adults.value, kids: +el.kids.value,
      area: el.area.value.trim(), who: el.who.value.trim(), note: el.note.value.trim()
    });
    const problem = d => ((d.from && d.from < today) || (!d.from && d.to && d.to < today) ? T.past : d.from && d.to && d.to < d.from ? T.order : '');
    const compose = (d, m, lang, names) => [
      d.who ? fill(m.hiName, d.who) : m.hi,
      names.length ? fill(m.tours, names.join(', ')) : m.unsure,
      d.from && d.to && d.from !== d.to ? fill(m.dates, nice(d.from, lang), nice(d.to, lang)) : d.from || d.to ? fill(m.date, nice(d.from || d.to, lang)) : '',
      fill(m.people, d.adults, d.kids),
      d.area && fill(m.area, d.area),
      d.note && fill(m.note, d.note)
    ].filter(Boolean).join('\n');
    const text = () => out.textContent + (T.es ? `\n\n${esOut.textContent}` : '');
    const draw = () => {
      const d = read(), p = problem(d), on = $$('[name=trip]:checked', form);
      out.textContent = compose(d, T.msg, T.lang, on.map(i => i.dataset.name));
      if (T.es) esOut.textContent = 'Español:\n' + compose(d, T.es, 'es', on.map(i => i.dataset.es));
      err.textContent = p; send.setAttribute('aria-disabled', !!p);
      send.href = `https://wa.me/${phone}?text=${encodeURIComponent(text())}`;
      $$('.step').forEach(s => { const i = $('input', s); $('[data-d="-1"]', s).disabled = +i.value <= +i.min; $('[data-d="1"]', s).disabled = +i.value >= +i.max; });
      try { sessionStorage.setItem(KEY, JSON.stringify(d)); } catch {}
    };
    const pick = slugs => $$('[name=trip]', form).forEach(i => { if (slugs.includes(i.value)) i.checked = true; });

    // Keeps the form when you open a tour page or switch language
    let saved = {};
    try { saved = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch {}
    pick([...(saved.trips || []), ...new URLSearchParams(location.search).getAll('trip')]);
    for (const k of ['from', 'to', 'adults', 'kids', 'area', 'who', 'note']) if (saved[k]) el[k].value = saved[k];

    form.addEventListener('input', draw);
    form.addEventListener('submit', e => e.preventDefault());
    $$('.step button').forEach(b => b.addEventListener('click', () => {
      const i = $('input', b.parentElement); i.value = Math.min(+i.max, Math.max(+i.min, +i.value + +b.dataset.d)); draw();
    }));
    $$('[data-plan]').forEach(b => b.addEventListener('click', () => { $$('[name=trip]', form).forEach(i => { i.checked = false; }); pick(b.dataset.plan.split(',')); draw(); }));
    send.addEventListener('click', e => { if (problem(read())) { e.preventDefault(); el.from.focus(); } });
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text()); copy.textContent = T.copied; }
      catch { const r = document.createRange(); r.setStartBefore(out); r.setEndAfter(T.es ? esOut : out); getSelection().removeAllRanges(); getSelection().addRange(r); copy.textContent = T.selected; }
      setTimeout(() => { copy.textContent = T.copy; }, 2000);
    });
    draw();
  }
}
