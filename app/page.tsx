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
    'fill-color': '#3b82f6', 
    'fill-opacity': 0.2      
  }
};

// 2. HIGHLIGHT LAYER (Bright Yellow)
// This layer sits on top, but starts completely invisible.
const highlightLayerStyle: FillLayerSpecification = {
  id: 'district-highlight',
  type: 'fill',
  source: 'election-data',
  paint: {
    'fill-color': '#fde047', // A bright yellow highlight
    'fill-opacity': 0.6      // Much more opaque
  }
};

// 3. BORDER LAYER
const borderLayerStyle: LineLayerSpecification = {
  id: 'district-borders',
  type: 'line',
  source: 'election-data',
  paint: {
    'line-color': '#ffffff',
    'line-width': 1.5
  }
};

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

  // STATE: This remembers what the mouse is touching right now
  const [hoverInfo, setHoverInfo] = useState<{
    longitude: number;
    latitude: number;
    districtName: string;
  } | null>(null);

  // DYNAMIC CONFIGURATION based on the current toggle state
  const isKelurahan = mapLevel === 'kelurahan';

  // Swap source URL based on the toggle
  const geoJsonUrl = isKelurahan
  ? "https://raw.githubusercontent.com/tryfatur/geojson-bandung/master/3273-kota-bandung-level-kelurahan.json"
  : "https://raw.githubusercontent.com/tryfatur/geojson-bandung/master/3273-kota-bandung-level-kecamatan.json";

  // Swap the target property based on the toggle
  const targetProperty = isKelurahan ? 'nama_kelurahan' : 'nama_kecamatan';

  // FUNCTION: The Raycaster. Fires every time the mouse moves over the map.
  const onHover = (event: MapLayerMouseEvent) => {
    const feature = event.features && event.features[0];

    if (feature) {
      // You can leave this console.log here to debug if the Kelurahan names don't show up!
      console.log("Hovered Data:", feature.properties);

      setHoverInfo({
        longitude: event.lngLat.lng,
        latitude: event.lngLat.lat,
        // UPDATE: Changed WADMKC to nama_kecamatan
        districtName: feature.properties?.[targetProperty] || 'Unknown District'
      });
    } else {
      setHoverInfo(null);
    }
  };

  // DYNAMIC FILTER: Matches against the current target property
  const filter = ['==', 'targetProperty', hoverInfo ? hoverInfo.districtName : ''] as any;

  return (
    <main className="flex h-screen w-full flex-col items-center justify-center bg-gray-900">
      
      <div className="absolute top-4 left-4 z-10 rounded-xl bg-white p-5 shadow-lg text-black w-80">
        <h1 className="text-xl font-extrabold mb-1">Bandung Election Data</h1>
        <p className="text-sm text-gray-500 mb-4">Interactive Granularity</p>
        
        {/* NEW UI: The Toggle Buttons */}
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button
            // If active, give it a white background and shadow. If inactive, make it gray text.
            className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${
              mapLevel === 'kecamatan' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-black'
            }`}
            onClick={() => {
              setMapLevel('kecamatan');
              setHoverInfo(null); // Clear highlight when switching
            }}
          >
            Kecamatan
          </button>
          <button
            className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${
              mapLevel === 'kelurahan' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-black'
            }`}
            onClick={() => {
              setMapLevel('kelurahan');
              setHoverInfo(null); // Clear highlight when switching
            }}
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
      >
        <Source 
          id="election-data" 
          type="geojson" 
          data={geoJsonUrl} // DYNAMIC URL
        >
          <Layer {...dataLayerStyle} />
          <Layer {...highlightLayerStyle} filter={filter} />
          <Layer {...borderLayerStyle} />
        </Source>

        {hoverInfo && (
          <Popup
            longitude={hoverInfo.longitude}
            latitude={hoverInfo.latitude}
            closeButton={false}
            closeOnClick={false}
            anchor="bottom"
            offset={15}
            className="text-black font-bold"
          >
            {hoverInfo.districtName}
          </Popup>
        )}
      </Map>

    </main>
  );
}