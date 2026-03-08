import React, { useState } from "react";
import { MapContainer, TileLayer, Polyline, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
const BACKEND_URL = "http://10.180.9.216:8000/route";
async function geocodePlace(placeName) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(placeName)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.length > 0) {
    return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
  } else {
    throw new Error("Place not found");
  }
}

export default function RouteFinder() {
  const [source, setSource] = useState("");
  const [coords, setCoords] = useState(null);
  const [route, setRoute] = useState(null);
  const [altRoutes, setAltRoutes] = useState([]);
  const [otherHospitalRoutes, setOtherHospitalRoutes] = useState([]);
  const [hospital, setHospital] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function fetchRoute(e) {
    e.preventDefault();
    setError("");
    setRoute(null);
    setAltRoutes([]);
    setOtherHospitalRoutes([]);
    setHospital("");
    setLoading(true);

    try {
      const locationCoords = await geocodePlace(source);
      setCoords(locationCoords);

    const response = await fetch(BACKEND_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: locationCoords, damaged_edges: [] }),
      });

      if (!response.ok) {
        setError(`Server error: ${response.status} - ${response.statusText}`);
        setLoading(false);
        return;
      }

      const data = await response.json();
      if (data.route && data.route.length > 1) {
        setRoute(data.route.map(p => [parseFloat(p[0]), parseFloat(p[1])]));
      } else {
        setError("No valid main route found");
      }

      if (data.alt_routes) {
        setAltRoutes(
          data.alt_routes
            .filter(arr => arr.length > 1)
            .map(arr => arr.map(p => [parseFloat(p[0]), parseFloat(p[1])]))
        );
      } else {
        setAltRoutes([]);
      }

      if (data.other_hospital_routes) {
        setOtherHospitalRoutes(
          data.other_hospital_routes
            .filter(r => r.route.length > 1)
            .map(r => ({
              name: r.name,
              route: r.route.map(p => [parseFloat(p[0]), parseFloat(p[1])]),
            }))
        );
      } else {
        setOtherHospitalRoutes([]);
      }

      setHospital(data.hospital_name || "");
    } catch (e) {
      setError(e.message || "Error contacting backend");
    } finally {
      setLoading(false);
    }
  }

  const startPoint = coords || [22.57, 88.36]; 
  const endPoint = route && route.length ? route[route.length - 1] : null;

  return (
    <div style={{ padding: 20 }}>
      <h1 style={{ color: "#044505ff" }}>GreenRelief AI Prototype</h1>
      <h3>Find Route to Nearest Hospital</h3>

      <form onSubmit={fetchRoute}>
        <input
          type="text"
          placeholder="Enter place or address"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          style={{ width: 300, padding: 8, fontSize: "1rem" }}
        />
        <button style={{ marginLeft: 10, padding: 8, fontSize: "1rem" }}>
          {loading ? "Loading..." : "Get Route"}
        </button>
      </form>

      {error && <p style={{ color: "red", marginTop: 10 }}>{error}</p>}

      {hospital && <h4>Nearest Hospital: {hospital}</h4>}

      {route && route.length > 1 && (
        <div style={{ height: 450, width: "100%", maxWidth: 750, marginTop: 20 }}>
          <MapContainer center={startPoint} zoom={15} style={{ height: "100%", width: "100%" }}>
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; OpenStreetMap contributors'
            />

            {/* Main route in red */}
            <Polyline positions={route} color="red" weight={8} opacity={0.9} />

            {/* Alternative routes in blue */}
            {altRoutes.map((altRoute, i) => (
              <Polyline key={`alt-${i}`} positions={altRoute} color="blue" weight={4} opacity={0.5} />
            ))}
            {/* Routes to other hospitals in orange */}
            {otherHospitalRoutes.map((h, i) => (
              <React.Fragment key={`oh-${i}`}>
                <Polyline positions={h.route} color="orange" weight={4} opacity={0.5} />
                <Marker position={h.route[h.route.length - 1]}>
                  <Popup>{h.name}</Popup>
                </Marker>
              </React.Fragment>
            ))}

            <Marker position={startPoint}>
              <Popup>Start</Popup>
            </Marker>
            {endPoint && (
              <Marker position={endPoint}>
                <Popup>Destination Hospital</Popup>
              </Marker>
            )}
          </MapContainer>
        </div>
      )}
    </div>
  );
}
