// src/components/ChargerModal.js
import React, { useEffect, useState } from "react";
// import { API_BASE_URL } from "../config";
import { fetchPointDetails, reserveCharger } from "../apiwrappers.js"
import { getGeocodedAddress } from "../geocoding.js";

export default function ChargerModal({ open, pointid, onClose }) {
  const [loading, setLoading] = useState(false);
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [reservationMinutes, setReservationMinutes] = useState(30);

  const loadDetails = () => {
    setLoading(true);
    setDetails(null);
    setError("");

    fetchPointDetails(pointid)
      .then(setDetails)
      .catch((e) => setError(e?.message || "Failed to load details"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!open || !pointid) return;
    loadDetails();
  }, [open, pointid]);

  const [geoAddress, setGeoAddress] = useState(null);
  useEffect(() => {
    if (details && !details.address && details.lat && details.lon) {
      getGeocodedAddress(parseFloat(details.lat), parseFloat(details.lon))
        .then(addr => {
          if (addr) setGeoAddress(addr);
        });
    } else {
      setGeoAddress(null);
    }
  }, [details]);


  const handleReserve = async () => {
    if (!details || details.status !== 'available') return;

    try {
      const data = await reserveCharger(pointid, reservationMinutes);

      if (data.reservationendtime === "1970-01-01 00:00") {
        alert("Sorry charger unavailable");
      } else {
        const randomCode = Math.floor(1000 + Math.random() * 9000);
        alert(`Reservation successful! Valid until ${data.reservationendtime}\nCode: ${randomCode}`);
      }

      // Refresh details to show new status
      loadDetails();
    } catch (err) {
      alert("Error reserving charger: " + err.message);
    }
  };

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.35)",
        display: "grid",
        placeItems: "center",
        zIndex: 9999,
        backdropFilter: "blur(4px)"
      }}
    >
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(520px, 92vw)",
          background: "white",
          borderRadius: 16,
          padding: 24,
          boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
          animation: "modalFadeIn 0.2s ease-out"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: "1.25rem", color: "#1f2937" }}>
            {details?.address || geoAddress || `Charger ${pointid}`}
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "transparent",
              border: "none",
              fontSize: "1.2rem",
              cursor: "pointer",
              color: "#6b7280"
            }}
          >
            ✕
          </button>
        </div>

        {loading && <p>Loading…</p>}
        {error && <p style={{ color: "crimson" }}>{error}</p>}

        {!loading && !error && details && (
          <>
            <div style={{ display: "grid", gap: 8, marginBottom: 24 }}>
              <p><b>Status:</b> <span style={{
                color: details.status === 'available' ? '#03543f' : '#9b1c1c',
                background: details.status === 'available' ? '#def7ec' : '#fde8e8',
                padding: '2px 8px',
                borderRadius: 999
              }}>{details.status}</span></p>
              <p><b>Capacity:</b> {details.cap} kW</p>
              <p><b>kWh price:</b> {details.kwhprice} €</p>
              <p>
                <b>Reservation:</b>{" "}
                {details.status === "reserved"
                  ? `until ${details.reservationendtime}`
                  : "not reserved"}
              </p>
            </div>

            <div style={{ display: "flex", gap: 10, flexDirection: "column" }}>
              <button
                className="btn-primary"
                onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${details.lat},${details.lon}`, '_blank')}
                style={{ width: '100%', background: '#4f46e5' }}
              >
                Get Directions 🗺️
              </button>

              {details.status === 'available' ? (
                <div style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                  background: "#f9fafb",
                  padding: "16px",
                  borderRadius: "12px",
                  marginTop: "8px"
                }}>
                  <label style={{ fontWeight: 500 }}>Duration:</label>
                  <select
                    value={reservationMinutes}
                    onChange={(e) => setReservationMinutes(Number(e.target.value))}
                    style={{
                      padding: "8px",
                      borderRadius: "8px",
                      border: "1px solid #e5e7eb",
                      flex: 1
                    }}
                  >
                    {[10, 20, 30, 40, 50, 60].map(m => (
                      <option key={m} value={m}>{m} minutes</option>
                    ))}
                  </select>
                  <button
                    className="btn-primary"
                    onClick={handleReserve}
                    style={{ background: "#10b981", flex: 1 }}
                  >
                    Reserve
                  </button>
                </div>
              ) : (
                <button
                  disabled
                  style={{
                    width: "100%",
                    padding: "12px",
                    background: "#e5e7eb",
                    color: "#6b7280",
                    border: "none",
                    borderRadius: 8,
                    cursor: "not-allowed",
                    fontWeight: "bold",
                    marginTop: "8px"
                  }}
                >
                  Unavailable
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
