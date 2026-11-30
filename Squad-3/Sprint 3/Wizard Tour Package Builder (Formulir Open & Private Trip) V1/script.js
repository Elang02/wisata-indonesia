const STEPS = [
  'Tipe & Destinasi',
  'Jadwal & Peserta',
  'Tambahan',
  'Data Pemesan'
];

const DESTINATIONS = [
  {
    id: 'bajo',
    name: 'Labuan Bajo & Komodo',
    region: 'NTT',
    openPrice: 2850000,
    privatePrice: 3600000,
    durationLabel: '3D2N',
    openDates: [
      { date: '12 - 14 Des 2026', seats: 6 },
      { date: '19 - 21 Des 2026', seats: 3 },
      { date: '26 - 28 Des 2026', seats: 0 }
    ]
  },
  {
    id: 'penida',
    name: 'Nusa Penida & Ubud',
    region: 'Bali',
    openPrice: 1650000,
    privatePrice: 2200000,
    durationLabel: '3D2N',
    openDates: [
      { date: '11 - 13 Des 2026', seats: 8 },
      { date: '18 - 20 Des 2026', seats: 4 },
      { date: '25 - 27 Des 2026', seats: 2 }
    ]
  },
  {
    id: 'bromo',
    name: 'Bromo & Kawah Ijen',
    region: 'Jawa Timur',
    openPrice: 1250000,
    privatePrice: 1750000,
    durationLabel: '2D1N',
    openDates: [
      { date: '12 - 13 Des 2026', seats: 10 },
      { date: '19 - 20 Des 2026', seats: 5 },
      { date: '26 - 27 Des 2026', seats: 1 }
    ]
  },
  {
    id: 'rajaampat',
    name: 'Raja Ampat Wayag',
    region: 'Papua Barat Daya',
    openPrice: 5400000,
    privatePrice: 6800000,
    durationLabel: '4D3N',
    openDates: [
      { date: '10 - 13 Des 2026', seats: 5 },
      { date: '17 - 20 Des 2026', seats: 2 },
      { date: '24 - 27 Des 2026', seats: 0 }
    ]
  }
];

const DURATIONS = [
  { id: '2d1n', label: '2D1N', multiplier: 0.85 },
  { id: '3d2n', label: '3D2N', multiplier: 1.0 },
  { id: '4d3n', label: '4D3N', multiplier: 1.3 },
  { id: '5d4n', label: '5D4N', multiplier: 1.6 }
];

const ADDONS = [
  { id: 'drone', name: 'Dokumentasi Drone & Foto', price: 750000, perPerson: false },
  { id: 'insurance', name: 'Asuransi Perjalanan Premium', price: 120000, perPerson: true },
  { id: 'hotel', name: 'Upgrade Hotel Bintang 4', price: 650000, perPerson: true },
  { id: 'airport', name: 'Antar-Jemput Bandara VIP', price: 450000, perPerson: false }
];

const createInitialState = () => ({
  step: 0,
  tripType: 'open',
  destinationId: 'bajo',
  openDate: '',
  privateDate: '',
  durationId: '3d2n',
  adults: 1,
  children: 0,
  pickup: '',
  addons: [],
  name: '',
  email: '',
  phone: '',
  notes: '',
  error: '',
  bookingCode: ''
});

let state = createInitialState();

const formatRp = (num) => 'Rp ' + Number(num || 0).toLocaleString('id-ID');

const esc = (str) => String(str || '')
  .replace(/&/g, '&')
  .replace(/</g, '<')
  .replace(/>/g, '>')
  .replace(/"/g, '"');

const getDestination = () => DESTINATIONS.find((d) => d.id === state.destinationId);

const getDuration = () => DURATIONS.find((d) => d.id === state.durationId);

const getSelectedOpenDate = () => {
  const dest = getDestination();
  return dest ? dest.openDates.find((item) => item.date === state.openDate) : null;
};

function calculatePrice() {
  const dest = getDestination();
  if (!dest) {
    return { baseTotal: 0, childDiscount: 0, addonsList: [], grandTotal: 0, totalPax: 0 };
  }

  let baseTotal = 0;
  let childDiscount = 0;
  let totalPax = state.adults;

  if (state.tripType === 'open') {
    baseTotal = dest.openPrice * state.adults;
  } else {
    const dur = getDuration();
    const unitPrice = Math.round(dest.privatePrice * dur.multiplier);
    const adultTotal = unitPrice * state.adults;
    const childGross = unitPrice * state.children;
    childDiscount = Math.round(childGross * 0.25);
    baseTotal = adultTotal + (childGross - childDiscount);
    totalPax = state.adults + state.children;
  }

  const addonsList = state.addons.map((id) => {
    const item = ADDONS.find((a) => a.id === id);
    const total = item.perPerson ? item.price * totalPax : item.price;
    return { name: item.name, total };
  });

  const addonsTotal = addonsList.reduce((sum, item) => sum + item.total, 0);

  return {
    baseTotal,
    childDiscount,
    addonsList,
    grandTotal: baseTotal + addonsTotal,
    totalPax
  };
}

function render() {
  renderStepper();
  renderError();
  renderStep();
  renderNav();
  renderSummary();
  lucide.createIcons();
}

function renderStepper() {
  const el = document.getElementById('stepper');
  el.innerHTML = `
    <div class="grid grid-cols-4 gap-2">
      ${STEPS.map((label, i) => {
        const isActive = i === state.step;
        const isCompleted = i < state.step;
        const dotClass = isActive ? 'active' : isCompleted ? 'completed' : '';
        const clickable = isCompleted ? `onclick="goToStep(${i})"` : '';
        const cursor = isCompleted ? 'cursor-pointer' : 'cursor-default';
        return `
          <button type="button" ${clickable} class="flex flex-col sm:flex-row items-center gap-2 text-center sm:text-left ${cursor}">
            <span class="step-dot ${dotClass}">
              ${isCompleted ? '<i data-lucide="check" class="w-4 h-4"></i>' : i + 1}
            </span>
            <span class="text-xs sm:text-sm font-semibold ${isActive ? 'text-teal-700' : isCompleted ? 'text-slate-700' : 'text-slate-400'}">
              ${label}
            </span>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function renderError() {
  const box = document.getElementById('error-box');
  if (!state.error) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  box.classList.remove('hidden');
  box.innerHTML = `<i data-lucide="alert-circle" class="w-4 h-4 shrink-0"></i><span>${state.error}</span>`;
}

function renderStep() {
  const container = document.getElementById('step-content');
  const pages = [step1Html, step2Html, step3Html, step4Html];
  container.innerHTML = `<div class="fade-in">${pages[state.step]()}</div>`;
}

function step1Html() {
  return `
    <h2 class="text-lg font-bold text-slate-900 mb-1">1. Pilih Tipe Trip</h2>
    <p class="text-sm text-slate-500 mb-4">Tentukan apakah ingin bergabung rombongan atau perjalanan eksklusif.</p>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-7">
      <button type="button" onclick="selectTripType('open')" class="card-option ${state.tripType === 'open' ? 'active' : ''}">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
            <i data-lucide="users" class="w-5 h-5"></i>
          </div>
          <div>
            <p class="font-bold text-slate-900">Open Trip</p>
            <p class="text-xs text-slate-500">Jadwal tetap, lebih hemat, gabung peserta lain</p>
          </div>
        </div>
      </button>

      <button type="button" onclick="selectTripType('private')" class="card-option ${state.tripType === 'private' ? 'active' : ''}">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <i data-lucide="user-check" class="w-5 h-5"></i>
          </div>
          <div>
            <p class="font-bold text-slate-900">Private Trip</p>
            <p class="text-xs text-slate-500">Tanggal bebas, durasi fleksibel, khusus rombonganmu</p>
          </div>
        </div>
      </button>
    </div>

    <h2 class="text-lg font-bold text-slate-900 mb-1">Pilih Destinasi</h2>
    <p class="text-sm text-slate-500 mb-4">Harga otomatis menyesuaikan tipe trip yang dipilih.</p>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      ${DESTINATIONS.map((dest) => {
        const price = state.tripType === 'open' ? dest.openPrice : dest.privatePrice;
        const active = state.destinationId === dest.id ? 'active' : '';
        return `
          <button type="button" onclick="selectDestination('${dest.id}')" class="card-option ${active}">
            <div class="flex items-start justify-between gap-2">
              <div>
                <p class="font-bold text-slate-900">${dest.name}</p>
                <p class="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                  <i data-lucide="map-pin" class="w-3.5 h-3.5"></i> ${dest.region}
                </p>
              </div>
              <span class="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                ${dest.durationLabel}
              </span>
            </div>
            <p class="text-sm font-bold text-teal-700 mt-3">
              ${formatRp(price)} <span class="text-xs font-normal text-slate-500">/ orang</span>
            </p>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function step2Html() {
  const dest = getDestination();
  const today = new Date().toISOString().split('T')[0];

  if (state.tripType === 'open') {
    const selectedDate = getSelectedOpenDate();
    const maxSeats = selectedDate ? selectedDate.seats : 10;

    return `
      <h2 class="text-lg font-bold text-slate-900 mb-1">2. Jadwal Open Trip - ${dest.name}</h2>
      <p class="text-sm text-slate-500 mb-4">Pilih tanggal keberangkatan yang masih tersedia.</p>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        ${dest.openDates.map((item) => {
          const soldOut = item.seats === 0;
          const active = state.openDate === item.date ? 'active' : '';
          const disabled = soldOut ? 'disabled' : '';
          const badge = soldOut
            ? '<span class="text-xs font-semibold text-rose-600">Penuh</span>'
            : `<span class="text-xs font-semibold text-teal-700">Sisa ${item.seats} kursi</span>`;
          return `
            <button type="button" ${soldOut ? 'disabled' : `onclick="selectOpenDate('${item.date}')"`} class="card-option ${active} ${disabled}">
              <div class="flex items-center gap-1.5 text-slate-700 font-semibold text-sm">
                <i data-lucide="calendar" class="w-4 h-4 text-teal-600"></i>
                <span>${item.date}</span>
              </div>
              <div class="mt-2">${badge}</div>
            </button>
          `;
        }).join('')}
      </div>

      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
        <div>
          <p class="font-semibold text-slate-900">Jumlah Peserta</p>
          <p class="text-xs text-slate-500">Maksimal ${maxSeats} peserta sesuai sisa kursi</p>
        </div>
        <div class="flex items-center gap-3">
          <button type="button" onclick="updateCount('adults', -1)" class="counter-btn">
            <i data-lucide="minus" class="w-4 h-4"></i>
          </button>
          <span class="font-bold text-slate-900 w-6 text-center">${state.adults}</span>
          <button type="button" onclick="updateCount('adults', 1)" class="counter-btn">
            <i data-lucide="plus" class="w-4 h-4"></i>
          </button>
        </div>
      </div>
    `;
  }

  return `
    <h2 class="text-lg font-bold text-slate-900 mb-1">2. Atur Private Trip - ${dest.name}</h2>
    <p class="text-sm text-slate-500 mb-5">Sesuaikan tanggal, durasi, jumlah peserta, dan titik jemput.</p>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
      <div>
        <label class="block text-sm font-semibold text-slate-700 mb-1.5">Tanggal Keberangkatan</label>
        <input type="date" min="${today}" value="${state.privateDate}" oninput="setField('privateDate', this.value)" class="input-field">
      </div>
      <div>
        <label class="block text-sm font-semibold text-slate-700 mb-1.5">Titik Penjemputan</label>
        <input type="text" placeholder="Contoh: Bandara / Hotel area kota" value="${esc(state.pickup)}" oninput="setField('pickup', this.value)" class="input-field">
      </div>
    </div>

    <div class="mb-5">
      <label class="block text-sm font-semibold text-slate-700 mb-2">Durasi Perjalanan</label>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        ${DURATIONS.map((dur) => `
          <button type="button" onclick="selectDuration('${dur.id}')" class="card-option py-3 text-center ${state.durationId === dur.id ? 'active' : ''}">
            <p class="font-bold text-slate-900">${dur.label}</p>
            <p class="text-xs text-teal-700 mt-0.5">${formatRp(Math.round(dest.privatePrice * dur.multiplier))}</p>
          </button>
        `).join('')}
      </div>
    </div>

    <div class="space-y-3">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
        <div>
          <p class="font-semibold text-slate-900">Dewasa</p>
          <p class="text-xs text-slate-500">Usia 12 tahun ke atas</p>
        </div>
        <div class="flex items-center gap-3">
          <button type="button" onclick="updateCount('adults', -1)" class="counter-btn">
            <i data-lucide="minus" class="w-4 h-4"></i>
          </button>
          <span class="font-bold text-slate-900 w-6 text-center">${state.adults}</span>
          <button type="button" onclick="updateCount('adults', 1)" class="counter-btn">
            <i data-lucide="plus" class="w-4 h-4"></i>
          </button>
        </div>
      </div>

      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
        <div>
          <p class="font-semibold text-slate-900">Anak-anak <span class="text-xs font-semibold px-2 py-0.5 rounded-full bg-teal-100 text-teal-700 ml-1">Diskon 25%</span></p>
          <p class="text-xs text-slate-500">Usia 3 - 11 tahun</p>
        </div>
        <div class="flex items-center gap-3">
          <button type="button" onclick="updateCount('children', -1)" class="counter-btn">
            <i data-lucide="minus" class="w-4 h-4"></i>
          </button>
          <span class="font-bold text-slate-900 w-6 text-center">${state.children}</span>
          <button type="button" onclick="updateCount('children', 1)" class="counter-btn">
            <i data-lucide="plus" class="w-4 h-4"></i>
          </button>
        </div>
      </div>
    </div>
  `;
}

function step3Html() {
  return `
    <h2 class="text-lg font-bold text-slate-900 mb-1">3. Fasilitas Tambahan (Opsional)</h2>
    <p class="text-sm text-slate-500 mb-4">Pilih layanan ekstra untuk melengkapi perjalananmu.</p>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      ${ADDONS.map((addon) => {
        const active = state.addons.includes(addon.id) ? 'active' : '';
        return `
          <button type="button" onclick="toggleAddon('${addon.id}')" class="card-option ${active}">
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-2">
                <i data-lucide="sparkles" class="w-4 h-4 text-teal-600 shrink-0"></i>
                <p class="font-semibold text-slate-900 text-sm">${addon.name}</p>
              </div>
              <span class="w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${active ? 'bg-teal-600 border-teal-600 text-white' : 'border-slate-300'}">
                ${active ? '<i data-lucide="check" class="w-3.5 h-3.5"></i>' : ''}
              </span>
            </div>
            <p class="text-sm font-bold text-teal-700 mt-3">
              + ${formatRp(addon.price)}
              <span class="text-xs font-normal text-slate-500">${addon.perPerson ? '/ orang' : '/ paket'}</span>
            </p>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function step4Html() {
  return `
    <h2 class="text-lg font-bold text-slate-900 mb-1">4. Data Pemesan</h2>
    <p class="text-sm text-slate-500 mb-5">Isi data kontak aktif untuk menerima rincian reservasi.</p>

    <div class="space-y-4">
      <div>
        <label class="block text-sm font-semibold text-slate-700 mb-1.5">Nama Lengkap</label>
        <input type="text" placeholder="Nama sesuai KTP" value="${esc(state.name)}" oninput="setField('name', this.value)" class="input-field">
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-semibold text-slate-700 mb-1.5">Email</label>
          <input type="email" placeholder="nama@email.com" value="${esc(state.email)}" oninput="setField('email', this.value)" class="input-field">
        </div>
        <div>
          <label class="block text-sm font-semibold text-slate-700 mb-1.5">No. WhatsApp</label>
          <input type="tel" placeholder="081234567890" value="${esc(state.phone)}" oninput="setField('phone', this.value)" class="input-field">
        </div>
      </div>
      <div>
        <label class="block text-sm font-semibold text-slate-700 mb-1.5">Catatan Khusus (Opsional)</label>
        <textarea rows="3" placeholder="Alergi makanan, permintaan kamar, dll." oninput="setField('notes', this.value)" class="input-field">${esc(state.notes)}</textarea>
      </div>
    </div>
  `;
}

function renderNav() {
  const nav = document.getElementById('nav-buttons');
  const isFirst = state.step === 0;
  const isLast = state.step === STEPS.length - 1;

  nav.innerHTML = `
    <button type="button" onclick="prevStep()" class="btn-secondary ${isFirst ? 'invisible' : ''}">
      <i data-lucide="chevron-left" class="w-4 h-4"></i>
      <span>Kembali</span>
    </button>
    <button type="button" onclick="nextStep()" class="btn-primary">
      <span>${isLast ? 'Konfirmasi Booking' : 'Lanjut'}</span>
      <i data-lucide="${isLast ? 'check' : 'chevron-right'}" class="w-4 h-4"></i>
    </button>
  `;
}

function renderSummary() {
  const dest = getDestination();
  const dur = getDuration();
  const price = calculatePrice();

  const scheduleText = state.tripType === 'open'
    ? (state.openDate || 'Belum dipilih')
    : (state.privateDate ? `${state.privateDate} (${dur.label})` : `Belum dipilih (${dur.label})`);

  const paxText = state.tripType === 'open'
    ? `${state.adults} Peserta`
    : `${state.adults} Dewasa${state.children ? `, ${state.children} Anak` : ''}`;

  const html = `
    <div class="space-y-2.5 text-sm">
      <div class="flex justify-between gap-2">
        <span class="text-slate-500">Tipe Trip</span>
        <span class="font-semibold text-slate-900">${state.tripType === 'open' ? 'Open Trip' : 'Private Trip'}</span>
      </div>
      <div class="flex justify-between gap-2">
        <span class="text-slate-500">Destinasi</span>
        <span class="font-semibold text-slate-900 text-right">${dest.name}</span>
      </div>
      <div class="flex justify-between gap-2">
        <span class="text-slate-500">Jadwal</span>
        <span class="font-semibold text-slate-900 text-right">${scheduleText}</span>
      </div>
      <div class="flex justify-between gap-2">
        <span class="text-slate-500">Peserta</span>
        <span class="font-semibold text-slate-900">${paxText}</span>
      </div>
      ${state.tripType === 'private' && state.pickup ? `
        <div class="flex justify-between gap-2">
          <span class="text-slate-500">Penjemputan</span>
          <span class="font-semibold text-slate-900 text-right">${esc(state.pickup)}</span>
        </div>
      ` : ''}
    </div>

    <div class="mt-4 pt-4 border-t border-slate-100 space-y-2 text-sm">
      <div class="flex justify-between">
        <span class="text-slate-600">Paket Utama</span>
        <span class="font-semibold">${formatRp(price.baseTotal + price.childDiscount)}</span>
      </div>
      ${price.childDiscount > 0 ? `
        <div class="flex justify-between text-teal-700">
          <span>Diskon Anak (25%)</span>
          <span>- ${formatRp(price.childDiscount)}</span>
        </div>
      ` : ''}
      ${price.addonsList.map((item) => `
        <div class="flex justify-between text-slate-600">
          <span>${item.name}</span>
          <span>${formatRp(item.total)}</span>
        </div>
      `).join('')}
    </div>

    <div class="mt-4 pt-4 border-t border-slate-200 flex items-center justify-between">
      <span class="font-bold text-slate-900">Total Estimasi</span>
      <span class="text-xl font-extrabold text-teal-700">${formatRp(price.grandTotal)}</span>
    </div>
  `;

  document.getElementById('summary-content').innerHTML = html;
  document.getElementById('mobile-summary-content').innerHTML = html;
  document.getElementById('mobile-total').textContent = formatRp(price.grandTotal);
}

function validateStep() {
  state.error = '';

  if (state.step === 1) {
    if (state.tripType === 'open' && !state.openDate) {
      state.error = 'Pilih salah satu tanggal keberangkatan Open Trip terlebih dahulu.';
      return false;
    }
    if (state.tripType === 'private') {
      if (!state.privateDate) {
        state.error = 'Pilih tanggal keberangkatan Private Trip terlebih dahulu.';
        return false;
      }
      if (!state.pickup.trim()) {
        state.error = 'Masukkan titik penjemputan untuk Private Trip.';
        return false;
      }
    }
  }

  if (state.step === 3) {
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email.trim());
    const phoneValid = state.phone.replace(/\D/g, '').length >= 9;

    if (!state.name.trim()) {
      state.error = 'Nama lengkap wajib diisi.';
      return false;
    }
    if (!emailValid) {
      state.error = 'Masukkan alamat email yang valid.';
      return false;
    }
    if (!phoneValid) {
      state.error = 'Masukkan nomor WhatsApp yang valid (minimal 9 digit).';
      return false;
    }
  }

  return true;
}

function selectTripType(type) {
  state.tripType = type;
  if (type === 'open') {
    state.children = 0;
  }
  state.error = '';
  render();
}

function selectDestination(id) {
  state.destinationId = id;
  state.openDate = '';
  state.error = '';
  render();
}

function selectOpenDate(date) {
  state.openDate = date;
  const selected = getSelectedOpenDate();
  if (selected && state.adults > selected.seats) {
    state.adults = selected.seats;
  }
  state.error = '';
  render();
}

function selectDuration(id) {
  state.durationId = id;
  render();
}

function updateCount(key, delta) {
  if (key === 'adults') {
    const selected = getSelectedOpenDate();
    const max = state.tripType === 'open' && selected ? selected.seats : 20;
    state.adults = Math.min(max, Math.max(1, state.adults + delta));
  } else {
    state.children = Math.min(10, Math.max(0, state.children + delta));
  }
  render();
}

function toggleAddon(id) {
  if (state.addons.includes(id)) {
    state.addons = state.addons.filter((item) => item !== id);
  } else {
    state.addons.push(id);
  }
  render();
}

function setField(field, value) {
  state[field] = value;
  if (state.error) {
    state.error = '';
    renderError();
  }
  renderSummary();
}

function goToStep(index) {
  if (index < state.step) {
    state.step = index;
    state.error = '';
    render();
  }
}

function prevStep() {
  if (state.step > 0) {
    state.step -= 1;
    state.error = '';
    render();
  }
}

function nextStep() {
  if (!validateStep()) {
    renderError();
    lucide.createIcons();
    return;
  }
  if (state.step < STEPS.length - 1) {
    state.step += 1;
    render();
  } else {
    openConfirmModal();
  }
}

function openConfirmModal() {
  const dest = getDestination();
  const dur = getDuration();
  const price = calculatePrice();
  const randomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
  state.bookingCode = `TRP-${randomCode}`;

  const schedule = state.tripType === 'open'
    ? state.openDate
    : `${state.privateDate} (${dur.label})`;

  document.getElementById('booking-code').textContent = state.bookingCode;
  document.getElementById('confirm-details').innerHTML = `
    <div class="flex justify-between"><span class="text-slate-500">Pemesan</span><span class="font-semibold">${esc(state.name)}</span></div>
    <div class="flex justify-between"><span class="text-slate-500">Paket</span><span class="font-semibold">${dest.name} (${state.tripType === 'open' ? 'Open' : 'Private'})</span></div>
    <div class="flex justify-between"><span class="text-slate-500">Jadwal</span><span class="font-semibold">${schedule}</span></div>
    <div class="flex justify-between"><span class="text-slate-500">Total Bayar</span><span class="font-bold text-teal-700">${formatRp(price.grandTotal)}</span></div>
  `;

  document.getElementById('confirm-modal').classList.remove('hidden');
  lucide.createIcons();
}

function copySummary() {
  const dest = getDestination();
  const dur = getDuration();
  const price = calculatePrice();
  const schedule = state.tripType === 'open'
    ? state.openDate
    : `${state.privateDate} (${dur.label})`;

  const text = [
    `Kode Booking: ${state.bookingCode}`,
    `Nama: ${state.name}`,
    `WhatsApp: ${state.phone}`,
    `Tipe: ${state.tripType === 'open' ? 'Open Trip' : 'Private Trip'}`,
    `Destinasi: ${dest.name}`,
    `Jadwal: ${schedule}`,
    `Peserta: ${state.adults} Dewasa${state.children ? `, ${state.children} Anak` : ''}`,
    state.tripType === 'private' ? `Penjemputan: ${state.pickup}` : '',
    `Total: ${formatRp(price.grandTotal)}`
  ].filter(Boolean).join('\n');

  navigator.clipboard.writeText(text);

  const btn = document.getElementById('copy-btn');
  btn.innerHTML = '<i data-lucide="check" class="w-4 h-4"></i><span>Tersalin!</span>';
  lucide.createIcons();

  setTimeout(() => {
    btn.innerHTML = '<i data-lucide="copy" class="w-4 h-4"></i><span>Salin Ringkasan</span>';
    lucide.createIcons();
  }, 2000);
}

function resetForm() {
  state = createInitialState();
  document.getElementById('confirm-modal').classList.add('hidden');
  render();
}

function toggleMobileSummary(show) {
  document.getElementById('mobile-summary-modal').classList.toggle('hidden', !show);
}

render();