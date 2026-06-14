// ── Chip toggle ──
document.querySelectorAll('.chip').forEach(c =>
  c.addEventListener('click', () => c.classList.toggle('active'))
);

// ── Tab switching ──
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
  });
});

document.getElementById('back-btn').addEventListener('click', () => {
  document.getElementById('results-screen').style.display = 'none';
  document.getElementById('form-screen').style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ── Budget dual slider ──
const sMin = document.getElementById('budget-min');
const sMax = document.getElementById('budget-max');
const fill = document.getElementById('slider-fill');
const disp = document.getElementById('budget-display');

function fmtR(n) {
  if (n >= 100000) return '₹' + (n / 100000).toFixed(1).replace(/\.0$/, '') + 'L';
  if (n >= 1000)   return '₹' + Math.round(n / 1000) + 'K';
  return '₹' + n;
}

function updateSlider() {
  const mn = +sMin.value, mx = +sMax.value;
  const lo = 5000, hi = 100000;
  const pMin = ((mn - lo) / (hi - lo)) * 100;
  const pMax = ((mx - lo) / (hi - lo)) * 100;
  fill.style.left  = pMin + '%';
  fill.style.width = (pMax - pMin) + '%';
  disp.textContent = fmtR(mn) + ' – ' + fmtR(mx);
}
sMin.addEventListener('input', () => {
  if (+sMin.value > +sMax.value) sMax.value = sMin.value;
  updateSlider();
});
sMax.addEventListener('input', () => {
  if (+sMax.value < +sMin.value) sMin.value = sMax.value;
  updateSlider();
});
updateSlider();

// ── Collect form ──
function collectForm() {
  return {
    origin:           document.getElementById('origin').value.trim(),
    destination:      document.getElementById('destination').value.trim(),
    date_from:        document.getElementById('date-from').value,
    date_to:          document.getElementById('date-to').value,
    travelers:        +document.getElementById('travelers').value,
    budget_min:       +sMin.value,
    budget_max:       +sMax.value,
    interests:        [...document.querySelectorAll('.chip.active')].map(c => c.dataset.val),
    hotel_preference: document.getElementById('hotel-pref').value
  };
}

// ── Loading animation ──
const agents = ['places', 'hotels', 'flights', 'cabs'];

function startLoading() {
  agents.forEach((a, i) => {
    const row = document.getElementById('agent-' + a);
    const pb  = document.getElementById('pb-' + a);
    const si  = document.getElementById('si-' + a);
    row.classList.remove('running', 'done');
    pb.style.width = '0%';
    si.innerHTML = '⏳';
    setTimeout(() => {
      row.classList.add('running');
      si.innerHTML = '<div class="spin-ring"></div>';
      animatePb(pb, 0, 82, 2400 + i * 250);
    }, i * 550);
  });
}

function animatePb(el, from, to, dur) {
  const t0 = performance.now();
  (function step(now) {
    const p = Math.min((now - t0) / dur, 1);
    el.style.width = (from + (to - from) * easeOut(p)) + '%';
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}
function easeOut(t) { return 1 - Math.pow(1 - t, 2.5); }

function finishAgent(name, msg) {
  const row = document.getElementById('agent-' + name);
  const pb  = document.getElementById('pb-' + name);
  const si  = document.getElementById('si-' + name);
  const sub = document.getElementById('sub-' + name);
  row.classList.remove('running');
  row.classList.add('done');
  pb.style.width = '100%';
  si.textContent = '✅';
  sub.textContent = msg;
}

// ── Plan button ──
document.getElementById('plan-btn').addEventListener('click', async () => {
  const form = collectForm();
  if (!form.origin || !form.destination) {
    alert('Please enter origin and destination.');
    return;
  }

  document.getElementById('form-screen').style.display    = 'none';
  document.getElementById('results-screen').style.display = 'none';
  document.getElementById('loading-screen').style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
  startLoading();

  let result;
  try {
    const res = await fetch('http://localhost:5678/webhook/e1e47107-2a99-436c-9318-62871656a9c6', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    result = await res.json();
  } catch (e) {
    console.warn('Demo mode —', e.message);
    await new Promise(r => setTimeout(r, 3800));
    result = mockData(form);
  }

  const msgs = {
    places:  'Found ' + (result.places?.length  || 0) + ' top attractions',
    hotels:  'Found ' + (result.hotels?.length  || 0) + ' hotels',
    flights: 'Found ' + (result.flights?.length || 0) + ' flight options',
    cabs:    'Found ' + (result.cabs?.length    || 0) + ' transport options'
  };
  agents.forEach((a, i) => setTimeout(() => finishAgent(a, msgs[a]), i * 280 + 150));

  setTimeout(() => {
    document.getElementById('loading-screen').style.display = 'none';
    renderAll(form, result);
    document.getElementById('results-screen').style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, agents.length * 280 + 700);
});

// ── Render helpers ──
function fmtDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function renderAll(form, data) {
  document.getElementById('res-dest').textContent    = form.destination;
  document.getElementById('s-dest').textContent      = form.destination;
  document.getElementById('s-dates').textContent     = fmtDate(form.date_from) + ' – ' + fmtDate(form.date_to);
  document.getElementById('s-travelers').textContent = form.travelers + ' person' + (form.travelers > 1 ? 's' : '');
  document.getElementById('res-meta').textContent    =
    form.travelers + ' traveler' + (form.travelers > 1 ? 's' : '') +
    ' · ' + fmtDate(form.date_from) + ' – ' + fmtDate(form.date_to) +
    ' · ' + fmtR(form.budget_min) + '–' + fmtR(form.budget_max) + '/person';

  const cheapH = data.hotels?.reduce((a, b) => a.price_per_night < b.price_per_night ? a : b, data.hotels?.[0]);
  const cheapF = data.flights?.reduce((a, b) => a.price < b.price ? a : b, data.flights?.[0]);
  if (cheapH) document.getElementById('s-hotel').textContent  = '₹' + cheapH.price_per_night.toLocaleString('en-IN');
  if (cheapF) document.getElementById('s-flight').textContent = '₹' + cheapF.price.toLocaleString('en-IN');

  document.getElementById('cnt-places').textContent  = data.places?.length  || 0;
  document.getElementById('cnt-hotels').textContent  = data.hotels?.length  || 0;
  document.getElementById('cnt-flights').textContent = data.flights?.length || 0;
  document.getElementById('cnt-cabs').textContent    = data.cabs?.length    || 0;

  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelector('.tab-btn[data-tab="places"]').classList.add('active');
  document.getElementById('panel-places').classList.add('active');

  renderPlaces(data.places   || []);
  renderHotels(data.hotels   || []);
  renderFlights(data.flights || [], form);
  renderCabs(data.cabs       || []);
}

const catClass = {
  Beach: 'cat-beach', Heritage: 'cat-heritage', Nature: 'cat-nature',
  Shopping: 'cat-shopping', Experience: 'cat-experience'
};

function starsHtml(r) {
  const full = Math.round(r);
  return Array.from({ length: 5 }, (_, i) =>
    `<span class="star-${i < full ? 'filled' : 'empty'}">★</span>`
  ).join('') + ` <span class="rating-num">${(+r).toFixed(1)}</span>`;
}

function renderPlaces(places) {
  document.getElementById('places-grid').innerHTML = places.map(p => {
    const cc = catClass[p.category] || 'cat-default';
    return `<div class="place-card">
      <div class="place-thumb ${cc}">
        <span>${p.emoji || '📍'}</span>
        <span class="cat-badge">${p.category || 'Attraction'}</span>
      </div>
      <div class="place-body">
        <div class="place-name">${p.name}</div>
        <div class="place-desc">${p.description}</div>
        <div class="place-footer">
          <div class="stars-row">${starsHtml(p.rating || 4)}</div>
          <div class="place-chips">
            <span class="micro-chip">⏱ ${p.visit_duration || '1-2 hrs'}</span>
            <span class="micro-chip">${p.entry_fee ? '🎟 ₹' + p.entry_fee : '🎟 Free'}</span>
          </div>
        </div>
      </div>
    </div>`;
  }).join('');
}

const htThumb = { budget: 't-budget', '3star': 't-3star', '4star': 't-4star', luxury: 't-luxury' };
const htEmoji = { budget: '🏩', '3star': '🏨', '4star': '🏪', luxury: '✨' };

function renderHotels(hotels) {
  document.getElementById('hotels-list').innerHTML = hotels.map(h => {
    const tClass = htThumb[h.tier] || 't-3star';
    const tEmoji = h.emoji || htEmoji[h.tier] || '🏨';
    const stars  = Array.from({ length: h.stars || 3 }, () => '<span class="star-filled">★</span>').join('');
    return `<div class="hotel-card">
      <div class="hotel-thumb ${tClass}">${tEmoji}</div>
      <div class="hotel-body">
        <div class="hotel-name">${h.name}</div>
        <div class="hotel-loc">📍 ${h.location}</div>
        <div class="hotel-tags">
          <span class="badge b-brand">${h.stars || 3}-star</span>
          ${(h.amenities || []).slice(0, 4).map(a => `<span class="badge b-gray">${a}</span>`).join('')}
        </div>
        <div class="hotel-desc">${h.description || ''}</div>
      </div>
      <div class="hotel-price-col">
        <div>
          <div class="h-price-big">₹${h.price_per_night.toLocaleString('en-IN')}</div>
          <div class="h-per">per night</div>
          <div class="h-stars">${stars}</div>
        </div>
        <button class="btn-book">Book now</button>
      </div>
    </div>`;
  }).join('');
}

function renderFlights(flights, form) {
  document.getElementById('flights-list').innerHTML = flights.map(f => {
    const stopLabel = f.stops === 0
      ? '<span class="f-stop">Non-stop</span>'
      : `<span class="f-stop layover">${f.stops} stop</span>`;
    return `<div class="flight-card">
      <div class="flight-main">
        <div class="f-point">
          <div class="f-time">${f.depart_time}</div>
          <div class="f-code">${f.origin_code || form.origin.substring(0, 3).toUpperCase()}</div>
        </div>
        <div class="f-line">
          <div class="f-dur">${f.duration}</div>
          <div class="f-track"><div class="f-plane">✈️</div></div>
          ${stopLabel}
        </div>
        <div class="f-point right">
          <div class="f-time">${f.arrive_time}</div>
          <div class="f-code">${f.dest_code || form.destination.substring(0, 3).toUpperCase()}</div>
        </div>
      </div>
      <div class="flight-footer">
        <div class="airline-info">
          <div class="airline-logo" style="background:${f.logo_bg || '#EEEEFF'};color:${f.logo_text || 'var(--brand)'}">
            ${(f.airline || 'AI').substring(0, 2).toUpperCase()}
          </div>
          <div>
            <div class="airline-name">${f.airline}</div>
            <div class="airline-no">${f.flight_no}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:14px">
          <div class="f-price-wrap">
            <div class="f-price">₹${f.price.toLocaleString('en-IN')}</div>
            <div class="f-ppax">per person</div>
          </div>
          <button class="btn-select">Select</button>
        </div>
      </div>
    </div>`;
  }).join('');
}

function renderCabs(cabs) {
  document.getElementById('cabs-grid').innerHTML = cabs.map(c => `
    <div class="cab-card">
      <div class="cab-top">
        <span class="cab-emoji">${c.emoji || '🚕'}</span>
        <span class="cab-badge cb-${c.tag_style || 'purple'}">${c.tag || 'Economy'}</span>
      </div>
      <div>
        <div class="cab-name">${c.name}</div>
        <div class="cab-desc">${c.description}</div>
      </div>
      <div class="cab-bottom">
        <div class="cab-price-big">₹${c.price.toLocaleString('en-IN')} <span>${c.price_label || 'per trip'}</span></div>
        <div class="cab-eta">⏱ ETA ${c.eta || '10–15 min'}</div>
      </div>
    </div>`).join('');
}

// ── Mock / demo data ──
function mockData(form) {
  return {
    places: [
      { name: 'Baga Beach', description: 'Lively stretch of sand with water sports, beach shacks, and a vibrant nightlife scene.', emoji: '🏖', category: 'Beach', rating: 4.5, visit_duration: '2-4 hrs', entry_fee: 0 },
      { name: 'Basilica of Bom Jesus', description: 'UNESCO World Heritage Site housing the tomb of St. Francis Xavier — stunning Baroque architecture.', emoji: '⛪', category: 'Heritage', rating: 4.7, visit_duration: '1-2 hrs', entry_fee: 0 },
      { name: 'Dudhsagar Falls', description: 'Dramatic four-tiered waterfall cascading 320m through dense forest — best visited post-monsoon.', emoji: '💧', category: 'Nature', rating: 4.6, visit_duration: '3-5 hrs', entry_fee: 400 },
      { name: 'Anjuna Flea Market', description: 'Iconic Wednesday bazaar selling handcrafted jewellery, textiles, spices, and Goan curios.', emoji: '🛍', category: 'Shopping', rating: 4.2, visit_duration: '2-3 hrs', entry_fee: 0 },
      { name: 'Spice Plantation', description: 'Guided farm tour through nutmeg, cardamom, and vanilla vines — ends with a traditional Goan thali lunch.', emoji: '🌿', category: 'Experience', rating: 4.8, visit_duration: '3-4 hrs', entry_fee: 600 },
      { name: 'Fort Aguada', description: '17th-century Portuguese fortress perched on a headland with panoramic views of the Arabian Sea.', emoji: '🏰', category: 'Heritage', rating: 4.4, visit_duration: '1-2 hrs', entry_fee: 50 }
    ],
    hotels: [
      { name: 'La Calypso Resort', location: 'Baga, North Goa', tier: '3star', stars: 3, price_per_night: 3200, emoji: '🌊', amenities: ['Pool', 'Wi-Fi', 'AC', 'Breakfast'], description: 'Comfortable resort a short walk from Baga beach — great value with a generous pool.' },
      { name: 'Alila Diwa Goa', location: 'Majorda, South Goa', tier: 'luxury', stars: 5, price_per_night: 12500, emoji: '✨', amenities: ['Spa', 'Beach Club', 'Fine Dining', 'Butler'], description: 'Award-winning luxury resort surrounded by paddy fields with a world-class spa.' },
      { name: 'Hotel Mandovi', location: 'Panaji, Goa', tier: '3star', stars: 3, price_per_night: 2800, emoji: '🏛', amenities: ['Wi-Fi', 'AC', 'Restaurant', 'Parking'], description: 'Heritage property in the heart of Panaji with charming river-facing balcony rooms.' },
      { name: 'W Goa', location: 'Vagator, North Goa', tier: 'luxury', stars: 5, price_per_night: 18000, emoji: '🌅', amenities: ['Beach Club', 'Spa', 'Pool', 'Nightlife'], description: 'Iconic cliffside retreat with stunning sunset views and a legendary beach club.' }
    ],
    flights: [
      { airline: 'IndiGo', flight_no: '6E-456', depart_time: '06:15', arrive_time: '07:55', duration: '1h 40m', stops: 0, price: 4200, origin_code: 'BOM', dest_code: 'GOI', logo_bg: '#EEEEFF', logo_text: 'var(--brand)' },
      { airline: 'SpiceJet', flight_no: 'SG-223', depart_time: '08:45', arrive_time: '10:20', duration: '1h 35m', stops: 0, price: 3900, origin_code: 'BOM', dest_code: 'GOI', logo_bg: '#FFF1F3', logo_text: 'var(--rose)' },
      { airline: 'Air India', flight_no: 'AI-910', depart_time: '12:30', arrive_time: '14:05', duration: '1h 35m', stops: 0, price: 5800, origin_code: 'BOM', dest_code: 'GOI', logo_bg: '#FEE2E2', logo_text: '#DC2626' },
      { airline: 'Vistara', flight_no: 'UK-842', depart_time: '17:55', arrive_time: '19:40', duration: '1h 45m', stops: 0, price: 6400, origin_code: 'BOM', dest_code: 'GOI', logo_bg: '#ECFDF5', logo_text: 'var(--green)' }
    ],
    cabs: [
      { name: 'Airport Sedan', description: 'Comfortable sedan for 1-4 passengers · Dabolim Airport to hotel', emoji: '🚗', tag: 'Economy', tag_style: 'purple', price: 850, price_label: 'per trip', eta: '5–10 min' },
      { name: 'Self-drive SUV', description: 'Full-day rental with unlimited km · Perfect for sightseeing', emoji: '🚙', tag: 'Popular', tag_style: 'amber', price: 2200, price_label: 'per day', eta: '30 min' },
      { name: 'Ola Outstation', description: 'Ola Prime AC SUV · Full-day North Goa tour with driver', emoji: '🚕', tag: 'Comfort', tag_style: 'green', price: 1800, price_label: 'per day', eta: '15 min' },
      { name: 'Scooter Rental', description: 'Activa 6G · The classic way to explore Goa at your own pace', emoji: '🛵', tag: 'Budget', tag_style: 'gray', price: 400, price_label: 'per day', eta: '10 min' }
    ]
  };
}
