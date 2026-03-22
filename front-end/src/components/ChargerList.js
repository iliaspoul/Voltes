// src/components/ChargerList.js
import React, { useMemo, useEffect, useRef } from "react";



import { haversineKm } from "../helping";

export default function ChargerList({
  points = [],
  selectedPointID,
  onSelect,
  onOpen,
  searchTerm = "",
  sortOption = null,
  userLocation = null,
}) {
  const itemRefs = useRef({});

  const filtered = useMemo(() => {
    let result = points;

    // 1. Filter by term
    const q = searchTerm.trim().toLowerCase();
    if (q) {
      result = result.filter((p) => {
        const hay = `${p.pointid} ${p.providerName || ""} ${p.status || ""} ${p.address || ""}`.toLowerCase();
        return hay.includes(q);
      });
    }

    // 2. Sort (Primary: Availability, Secondary: User Option)
    result = [...result].sort((a, b) => {
      // Primary: Availability
      const aAvail = a.status === 'available';
      const bAvail = b.status === 'available';
      if (aAvail && !bAvail) return -1;
      if (!aAvail && bAvail) return 1;

      // Secondary: User Option
      if (sortOption === 'price') {
        const p1 = parseFloat(a.kwh_price) || 0;
        const p2 = parseFloat(b.kwh_price) || 0;
        return p1 - p2; // Ascending
      } else if (sortOption === 'distance' && userLocation) {
        const d1 = haversineKm(userLocation.lat, userLocation.lng, a.latNum, a.lonNum);
        const d2 = haversineKm(userLocation.lat, userLocation.lng, b.latNum, b.lonNum);
        return d1 - d2; // Ascending distance
      }
      return 0;
    });

    return result;
  }, [points, searchTerm, sortOption, userLocation]);

  useEffect(() => {
    if (selectedPointID && itemRefs.current[selectedPointID]) {
      itemRefs.current[selectedPointID].scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [selectedPointID]);

  const hasAvailable = filtered.some(p => p.status === 'available');

  return (
    <div>
      <h3 style={{ marginTop: 0 }}>Chargers</h3>

      {filtered.length > 0 && !hasAvailable && (
        <div style={{
          padding: "8px",
          background: "#fff3cd",
          color: "#856404",
          border: "1px solid #ffeeba",
          borderRadius: "4px",
          marginBottom: "10px",
          fontSize: "14px"
        }}>
          No available chargers found.
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {filtered.map((p) => {
          const isSelected = p.pointid === selectedPointID;
          const isAvailable = p.status === 'available';

          return (
            <button
              key={p.pointid}
              ref={(el) => (itemRefs.current[p.pointid] = el)}
              type="button"
              onClick={() => onOpen?.(p.pointid)}
              onMouseEnter={() => onSelect?.(p.pointid)}
              className={`charger-list-item ${isSelected ? "selected" : ""} ${!isAvailable ? "unavailable" : ""}`}
            >
              <div className="charger-list-title">
                <span>{p.address || `${parseFloat(p.lat).toFixed(3)}, ${parseFloat(p.lon).toFixed(3)}`}</span>
                <span className={`charger-status ${!isAvailable ? 'busy' : ''}`}>
                  {p.status}
                </span>
              </div>

              <div className="charger-info">
                <span>{p.providerName || "voltes_provider"}</span>
                <span>•</span>
                <span>{p.cap} kW</span>
                {p.kwh_price && (
                  <>
                    <span>•</span>
                    <span>{p.kwh_price} €/kWh</span>
                  </>
                )}
              </div>
            </button>
          );
        })}

        {filtered.length === 0 && <div>No chargers found.</div>}
      </div>
    </div>
  );
}
