// script.js — Opulent Voyage (Locked college flow, nav disabled until unlocked)

/* ------------------------
   Loader removal on window load
   ------------------------ */
window.addEventListener("load", () => {
  const loader = document.getElementById("loader");
  if (loader) {
    loader.classList.add("fade-out");
    setTimeout(() => { loader.style.display = "none"; }, 800);
  }

  // initial reveals & parallax init if present functions exist later
  // small timeout to ensure other scripts attached
  setTimeout(() => {
    if (typeof revealAll === 'function') revealAll();
    if (typeof initParallax === 'function') initParallax();
  }, 120);
});

/* ------------------------
   Flow state
   ------------------------ */
let registrationDone = false;
let destinationChosen = false;
let itineraryDone = false;

/* ------------------------
   Utility: enable / disable navbar links
   ------------------------ */
function setNavEnabled(enabled) {
  document.querySelectorAll('.navlinks a[data-goto]').forEach(a => {
    if (enabled) {
      a.classList.remove('disabled');
      a.style.pointerEvents = ''; // restore
      a.style.opacity = '';
    } else {
      a.classList.add('disabled');
      a.style.pointerEvents = 'none';
      a.style.opacity = '0.55';
    }
  });
}

/* Initially disable nav */
setNavEnabled(false);

/* ------------------------
   Modal (gilded glass) helpers — uses #modal, #modalTitle, #modalText, #modalOk from HTML
   ------------------------ */
const modal = document.getElementById('modal');
const modalTitle = modal?.querySelector('#modalTitle');
const modalText = modal?.querySelector('#modalText');
const modalOk = modal?.querySelector('#modalOk');

function showModal(title, text, okCallback) {
  if (!modal) {
    // fallback alert
    alert(title + "\n\n" + text);
    if (okCallback) okCallback();
    return;
  }
  if (modalTitle) modalTitle.innerText = title || 'Notice';
  if (modalText) modalText.innerText = text || '';
  modal.style.display = 'flex';

  // make sure previous handler cleared
  if (modalOk) {
    modalOk.onclick = () => {
      modal.style.display = 'none';
      if (typeof okCallback === 'function') okCallback();
    };
  }
}
if (modal) {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
  });
}

/* ------------------------
   Page switching with flow lock (page1 => page2 => page3 => page4)
   Your HTML pages are #page1, #page2, #page3, #page4
   ------------------------ */
function gotoPage(n) {
  // enforce flow
  if (n === 2 && !registrationDone) {
    showModal('Access Denied', 'Please complete registration first.');
    return;
  }
  if (n === 3 && !registrationDone) {
    showModal('Access Denied', 'Please complete registration first.');
    return;
  }
  if (n === 3 && !destinationChosen) {
    showModal('Access Denied', 'Please select a destination before viewing itinerary.');
    return;
  }
  if (n === 4 && (!registrationDone || !destinationChosen || !itineraryDone)) {
    showModal('Access Denied', 'Complete previous steps before continuing.');
    return;
  }

  // hide all and show requested page
  document.querySelectorAll('.page').forEach(p => {
    p.classList.remove('active');
  });
  const next = document.getElementById('page' + n);
  if (!next) return;
  next.classList.add('active');

  // reveal items on that page (if revealAll exists)
  if (typeof revealAll === 'function') revealAll();

  // scroll to top for clarity
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* Attach data-goto nav anchors to gotoPage (they'll be disabled until unlocked) */
document.querySelectorAll('a[data-goto]').forEach(a => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const n = Number(a.getAttribute('data-goto'));
    gotoPage(n);
  });
});

/* ------------------------
   Registration handling
   HTML form id is #regForm (per your HTML)
   ------------------------ */
const regForm = document.getElementById('regForm');
if (regForm) {
  regForm.addEventListener('submit', (ev) => {
    ev.preventDefault();

    const name = (document.getElementById('name')?.value || '').trim();
    const phone = (document.getElementById('phone')?.value || '').trim();
    const pin = (document.getElementById('pin')?.value || '').trim();
    const email = (document.getElementById('email')?.value || '').trim();

    if (!name || name.length < 2) {
      showModal('Invalid Name', 'Please enter your full name.');
      return;
    }
    if (!/^\d{10}$/.test(phone)) {
      showModal('Phone number', 'Phone must be exactly 10 digits.');
      return;
    }
    if (!/^\d{6}$/.test(pin)) {
      showModal('PIN code', 'PIN must be exactly 6 digits.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showModal('Email', 'Please enter a valid email address.');
      return;
    }

    // success path
    registrationDone = true;

    // enable nav to page2 now
    setNavEnabled(true); // we allow nav to destinations after registration

    showModal('Welcome to Opulent Voyage', `Hello ${name}! Registration successful.`, () => {
      // after OK, navigate to page2
      gotoPage(2);
    });
  });
}

/* Also disable the 'Explore Destinations' ghost button until registration: its onclick currently calls gotoPage(2) -
   We override/guard it so it won't bypass registration. */
document.querySelectorAll('.reg-form .ghost, button.ghost').forEach(btn => {
  // add a protected click wrapper
  btn.addEventListener('click', (e) => {
    // if registration not done, show modal; else go to page2
    if (!registrationDone) {
      showModal('Register First', 'Please create an account before exploring destinations.');
      return;
    }
    gotoPage(2);
  });
});

/* ------------------------
   Destination selection helper
   Buttons in cards call scrollToItinerary(dest) — implement it here to match HTML.
   When a destination is chosen: record name, mark destinationChosen, and enable navigation to page3
   ------------------------ */
function scrollToItinerary(dest) {
  destinationChosen = true;
  // populate chosenDest UI
  const chosenDestEl = document.getElementById('chosenDest');
  if (chosenDestEl) chosenDestEl.innerText = dest;

  // enable nav to itinerary visually (nav link exists but we keep overall nav enabled already;
  // gotoPage will enforce destinationChosen anyway)
  // scroll user to page3
  gotoPage(3);
}

/* ------------------------
   Price calculator + animated counter + confirm button
   ------------------------ */
const checkboxes = () => Array.from(document.querySelectorAll('.cost'));
const flightRadios = () => Array.from(document.querySelectorAll('input[name="flight"]'));

function computeTotal() {
  // flight
  const flightValue = Number((flightRadios().find(r => r.checked) || {}).value || 0);
  let total = flightValue;

  // extras
  const extras = checkboxes().filter(c => c.checked).map(c => Number(c.value || 0));
  extras.forEach(v => total += v);

  // update UI
  animatePriceCounter(total);

  // update summary fields
  const flightLabel = (document.querySelector('input[name="flight"]:checked')?.parentElement?.innerText || '').trim();
  const chosenClassEl = document.getElementById('chosenClass');
  if (chosenClassEl) chosenClassEl.innerText = flightLabel || '—';

  const chosenExtrasEl = document.getElementById('chosenExtras');
  if (chosenExtrasEl) chosenExtrasEl.innerText = extras.length ? extras.map(n => '₹' + n).join(', ') : 'None';

  return total;
}

// animated counter
let priceAnimId = null;
function animatePriceCounter(finalValue) {
  const el = document.getElementById('totalPrice');
  if (!el) return;
  const start = Number(el.textContent.replace(/[^0-9]/g, '')) || 0;
  const duration = 700;
  const startTime = performance.now();
  if (priceAnimId) cancelAnimationFrame(priceAnimId);

  function step(ts) {
    const t = Math.min((ts - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    const val = Math.round(start + (finalValue - start) * eased);
    el.textContent = val.toLocaleString('en-IN');
    if (t < 1) priceAnimId = requestAnimationFrame(step);
  }
  priceAnimId = requestAnimationFrame(step);
}

// attach computeTotal to change events
document.addEventListener('change', (e) => {
  if (e.target.matches('.cost') || e.target.name === 'flight') computeTotal();
});

// initial compute (safe)
setTimeout(() => { try { computeTotal(); } catch (err) {} }, 120);

/* Confirm button -> show modal -> mark itinerary complete -> go to page 4 and populate final details */
const confirmBtn = document.getElementById('confirmBtn');
if (confirmBtn) {
  confirmBtn.addEventListener('click', () => {
    // ensure registration and destination selected
    if (!registrationDone) { showModal('Access Denied', 'Register first.'); return; }
    if (!destinationChosen) { showModal('Choose Destination', 'Please choose a destination first.'); return; }

    const name = (document.getElementById('name')?.value || 'Guest').trim();
    const dest = (document.getElementById('chosenDest')?.innerText || 'Custom').trim();
    const total = computeTotal();

    showModal('Confirm Simulated Booking', `Simulate payment of ₹${Number(total).toLocaleString('en-IN')} for ${dest}?`, () => {
      // on OK
      itineraryDone = true;

      // populate final summary values
      const finalName = document.getElementById('finalName');
      const finalDest = document.getElementById('finalDest');
      const finalPrice = document.getElementById('finalPrice');
      if (finalName) finalName.innerText = name;
      if (finalDest) finalDest.innerText = dest;
      if (finalPrice) finalPrice.innerText = Number(total).toLocaleString('en-IN');

      // enable nav to confirmation page visually (we can keep nav enabled earlier)
      gotoPage(4);
    });
  });
}

/* Back buttons (just go to previous pages but respect flow) */
document.querySelectorAll('button.ghost').forEach(btn => {
  // many ghost buttons exist; this is safe fallback - they mostly use explicit onclick in HTML
  btn.addEventListener('click', (e) => {
    // do nothing special; rely on existing onclick handlers if present
  });
});

/* Small helpers: reveal & parallax from earlier (if you had them in CSS/HTML) */
/* Minimal revealAll & initParallax so script won't break if not present elsewhere */
function revealAll() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;
  const obs = new IntersectionObserver((entries, observer) => {
    entries.forEach(ent => {
      if (ent.isIntersecting) {
        ent.target.classList.add('show');
        observer.unobserve(ent.target);
      }
    });
  }, { threshold: 0.12 });
  items.forEach(i => obs.observe(i));
}

function initParallax() {
  const heroBg = document.querySelector('.hero-bg');
  if (heroBg) {
    document.addEventListener('mousemove', (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 12;
      const y = (e.clientY / window.innerHeight - 0.5) * 8;
      heroBg.style.transform = `translate(${x}px, ${y}px) scale(1.03)`;
    });
  }

  document.querySelectorAll('.parallax').forEach(el => {
    el.addEventListener('mousemove', (ev) => {
      const rect = el.getBoundingClientRect();
      const dx = (ev.clientX - rect.left) / rect.width - 0.5;
      const dy = (ev.clientY - rect.top) / rect.height - 0.5;
      const depth = parseFloat(el.getAttribute('data-depth')) || 0.12;
      el.style.transform = `translate(${dx * depth * -40}px, ${dy * depth * -25}px) scale(1.08)`;
    });
    el.addEventListener('mouseleave', () => el.style.transform = 'scale(1.08)');
  });
}

/* Make sure the first page is visible on load */
document.addEventListener('DOMContentLoaded', () => {
  // show page1 explicitly (in case CSS states differ)
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const p1 = document.getElementById('page1');
  if (p1) p1.classList.add('active');

  // keep nav disabled until registration, but destinations are allowed after registration by setNavEnabled call in registration handler
  setNavEnabled(false);
});
