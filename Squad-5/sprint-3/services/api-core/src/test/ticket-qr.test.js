/**
 * ============================================================================
 * AUTOMATED TEST SUITE: E-TICKETING HMAC QR & GATE SCANNER VALIDATION
 * File: src/test/ticket-qr.test.js
 * Deskripsi: Menguji 6 skenario validasi e-tiket untuk Sprint 3 (Squad 5)
 * ============================================================================
 */

require("dotenv").config();
const { generateTicketQRCode } = require("../utils/qr.util");
const { verifyHMACSignature } = require("../utils/hmac.util");
const ticketsDb = require("../data/tickets.mock");

// Helper simulasi request & response Express
function mockReqRes(body = {}) {
  const req = { body };
  const res = {
    statusCode: 200,
    data: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.data = payload;
      return this;
    },
  };
  return { req, res };
}

const {
  generateTicket,
  validateGateScan,
} = require("../controllers/ticket.controller");

async function runTests() {
  console.log("\n======================================================");
  console.log("🧪 MEMULAI PENGUJIAN OTOMATIS: SPRINT 3 (ISSUE #15)");
  console.log("======================================================\n");

  let passedTests = 0;
  let totalTests = 6;

  let generatedQRToken = null;

  // -------------------------------------------------------------
  // TEST 1: Penerbitan QR E-Tiket (Happy Path)
  // -------------------------------------------------------------
  console.log(
    "🔹 [TEST 1] Penerbitan QR E-Tiket untuk TKT-001 (Danau Kelimutu)",
  );
  {
    const { req, res } = mockReqRes({ ticketId: "TKT-001" });
    await generateTicket(req, res);

    if (res.statusCode === 200 && res.data.success && res.data.data.qrToken) {
      generatedQRToken = res.data.data.qrToken;
      console.log("   ✅ PASS: QR Code berhasil diterbitkan.");
      console.log("      Token Base64:", generatedQRToken.slice(0, 35) + "...");
      passedTests++;
    } else {
      console.log("   ❌ FAIL:", res.data);
    }
  }

  // -------------------------------------------------------------
  // TEST 2: Scan Pertama Kali di Gerbang yang Tepat (Danau Kelimutu)
  // -------------------------------------------------------------
  console.log(
    "\n🔹 [TEST 2] Scan Pertama Kali di Gerbang Danau Kelimutu (DEST-Kelimutu)",
  );
  {
    const { req, res } = mockReqRes({
      qrToken: generatedQRToken,
      gateDestinationId: "DEST-Kelimutu",
      gateScannerId: "GATE-KELIMUTU-01",
    });
    await validateGateScan(req, res);

    if (
      res.statusCode === 200 &&
      res.data.validationStatus === "ACCESS_GRANTED"
    ) {
      console.log("   ✅ PASS: Akses Diterima (ACCESS_GRANTED)!");
      console.log(
        `      Pengunjung: ${res.data.visitor.name} (${res.data.visitor.pax} orang)`,
      );
      console.log(`      Waktu Masuk: ${res.data.checkInTime}`);
      passedTests++;
    } else {
      console.log("   ❌ FAIL:", res.data);
    }
  }

  // -------------------------------------------------------------
  // TEST 3: Scan Kedua Kali dengan QR yang Sama (Uji Anti-Duplikasi)
  // -------------------------------------------------------------
  console.log(
    "\n🔹 [TEST 3] Scan Ulang QR yang Sama (Cegah Screenshot / Tiket Ganda)",
  );
  {
    const { req, res } = mockReqRes({
      qrToken: generatedQRToken,
      gateDestinationId: "DEST-Kelimutu",
      gateScannerId: "GATE-KELIMUTU-02",
    });
    await validateGateScan(req, res);

    if (
      res.statusCode === 409 &&
      (res.data.validationStatus === "Already_Used" ||
        res.data.validationStatus === "ALREADY_USED")
    ) {
      console.log(
        "   ✅ PASS: Ditolak dengan Tepat (Tiket Sudah Pernah Digunakan)!",
      );
      console.log("      Pesan Penolakan:", res.data.message);
      passedTests++;
    } else {
      console.log("   ❌ FAIL:", res.data);
    }
  }

  // -------------------------------------------------------------
  // TEST 4: Scan dengan QR Palsu / Dimodifikasi (Uji HMAC Tamper)
  // -------------------------------------------------------------
  console.log(
    "\n🔹 [TEST 4] Scan QR Palsu / Dimodifikasi Hacker (Uji Integritas HMAC)",
  );
  {
    // Tester mencoba memalsukan tiket menjadi 10 orang dengan nomor tiket palsu
    const fakeData = {
      ticketId: "TKT-001",
      bookingId: "BKG-PALSU-999",
      destinationId: "DEST-Kelimutu",
      visitDate: "2026-12-01",
      pax: 10,
      signature: "signature-palsu-asal-asalan-1234567890abcdef",
    };
    const fakeQRToken = Buffer.from(JSON.stringify(fakeData)).toString(
      "base64",
    );

    const { req, res } = mockReqRes({
      qrToken: fakeQRToken,
      gateDestinationId: "DEST-Kelimutu",
    });
    await validateGateScan(req, res);

    if (res.statusCode === 403 && res.data.validationStatus === "TAMPERED_QR") {
      console.log(
        "   ✅ PASS: Ditolak dengan Tepat (HMAC Signature Mismatch)!",
      );
      console.log("      Pesan:", res.data.message);
      passedTests++;
    } else {
      console.log("   ❌ FAIL:", res.data);
    }
  }

  // -------------------------------------------------------------
  // TEST 5: Scan Tiket di Lokasi Gerbang yang Salah
  // -------------------------------------------------------------
  console.log(
    "\n🔹 [TEST 5] Scan Tiket Puncak Bromo di Gerbang Danau Kelimutu",
  );
  {
    // Terbitkan tiket Bromo terlebih dahulu
    const qrResult = await generateTicketQRCode({
      ticketId: "TKT-002",
      bookingId: "BKG-20261122-002",
      destinationId: "DEST-BROMO",
      visitDate: "2026-12-01",
    });

    // Coba scan di gerbang Danau Kelimutu
    const { req, res } = mockReqRes({
      qrToken: qrResult.qrToken,
      gateDestinationId: "DEST-Kelimutu",
    });
    await validateGateScan(req, res);

    if (
      res.statusCode === 400 &&
      res.data.validationStatus === "WRONG_DESTINATION"
    ) {
      console.log("   ✅ PASS: Ditolak dengan Tepat (Lokasi Gerbang Salah)!");
      console.log("      Pesan:", res.data.message);
      passedTests++;
    } else {
      console.log("   ❌ FAIL:", res.data);
    }
  }

  // -------------------------------------------------------------
  // TEST 6: Scan Tiket yang Sudah Hangus / Kedaluwarsa
  // -------------------------------------------------------------
  console.log(
    "\n🔹 [TEST 6] Scan Tiket yang Tanggalnya Sudah Lewat (TKT-004 Safari)",
  );
  {
    const qrResult = await generateTicketQRCode({
      ticketId: "TKT-004",
      bookingId: "BKG-20261120-004",
      destinationId: "DEST-Safari",
      visitDate: "2026-11-10", // Masa lalu
    });

    const { req, res } = mockReqRes({
      qrToken: qrResult.qrToken,
      gateDestinationId: "DEST-Safari",
    });
    await validateGateScan(req, res);

    if (res.statusCode === 410 && res.data.validationStatus === "EXPIRED") {
      console.log(
        "   ✅ PASS: Ditolak dengan Tepat (Tiket Kedaluwarsa/Hangus)!",
      );
      console.log("      Pesan:", res.data.message);
      passedTests++;
    } else {
      console.log("   ❌ FAIL:", res.data);
    }
  }

  // -------------------------------------------------------------
  // RANGKUMAN HASIL
  // -------------------------------------------------------------
  console.log("\n======================================================");
  console.log(
    `📊 HASIL PENGUJIAN: ${passedTests} / ${totalTests} SKENARIO LOLOS!`,
  );
  if (passedTests === totalTests) {
    console.log(
      "🎉 SEMUA SKENARIO BERHASIL! E-TICKETING & SCANNER SIAP DIGUNAKAN.",
    );
  } else {
    console.log(
      "⚠️ Ada skenario yang belum lolos. Silakan tinjau log di atas.",
    );
  }
  console.log("======================================================\n");
}

runTests().catch((err) => {
  console.error("Terjadi kesalahan tak terduga saat pengujian:", err);
});
