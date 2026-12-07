const DESTINATIONS = [
  {
    id: 'bromo',
    name: 'Bromo Sunrise Tour',
    
    tiers: [
      { min: 1, max: 2, price: 750000 },
      { min: 3, max: 5, price: 550000 },
      { min: 6, max: 10, price: 450000 }
    ],
    
    itinerary: [
      { day: 1, desc: "23:00 - Penjemputan di Malang/Surabaya" },
      { day: 2, desc: "03:00 - Sunrise di Penanjakan, Kawah Bromo, Pasir Berbisik" }
    ]
  },
  {
    id: 'penida',
    name: 'Nusa Penida 2D1N',
    tiers: [
      { min: 1, max: 2, price: 1200000 },
      { min: 3, max: 5, price: 950000 },
      { min: 6, max: 10, price: 800000 }
    ],
    itinerary: [
      { day: 1, desc: "Kelingking Beach, Broken Beach, Angel Billabong" },
      { day: 2, desc: "Diamond Beach, Atuh Beach, Kembali ke Sanur" }
    ]
  }
];


let state = {
  step: 0,
  destId: 'bromo',
  pax: 2, 
  name: '',
  phone: ''
};


function getPriceData() {
  const dest = DESTINATIONS.find(d => d.id === state.destId);
  
  const activeTier = dest.tiers.find(t => state.pax >= t.min && state.pax <= t.max) || dest.tiers[dest.tiers.length - 1];
  
  return {
    destName: dest.name,
    pricePerPax: activeTier.price,
    totalPrice: activeTier.price * state.pax
  };
}

const formatRp = (angka) => 'Rp ' + angka.toLocaleString('id-ID');


function renderApp() {
  const steps = ['Pilih Destinasi', 'Jumlah Peserta', 'Data Diri'];
  
  
  document.getElementById('stepper').innerHTML = steps.map((s, i) => 
    `<span class="${i === state.step ? 'text-teal-700 border-b-2 border-teal-700' : ''}">${i+1}. ${s}</span>`
  ).join(' <span class="text-slate-300 mx-2">></span> ');

  
  const content = document.getElementById('step-content');
  
  if (state.step === 0) {
    content.innerHTML = DESTINATIONS.map(d => `
      <div onclick="state.destId='${d.id}'; renderApp()" class="card-select mb-4 ${state.destId === d.id ? 'active' : ''}">
        <h3 class="font-bold text-lg">${d.name}</h3>
        <div class="mt-2 text-sm text-slate-600 bg-slate-50 p-2 rounded">
          <p class="font-semibold mb-1">Itinerary (JSON):</p>
          ${d.itinerary.map(it => `Hari ${it.day}: ${it.desc}`).join('<br>')}
        </div>
      </div>
    `).join('');
  } 
  
  else if (state.step === 1) {
    const dest = DESTINATIONS.find(d => d.id === state.destId);
    content.innerHTML = `
      <h3 class="font-bold mb-4">Masukkan Jumlah Peserta</h3>
      <input type="number" min="1" max="10" value="${state.pax}" 
             oninput="state.pax = parseInt(this.value) || 1; renderApp()" class="input-text w-24 text-center text-lg font-bold"> Orang
      
      <div class="mt-6 bg-slate-50 p-4 rounded-xl text-sm border border-slate-200">
        <p class="font-bold text-slate-700 mb-2">Daftar Harga (Dynamic Tiering):</p>
        ${dest.tiers.map(t => `
          <div class="flex justify-between ${state.pax >= t.min && state.pax <= t.max ? 'text-teal-700 font-bold' : 'text-slate-500'}">
            <span>${t.min} - ${t.max} Orang</span>
            <span>${formatRp(t.price)} / pax</span>
          </div>
        `).join('')}
      </div>
    `;
  } 
  
  else if (state.step === 2) {
    content.innerHTML = `
      <div class="mb-4">
        <label class="font-bold text-sm">Nama Lengkap</label>
        <input type="text" value="${state.name}" oninput="state.name=this.value; renderApp()" class="input-text">
      </div>
      <div>
        <label class="font-bold text-sm">No WhatsApp</label>
        <input type="tel" value="${state.phone}" oninput="state.phone=this.value; renderApp()" class="input-text">
      </div>
    `;
  }

  
  const priceData = getPriceData();
  document.getElementById('summary').innerHTML = `
    <div class="flex justify-between"><span>Destinasi:</span> <b>${priceData.destName}</b></div>
    <div class="flex justify-between"><span>Peserta:</span> <b>${state.pax} Orang</b></div>
    <div class="flex justify-between"><span>Harga/pax:</span> <b>${formatRp(priceData.pricePerPax)}</b></div>
    ${state.name ? `<div class="flex justify-between mt-2 pt-2 border-t text-xs text-slate-500"><span>Pemesan:</span> <span>${state.name}</span></div>` : ''}
    <div class="flex justify-between mt-4 pt-4 border-t-2 border-slate-100 font-bold text-lg text-teal-700">
      <span>Total:</span> <span>${formatRp(priceData.totalPrice)}</span>
    </div>
  `;

  
  document.getElementById('btn-prev').style.display = state.step > 0 ? 'block' : 'none';
  const btnNext = document.getElementById('btn-next');
  btnNext.innerText = state.step === 2 ? 'Selesai' : 'Lanjut';
}


function nextStep() {
  if (state.step === 2) return alert(`Booking Sukses!\nNama: ${state.name}\nTotal: ${formatRp(getPriceData().totalPrice)}`);
  state.step++;
  renderApp();
}

function prevStep() {
  state.step--;
  renderApp();
}


renderApp();