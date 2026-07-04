'use client';

import Map, { Marker } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MapPin } from '@phosphor-icons/react';

type Props = { lat: number; lng: number; name: string };

export function MiniMap({ lat, lng, name }: Props) {
  return (
    <div className="h-48 rounded-xl overflow-hidden border border-stone-200">
      <Map
        mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
        mapStyle="mapbox://styles/mapbox/streets-v12"
        initialViewState={{ longitude: lng, latitude: lat, zoom: 14 }}
        interactive={false}
        style={{ width: '100%', height: '100%' }}
      >
        <Marker longitude={lng} latitude={lat} anchor="bottom">
          <div className="w-8 h-8 rounded-full bg-amber-700 border-2 border-white shadow-lg flex items-center justify-center text-white">
            <MapPin weight="fill" size={16} />
          </div>
        </Marker>
      </Map>
    </div>
  );
}
