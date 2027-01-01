(() => {
  const root = document.querySelector('[data-sales-demo]');
  if (!root) return;
  const scenario = root.querySelector('#demo-scenario');
  const message = root.querySelector('#demo-message');
  const button = root.querySelector('#demo-next');
  const result = root.querySelector('#demo-result');
  const examples = {
    quote: {
      message: 'Can you confirm the price for 50 units and delivery by 18 June?',
      assessment: 'The buyer needs a revised price and a confirmed delivery date. Both remain unverified.',
      action: 'Pricing recalculates for 50 units. Operations checks the date. The sales lead owns the reply once both confirm.',
      draft: 'Thanks for confirming the revised quantity. I’m checking the price for 50 units and whether delivery by 18 June is possible. I’ll reply once both are confirmed.'
    },
    quiet: {
      message: 'The proposal was sent last week. No response has been recorded.',
      assessment: 'Check for a recent reply, an agreed decision date or a request to stop before proposing a reminder.',
      action: 'The account owner checks the latest conversation and decides whether a follow-up is appropriate. Stop if the buyer has replied or asked to pause.',
      draft: 'Have you had a chance to review the proposal? If anything needs clarification or the timing has changed, please let me know.'
    },
    technical: {
      message: 'Can your product operate at 60°C? We need confirmation before approving the quotation.',
      assessment: 'The request needs a technical answer. No verified specification is available in this example.',
      action: 'Ask the technical lead to verify the requirement against the specification. Sales reviews the answer before responding.',
      draft: 'Thank you for explaining the operating temperature. I’ve asked our technical team to verify the specification before we confirm suitability.'
    }
  };
  const labels = ['Analyse the request', 'Show responsibilities', 'Prepare a draft', 'Restart this example'];
  let step = 0;
  function reset() {
    step = 0;
    result.replaceChildren();
    message.textContent = examples[scenario.value].message;
    button.textContent = labels[0];
  }
  function add(title, text) {
    const article = document.createElement('article');
    const heading = document.createElement('h3');
    const paragraph = document.createElement('p');
    heading.textContent = title;
    paragraph.textContent = text;
    article.append(heading, paragraph);
    result.append(article);
  }
  scenario.addEventListener('change', reset);
  button.addEventListener('click', () => {
    if (step === 3) { reset(); return; }
    const example = examples[scenario.value];
    const stages = [['Request assessment', example.assessment], ['Proposed responsibilities', example.action], ['Draft for human approval', example.draft]];
    add(...stages[step]);
    step += 1;
    button.textContent = labels[step];
  });
  button.hidden = false;
})();