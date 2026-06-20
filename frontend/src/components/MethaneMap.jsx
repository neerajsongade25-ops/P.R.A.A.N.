import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, GeoJSON } from 'react-leaflet';
import axios from 'axios';
import 'leaflet/dist/leaflet.css';

export default function MethaneMap() {
  const [hotspots, setHotspots] = useState([]);
  const [geoData, setGeoData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const centerPosition = [22.9734, 78.6568];

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 1. Fetch your backend satellite data
        const backendResponse = await axios.get('http://localhost:5000/api/hotspots');
        if (backendResponse.data.success) {
          setHotspots(backendResponse.data.data);
        } else {
          setError('Failed to load satellite data.');
        }

        // 2. Fetch India State GeoJSON boundaries for the map overlay
        const geoResponse = await axios.get('https://raw.githubusercontent.com/Subhash9325/GeoJson-Data-of-Indian-States/master/Indian_States');
        setGeoData(geoResponse.data);

      } catch (err) {
        console.error('API Error:', err);
        setError('Failed to connect to required data streams.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // --- AQI MATH & LOGIC ---
  const calculateAQI = (hchoValue) => {
    const cp = hchoValue * 10000; 
    if (cp <= 1.0) return Math.round(((50 - 0) / (1.0 - 0)) * (cp - 0) + 0); 
    if (cp <= 2.0) return Math.round(((100 - 51) / (2.0 - 1.1)) * (cp - 1.1) + 51); 
    if (cp <= 3.0) return Math.round(((200 - 101) / (3.0 - 2.1)) * (cp - 2.1) + 101); 
    if (cp <= 4.0) return Math.round(((300 - 201) / (4.0 - 3.1)) * (cp - 3.1) + 201); 
    if (cp <= 5.0) return Math.round(((400 - 301) / (5.0 - 4.1)) * (cp - 4.1) + 301); 
    return Math.round(((500 - 401) / (10.0 - 5.1)) * (cp - 5.1) + 401); 
  };

  const getAQIColor = (aqi) => {
    if (aqi <= 50) return '#22c55e'; 
    if (aqi <= 100) return '#eab308'; 
    if (aqi <= 200) return '#f97316'; 
    if (aqi <= 300) return '#ef4444'; 
    if (aqi <= 400) return '#a855f7'; 
    return '#881337'; 
  };

  // --- DATA PROCESSING ---
  const hotspotsWithAQI = hotspots.map(spot => ({
    ...spot,
    aqi: calculateAQI(spot.hcho_value)
  }));

  const sortedHotspots = [...hotspotsWithAQI].sort((a, b) => b.aqi - a.aqi);
  const top5 = sortedHotspots.slice(0, 5);
  const maxAQI = sortedHotspots[0]?.aqi || 0;

  // --- CSV EXPORT LOGIC ---
  const exportToCSV = () => {
    // Define the column headers
    const headers = ["Rank,Latitude,Longitude,Raw_HCHO_mol_m2,Surface_AQI"];
    
    // Map the sorted data into CSV rows
    const rows = sortedHotspots.map((spot, i) => 
      `${i + 1},${spot.latitude},${spot.longitude},${spot.hcho_value},${spot.aqi}`
    );
    
    // Create a Blob and trigger browser download
    const csvContent = "data:text/csv;charset=utf-8," + headers.concat(rows).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "ISRO_Hotspot_Report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) return <h3 style={{ textAlign: 'center', marginTop: '20vh' }}>🛰️ Establishing Secure Link to Telemetry...</h3>;
  if (error) return <h3 style={{ textAlign: 'center', marginTop: '20vh', color: 'red' }}>❌ {error}</h3>;

  return (
    <div style={{ padding: '20px', backgroundColor: '#0f172a', minHeight: '100vh', color: '#f8fafc', fontFamily: 'sans-serif' }}>
      
      {/* Updated Header with fixed layout */}
      {/* BRANDED HEADER */}
      <header style={{ marginBottom: '20px', borderBottom: '1px solid #334155', paddingBottom: '15px', textAlign: 'center' }}>
        <h1 style={{ margin: '0 0 5px 0', color: '#38bdf8', fontSize: '2.5rem', lineHeight: '1.2', letterSpacing: '2px' }}>
          Project P.R.A.A.N.
        </h1>
        <p style={{ margin: '0 0 8px 0', color: '#e2e8f0', fontSize: '1.1rem', fontWeight: 'bold' }}>
          Pollution Recognition & Atmospheric Analytics Network
        </p>
        <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.95rem' }}>
          Real-time transformation of Sentinel-5P VOC telemetry into Surface Air Quality Indices.
        </p>
      </header>

      <div style={{ display: 'flex', gap: '20px', height: '75vh' }}>
        
        {/* Left Side: Map Container */}
        <div style={{ flex: 3, borderRadius: '12px', overflow: 'hidden', border: '1px solid #334155' }}>
          <MapContainer center={centerPosition} zoom={5} style={{ height: '100%', width: '100%' }} preferCanvas={true}>
            <TileLayer
              attribution='&copy; OpenStreetMap &copy; CARTO'
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />
            
            {/* NEW: GeoJSON State Boundaries Layer */}
            {geoData && (
              <GeoJSON 
                data={geoData} 
                style={{
                  color: '#475569', // Subtle slate-grey borders
                  weight: 1.5,
                  fillOpacity: 0 // Keep states transparent so the dark theme shows through
                }}
              />
            )}

            {hotspotsWithAQI.map((spot, index) => (
              <CircleMarker
                key={index}
                center={[spot.latitude, spot.longitude]}
                radius={spot.aqi > 300 ? 6 : 4} 
                pathOptions={{ 
                  color: getAQIColor(spot.aqi), 
                  fillColor: getAQIColor(spot.aqi), 
                  fillOpacity: 0.8, 
                  stroke: false 
                }}
              >
                <Popup>
                  <strong style={{ color: '#000' }}>Surface Air Quality</strong><br/>
                  <span style={{ color: '#000' }}>Lat: {spot.latitude.toFixed(4)}, Lng: {spot.longitude.toFixed(4)}</span><br/>
                  <span style={{ color: '#000' }}>Raw HCHO: {spot.hcho_value.toExponential(3)}</span><br/>
                  <span style={{ color: getAQIColor(spot.aqi), fontWeight: 'bold', fontSize: '1.1rem' }}>
                    AQI: {spot.aqi}
                  </span>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>

        {/* Right Side: Analytics Sidebar */}
        <div style={{ flex: 1, backgroundColor: '#1e293b', padding: '20px', borderRadius: '12px', border: '1px solid #334155', display: 'flex', flexDirection: 'column' }}>
          <h2 style={{ marginTop: 0, color: '#e2e8f0', fontSize: '1.2rem' }}>Threat Overview</h2>
          
          <div style={{ backgroundColor: '#0f172a', padding: '15px', borderRadius: '8px', marginBottom: '15px' }}>
            <span style={{ display: 'block', color: '#94a3b8', fontSize: '0.9rem' }}>Analyzed Hotspots</span>
            <span style={{ fontSize: '2rem', fontWeight: 'bold', color: '#38bdf8' }}>{hotspots.length}</span>
          </div>

          <div style={{ backgroundColor: '#0f172a', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
            <span style={{ display: 'block', color: '#94a3b8', fontSize: '0.9rem' }}>Peak Recorded AQI</span>
            <span style={{ fontSize: '2rem', fontWeight: 'bold', color: getAQIColor(maxAQI) }}>{maxAQI}</span>
          </div>

          <h3 style={{ color: '#e2e8f0', fontSize: '1rem', borderBottom: '1px solid #334155', paddingBottom: '5px' }}>Top 5 Critical Zones</h3>
          <div style={{ flexGrow: 1, overflowY: 'auto' }}>
            {top5.map((spot, i) => (
              <div key={i} style={{ backgroundColor: '#334155', padding: '10px', borderRadius: '6px', marginBottom: '10px', fontSize: '0.85rem', borderLeft: `4px solid ${getAQIColor(spot.aqi)}` }}>
                <div style={{ fontWeight: 'bold', color: '#f8fafc', marginBottom: '4px' }}>Rank #{i + 1}</div>
                <div style={{ color: '#cbd5e1' }}>Lat: {spot.latitude.toFixed(3)}, Lng: {spot.longitude.toFixed(3)}</div>
                <div style={{ color: getAQIColor(spot.aqi), fontWeight: 'bold', marginTop: '4px' }}>AQI: {spot.aqi}</div>
              </div>
            ))}
          </div>

          {/* NEW: Export to CSV Button */}
          <button 
            onClick={exportToCSV}
            style={{ 
              marginTop: '15px', 
              padding: '12px', 
              backgroundColor: '#2563eb', 
              color: 'white', 
              border: 'none', 
              borderRadius: '8px', 
              fontWeight: 'bold', 
              cursor: 'pointer',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' 
            }}
            onMouseOver={(e) => e.target.style.backgroundColor = '#1d4ed8'}
            onMouseOut={(e) => e.target.style.backgroundColor = '#2563eb'}
          >
            📥 Download CSV Report
          </button>
        </div>

      </div>
    </div>
  );
}