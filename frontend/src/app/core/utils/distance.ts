import { Coordinates } from '../models/stage-location.model';

const EARTH_RADIUS_M = 6_371_000;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** The straight-line distance between two places, in metres (haversine formula). */
export function distanceMeters(a: Coordinates, b: Coordinates): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** "350 m" below a kilometre, "2.4 km" above. */
export function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toFixed(1)} km`;
}

/** Google Maps walking directions from one place to another, both as exact coordinates. */
export function directionsUrl(from: Coordinates, to: Coordinates): string {
  return `https://www.google.com/maps/dir/?api=1&origin=${from.latitude},${from.longitude}&destination=${to.latitude},${to.longitude}&travelmode=walking`;
}

/** An OpenStreetMap view that shows both places, with a marker on the second. */
export function mapUrl(from: Coordinates, to: Coordinates): string {
  const pad = 0.004;
  const round = (n: number) => Number(n.toFixed(5));
  const west = Math.min(from.longitude, to.longitude) - pad;
  const east = Math.max(from.longitude, to.longitude) + pad;
  const south = Math.min(from.latitude, to.latitude) - pad;
  const north = Math.max(from.latitude, to.latitude) + pad;
  return (
    `https://www.openstreetmap.org/export/embed.html?bbox=${round(west)},${round(south)},${round(east)},${round(north)}` +
    `&layer=mapnik&marker=${to.latitude},${to.longitude}`
  );
}