"use client";

import { useState } from 'react';
import Map, { Source, Layer, Popup } from 'react-map-gl/maplibre'; // Added Popup!
import type { FillLayerSpecification, LineLayerSpecification, MapLayerMouseEvent } from 'maplibre-gl'; // Added MouseEvent Type!
import 'maplibre-gl/dist/maplibre-gl.css';

// 1. BASE LAYER (Static Blue)
const dataLayerStyle: FillLayerSpecification = {
  id: 'district-data',
  type: 'fill',
  source: 'election-data',
  paint: {
    'fill-color': [
      'match',
      ['get', 'winning_party'],
      'Gerindra', '#940000',  // Dark Red
      'PKS', '#ff6919',       // Orange
      'Golkar', '#eab308',    // Yellow
      'PDIP', '#ff1c1c',      // Bright Red
      'NasDem', '#0042ad',    // Dark Blue
      'Demokrat', '#0062ff',  // Blue
      'PKB', '#008037',       // Green (Identitas kuat NU/Hijau Tua)
      'Garuda', '#b38b1d',    // Gold/Bronze
      'Berkarya', '#facc15',  // Yellow (Mirip Golkar tapi sedikit lebih terang)
      'Perindo', '#0c3483',   // Navy Blue (Dominan biru di logo)
      'PPP', '#16a34a',       // Green (Hijau Ka'bah)
      'PSI', '#e11d48',       // Rose/Red (Merah khas PSI)
      'PAN', '#005596',       // Blue (Biru Matahari)
      'Hanura', '#d97706',    // Amber/Orange-Brown
      'PBB', '#065f46',       // Dark Green (Hijau Bulan Bintang)
      'PKPI', '#b91c1c',      // Red (Merah dominan)
      '#4b5563'               // Default Gray
    ], 
    'fill-opacity': 0.6
  }
};

// 2. HIGHLIGHT LAYER (Bright Yellow)
// This layer sits on top, but starts completely invisible.
const highlightLayerStyle: FillLayerSpecification = {
  id: 'district-highlight',
  type: 'fill',
  source: 'election-data',
  paint: {
    'fill-color': '#ffffff', // A bright yellow highlight
    'fill-opacity': 0.4      
  }
};

// 3. BORDER LAYER
const borderLayerStyle: LineLayerSpecification = {
  id: 'district-borders',
  type: 'line',
  source: 'election-data',
  paint: {
    'line-color': '#ffffff',
    'line-width': 1
  }
};

// Helper function to generate random dummy data for the map
const parties = ["Gerindra", "PKS", "Golkar", "PDIP", "NasDem", "Demokrat", "PKB", "Garuda", "Berkarya", "Perindo", "PPP", "PSI", "PAN", "Hanura", "PBB", "PKPI"];
const getRandomParty = () => parties[Math.floor(Math.random() * parties.length)];

export default function Home() {
  const [viewState, setViewState] = useState({
    longitude: 107.6098,
    latitude: -6.9175,
    zoom: 11.5,
    pitch: 0,
    bearing: 0
  });

  // STATE: Tracks which level are currently active
  const [mapLevel, setMapLevel] = useState<'kecamatan' | 'kelurahan'>('kecamatan');

  const [electionType, setElectionType] = useState<'dpr_ri' | 'dprd_prov' | 'dprd_kota'>('dpr_ri');

  const [year, setYear] = useState<'2019' | '2024'>('2024');

  // STATE: This remembers what the mouse is touching right now
  const [hoverInfo, setHoverInfo] = useState<{
    longitude: number;
    latitude: number;
    districtName: string;
    winningParty: string;
    winningVotes: number;
    turnout: string;
  } | null>(null);

  // NEW STATE: Tracks the currently clicked district for the sidebar
  const [selectedDistrict, setSelectedDistrict] = useState<any | null>(null);

  // Dynamically point to the right file in the public folder based on both toggles
  const getGeoJsonUrl = () => {
    return `/bandung_${mapLevel}_final_${electionType}_${year}.geojson`;
  };

  const geoJsonUrl = getGeoJsonUrl();
  const targetProperty = mapLevel === 'kelurahan' ? 'nama_kelurahan' : 'nama_kecamatan';


  // FUNCTION: The Raycaster. Fires every time the mouse moves over the map.
  const onHover = (event: MapLayerMouseEvent) => {
    const feature = event.features && event.features[0];

    if (feature) {
      setHoverInfo({
        longitude: event.lngLat.lng,
        latitude: event.lngLat.lat,
        districtName: feature.properties?.[targetProperty] || 'Unknown Region',
        // Pull out our newly injected dummy data
        winningParty: feature.properties?.winning_party,
        winningVotes: feature.properties?.winning_votes,
        turnout: feature.properties?.turnout
      });
    } else {
      setHoverInfo(null);
    }
  };

  // NEW INTERACTION: The Click Event
  const onClick = (event: MapLayerMouseEvent) => {
    const feature = event.features && event.features[0];
    if (feature) {
      // Parse the stringified JSON array back into a real JavaScript array
      const breakdown = JSON.parse(feature.properties?.party_breakdown || "[]");
      
      setSelectedDistrict({
        districtName: feature.properties?.[targetProperty] || 'Unknown Region',
        winningParty: feature.properties?.winning_party,
        turnout: feature.properties?.turnout,
        breakdown: breakdown
      });
    } else {
      // Clicking outside a district closes the sidebar
      setSelectedDistrict(null);
    }
  };

  // The highlight filter now prioritizes the clicked district over the hovered district!
  const filter = ['==', targetProperty, selectedDistrict ? selectedDistrict.districtName : (hoverInfo ? hoverInfo.districtName : '')] as any;

  return (
    <main className="flex h-screen w-full flex-col items-center justify-center bg-gray-900 relative overflow-hidden">
      
      {/* Top Left Menu */}
      <div className="absolute top-4 left-4 z-10 rounded-xl bg-white p-5 shadow-lg text-black w-80">
        <h1 className="text-xl font-extrabold mb-1">Bandung Election Data</h1>
        <p className="text-sm text-gray-500 mb-4">Historical Legislative Results</p>
        
        {/* NEW: Time Travel Toggle */}
        <div className="flex bg-gray-100 p-1 rounded-lg mb-3">
          {(['2019', '2024'] as const).map((y) => (
            <button
              key={y}
              className={`flex-1 py-1.5 text-sm font-bold rounded-md transition-all ${
                year === y ? 'bg-white shadow text-indigo-600' : 'text-gray-500 hover:text-black'
              }`}
              onClick={() => { setYear(y); setHoverInfo(null); setSelectedDistrict(null); }}
            >
              {y}
            </button>
          ))}
        </div>

        {/* UPDATED: Election Type Toggle (Now using dpr_ri) */}
        <div className="flex bg-gray-100 p-1 rounded-lg mb-3">
          {(['dpr_ri', 'dprd_prov', 'dprd_kota'] as const).map((type) => (
            <button
              key={type}
              className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all uppercase ${
                electionType === type ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-black'
              }`}
              onClick={() => { setElectionType(type); setHoverInfo(null); setSelectedDistrict(null); }}
            >
              {type.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* EXISTING: Geographic Level Toggle */}
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button
            className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${
              mapLevel === 'kecamatan' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-black'
            }`}
            onClick={() => { setMapLevel('kecamatan'); setHoverInfo(null); setSelectedDistrict(null); }}
          >
            Kecamatan
          </button>
          <button
            className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${
              mapLevel === 'kelurahan' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-black'
            }`}
            onClick={() => { setMapLevel('kelurahan'); setHoverInfo(null); setSelectedDistrict(null); }}
          >
            Kelurahan
          </button>
        </div>
      </div>

      <Map
        {...viewState}
        onMove={evt => setViewState(evt.viewState)}
        mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
        style={{ width: '100%', height: '100%' }}
        interactiveLayerIds={['district-data']}
        onMouseMove={onHover}
        onMouseLeave={() => setHoverInfo(null)}
        onClick={onClick}
      >
        {/* We feed the dynamic local URL directly to the Source */}
        <Source id="election-data" type="geojson" data={geoJsonUrl}>
          <Layer {...dataLayerStyle} />
          <Layer {...highlightLayerStyle} filter={filter} />
          <Layer {...borderLayerStyle} />
        </Source>

        {hoverInfo && !selectedDistrict && (
          <Popup
            longitude={hoverInfo.longitude} latitude={hoverInfo.latitude}
            closeButton={false} closeOnClick={false} anchor="bottom" offset={15}
            className="z-50"
          >
            <div className="text-black flex flex-col gap-1 min-w-[150px]">
              <span className="font-bold border-b pb-1 mb-1 text-lg">{hoverInfo.districtName}</span>
              <div className="flex justify-between text-sm"><span className="text-gray-600">Winner:</span><span className="font-bold">{hoverInfo.winningParty}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-600">Votes:</span><span className="font-bold">{Number(hoverInfo.winningVotes).toLocaleString()}</span></div>
            </div>
          </Popup>
        )}
      </Map>

      {/* Sidebar Deep Dive */}
      {selectedDistrict && (
        <div className="absolute top-0 right-0 h-full w-80 bg-white shadow-2xl z-20 flex flex-col p-6 text-black animate-in slide-in-from-right duration-300 border-l border-gray-200 overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-black uppercase tracking-tight">{selectedDistrict.districtName}</h2>
            <button 
              onClick={() => setSelectedDistrict(null)}
              className="text-gray-400 hover:text-black font-bold text-xl transition-colors"
            >
              ✕
            </button>
          </div>
          
          <div className="bg-gray-50 rounded-lg p-4 mb-6 border border-gray-100">
            <p className="text-sm text-gray-500 font-medium mb-1">Voter Turnout</p>
            <p className="text-3xl font-black text-blue-600">{selectedDistrict.turnout}%</p>
          </div>

          <h3 className="font-bold text-gray-800 border-b pb-2 mb-4">Party Breakdown</h3>
          <div className="flex flex-col gap-4">
            {selectedDistrict.breakdown.map((item: any, index: number) => (
              <div key={index} className="flex flex-col gap-1">
                <div className="flex justify-between text-sm">
                  <span className="font-bold">{item.party}</span>
                  <span className="text-gray-600">{item.votes.toLocaleString()} votes</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full" 
                    style={{ width: `${(item.votes / selectedDistrict.breakdown[0].votes) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </main>
  );
}