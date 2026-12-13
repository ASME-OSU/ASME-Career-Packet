/* Side chapter list, reading progress and "Choose your situation".
   Runs after the main page script and reuses its storage helpers (storageGet, storageSet, STORAGE_KEYS).

   To list a block under its chapter in the side list, give it an id and a short data-toc label:
     <div id="my-block" data-toc="Short label">…</div>
   To change the suggested reading order, edit GOALS and YEARS below. */
(function () {
  'use strict';

  const chapters = [...document.querySelectorAll('main > section[id]')];
  if (!chapters.length) return;

  // Short chapter names and groups come from the top menu, so both lists always match.
  const groups = [...document.querySelectorAll('.nav-group')].map(group => ({
    title: group.querySelector('summary').textContent.trim(),
    ids: [...group.querySelectorAll('.nav-menu a')]
      .map(link => link.getAttribute('href').slice(1))
      .filter(id => chapters.some(chapter => chapter.id === id))
  })).filter(group => group.ids.length);
  const names = Object.fromEntries(chapters.map(chapter => [chapter.id,
    document.querySelector(`.nav-menu a[href="#${chapter.id}"]`)?.textContent.trim()
    || chapter.querySelector('h2')?.textContent.trim() || chapter.id]));
  const shortName = id => names[id] || id;
  const number = id => String(chapters.findIndex(chapter => chapter.id === id) + 1).padStart(2, '0');

  // ── Suggested reading order ───────────────────────────────────────────────
  const GOALS = {
    internship: { label: 'First internship or co-op', chapters: [
      ['opps', 'Know which kind of role fits you'],
      ['resume', 'Your first proof of what you can do'],
      ['linkedin', 'Recruiters will look you up'],
      ['elevator', 'Your opener at fairs and events'],
      ['careerfair', 'Where many internships start'],
      ['interviews', 'Stories for behavioral rounds'],
      ['technical', 'Common technical questions'],
      ['templates', 'Follow-ups and thank-yous']] },
    fulltime: { label: 'Full-time job', chapters: [
      ['resume', 'Lead with internships and projects'],
      ['portfolio', 'Show your best design work'],
      ['linkedin', 'Make your direction clear'],
      ['networking', 'Referrals open doors'],
      ['careerfair', 'Most full-time hiring starts in the fall'],
      ['interviews', 'Stories with results'],
      ['technical', 'Expect deeper technical rounds'],
      ['offer', 'Compare and respond to offers']] },
    research: { label: 'Research or grad school', chapters: [
      ['gradschool', 'Faculty outreach and the application calendar'],
      ['nointernship', 'Research counts as experience'],
      ['resume', 'A resume for research roles'],
      ['networking', 'Talk with faculty and grad students'],
      ['coverletter', 'Practice for statements of purpose'],
      ['templates', 'Ask someone to be a reference']] },
    fair: { label: 'Career fair coming up', chapters: [
      ['start', 'Highest-impact moves first'],
      ['careerfair', 'Before, during and after the fair'],
      ['elevator', 'Your 30-second opener'],
      ['resume', 'Bring a sharp one-page resume'],
      ['dress', 'What to wear'],
      ['checklist', 'Run the career fair checklist']] },
    interview: { label: 'Interview coming up', chapters: [
      ['interviews', 'STAR stories and practice'],
      ['technical', 'Technical questions to rehearse'],
      ['dress', 'What to wear'],
      ['checklist', 'Run the interview checklist'],
      ['templates', 'Send a thank-you afterward']] },
    offer: { label: 'Deciding on an offer', chapters: [
      ['offer', 'Compare the whole offer'],
      ['templates', 'Accept, decline or ask for more time'],
      ['internship', 'Plan a strong start']] },
    explore: { label: 'Still exploring', chapters: [
      ['paths', 'Find your starting point'],
      ['opps', 'Internship, co-op or externship'],
      ['brand', 'What you want to be known for'],
      ['infosessions', 'A low-pressure way to meet employers'],
      ['networking', 'Learn from people in the field'],
      ['nointernship', 'Other ways to build experience']] }
  };
  // Goals with a date get a link to the event prep planner, set to the matching plan.
  const EVENT_PLANS = { fair: 'careerfair', interview: 'interview', offer: 'offer' };
  const YEARS = {
    freshman: { label: 'Freshman', resume: 'resume-freshman', add: ['infosessions', 'nointernship'],
      tip: 'Externships, project teams and part-time work all count. Open the Freshman example in Resume by Year.' },
    sophomore: { label: 'Sophomore', resume: 'resume-sophomore', add: ['nointernship'],
      tip: 'Apply widely in the fall, and use a project team or research role to fill a gap. Open the Sophomore example in Resume by Year.' },
    junior: { label: 'Junior', resume: 'resume-junior', add: ['portfolio'],
      tip: 'This is the main internship year for many students. Start in late summer and early fall. Open the Junior example in Resume by Year.' },
    senior: { label: 'Senior', resume: 'resume-senior', add: ['offer'],
      tip: 'Full-time recruiting runs mostly in the fall, and grad school deadlines land in December. Open the Senior example in Resume by Year.' },
    grad: { label: 'Grad student', resume: 'resume-senior', add: ['portfolio'],
      tip: 'Lead with your research and its results. The Senior example in Resume by Year is the closest match.' }
  };
  const YEAR_ADDS_FOR = ['internship', 'fulltime', 'explore'];

  const readSituation = () => {
    const saved = storageGet(STORAGE_KEYS.situation, null);
    return saved && YEARS[saved.year] && GOALS[saved.goal] ? saved
      : saved && (YEARS[saved.year] || GOALS[saved.goal]) ? { year: YEARS[saved.year] ? saved.year : '', goal: GOALS[saved.goal] ? saved.goal : '' } : null;
  };
  function pathFor(situation) {
    if (!situation?.goal) return [];
    const list = GOALS[situation.goal].chapters.map(([id, why]) => ({ id, why }));
    const year = YEARS[situation.year];
    if (year && YEAR_ADDS_FOR.includes(situation.goal)) {
      year.add.forEach(id => { if (!list.some(item => item.id === id)) list.push({ id, why: `Useful for a ${year.label.toLowerCase()}` }); });
    }
    return list.map(item => ({ ...item, href: item.id === 'resume' && year ? year.resume : item.id }));
  }

  // ── Reading progress ──────────────────────────────────────────────────────
  const READ_AFTER_SECONDS = 15;
  const loadProgress = () => {
    const saved = storageGet(STORAGE_KEYS.progress, null);
    return { read: saved?.read && typeof saved.read === 'object' ? saved.read : {}, time: saved?.time && typeof saved.time === 'object' ? saved.time : {} };
  };
  let progress = loadProgress();
  const saveProgress = () => storageSet(STORAGE_KEYS.progress, progress);
  const isRead = id => Boolean(progress.read[id]);
  function setRead(id, read, how = 'button') {
    if (read) progress.read[id] = new Date().toISOString().slice(0, 10);
    else delete progress.read[id];
    saveProgress();
    render();
    // assets/analytics.js listens for this to count chapters read.
    if (read) document.dispatchEvent(new CustomEvent('career:chapter-read', { detail: { id, how } }));
  }
  const checklistCount = () => {
    const boxes = document.querySelectorAll('.cli input[type="checkbox"]');
    return { done: [...boxes].filter(box => box.checked).length, total: boxes.length };
  };

  // Count time spent in each chapter; a chapter counts as read once its end is on screen
  // after at least READ_AFTER_SECONDS there. Fast scrolling past does not count.
  let current = null;
  let dirty = false;
  setInterval(() => {
    if (document.visibilityState !== 'visible' || !current) return;
    progress.time[current] = Math.min((progress.time[current] || 0) + 1, 36000);
    dirty = true;
    chapters.forEach(chapter => {
      if (isRead(chapter.id) || (progress.time[chapter.id] || 0) < READ_AFTER_SECONDS || chapter.offsetParent === null) return;
      const end = chapter.querySelector(':scope > .chapter-next');
      const box = (end || chapter).getBoundingClientRect();
      if (box.top < innerHeight && box.bottom > 0) { setRead(chapter.id, true, 'auto'); dirty = false; }
    });
  }, 1000);
  setInterval(() => { if (dirty) { saveProgress(); dirty = false; } }, 10000);
  addEventListener('pagehide', () => { if (dirty) saveProgress(); });

  // ── Side chapter list ─────────────────────────────────────────────────────
  const rail = document.getElementById('chapter-rail');
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const RAIL_PREF = 'asme-career-rail';
  let railCollapsed = false;
  try { railCollapsed = localStorage.getItem(RAIL_PREF) === 'collapsed'; } catch (_) {}
  const setCollapsed = collapsed => {
    railCollapsed = collapsed;
    document.documentElement.classList.toggle('rail-collapsed', collapsed);
    try { localStorage.setItem(RAIL_PREF, collapsed ? 'collapsed' : 'open'); } catch (_) {}
    renderRail();
  };
  document.documentElement.classList.toggle('rail-collapsed', railCollapsed);
  let pathOnly = false;
  let activeSub = null;

  function renderRail() {
    if (!rail) return;
    rail.hidden = false;
    const situation = readSituation();
    const path = pathFor(situation);
    const pathIds = path.map(item => item.id);
    const readCount = chapters.filter(chapter => isRead(chapter.id)).length;
    const toggle = el('button', 'rail-toggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', String(!railCollapsed));
    toggle.setAttribute('aria-label', railCollapsed ? 'Show the chapter list' : 'Hide the chapter list');
    toggle.innerHTML = railCollapsed ? '<span aria-hidden="true">☰</span>' : '<span aria-hidden="true">‹</span> Hide';
    toggle.addEventListener('click', () => setCollapsed(!railCollapsed));
    if (railCollapsed) {
      const mini = el('div', 'rail-mini');
      const count = el('span', 'rail-mini-count', `${readCount}/${chapters.length}`);
      count.title = `${readCount} of ${chapters.length} chapters read`;
      mini.append(toggle, count);
      rail.replaceChildren(mini);
      return;
    }

    const head = el('div', 'rail-head');
    const top = el('div', 'rail-top');
    top.append(el('span', 'rail-kicker', 'Chapters'), toggle);
    const meter = el('div', 'rail-meter');
    const meterRow = el('div', 'rail-meter-row');
    const meterText = el('p', 'rail-meter-text');
    meterText.innerHTML = `<strong>${readCount}</strong> of ${chapters.length} chapters read`;
    meterRow.append(meterText);
    if (readCount) {
      const reset = el('button', 'rail-reset', 'Reset');
      reset.type = 'button';
      reset.setAttribute('aria-label', 'Reset chapters read');
      reset.addEventListener('click', resetProgress);
      meterRow.append(reset);
    }
    const bar = el('div', 'rail-bar');
    bar.setAttribute('aria-hidden', 'true');
    const fill = el('i');
    fill.style.width = `${Math.round(readCount / chapters.length * 100)}%`;
    bar.append(fill);
    meter.append(meterRow, bar);
    head.append(top, meter);

    const you = el('div', 'rail-you');
    if (situation?.goal) {
      const label = [YEARS[situation.year]?.label, GOALS[situation.goal].label].filter(Boolean).join(' · ');
      const done = pathIds.filter(isRead).length;
      you.append(el('span', 'rail-you-kicker', 'Your path'), el('strong', '', label));
      const row = el('div', 'rail-you-row');
      row.append(el('span', '', `${done} of ${pathIds.length} done`));
      const change = el('a', '', 'Change');
      change.href = '#your-path';
      change.addEventListener('click', () => { editing = true; renderPicker(); });
      row.append(change);
      you.append(row);
      const only = el('label', 'rail-only');
      const box = el('input');
      box.type = 'checkbox';
      box.checked = pathOnly;
      box.addEventListener('change', () => { pathOnly = box.checked; renderRail(); });
      only.append(box, el('span', '', 'Show only my path'));
      you.append(only);
    } else {
      const pick = el('a', 'rail-pick', 'Choose your situation →');
      pick.href = '#your-path';
      you.append(el('span', 'rail-you-kicker', 'Not sure where to start?'), pick);
    }
    head.append(you);

    const list = el('nav', 'rail-list');
    list.setAttribute('aria-label', 'All chapters');
    const sections = pathOnly && pathIds.length
      ? [{ title: 'Your path, in order', ids: pathIds }]
      : groups;
    sections.forEach(group => {
      list.append(el('p', 'rail-group', group.title));
      const ol = el('ol', 'rail-items');
      group.ids.forEach(id => {
        const li = el('li', 'rail-item');
        li.dataset.chapter = id;
        if (id === current) li.classList.add('is-current');
        if (isRead(id)) li.classList.add('is-read');
        if (pathIds.includes(id)) li.classList.add('is-path');
        const a = el('a', 'rail-link');
        a.href = `#${pathOnly ? (path.find(item => item.id === id)?.href || id) : id}`;
        a.append(el('span', 'rail-num', number(id)), el('span', 'rail-name', shortName(id)));
        const state = el('span', 'rail-state');
        if (id === 'checklist') {
          const { done, total } = checklistCount();
          state.textContent = `${done}/${total}`;
          state.classList.add('rail-count');
        } else if (isRead(id)) state.textContent = '✓';
        else if (pathIds.includes(id)) state.classList.add('rail-dot');
        const notes = [isRead(id) ? 'read' : '', pathIds.includes(id) ? 'on your path' : ''].filter(Boolean);
        if (notes.length) a.append(el('span', 'sr-only', ` (${notes.join(', ')})`));
        a.append(state);
        if (id === current) a.setAttribute('aria-current', 'location');
        li.append(a);
        const subs = [...document.getElementById(id).querySelectorAll('[data-toc][id]')]
          .filter(node => !node.closest('[hidden]'));
        if (id === current && subs.length) {
          const sub = el('ol', 'rail-sub');
          subs.forEach(node => {
            const item = el('li');
            const link = el('a', node.id === activeSub ? 'is-active' : '', node.dataset.toc);
            link.href = `#${node.id}`;
            item.append(link);
            sub.append(item);
          });
          li.append(sub);
        }
        ol.append(li);
      });
      list.append(ol);
    });
    const foot = el('div', 'rail-foot');
    const installButton = document.getElementById('install-app');
    if (installButton && installButton.style.display !== 'none') {
      const install = el('button', 'rail-install', 'Install app');
      install.type = 'button';
      install.addEventListener('click', () => installButton.click());
      foot.append(install);
    }
    const scrollTop = rail.scrollTop;
    rail.replaceChildren(head, list, foot);
    rail.scrollTop = scrollTop;
    const currentItem = rail.querySelector('.rail-item.is-current');
    if (currentItem) {
      const box = currentItem.getBoundingClientRect(), bounds = rail.getBoundingClientRect();
      if (box.top < bounds.top + 140 || box.bottom > bounds.bottom - 20) rail.scrollTop += box.top - bounds.top - 160;
    }
  }

  function resetProgress() {
    if (!confirm('Reset which chapters are marked as read? Your checklists, stories and other saved tools stay.')) return;
    progress = { read: {}, time: {} };
    saveProgress();
    render();
  }

  // Top menu and phone menu: mark chapters that are read or on the student's path.
  function renderMenus() {
    const pathIds = pathFor(readSituation()).map(item => item.id);
    document.querySelectorAll('.nav-menu a').forEach(link => {
      const id = link.getAttribute('href').slice(1);
      if (!chapters.some(chapter => chapter.id === id)) return;
      link.classList.toggle('is-read', isRead(id));
      link.classList.toggle('is-path', pathIds.includes(id));
      link.querySelector('.menu-state')?.remove();
      const notes = [isRead(id) ? 'read' : '', pathIds.includes(id) ? 'on your path' : ''].filter(Boolean);
      if (notes.length) link.append(el('span', 'menu-state sr-only', ` (${notes.join(', ')})`));
    });
    const readCount = chapters.filter(chapter => isRead(chapter.id)).length;
    const heading = document.querySelector('.mobile-menu-heading span');
    if (heading) heading.textContent = `${readCount} of ${chapters.length} read`;
    // Phone menu: a way to reset chapters read, shown once something is read.
    const settings = document.querySelector('.mobile-menu-settings');
    let reset = document.getElementById('menu-reset-progress');
    if (settings && !reset) {
      reset = el('button', 'menu-reset', 'Reset chapters read');
      reset.type = 'button';
      reset.id = 'menu-reset-progress';
      reset.addEventListener('click', resetProgress);
      settings.append(reset);
    }
    if (reset) reset.hidden = !readCount;
  }

  // Chapter footers: a button to mark the chapter read or not read.
  function renderFooters() {
    chapters.forEach(chapter => {
      const footer = chapter.querySelector(':scope > .chapter-next');
      if (!footer) return;
      let button = footer.querySelector('.mark-read');
      if (!button) {
        button = el('button', 'mark-read');
        button.type = 'button';
        button.addEventListener('click', () => setRead(chapter.id, !isRead(chapter.id)));
        footer.querySelector('span')?.after(button);
      }
      const read = isRead(chapter.id);
      button.setAttribute('aria-pressed', String(read));
      button.textContent = read ? '✓ Read' : 'Mark as read';
      button.title = read ? 'Click to mark this chapter as not read' : 'Mark this chapter as read';
      renderPathNext(chapter, footer);
    });
  }
  // At the end of a chapter on the student's path, point to the next unread chapter on that path.
  function renderPathNext(chapter, footer) {
    footer.querySelector('.path-next')?.remove();
    const path = pathFor(readSituation());
    const here = path.findIndex(item => item.id === chapter.id);
    if (here < 0) return;
    const after = [...path.slice(here + 1), ...path.slice(0, here)];
    const next = after.find(item => !isRead(item.id));
    const box = el('p', 'path-next');
    if (next) {
      const link = el('a');
      link.href = `#${next.href}`;
      link.append(el('span', 'path-next-kicker', 'Next on your path'), el('strong', '', `${number(next.id)} ${shortName(next.id)} →`));
      box.append(link);
    } else if (isRead(chapter.id)) {
      box.append(el('span', 'path-next-kicker', 'Your path'), el('strong', '', 'Every chapter on your path is read.'));
    } else {
      box.append(el('span', 'path-next-kicker', 'Your path'), el('strong', '', 'This is the last unread chapter on your path.'));
    }
    footer.append(box);
  }

  // ── Choose your situation (the "What brings you here?" box at the top) ──
  // Two states: choosing (year and goal buttons), then a short summary of the student's path
  // with a "Next up" link. "Change" goes back to choosing.
  const picker = document.getElementById('your-path');
  const result = document.getElementById('sit-result');
  const controls = picker?.querySelector('.sit-controls');
  const lead = picker?.querySelector('.route-lead');
  let editing = !readSituation()?.goal;
  function renderPicker() {
    if (!picker) return;
    const situation = readSituation();
    picker.querySelectorAll('input[name="sit-year"]').forEach(input => { input.checked = input.value === situation?.year; });
    picker.querySelectorAll('input[name="sit-goal"]').forEach(input => { input.checked = input.value === situation?.goal; });
    const path = pathFor(situation);
    const showControls = editing || !path.length;
    picker.classList.toggle('is-chosen', !showControls);
    if (controls) controls.hidden = !showControls;
    if (lead) lead.hidden = !showControls;
    if (showControls) {
      const nodes = [];
      if (!situation?.goal) nodes.push(el('p', 'sit-empty', situation?.year ? 'Now choose what you’re working toward.' : 'Start with your goal. Your year is optional.'));
      else {
        if (!situation.year) nodes.push(el('p', 'sit-empty', 'Add your year if you like, or go straight to your path.'));
        const done = el('button', 'sit-done', 'Show my path →');
        done.type = 'button';
        done.addEventListener('click', () => { editing = false; renderPicker(); picker.querySelector('.sit-next, .sit-change')?.focus(); });
        const clear = el('button', 'sit-clear', 'Clear my choice');
        clear.type = 'button';
        clear.addEventListener('click', () => { storageRemove(STORAGE_KEYS.situation); pathOnly = false; editing = true; render(); });
        const row = el('div', 'sit-actions');
        row.append(done, clear);
        nodes.push(row);
      }
      result.replaceChildren(...nodes);
      return;
    }
    const year = YEARS[situation.year];
    const done = path.filter(item => isRead(item.id)).length;
    const head = el('div', 'sit-head');
    const who = el('p', 'sit-title');
    who.append(el('strong', '', [year?.label, GOALS[situation.goal].label].filter(Boolean).join(' · ')));
    who.append(el('span', '', ` · ${done} of ${path.length} read`));
    const change = el('button', 'sit-change', 'Change');
    change.type = 'button';
    change.addEventListener('click', () => { editing = true; renderPicker(); picker.querySelector('input:checked, input')?.focus(); });
    head.append(who, change);
    const bar = el('div', 'rail-bar sit-bar');
    bar.setAttribute('aria-hidden', 'true');
    const fill = el('i');
    fill.style.width = `${Math.round(done / path.length * 100)}%`;
    bar.append(fill);
    const nodes = [head, bar];
    const planType = EVENT_PLANS[situation.goal];
    if (planType) {
      const plan = el('a', 'sit-plan');
      plan.href = '#prep-planner';
      plan.append(el('span', 'sit-next-kicker', 'First, if you know the date'), el('strong', '', 'Build a dated prep plan →'));
      plan.addEventListener('click', () => {
        const type = document.getElementById('prep-type');
        if (type) type.value = planType;
        setTimeout(() => document.getElementById('prep-date')?.focus({ preventScroll: true }), 400);
      });
      nodes.push(plan);
    }
    const next = path.find(item => !isRead(item.id));
    if (next) {
      const go = el('a', 'sit-next');
      go.href = `#${next.href}`;
      go.append(el('span', 'sit-next-kicker', done ? 'Continue' : 'Start with'), el('strong', '', `${number(next.id)} ${shortName(next.id)}`), el('span', 'sit-next-why', next.why));
      nodes.push(go);
    } else nodes.push(el('p', 'sit-finished', 'You’ve read every chapter on your path. Browse the rest from the chapter list.'));
    const ol = el('ol', 'sit-list');
    path.forEach(item => {
      const li = el('li', isRead(item.id) ? 'is-read' : '');
      const a = el('a');
      a.href = `#${item.href}`;
      a.title = item.why;
      a.append(el('span', 'sit-num', number(item.id)), el('span', 'sit-name', shortName(item.id)));
      a.append(el('span', 'sit-state', isRead(item.id) ? '✓' : ''));
      if (isRead(item.id)) a.append(el('span', 'sr-only', ' (read)'));
      li.append(a);
      ol.append(li);
    });
    nodes.push(ol);
    if (year) nodes.push(el('p', 'sit-tip', year.tip));
    result.replaceChildren(...nodes);
  }
  picker?.addEventListener('change', event => {
    if (!event.target.matches('input[type="radio"]')) return;
    const before = readSituation();
    const year = picker.querySelector('input[name="sit-year"]:checked')?.value || '';
    const goal = picker.querySelector('input[name="sit-goal"]:checked')?.value || '';
    storageSet(STORAGE_KEYS.situation, { year, goal });
    // Show the path as soon as both are chosen for the first time; while changing, wait for "Show my path".
    if (year && goal && !(before?.year && before?.goal)) editing = false;
    render();
  });
  // The side list's "Change" and "Choose your situation" links open the choices.
  addEventListener('hashchange', () => { if (location.hash === '#your-path') { editing = true; renderPicker(); } });

  // Open a closed resume example when a path link points at it.
  function openTarget() {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target?.tagName === 'DETAILS') target.open = true;
  }
  addEventListener('hashchange', openTarget);
  openTarget();

  // ── Keep the lists in step with scrolling ────────────────────────────────
  function render() { renderRail(); renderMenus(); renderFooters(); renderPicker(); }
  const chapterObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting && entry.target.id !== current) {
        current = entry.target.id;
        activeSub = null;
        renderRail();
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  chapters.forEach(chapter => chapterObserver.observe(chapter));
  const subObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      activeSub = entry.target.id;
      rail?.querySelectorAll('.rail-sub a').forEach(link => link.classList.toggle('is-active', link.getAttribute('href') === `#${activeSub}`));
    });
  }, { rootMargin: '-30% 0px -60% 0px' });
  document.querySelectorAll('main [data-toc][id]').forEach(node => subObserver.observe(node));
  addEventListener('storage', event => {
    if (event.key === STORAGE_KEYS.progress) progress = loadProgress();
    if (event.key === STORAGE_KEYS.progress || event.key === STORAGE_KEYS.situation) render();
  });

  document.addEventListener('install-availability', () => renderRail());
  window.refreshGuideNav = reload => { if (reload) progress = loadProgress(); render(); };
  render();
})();
