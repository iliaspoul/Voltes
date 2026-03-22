//front-end/src/components/MapSection.js

import React, { useMemo } from "react";
import { GoogleMap, useLoadScript, MarkerF } from "@react-google-maps/api";



export default function MapSection({ points = [], onSelect, selectedPointID, center: userCenter, zoom = 12 }) {
  const [map, setMap] = React.useState(null);

  const onLoad = React.useCallback(function callback(map) {
    setMap(map);
  }, []);

  const onUnmount = React.useCallback(function callback(map) {
    setMap(null);
  }, []);

  // Default center (Αθήνα) if no userCenter provided
  const defaultCenter = useMemo(() => ({ lat: 37.9838, lng: 23.7275 }), []);
  const center = userCenter || defaultCenter;

  React.useEffect(() => {
    if (map && center) {
      map.panTo(center);
    }
  }, [map, center]);

  React.useEffect(() => {
    if (map) {
      map.setZoom(zoom);
    }
  }, [map, zoom]);

  const containerStyle = {
    width: "100%",
    height: "100%",
    borderRadius: "12px",
  };

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={defaultCenter} // Initial center
      zoom={12} // Initial zoom
      onLoad={onLoad}
      onUnmount={onUnmount}
    >
      {
        points.map(p => {
          if (!Number.isFinite(p.latNum) || !Number.isFinite(p.lonNum)) return null;

          return (
            <MarkerF
              key={p.pointid}
              position={{ lat: p.latNum, lng: p.lonNum }}
              onClick={() => onSelect?.(p.pointid)}
              // so selected is higlighted
              zIndex={p.pointid === selectedPointID ? 999 : 1}
              title={`${p.address || `${parseFloat(p.lat).toFixed(3)}, ${parseFloat(p.lon).toFixed(3)}`} • ${p.providerName} • ${p.status} • ${p.cap}kW`}
            />
          );
        })
      }
    </GoogleMap>
  );
}
