/* Google Analytics events for the Career Packet.
   The packet is one long page, so page views alone cannot show which chapters,
   tools and downloads students use. This file sends named events for those.

   To label a new button or link, add data-track="event_name" (snake_case) and,
   if useful, data-track-label="detail". Copy-template buttons take their label
   from the template's heading.

   Privacy: nothing a student types is sent, except the words of a search when
   they open a search result. Saved stories, pitches, offers and plans stay in
   the browser. If gtag is missing or blocked, nothing happens. */
(function () {
  'use strict';

  function send(name, params) {
    try {
      if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
    } catch (_) { /* analytics must never break the guide */ }
  }
  const clean = text => String(text || '').replace(/\s+/g, ' ').trim().slice(0, 100);
  const chapterOf = node => node && node.closest && node.closest('main > section[id]');
  const chapterName = section => clean(section && (section.querySelector('h2') || {}).textContent);

  // Labeled buttons and links, plus downloads, share buttons and search results.
  document.addEventListener('click', event => {
    const target = event.target.closest && event.target.closest('a, button');
    if (!target) return;
    const chapter = chapterOf(target);
    const tracked = target.closest('[data-track]');
    if (tracked) {
      const label = tracked.dataset.trackLabel
        || (tracked.dataset.track === 'copy_template' && clean((tracked.closest('.tmpl') || {}).querySelector?.('h3')?.textContent))
        || '';
      send(tracked.dataset.track, { label, chapter_id: chapter ? chapter.id : '' });
      return;
    }
    if (target.matches('a[download], a[href$=".pdf"], a[href$=".docx"], a[href$=".xlsx"]')) {
      const file = decodeURIComponent((target.getAttribute('href') || '').split('/').pop());
      send('download_resource', { file_name: file, chapter_id: chapter ? chapter.id : '' });
    } else if (target.matches('.section-share')) {
      send('share', { method: 'copy_link', item_id: chapter ? chapter.id : '' });
    } else if (target.matches('.search-result')) {
      const input = document.getElementById('search-input');
      send('search', {
        search_term: clean(input && input.value).toLowerCase(),
        result_chapter: (target.getAttribute('href') || '').replace('#', '')
      });
    }
  }, true); // capture: read the search box before the result's own handler closes it

  // Practice-problem hints and answers (the "Show a hint" / "Show the answer" boxes).
  document.addEventListener('toggle', event => {
    const details = event.target;
    if (!details.open || !details.matches || !details.matches('.tq-reveal')) return;
    const problem = details.parentElement && details.parentElement.closest('[id]');
    send(details.classList.contains('tq-answer') ? 'reveal_answer' : 'reveal_hint', {
      problem_id: problem ? problem.id : ''
    });
  }, true);

  // "What brings you here?": the goal and optional year a student picks.
  document.addEventListener('change', event => {
    const input = event.target;
    if (!input.matches || !input.matches('#your-path input[name="sit-goal"], #your-path input[name="sit-year"]')) return;
    const picker = document.getElementById('your-path');
    const goal = picker.querySelector('input[name="sit-goal"]:checked');
    const year = picker.querySelector('input[name="sit-year"]:checked');
    if (goal) send('select_goal', { goal: goal.value, year: year ? year.value : '' });
  });

  // Chapters marked read, automatically or with "Mark as read" (sent by guide-nav.js).
  document.addEventListener('career:chapter-read', event => {
    const section = document.getElementById(event.detail.id);
    send('chapter_read', { chapter_id: event.detail.id, chapter_name: chapterName(section), method: event.detail.how });
  });

  // Gearly: count questions, never their text.
  document.addEventListener('submit', event => {
    if (event.target.matches && event.target.matches('.cg-form')) send('gearly_question', {});
  }, true);

  // A chapter counts as viewed once it fills the upper part of the screen for
  // 5 seconds; each chapter is sent at most once per visit.
  const DWELL_MS = 5000;
  const seen = new Set();
  const timers = new Map();
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const id = entry.target.id;
        if (entry.isIntersecting && !seen.has(id) && !timers.has(id)) {
          timers.set(id, setTimeout(() => {
            timers.delete(id);
            if (document.visibilityState !== 'visible') return;
            seen.add(id);
            observer.unobserve(entry.target);
            send('view_chapter', { chapter_id: id, chapter_name: chapterName(entry.target) });
          }, DWELL_MS));
        } else if (!entry.isIntersecting && timers.has(id)) {
          clearTimeout(timers.get(id));
          timers.delete(id);
        }
      });
    }, { rootMargin: '0px 0px -55% 0px' });
    const start = () => document.querySelectorAll('main > section[id]').forEach(section => observer.observe(section));
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
  }
})();
