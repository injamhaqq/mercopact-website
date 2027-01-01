(() => {
  const calendar = document.querySelector('#booking-calendar');
  const status = document.querySelector('#booking-status');
  const direct = document.querySelector('#booking-direct');
  const timeZoneDetails = document.querySelector('#booking-zone');
  const timeZoneName = document.querySelector('#booking-zone-name');
  const timeZoneButton = document.querySelector('#booking-zone-change');
  const compact = window.matchMedia('(max-width: 680px)').matches;
  const localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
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
    if (compact && timeZoneButton.getAttribute('aria-expanded') === 'false') timeZoneDetails.hidden = false;
  }

  schedule('on', { action: 'linkReady', callback: showCalendar });
  schedule('on', { action: 'availabilityLoaded', callback: showCalendar });
  schedule('on', { action: 'linkFailed', callback: showFallback });
  schedule('inline', {
    elementOrSelector: calendar,
    calLink: bookingUrl.pathname.slice(1) + bookingUrl.search,
    config: { layout: 'month_view', theme: 'light' }
  });
  function setEventDetails(hideEventTypeDetails) {
    schedule('ui', {
      layout: 'month_view',
      hideEventTypeDetails,
      cssVarsPerTheme: { light: { 'cal-brand': '#0B1933' } }
    });
  }

  setEventDetails(compact);
  if (compact) {
    timeZoneName.textContent = localTimeZone.replaceAll('_', ' ');
    timeZoneButton.addEventListener('click', () => {
      setEventDetails(false);
      timeZoneButton.setAttribute('aria-expanded', 'true');
      timeZoneName.hidden = true;
      timeZoneButton.textContent = 'Time zone controls shown below';
      timeZoneButton.setAttribute('aria-disabled', 'true');
    }, { once: true });
  }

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
