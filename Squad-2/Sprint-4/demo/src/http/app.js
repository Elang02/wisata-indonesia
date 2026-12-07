const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const { soldQuantity, remainingQuota } = require('../services/inventory');
const { confirmBookingTickets, cancelBooking } = require('../services/confirm-tickets');
const { listPartnerReservations } = require('../services/partner-reservations');

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(body, null, 2));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 1024 * 1024) reject(new Error('Request body too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Request body must be valid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendStatic(res, publicDir, fileName) {
  const filePath = path.join(publicDir, fileName);
  if (!filePath.startsWith(publicDir)) return sendJson(res, 403, { error: 'forbidden' });
  fs.readFile(filePath, (error, content) => {
    if (error) return sendJson(res, 404, { error: 'not_found' });
    const ext = path.extname(filePath);
    const contentType = ext === '.html' ? 'text/html; charset=utf-8' : ext === '.css' ? 'text/css; charset=utf-8' : 'text/javascript; charset=utf-8';
    res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-store' });
    res.end(content);
  });
}

function createHandler({ store, publicDir }) {
  return async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }

    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (req.method === 'GET' && url.pathname === '/') return sendStatic(res, publicDir, 'index.html');
    if (req.method === 'GET' && url.pathname === '/checkout') return sendStatic(res, publicDir, 'checkout.html');
    if (req.method === 'GET' && ['/app.js', '/checkout.js', '/styles.css'].includes(url.pathname)) {
      return sendStatic(res, publicDir, path.basename(url.pathname));
    }

    if (req.method === 'GET' && url.pathname === '/api/v1/demo/bookings') {
      return sendJson(res, 200, store.bookings.map(booking => ({
        booking_id: booking.id,
        booking_code: booking.bookingCode,
        status: booking.status,
        payment_expires_at: booking.expiresAt
      })));
    }

    const confirmMatch = url.pathname.match(/^\/api\/v1\/bookings\/([^/]+)\/confirm-tickets$/);
    if (req.method === 'POST' && confirmMatch) {
      try {
        const body = await readJsonBody(req);
        const result = confirmBookingTickets(store, decodeURIComponent(confirmMatch[1]), body);
        return sendJson(res, result.status, result.body);
      } catch (error) {
        return sendJson(res, 400, { error: error.message });
      }
    }

    const cancelMatch = url.pathname.match(/^\/api\/v1\/bookings\/([^/]+)\/cancel$/);
    if (req.method === 'POST' && cancelMatch) {
      const result = cancelBooking(store, decodeURIComponent(cancelMatch[1]));
      return sendJson(res, result.status, result.body);
    }

    const reservationsMatch = url.pathname.match(/^\/api\/v1\/partners\/([^/]+)\/reservations$/);
    if (req.method === 'GET' && reservationsMatch) {
      return sendJson(res, 200, listPartnerReservations(store, decodeURIComponent(reservationsMatch[1])));
    }

    const availabilityMatch = url.pathname.match(/^\/api\/v1\/tickets\/([^/]+)\/availability$/);
    if (req.method === 'GET' && availabilityMatch) {
      const ticketId = decodeURIComponent(availabilityMatch[1]);
      const visitDate = url.searchParams.get('visit_date');
      if (!visitDate) return sendJson(res, 400, { error: 'visit_date_required' });
      const ticket = store.tickets.find(row => row.id === ticketId);
      if (!ticket) return sendJson(res, 404, { error: 'ticket_not_found' });
      return sendJson(res, 200, {
        ticket_id: ticketId,
        visit_date: visitDate,
        daily_quota: ticket.dailyQuota,
        sold_quantity: soldQuantity(store, ticketId, visitDate),
        remaining_quota: remainingQuota(store, ticketId, visitDate)
      });
    }

    return sendJson(res, 404, { error: 'not_found' });
  };
}

module.exports = { createHandler };
