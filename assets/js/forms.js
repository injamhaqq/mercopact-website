(() => {
  const form = document.querySelector('#enquiry-form');
  if (!form) return;

  const options = {
    'sales-system': 'Quote Follow-Up System',
    'system-support': 'Sales System Support',
    brief: 'Buyer Development Brief',
    'development-pilot': 'Buyer Development Pilot',
    pilot: 'Buyer Development Brief',
    'market-proof': 'Buyer Development Brief',
    'international-pilot': 'Buyer Development Brief',
    'buyer-development': 'Buyer Development Brief',
    'outreach-sprint': 'Buyer Outreach Sprint',
    ongoing: 'Managed Buyer Development',
    'growth-desk': 'Managed Buyer Development',
    'quote-follow-up': 'Export Quote & Sample Sprint',
    recovery: 'Export Quote & Sample Sprint',
    sprint: 'Export Quote & Sample Sprint',
    specialist: 'Specialist project',
    mandate: 'Specialist project'
  };
  const interest = form.elements.namedItem('package');
  const pageUrl = new URL(location.href);
  const option = pageUrl.searchParams.get('package');
  if (Object.hasOwn(options, option)) interest.value = options[option];

  interest.addEventListener('change', () => {
    const url = new URL(location.href);
    const slug = Object.keys(options).find(key => options[key] === interest.value);
    if (slug) url.searchParams.set('package', slug);
    else url.searchParams.delete('package');
    history.replaceState(history.state, '', url);
  });

  const enquiryHeading = document.querySelector('[data-enquiry-heading]');
  if (enquiryHeading) {
    const panelHeading = document.querySelector('[data-enquiry-panel-heading]');
    const generalEnquiry = document.querySelector('[data-general-enquiry]');
    const briefSummary = document.querySelector('[data-brief-summary]');
    const pilotSummary = document.querySelector('[data-pilot-summary]');
    const quoteSummary = document.querySelector('[data-quote-summary]');
    const generalHeadingText = enquiryHeading.textContent;
    const generalPanelText = panelHeading.textContent;
    const projectDetails = form.elements.namedItem('product');
    const generalPlaceholder = projectDetails.placeholder;
    const updateEnquiryContext = () => {
      const isBrief = interest.value === options.brief;
      const isPilot = interest.value === options['development-pilot'];
      const isQuote = interest.value === options['quote-follow-up'];
      enquiryHeading.textContent = generalHeadingText;
      if (isPilot) enquiryHeading.textContent = 'Request a Buyer Development Pilot scope';
      if (isBrief) enquiryHeading.textContent = 'Check fit for your product';
      if (isQuote) enquiryHeading.textContent = 'Discuss your open quotes or samples';
      panelHeading.textContent = isBrief || isPilot ? 'Tell us what you sell and who you want to reach' : generalPanelText;
      if (isQuote) panelHeading.textContent = 'Tell us where the conversation stopped';
      projectDetails.placeholder = isQuote
        ? 'What did the buyer ask for, and who last replied?'
        : generalPlaceholder;
      generalEnquiry.hidden = isBrief || isPilot || isQuote;
      if (quoteSummary) quoteSummary.hidden = !isQuote;
      briefSummary.hidden = !isBrief;
      pilotSummary.hidden = !isPilot;
    };
    updateEnquiryContext();
    interest.addEventListener('change', updateEnquiryContext);
  }

  const emailDraft = document.querySelector('#email-draft');
  const whatsappDraft = document.querySelector('#whatsapp-draft');
  const copyButton = document.querySelector('#copy-draft');
  const status = form.querySelector('.form-status');
  const preview = form.querySelector('[data-enquiry-preview]');
  const inputs = [
    ['name', 'Name', 'Enter your name.'],
    ['company', 'Company', 'Enter your company name.'],
    ['email', 'Work email', 'Enter a valid work email address.'],
    ['product', 'Sales goal', 'Tell us what you sell and where you need help.']
  ].map(([id, label, error]) => ({
    field: form.elements.namedItem(id),
    feedback: document.getElementById(id + '-error'),
    label,
    error
  }));

  function clearDraft() {
    preview.textContent = '';
    preview.hidden = true;
    for (const link of [emailDraft, whatsappDraft]) {
      link.hidden = true;
      link.removeAttribute('href');
    }
    copyButton.hidden = true;
    status.textContent = '';
  }

  function valid(field) {
    return Boolean(field.value.trim()) && field.validity.valid;
  }

  form.addEventListener('input', event => {
    clearDraft();
    const row = inputs.find(input => input.field === event.target);
    if (row && valid(row.field)) {
      row.field.removeAttribute('aria-invalid');
      row.feedback.textContent = '';
    }
  });
  interest.addEventListener('change', clearDraft);

  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(preview.textContent);
      status.textContent = 'Message copied. Paste it into your email or chat, then send it.';
    } catch {
      status.textContent = 'Select the message above to copy it.';
    }
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    clearDraft();
    let firstInvalid;
    for (const { field, feedback, error } of inputs) {
      if (!valid(field)) {
        field.setAttribute('aria-invalid', 'true');
        feedback.textContent = error;
        firstInvalid ??= field;
      } else {
        field.removeAttribute('aria-invalid');
        feedback.textContent = '';
      }
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const lines = ['Hello MERCOPACT, I’d like to discuss a project.', ''];
    for (const { field, label } of inputs) {
      lines.push(label + ': ' + field.value.trim());
    }
    if (interest.value) lines.push('Interested in: ' + interest.value);
    const source = pageUrl.searchParams.get('utm_source');
    if (source && /^[a-zA-Z0-9 _.-]{1,80}$/.test(source)) lines.push('Enquiry source: ' + source);

    const message = lines.join('\n').toWellFormed();
    // Encode email bodies with CRLF per the mailto URI specification.
    const encodedEmail = encodeURIComponent(message.replace(/\r?\n/g, '\r\n'));
    emailDraft.href = 'mailto:hello@mercopact.com?subject=MERCOPACT%20project%20enquiry&body=' + encodedEmail;
    whatsappDraft.href = 'https://wa.me/8801793122369?text=' + encodeURIComponent(message);
    preview.textContent = message;
    preview.hidden = false;
    emailDraft.hidden = false;
    whatsappDraft.hidden = false;
    copyButton.hidden = false;
    status.textContent = 'Your draft is ready. Open it in email or WhatsApp and press Send.';
    emailDraft.focus();
  });

  form.noValidate = true;
  form.querySelector('[data-prepare]').disabled = false;
})();
