import React, { useState } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

// Use your actual backend IP below
const BACKEND_URL = 'http://10.180.57.212:8000/route';

export default function Dashboard() {
  const [source, setSource] = useState('');
  const [route, setRoute] = useState(null);
  const [hospital, setHospital] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function getRoute(e) {
    e.preventDefault(); // Prevent default form submit
    setError('');
    setHospital('');
    setRoute(null);
    setLoading(true);

    // Validate input
    const coords = source.split(',').map(c => parseFloat(c.trim()));
    if (coords.length !== 2 || coords.some(isNaN)) {
      setError('Please enter valid format: lat, lon');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(BACKEND_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: coords, damaged_edges: [] })
      });
      if (!response.ok) {
        setError('Failed to get route from backend');
        setLoading(false);
        return;
      }
      const data = await response.json();
      setRoute(data.route);
      setHospital(data.hospital_name);
    } catch (err) {
      setError('Error contacting backend');
    }
    setLoading(false);
  }

  return (
    <div style={{ background: '#CCF5CC', minHeight: '100vh', padding: '32px' }}>
      <h1 style={{ color: '#217A31' }}>GreenRelief AI Prototype</h1>
      <h2 style={{ fontWeight: 'bold' }}>Find Route to Nearest Hospital</h2>
      <form onSubmit={getRoute}>
        <input
          type="text"
          value={source}
          placeholder="Enter source (lat, lon)"
          onChange={e => setSource(e.target.value)}
          style={{ width: '320px', fontSize: '1rem', padding: '8px' }}
        />
        <button type="submit" style={{ marginLeft: '10px', fontSize: '1rem', padding: '8px' }}>
          {loading ? 'Loading...' : 'Get Route'}
        </button>
      </form>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {hospital && <h3>Nearest Hospital: {hospital}</h3>}
      {route && (
        <>
          <p>Route Coordinates:</p>
          <pre>{JSON.stringify(route, null, 2)}</pre>
          <div style={{ marginTop: '30px', width: '100%', maxWidth: '700px' }}>
            <MapContainer
              center={route[0]}
              zoom={15}
              style={{ height: '400px', width: '100%' }}
            >
              <TileLayer
                attribution='&copy; OpenStreetMap contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Polyline positions={route} color="blue" weight={6} />
              <Marker position={route[0]}>
                <Popup>Source</Popup>
              </Marker>
              <Marker position={route[route.length - 1]}>
                <Popup>Hospital</Popup>
              </Marker>
            </MapContainer>
          </div>
        </>
      )}
    </div>
  );
}
