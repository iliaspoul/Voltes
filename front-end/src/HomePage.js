// front-end/src/HomePage.js
import React, { useEffect, useMemo, useState } from 'react';
import { useLoadScript, Autocomplete } from "@react-google-maps/api";

import MapSection from "./components/MapSection";
import ChargerList from "./components/ChargerList";
import ChargerModal from "./components/ChargerModal";



import { fetchPoints } from "./apiwrappers"


const libraries = ["places"]; // Defined outside to prevent re-loads

export default function HomePage() {
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: process.env.REACT_APP_GOOGLE_MAPS_API_KEY,
    libraries,
  });
  const [points, setPoints] = useState([]);
  const [selectedPointID, setSelectedPointID] = useState(null);
  const [zoom, setZoom] = useState(12);

  const [modalPointID, setModalPointID] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterTerm, setFilterTerm] = useState("");
  const [mapCenter, setMapCenter] = useState(null);
  const [sortOption, setSortOption] = useState(null); // 'distance' | 'price' | null
  const [showFilters, setShowFilters] = useState(false);
  const [autocomplete, setAutocomplete] = useState(null);


  useEffect(() => {
    console.log("KEY:", process.env.REACT_APP_GOOGLE_MAPS_API_KEY);
  }, []);

  useEffect(() => {
    fetchPoints().then(setPoints).catch(console.error);
  }, []);



  function handleSelect(pointid) {
    setSelectedPointID(pointid);
  }

  function handleOpen(pointid) {
    setSelectedPointID(pointid); // also highlight it
    setModalPointID(pointid);

    // Find the point and center map
    const pt = points.find(p => p.pointid === pointid);
    if (pt && Number.isFinite(pt.latNum) && Number.isFinite(pt.lonNum)) {
      setMapCenter({ lat: pt.latNum, lng: pt.lonNum });
      setZoom(15);
    }
  }

  function handleSearchInputClick() {
    if (!isLoaded || !navigator.geolocation) {
      if (!isLoaded) console.warn("Google Maps script not loaded yet.");
      if (!navigator.geolocation) console.warn("Geolocation is not supported by this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setMapCenter({ lat: latitude, lng: longitude });

        // Auto-sort by distance and clear text filter
        setSortOption('distance');
        setSearchTerm("");
        setFilterTerm("");
      },
      (error) => {
        console.error("Error getting location:", error);
      }
    );
  }

  const onLoadAutocomplete = (autoC) => {
    setAutocomplete(autoC);
  };

  const onPlaceChanged = () => {
    if (autocomplete !== null) {
      const place = autocomplete.getPlace();
      if (place.geometry && place.geometry.location) {
        setMapCenter({
          lat: place.geometry.location.lat(),
          lng: place.geometry.location.lng(),
        });
        setSortOption('distance');
        // Update the search term to the formatted address so user sees where they are
        setSearchTerm(place.formatted_address || place.name || "");
        // Clear the filter term so we show ALL chargers around this location, not just ones matching the address string
        setFilterTerm("");
      } else {
        console.log("No details available for input: '" + place.name + "'");
      }
    }
  };


  useEffect(() => {
    if (loadError) console.error("Google Maps loadError:", loadError);
    console.log("isLoaded:", isLoaded);
  }, [isLoaded, loadError]);

  if (loadError) {
    return <pre>{String(loadError?.message || loadError)}</pre>;
  }

  return (
    <div className="home-container">
      {/* --- HEADER SECTION  --- */}
      <header className="header">
        <div className="logo">
          <img src="/VOLTes_logo.png" alt="VOLTes Logo" />
          <span>VOLTes</span>
        </div>
        <div className="header-actions">
          <button className="btn-secondary">Use charger</button>
          <button className="btn-primary">Log in/Sign up</button>
        </div>
      </header>

      {/* --- SEARCH & FILTER SECTION  --- */}
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>

          {isLoaded && (
            <Autocomplete onLoad={onLoadAutocomplete} onPlaceChanged={onPlaceChanged}>
              <input
                type="text"
                placeholder="Search by Location"
                value={searchTerm}
                onClick={handleSearchInputClick}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setFilterTerm(e.target.value);
                }}
              />
            </Autocomplete>
          )}
        </div>
        <div style={{ position: "relative" }}>
          <button
            className="filter-btn"
            onClick={() => setShowFilters(!showFilters)}
            style={{ fontWeight: sortOption ? 'bold' : 'normal' }}
          >
            Filters {sortOption ? `(${sortOption})` : ''} ▼
          </button>

          {showFilters && (
            <div className="dropdown-menu">
              <button
                className={`dropdown-item ${sortOption === 'distance' ? 'active' : ''}`}
                onClick={() => { setSortOption('distance'); setShowFilters(false); }}
              >
                Distance
              </button>
              <button
                className={`dropdown-item ${sortOption === 'price' ? 'active' : ''}`}
                onClick={() => { setSortOption('price'); setShowFilters(false); }}
              >
                Price
              </button>
              <button
                className="dropdown-item danger"
                onClick={() => { setSortOption(null); setShowFilters(false); }}
              >
                Clear Sort
              </button>
            </div>
          )}
        </div>
      </div>

      {/* --- MAIN: MAP & LIST  --- */}
      <div className="main">

        {/* Left Side: Interactive Map Placeholder */}
        <div className="map-section">
          <div className="map-container">
            {isLoaded ? (
              <MapSection
                points={points}
                selectedPointID={selectedPointID}
                onSelect={handleOpen}
                center={mapCenter}
                zoom={zoom}
              />
            ) : (
              <div>Loading Map...</div>
            )}
          </div>
        </div>

        {/* Right Side: Charger List */}
        <div className="list-section">
          <ChargerList
            points={points}
            selectedPointID={selectedPointID}
            onSelect={handleSelect}
            onOpen={handleOpen}
            searchTerm={filterTerm}
            sortOption={sortOption}
            userLocation={mapCenter}
          />

          <ChargerModal
            open={modalPointID != null}
            pointid={modalPointID}
            onClose={() => setModalPointID(null)}
          />
        </div>

      </div>
    </div>
  );
}

