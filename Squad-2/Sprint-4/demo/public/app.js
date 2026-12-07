const PARTNER_ID = 'PARTNER-DEST-01';
const list = document.querySelector('#reservation-list');
const count = document.querySelector('#reservation-count');

async function loadReservations() {
  list.replaceChildren();
  const loading = document.createElement('div');
  loading.className = 'loading';
  loading.textContent = 'Memuat reservasi…';
  list.append(loading);

  try {
    const response = await fetch(`/api/v1/partners/${encodeURIComponent(PARTNER_ID)}/reservations`);
    const reservations = await response.json();
    if (!response.ok) throw new Error(reservations.error || `Permintaan gagal (${response.status})`);

    count.textContent = String(reservations.length);
    list.replaceChildren();
    if (reservations.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = 'Belum ada reservasi rombongan yang terkonfirmasi.';
      list.append(empty);
      return;
    }
    reservations.forEach(item => list.append(reservationCard(item)));
  } catch (error) {
    count.textContent = '—';
    list.replaceChildren();
    const failed = document.createElement('div');
    failed.className = 'error';
    failed.textContent = `Reservasi gagal dimuat: ${error.message}`;
    list.append(failed);
  }
}

function reservationCard(item) {
  const card = document.createElement('article');
  card.className = 'reservation-card';

  const top = document.createElement('div');
  top.className = 'reservation-top';
  const identity = document.createElement('div');
  const code = document.createElement('div');
  code.className = 'booking-code';
  code.textContent = item.booking_code;
  const title = document.createElement('div');
  title.className = 'package-title';
  title.textContent = item.package_title;
  const agent = document.createElement('div');
  agent.className = 'agent-name';
  agent.textContent = `Agen: ${item.agent_name}`;
  identity.append(code, title, agent);

  const status = document.createElement('span');
  status.className = 'status';
  status.textContent = item.reservation_status === 'confirmed' ? 'Terkonfirmasi' : 'Sudah dibayar';
  top.append(identity, status);

  const details = document.createElement('div');
  details.className = 'reservation-details';
  details.append(
    makeDetail('DESTINASI', item.destination_name),
    makeDetail('TIKET', item.ticket_name),
    makeDetail('TANGGAL / JAM', `${formatDate(item.visit_date)}${item.visit_time ? ` · ${item.visit_time}` : ''}`),
    makeDetail('JUMLAH TIKET', `${item.quantity} tiket`)
  );
  card.append(top, details);
  return card;
}

function makeDetail(label, value) {
  const wrapper = document.createElement('div');
  const title = document.createElement('span');
  title.className = 'detail-label';
  title.textContent = label;
  const content = document.createElement('span');
  content.className = 'detail-value';
  content.textContent = value || '—';
  wrapper.append(title, content);
  return wrapper;
}

function formatDate(value) {
  if (!value) return 'Belum tersedia';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(`${value}T00:00:00`));
}

document.querySelector('#refresh-button').addEventListener('click', loadReservations);
loadReservations();
