import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Maanmittauslaitos WMTS authentication key loaded from Vite environment variables.
const apiKey = import.meta.env.VITE_MML_API_KEY;

if (!apiKey) {
    throw new Error('MML API-avain puuttuu .env-tiedostosta!');
}

// Create the map and center it on the Hyryla area in Finland.
export const map = L.map('map').setView([60.402, 25.025], 13);

// Add MML's Finnish topographic map tile layer using WGS84/Pseudo-Mercator.
const maastokartta = L.tileLayer(
    `https://avoin-karttakuva.maanmittauslaitos.fi/avoin/wmts/1.0.0/maastokartta/default/WGS84_Pseudo-Mercator/{z}/{y}/{x}.png?api-key=${encodeURIComponent(apiKey)}`,
    {
        minZoom: 0,
        maxZoom: 16,
        attribution:
            '&copy; <a href="https://www.maanmittauslaitos.fi/">Maanmittauslaitos</a> (CC BY 4.0)'
    }
).addTo(map);

L.control.scale({
    metric: true,
    imperial: false
}).addTo(map);