(() => {
  const calendar = document.querySelector('#booking-calendar');
  const status = document.querySelector('#booking-status');
  const direct = document.querySelector('#booking-direct');
  const bookingUrl = new URL(direct.href);
  const campaign = new URLSearchParams(window.location.search);

  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
    const value = campaign.get(key);
    if (value && /^[a-zA-Z0-9 _.-]{1,80}$/.test(value)) bookingUrl.searchParams.set(key, value);
  }
  direct.href = bookingUrl.href;

  const origin = bookingUrl.origin;
  const namespace = 'mercopact';
  const embedScript = document.createElement('script');
  let timer;
  let state = 'loading';

  function showFallback() {
    if (state !== 'loading') return;
    state = 'fallback';
    window.clearTimeout(timer);
    calendar.hidden = true;
    status.textContent = 'The calendar couldn’t load here. Choose a time on Cal.com.';
  }

  // Cal.com’s inline loader queues commands until its embed script is ready.
  function enqueue(queue, args) {
    queue.q.push(args);
  }

  window.Cal = function (...args) {
    if (args[0] === 'init') {
      const name = args[1];
      const instance = (...command) => enqueue(instance, command);
      instance.q = [];
      window.Cal.ns[name] = instance;
      enqueue(instance, args);
      enqueue(window.Cal, ['initNamespace', name]);
      return;
    }
    enqueue(window.Cal, args);
  };
  window.Cal.q = [];
  window.Cal.ns = {};
  window.Cal.loaded = true;

  calendar.hidden = false;
  status.textContent = 'Loading available times…';
  timer = window.setTimeout(showFallback, 10000);
  window.Cal('init', namespace, { origin });
  const schedule = window.Cal.ns[namespace];

  function showCalendar() {
    state = 'ready';
    window.clearTimeout(timer);
    status.textContent = '';
    calendar.hidden = false;
    calendar.classList.add('is-ready');
  }

  schedule('on', { action: 'linkReady', callback: showCalendar });
  schedule('on', { action: 'availabilityLoaded', callback: showCalendar });
  schedule('on', { action: 'linkFailed', callback: showFallback });
  schedule('inline', {
    elementOrSelector: calendar,
    calLink: bookingUrl.pathname.slice(1) + bookingUrl.search,
    config: { layout: 'month_view', theme: 'light' }
  });
  schedule('ui', {
    hideEventTypeDetails: true,
    layout: 'month_view',
    cssVarsPerTheme: { light: { 'cal-brand': '#0B1933' } }
  });

  const labelFrame = new MutationObserver(() => {
    const frame = calendar.querySelector('iframe');
    if (frame) {
      frame.title = 'Book a call with Injam Haq';
      labelFrame.disconnect();
    }
  });
  labelFrame.observe(calendar, { childList: true, subtree: true });

  embedScript.src = origin + '/embed/embed.js';
  embedScript.onerror = showFallback;
  document.head.append(embedScript);
})();
