const notice = document.querySelector('#checkout-notice');

function showNotice(message, isError = false) {
  notice.textContent = message;
  notice.dataset.kind = isError ? 'error' : 'success';
  notice.hidden = false;
}

async function postJson(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || `Permintaan gagal (${response.status})`);
  return result;
}

async function runCheckoutAction(button) {
  const action = button.dataset.action;
  const bookingId = button.dataset.booking;
  button.disabled = true;
  try {
    if (action === 'confirm') {
      const result = await postJson(`/api/v1/bookings/${encodeURIComponent(bookingId)}/confirm-tickets`, {
        payment_ref: `PAY-${bookingId}`
      });
      showNotice(`Booking ${bookingId} terkonfirmasi; ${result.ticket_reservations_created} reservasi tiket dicatat dan kuota terpotong.`);
      return;
    }

    await postJson(`/api/v1/bookings/${encodeURIComponent(bookingId)}/cancel`, {});
    showNotice(`Booking ${bookingId} dibatalkan; kuota tiket tidak berkurang.`);
  } catch (error) {
    showNotice(error.message, true);
  } finally {
    button.disabled = false;
  }
}

document.querySelectorAll('[data-action]').forEach(button => {
  button.addEventListener('click', () => runCheckoutAction(button));
});
