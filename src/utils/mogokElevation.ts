export interface TerrainBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

/**
 * Covers the full Mogok valley basin from Kyatpyin & Daw Nan Kyi in the west
 * through Central Mogok Lake & East Ruby Belt up to Bernardmyo plateau in the north.
 */
export const MOGOK_TERRAIN_BOUNDS: TerrainBounds = {
  minLat: 22.872,
  maxLat: 23.026,
  minLng: 96.404,
  maxLng: 96.542,
};

export const TERRAIN_WORLD_WIDTH = 56; // X axis (West -> East)
export const TERRAIN_WORLD_DEPTH = 64; // Z axis (North -> South)
export const TERRAIN_BASE_ELEVATION_M = 1120; // Valley floor minimum (~1,120m / 3,675 ft)
export const TERRAIN_VERTICAL_SCALE = 0.011; // World units per meter before exaggeration

export function latLngToTerrainXZ(lat: number, lng: number): { x: number; z: number } {
  const { minLat, maxLat, minLng, maxLng } = MOGOK_TERRAIN_BOUNDS;
  const u = (lng - minLng) / (maxLng - minLng);
  const v = (maxLat - lat) / (maxLat - minLat);
  return {
    x: (u - 0.5) * TERRAIN_WORLD_WIDTH,
    z: (v - 0.5) * TERRAIN_WORLD_DEPTH,
  };
}

export function terrainXZToLatLng(x: number, z: number): [number, number] {
  const { minLat, maxLat, minLng, maxLng } = MOGOK_TERRAIN_BOUNDS;
  const u = x / TERRAIN_WORLD_WIDTH + 0.5;
  const v = z / TERRAIN_WORLD_DEPTH + 0.5;
  const lng = minLng + u * (maxLng - minLng);
  const lat = maxLat - v * (maxLat - minLat);
  return [lat, lng];
}

function gaussian2D(
  lat: number,
  lng: number,
  cLat: number,
  cLng: number,
  sigmaLat: number,
  sigmaLng: number
): number {
  const dLat = (lat - cLat) / sigmaLat;
  const dLng = (lng - cLng) / sigmaLng;
  return Math.exp(-0.5 * (dLat * dLat + dLng * dLng));
}

/**
 * Deterministic topographic elevation model (meters above sea level) calibrated to Mogok's
 * steep amphitheater valley:
 * - Central Mogok Lake basin: ~1,148m (3,766 ft)
 * - Kyatpyin corridor: ~1,235m (4,050 ft)
 * - Phaung Daw Oo / Htin Shu Chan spur: ~1,290m (4,230 ft)
 * - Daw Nan Kyi western ridge peak: ~1,610m (5,280 ft)
 * - Bernardmyo northern highland plateau: ~1,840m (6,036 ft)
 * - Eastern & Southern rim mountains: 1,460m – 1,720m
 */
export function getMogokElevationMeters(lat: number, lng: number): number {
  // Base surrounding mountain rim rising radially away from the central east-west valley floor
  const valleyAxisLat =
    22.918 + (lng - 96.501) * 0.19 + Math.sin((lng - 96.45) * 32) * 0.004;
  const distFromValleyAxis = Math.abs(lat - valleyAxisLat);

  // Valley floor + steep flanks
  let elev = 1158 + Math.min(480, Math.pow(distFromValleyAxis / 0.036, 1.38) * 290);

  // Carve Mogok Central Lake & downtown basin depression
  elev -= 18 * gaussian2D(lat, lng, 22.9183, 96.5012, 0.0085, 0.014);

  // Carve Kyatpyin western valley pocket
  elev -= 95 * gaussian2D(lat, lng, 22.8985, 96.4165, 0.011, 0.015);

  // Daw Nan Kyi Hill (5,200+ ft = ~1,610 m) southwest ridge
  elev += 315 * gaussian2D(lat, lng, 22.8885, 96.4225, 0.012, 0.013);

  // Bernardmyo Highland Plateau (6,000+ ft = ~1,840 m) in the north
  elev += 385 * gaussian2D(lat, lng, 23.0085, 96.4515, 0.022, 0.026);
  elev += 135 * gaussian2D(lat, lng, 22.996, 96.486, 0.018, 0.022);

  // Phaung Daw Oo / Htin Shu Chan spur overlooking downtown Mogok
  elev += 115 * gaussian2D(lat, lng, 22.9265, 96.5088, 0.0065, 0.0085);

  // East Valley Ruby Belt ridge flanks
  elev += 210 * gaussian2D(lat, lng, 22.907, 96.528, 0.014, 0.014);
  elev += 245 * gaussian2D(lat, lng, 22.939, 96.524, 0.013, 0.015);

  // Southern rim crest south of Mogok Lake
  elev += 265 * gaussian2D(lat, lng, 22.889, 96.495, 0.013, 0.026);

  // Organic multi-octave ridge undulation (deterministic trigonometric fBm)
  const rx = (lng - 96.4) * 95;
  const ry = (lat - 22.87) * 95;
  const ridge1 = Math.sin(rx * 1.3 + Math.cos(ry * 1.1) * 1.2) * 34;
  const ridge2 = Math.cos(ry * 2.4 - rx * 1.7) * 18;
  const ridge3 = Math.sin(rx * 4.7 + ry * 4.1) * 7.5;

  // Keep lake basin relatively smooth
  const lakeSmooth = 1 - 0.8 * gaussian2D(lat, lng, 22.9183, 96.5008, 0.005, 0.006);
  elev += (ridge1 + ridge2 + ridge3) * lakeSmooth;

  return Math.max(1135, Math.min(1940, elev));
}

export function elevationToWorldY(elevMeters: number, exaggeration: number): number {
  return (elevMeters - TERRAIN_BASE_ELEVATION_M) * TERRAIN_VERTICAL_SCALE * exaggeration;
}

export function getTerrainWorldHeightAt(
  x: number,
  z: number,
  exaggeration: number
): number {
  const [lat, lng] = terrainXZToLatLng(x, z);
  const elev = getMogokElevationMeters(lat, lng);
  return elevationToWorldY(elev, exaggeration);
}
