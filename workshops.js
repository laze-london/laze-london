// Laze workshops: the one place to edit workshop sizes, prices and session dates.
// Used by workshops.html (prices on the size cards) and booking.html (the booking form).
//
// To add a session: copy a line in `sessions`, change the date, and set
// `spacesLeft` (start at the size's maxGroup, 0 shows the session as fully booked).
// Times are worked out from the date: weekdays start at 11am, weekends at 10am,
// and the finish is the start plus the size's hours. To give one session a
// different start, add e.g. `start: 9` (24-hour clock) to its line.

const LAZE_WORKSHOPS = {
  footstool: {
    name: 'Footstool workshop',
    sizes: {
      small:  { label: 'Small',  price: 200, maxGroup: 5, hours: '4 hours',  size: '40 × 60 cm' },
      medium: { label: 'Medium', price: 300, maxGroup: 4, hours: '5 hours',  size: '80 × 50 cm' },
      large:  { label: 'Large',  price: 350, maxGroup: 3, hours: '6 hours',  size: '120 × 60 cm' },
    },
    sessions: [
      { id: 'fs-m-2027-01-08', size: 'medium', date: '2027-01-08', spacesLeft: 4 },
      { id: 'fs-l-2027-01-09', size: 'large',  date: '2027-01-09', spacesLeft: 3 },
      { id: 'fs-m-2027-01-20', size: 'medium', date: '2027-01-20', spacesLeft: 4 },
      { id: 'fs-m-2027-01-22', size: 'medium', date: '2027-01-22', spacesLeft: 4 },
      { id: 'fs-s-2027-01-23', size: 'small',  date: '2027-01-23', spacesLeft: 5 },
      { id: 'fs-l-2027-01-27', size: 'large',  date: '2027-01-27', spacesLeft: 3 },
      { id: 'fs-l-2027-01-29', size: 'large',  date: '2027-01-29', spacesLeft: 3 },
      { id: 'fs-m-2027-01-30', size: 'medium', date: '2027-01-30', spacesLeft: 4 },
      { id: 'fs-s-2027-01-31', size: 'small',  date: '2027-01-31', spacesLeft: 5 },
      { id: 'fs-s-2027-02-03', size: 'small',  date: '2027-02-03', spacesLeft: 5 },
      { id: 'fs-l-2027-02-11', size: 'large',  date: '2027-02-11', spacesLeft: 3 },
      { id: 'fs-m-2027-02-12', size: 'medium', date: '2027-02-12', spacesLeft: 4 },
      { id: 'fs-s-2027-02-13', size: 'small',  date: '2027-02-13', spacesLeft: 5 },
      { id: 'fs-l-2027-02-17', size: 'large',  date: '2027-02-17', spacesLeft: 3 },
      { id: 'fs-m-2027-02-18', size: 'medium', date: '2027-02-18', spacesLeft: 4 },
      { id: 'fs-s-2027-02-19', size: 'small',  date: '2027-02-19', spacesLeft: 5 },
      { id: 'fs-s-2027-02-26', size: 'small',  date: '2027-02-26', spacesLeft: 5 },
      { id: 'fs-l-2027-02-27', size: 'large',  date: '2027-02-27', spacesLeft: 3 },
      { id: 'fs-m-2027-02-28', size: 'medium', date: '2027-02-28', spacesLeft: 4 },
    ],
  },
};

// Card payments: paste a Stripe Payment Link for each size and number of places.
// Each link is for a fixed quantity (e.g. medium, 2 places = £600), so customers
// can't change the number of places on Stripe's page. The booking page adds the
// session id to the link (client_reference_id), so each payment in Stripe shows
// which date it's for. Leave a link empty ('') and that booking goes by email instead.
const LAZE_PAYMENT_LINKS = {
  small:  { 1: 'https://book.stripe.com/fZufZi74mfFpblgbh81VK0b', 2: 'https://book.stripe.com/7sY5kE1K28cX8942KC1VK0c', 3: 'https://book.stripe.com/8x2dRa2O6dxh3SO0Cu1VK0d', 4: 'https://book.stripe.com/aFabJ2ewO1Oz3SObh81VK0e', 5: 'https://book.stripe.com/3cIfZibkCal560W5WO1VK0f' },
  medium: { 1: 'https://book.stripe.com/14A6oIagyfFpgFA70S1VK07', 2: 'https://book.stripe.com/4gM00k1K21Oz2OK3OG1VK08', 3: 'https://book.stripe.com/cNi7sM88qgJt60Wfxo1VK09', 4: 'https://book.stripe.com/4gM9AU2O61Oz3SO3OG1VK0a' },
  large:  { 1: 'https://book.stripe.com/eVqeVegEW3WHahcclc1VK04', 2: 'https://book.stripe.com/28E9AUfASdxhgFA1Gy1VK05', 3: 'https://book.stripe.com/28E4gA9cu78T894gBs1VK06' },
};

// Bookings without a payment link are sent as a pre-filled email to this address.
const LAZE_BOOKING_EMAIL = 'heather@laze.london';

(function () {
  const ws = LAZE_WORKSHOPS.footstool;

  // Start and finish, e.g. "11am to 4pm". Weekdays 11am, weekends 10am.
  function hourText(h) { return h === 12 ? '12pm' : h > 12 ? `${h - 12}pm` : `${h}am`; }
  function sessionTime(s) {
    const day = new Date(`${s.date}T12:00:00`).getDay();
    const start = s.start != null ? s.start : (day === 0 || day === 6 ? 10 : 11);
    return `${hourText(start)} to ${hourText(start + parseInt(ws.sizes[s.size].hours, 10))}`;
  }
  const gbp = (n) => '£' + n;
  const longDate = (iso) =>
    new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const upcoming = (s) => new Date(s.date + 'T23:59:59') >= new Date();

  // ----- Workshops page: fill prices and next dates on the size cards -----
  document.querySelectorAll('[data-size-card]').forEach((card) => {
    const key = card.getAttribute('data-size-card');
    const size = ws.sizes[key];
    if (!size) return;
    card.querySelector('[data-price]').textContent = gbp(size.price);
    card.querySelector('[data-hours]').textContent = size.hours;
    card.querySelector('[data-group]').textContent = size.maxGroup + ' per session';
    card.querySelector('[data-dims]').textContent = size.size;
    const next = ws.sessions.filter((s) => s.size === key && upcoming(s) && s.spacesLeft > 0);
    card.querySelector('[data-next]').textContent = next.length
      ? 'Next session: ' + longDate(next[0].date)
      : 'New dates coming soon';
  });

  // ----- Booking confirmed page (Stripe sends customers here after paying) -----
  const confirm = document.querySelector('[data-confirm]');
  if (confirm) {
    let b = null;
    try { b = JSON.parse(localStorage.getItem('laze-booking') || 'null'); } catch (e) { /* ignore */ }
    if (b && b.gift) {
      confirm.querySelector('[data-confirm-title]').textContent = 'Thank you for your gift order';
      confirm.querySelector('[data-confirm-lead]').textContent =
        "Your payment has gone through and a receipt is on its way to your inbox. I'll email you the voucher code shortly. It's valid for 6 months from today.";
      const next = confirm.querySelector('[data-confirm-next]');
      next.innerHTML = '';
      [
        'Pass the code on to the lucky person, with a card if you like.',
        'They choose a date that suits them on the booking page and enter the code instead of paying.',
        'Once they\'ve booked a date, I\'ll email them a list of fabrics to choose from. They confirm their choice at least 1 week before the session.',
        'On the day they pick their legs and take their finished footstool home.',
      ].forEach((t) => { const li = document.createElement('li'); li.textContent = t; next.appendChild(li); });
    }
    if (b) {
      const dl = confirm.querySelector('[data-confirm-rows]');
      [['Workshop', b.workshop], [b.gift ? 'Voucher' : 'Date', b.date], ['Places', b.places], ['Paid', b.total]]
        .forEach(([k, v]) => {
          const dt = document.createElement('dt'); dt.textContent = k;
          const dd = document.createElement('dd'); dd.textContent = v;
          dl.append(dt, dd);
        });
      dl.hidden = false;
    }
    return;
  }

  // ----- Booking page -----
  const form = document.getElementById('bookingForm');
  if (!form) return;

  const GIFT = 'gift';
  const sizeGroup = form.querySelector('[data-size-options]');
  const sessionList = form.querySelector('[data-session-list]');
  const placesSelect = form.querySelector('#places');
  const voucherStep = form.querySelector('[data-voucher-step]');
  const voucherInput = form.querySelector('#voucher');
  const summary = document.querySelector('[data-summary]');
  const status = document.getElementById('bookingStatus');
  const done = document.querySelector('[data-booking-done]');
  const detailsStep = form.querySelector('[data-details-step]');
  const submitBtn = document.querySelector('[data-submit]');
  const notes = {
    pay: document.querySelector('[data-pay-note]'),
    email: document.querySelector('[data-email-note]'),
    voucher: document.querySelector('[data-voucher-note]'),
  };

  let size = new URLSearchParams(location.search).get('size');
  if (!ws.sizes[size]) size = 'small';
  let sessionId = new URLSearchParams(location.search).has('gift') ? 'gift' : null;

  const isGift = () => sessionId === GIFT;
  const voucherCode = () => (isGift() ? '' : voucherInput.value.trim().toUpperCase());
  const payLink = () => ((LAZE_PAYMENT_LINKS[size] || {})[placesSelect.value] || '').trim();
  // How this booking is completed: redeem a voucher (email), pay by card (Stripe), or email.
  const mode = () => (voucherCode() ? 'voucher' : payLink() ? 'pay' : 'email');

  function renderMode() {
    const m = mode();
    voucherStep.hidden = isGift();
    detailsStep.hidden = m === 'pay';
    submitBtn.textContent = { pay: 'Continue to payment', voucher: 'Book with voucher', email: isGift() ? 'Send gift order' : 'Send booking' }[m];
    Object.entries(notes).forEach(([k, el]) => { el.hidden = k !== m; });
  }

  // Size buttons
  Object.entries(ws.sizes).forEach(([key, s]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'variant-opt';
    btn.setAttribute('aria-pressed', 'false');
    btn.dataset.size = key;
    btn.innerHTML = `<span class="size-opt__label"></span><span class="size-opt__meta"></span><span class="size-opt__meta"></span>`;
    btn.querySelector('.size-opt__label').textContent = s.label;
    const meta = btn.querySelectorAll('.size-opt__meta');
    meta[0].textContent = gbp(s.price);
    meta[1].textContent = s.hours;
    btn.addEventListener('click', () => { size = key; if (!isGift()) sessionId = null; render(); });
    sizeGroup.appendChild(btn);
  });

  function sessionOption(id, title, sub, side, disabled) {
    const label = document.createElement('label');
    label.className = 'session' + (disabled ? ' is-full' : '') + (id === GIFT ? ' session--gift' : '');
    label.innerHTML = `
      <input type="radio" name="session" />
      <span class="session__date"></span>
      <span class="session__time"></span>
      <span class="session__spaces"></span>`;
    const input = label.querySelector('input');
    input.value = id;
    input.disabled = disabled;
    input.checked = id === sessionId;
    input.addEventListener('change', () => { sessionId = id; render(); });
    label.querySelector('.session__date').textContent = title;
    label.querySelector('.session__time').textContent = sub;
    label.querySelector('.session__spaces').textContent = side;
    return label;
  }

  function renderSessions() {
    sessionList.innerHTML = '';
    const list = ws.sessions.filter((s) => s.size === size && upcoming(s));
    if (!list.length) {
      const p = document.createElement('p');
      p.className = 'booking-empty';
      p.innerHTML = 'No dates for this size right now. <a href="#contact">Get in touch</a> and I\'ll let you know when new ones go up.';
      sessionList.appendChild(p);
    }
    list.forEach((s) => {
      const full = s.spacesLeft <= 0;
      sessionList.appendChild(sessionOption(
        s.id, longDate(s.date), sessionTime(s),
        full ? 'Fully booked' : `${s.spacesLeft} of ${ws.sizes[s.size].maxGroup} places left`,
        full));
    });
    sessionList.appendChild(sessionOption(
      GIFT, 'Buy as a gift, no date yet',
      'You\'ll get a voucher code by email, valid for 6 months from purchase. They choose a date when it suits them.',
      'Gift voucher', false));
  }

  function renderPlaces() {
    const s = ws.sessions.find((x) => x.id === sessionId);
    const max = s ? s.spacesLeft : ws.sizes[size].maxGroup;
    const current = Math.min(parseInt(placesSelect.value, 10) || 1, max);
    placesSelect.innerHTML = '';
    for (let i = 1; i <= max; i++) {
      const o = document.createElement('option');
      o.value = String(i);
      o.textContent = i === 1 ? '1 person' : `${i} people`;
      placesSelect.appendChild(o);
    }
    placesSelect.value = String(current);
  }

  function total() {
    const places = parseInt(placesSelect.value, 10) || 1;
    return places * ws.sizes[size].price;
  }

  function dateText() {
    const s = ws.sessions.find((x) => x.id === sessionId);
    if (isGift()) return 'Gift voucher, date chosen later (valid 6 months)';
    return s ? `${longDate(s.date)}, ${sessionTime(s)}` : 'Choose a date';
  }

  function renderSummary() {
    const places = parseInt(placesSelect.value, 10) || 1;
    const rows = [
      ['Workshop', `${ws.sizes[size].label} footstool`],
      ['Date', dateText()],
      ['Places', String(places)],
    ];
    if (voucherCode()) rows.push(['Voucher', voucherCode()]);
    const dl = summary.querySelector('[data-summary-rows]');
    dl.innerHTML = '';
    rows.forEach(([k, v]) => {
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v;
      dl.append(dt, dd);
    });
    summary.querySelector('[data-summary-total]').textContent = voucherCode() ? 'Voucher' : gbp(total());
  }

  function render() {
    sizeGroup.querySelectorAll('.variant-opt').forEach((b) => {
      const on = b.dataset.size === size;
      b.classList.toggle('is-selected', on);
      b.setAttribute('aria-pressed', String(on));
    });
    renderSessions();
    renderPlaces();
    renderSummary();
    renderMode();
  }

  form.addEventListener('change', (e) => {
    if (e.target === placesSelect) { renderSummary(); renderMode(); }
  });
  voucherInput.addEventListener('input', () => { renderSummary(); renderMode(); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const s = ws.sessions.find((x) => x.id === sessionId);
    if (!s && !isGift()) { status.textContent = 'Please choose a date, or buy as a gift.'; sessionList.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }

    const m = mode();
    const ref = isGift() ? `gift-${size}` : s.id;
    if (m === 'pay') {
      status.textContent = 'Taking you to secure payment…';
      // Remember what was booked so the confirmation page can show it after Stripe.
      try {
        localStorage.setItem('laze-booking', JSON.stringify({
          gift: isGift(), workshop: `${ws.sizes[size].label} footstool`, date: dateText(),
          places: placesSelect.value, total: gbp(total()), ref,
        }));
      } catch (err) { /* private browsing: the page still works without it */ }
      window.location.href = payLink() + (payLink().includes('?') ? '&' : '?') + 'client_reference_id=' + encodeURIComponent(ref);
      return;
    }

    const name = form.fullName.value.trim();
    const email = form.bookEmail.value.trim();
    if (!name) { status.textContent = 'Please enter your name.'; form.fullName.focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { status.textContent = 'Please enter a valid email.'; form.bookEmail.focus(); return; }
    status.textContent = '';

    const places = placesSelect.value;
    const label = ws.sizes[size].label;
    const intro = isGift()
      ? `I'd like to buy a gift voucher for the ${label.toLowerCase()} footstool workshop.`
      : `I'd like to book the ${label.toLowerCase()} footstool workshop.`;
    const body = [
      'Hi Heather,',
      '',
      intro,
      '',
      `Date: ${dateText()}`,
      `Places: ${places}`,
      m === 'voucher' ? `Voucher code: ${voucherCode()}` : `Total: ${gbp(total())}`,
      '',
      `Name: ${name}`,
      `Email: ${email}`,
      `Phone: ${form.bookPhone.value.trim() || 'Not given'}`,
      '',
      form.notes.value.trim() ? `Notes: ${form.notes.value.trim()}` : '',
    ].join('\n');
    const subject = isGift()
      ? `Gift voucher: ${label} footstool workshop`
      : `Workshop booking${m === 'voucher' ? ' (voucher)' : ''}: ${label} footstool, ${longDate(s.date)}`;
    window.location.href = `mailto:${LAZE_BOOKING_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    done.hidden = false;
    done.querySelector('[data-done-summary]').textContent =
      `${label} footstool, ${isGift() ? 'gift voucher' : longDate(s.date)}, ${places} ${places === '1' ? 'place' : 'places'}.`;
    done.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  render();
})();
