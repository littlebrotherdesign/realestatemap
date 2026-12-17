export interface PolygonMetrics {
  areaSqMeters: number;
  areaSqFeet: number;
  areaAcres: number;
  perimeterMeters: number;
  perimeterFeet: number;
}

const EARTH_RADIUS_M = 6378137;
const SQ_M_TO_SQ_FT = 10.763910416709722;
const SQ_FT_PER_ACRE = 43560;
const M_TO_FT = 3.280839895013123;

function haversineMeters(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * sinLng * sinLng;
  return EARTH_RADIUS_M * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Computes geodesic polygon area (spherical excess) and perimeter in metric and imperial units.
 */
export function calculatePolygonMetrics(points: [number, number][]): PolygonMetrics {
  if (points.length < 2) {
    return {
      areaSqMeters: 0,
      areaSqFeet: 0,
      areaAcres: 0,
      perimeterMeters: 0,
      perimeterFeet: 0,
    };
  }

  let perimeterMeters = 0;
  for (let i = 0; i < points.length - 1; i++) {
    perimeterMeters += haversineMeters(points[i], points[i + 1]);
  }
  if (points.length >= 3) {
    perimeterMeters += haversineMeters(points[points.length - 1], points[0]);
  }

  let areaSqMeters = 0;
  if (points.length >= 3) {
    const d2r = Math.PI / 180;
    let sum = 0;
    for (let i = 0; i < points.length; i++) {
      const p1 = points[i];
      const p2 = points[(i + 1) % points.length];
      sum +=
        (p2[1] - p1[1]) *
        d2r *
        (2 + Math.sin(p1[0] * d2r) + Math.sin(p2[0] * d2r));
    }
    areaSqMeters = Math.abs((sum * EARTH_RADIUS_M * EARTH_RADIUS_M) / 2);
  }

  const areaSqFeet = areaSqMeters * SQ_M_TO_SQ_FT;
  const areaAcres = areaSqFeet / SQ_FT_PER_ACRE;
  const perimeterFeet = perimeterMeters * M_TO_FT;

  return {
    areaSqMeters,
    areaSqFeet,
    areaAcres,
    perimeterMeters,
    perimeterFeet,
  };
}

export interface SnapResult {
  point: [number, number];
  snapped: boolean;
  snapKind: 'vertex' | 'edge' | null;
}

/**
 * Snaps a candidate [lat, lng] point to the nearest cadastral corner vertex or boundary edge
 * within thresholdMeters, prioritizing exact corner vertices.
 */
export function snapToCadastralBoundaries(
  candidate: [number, number],
  polygons: [number, number][][],
  thresholdMeters: number
): SnapResult {
  if (polygons.length === 0 || thresholdMeters <= 0) {
    return { point: candidate, snapped: false, snapKind: null };
  }

  const refLat = candidate[0];
  const metersPerDegLat = 111320;
  const metersPerDegLng = 111320 * Math.cos((refLat * Math.PI) / 180);

  const toXY = (pt: [number, number]): [number, number] => [
    (pt[1] - candidate[1]) * metersPerDegLng,
    (pt[0] - candidate[0]) * metersPerDegLat,
  ];

  const fromXY = (xy: [number, number]): [number, number] => [
    candidate[0] + xy[1] / metersPerDegLat,
    candidate[1] + xy[0] / metersPerDegLng,
  ];

  let bestVertexDist = thresholdMeters;
  let bestVertex: [number, number] | null = null;

  let bestEdgeDist = thresholdMeters;
  let bestEdgePoint: [number, number] | null = null;

  for (const poly of polygons) {
    if (poly.length < 2) continue;

    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];

      // 1. Check vertex distance
      const [ax, ay] = toXY(a);
      const vertexDist = Math.hypot(ax, ay);
      if (vertexDist <= bestVertexDist) {
        bestVertexDist = vertexDist;
        bestVertex = a;
      }

      // 2. Check perpendicular projection onto boundary edge segment AB
      const [bx, by] = toXY(b);
      const dx = bx - ax;
      const dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      if (lenSq <= 1e-6) continue;

      const t = Math.max(0, Math.min(1, (-ax * dx + -ay * dy) / lenSq));
      const projX = ax + t * dx;
      const projY = ay + t * dy;
      const edgeDist = Math.hypot(projX, projY);

      if (edgeDist <= bestEdgeDist) {
        bestEdgeDist = edgeDist;
        bestEdgePoint = fromXY([projX, projY]);
      }
    }
  }

  if (bestVertex) {
    return { point: bestVertex, snapped: true, snapKind: 'vertex' };
  }
  if (bestEdgePoint) {
    return { point: bestEdgePoint, snapped: true, snapKind: 'edge' };
  }
  return { point: candidate, snapped: false, snapKind: null };
}

