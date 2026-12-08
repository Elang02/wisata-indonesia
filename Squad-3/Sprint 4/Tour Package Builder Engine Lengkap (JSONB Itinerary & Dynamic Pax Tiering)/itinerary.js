// Validasi struktur itinerary (isi kolom JSONB `itinerary`).
// Bentuk:
// { "days": [ { "day": 1, "title": "...", "activities": [
//     { "time": "09:00", "name": "...", "location": "...",
//       "cost": 150000, "cost_type": "per_pax" | "per_group",
//       "capacity": 6 (opsional, kapasitas per unit untuk per_group), "notes": "..." } ] } ] }

export const COST_TYPES = ["per_pax", "per_group"];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateItinerary(itinerary, expectedDays) {
  const errors = [];

  if (!itinerary || typeof itinerary !== "object" || Array.isArray(itinerary)) {
    return ["itinerary harus berupa object"];
  }
  if (!Array.isArray(itinerary.days) || itinerary.days.length === 0) {
    return ["itinerary.days harus array dan tidak boleh kosong"];
  }
  if (expectedDays !== undefined && itinerary.days.length !== expectedDays) {
    errors.push(
      `jumlah hari itinerary (${itinerary.days.length}) tidak sama dengan duration_days (${expectedDays})`
    );
  }

  itinerary.days.forEach((d, i) => {
    const label = `days[${i}]`;
    if (d.day !== i + 1) errors.push(`${label}.day harus berurutan, diharapkan ${i + 1}`);
    if (!d.title || typeof d.title !== "string") errors.push(`${label}.title wajib diisi`);
    if (!Array.isArray(d.activities) || d.activities.length === 0) {
      errors.push(`${label}.activities tidak boleh kosong`);
      return;
    }
    let lastTime = "";
    d.activities.forEach((a, j) => {
      const al = `${label}.activities[${j}]`;
      if (!a.name) errors.push(`${al}.name wajib diisi`);
      if (!TIME_RE.test(a.time || "")) errors.push(`${al}.time harus format HH:MM`);
      else {
        if (a.time < lastTime) errors.push(`${al}.time harus urut naik dalam satu hari`);
        lastTime = a.time;
      }
      if (typeof a.cost !== "number" || a.cost < 0) errors.push(`${al}.cost harus angka >= 0`);
      if (a.capacity !== undefined && (!Number.isInteger(a.capacity) || a.capacity < 1)) {
        errors.push(`${al}.capacity harus bilangan bulat >= 1`);
      }
      if (!COST_TYPES.includes(a.cost_type)) {
        errors.push(`${al}.cost_type harus salah satu dari ${COST_TYPES.join(", ")}`);
      }
    });
  });

  return errors;
}
