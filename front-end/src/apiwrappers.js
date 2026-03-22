// front-end/src/apiwrappers.js
import { API_BASE_URL } from './config';

export async function fetchPoints() {
  // Use admin endpoint to get full details including price
  const res = await fetch(`${API_BASE_URL}/admin/points/full`);
  if (!res.ok) throw new Error(`Failed to fetch points (${res.status})`);
  const data = await res.json();
  return data.map((p) => ({
    pointid: String(p.charger_id),
    providerName: p.provider_name || "voltes_provider",
    lat: String(p.latitude),
    lon: String(p.longitude),
    address: p.address ? p.address.split(',').slice(0, 2).join(', ').trim() : null, // Added address field
    status: p.charger_status,
    cap: p.max_power_kw,
    kwh_price: p.kwh_price,
    latNum: parseFloat(p.latitude),
    lonNum: parseFloat(p.longitude),
  }));
}

export async function fetchPointDetails(pointid) {
  console.log(`Fetching point details for ID: ${pointid}`);
  const res = await fetch(`${API_BASE_URL}/point/${pointid}`);
  if (!res.ok) throw new Error(`Failed to fetch point ${pointid} (${res.status})`);

  const p = await res.json();

  return {
    ...p,
    latNum: parseFloat(p.lat),
    lonNum: parseFloat(p.lon),


  };
}

export async function reserveCharger(pointid, minutes) {
  const res = await fetch(`${API_BASE_URL}/reserve/${pointid}/${minutes}`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(`Reservation failed (${res.status})`);
  return await res.json();
}
