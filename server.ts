import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const GEM_MINING_ZONES = [
  {
    name: 'East Valley Ruby Mining Belt',
    lat: 22.9152,
    lng: 96.5215,
    polygon: [
      [22.9205, 96.5142],
      [22.9198, 96.5288],
      [22.9098, 96.5276],
      [22.9106, 96.5138],
    ] as [number, number][],
  },
  {
    name: 'Kyatpyin–Daw Nan Kyi Mining Ridge',
    lat: 22.8908,
    lng: 96.4265,
    polygon: [
      [22.8955, 96.4192],
      [22.8952, 96.4342],
      [22.8858, 96.4328],
      [22.8862, 96.4184],
    ] as [number, number][],
  },
  {
    name: 'Bernardmyo Peridot & Sapphire Zone',
    lat: 23.01,
    lng: 96.45,
    polygon: [
      [23.0182, 96.4395],
      [23.0176, 96.4612],
      [23.0018, 96.4598],
      [23.0024, 96.4384],
    ] as [number, number][],
  },
];

const COMMERCIAL_HUBS = [
  { name: 'Mogok Clock Tower & Bogyoke Rd', lat: 22.9204, lng: 96.5031 },
  { name: 'Myoma Central Market', lat: 22.9214, lng: 96.5054 },
  { name: 'Min Ta Dar Gem Market', lat: 22.9175, lng: 96.5038 },
  { name: 'Kyatpyin Highway Market', lat: 22.8983, lng: 96.4148 },
];

const ZONES_FOR_CLASSIFICATION = [
  {
    type: 'commercial',
    name: 'Central Mogok Commercial Core',
    polygon: [
      [22.9234, 96.5018],
      [22.9232, 96.5081],
      [22.9171, 96.5078],
      [22.9168, 96.5021],
    ] as [number, number][],
  },
  {
    type: 'commercial',
    name: 'Kyatpyin Market Corridor',
    polygon: [
      [22.9008, 96.4122],
      [22.9005, 96.4188],
      [22.8965, 96.4184],
      [22.8968, 96.4119],
    ] as [number, number][],
  },
  {
    type: 'residential',
    name: 'Lakeside & West Valley Residential',
    polygon: [
      [22.9242, 96.4914],
      [22.924, 96.5012],
      [22.9142, 96.5014],
      [22.9138, 96.4918],
    ] as [number, number][],
  },
  {
    type: 'residential',
    name: 'Htin Shu Chan Hillside Residential',
    polygon: [
      [22.9296, 96.5024],
      [22.9292, 96.5134],
      [22.9238, 96.513],
      [22.9238, 96.5022],
    ] as [number, number][],
  },
  {
    type: 'residential',
    name: 'Kyatpyin North Residential',
    polygon: [
      [22.9068, 96.4126],
      [22.9065, 96.4216],
      [22.9014, 96.4212],
      [22.9015, 96.4124],
    ] as [number, number][],
  },
  ...GEM_MINING_ZONES.map((z) => ({
    type: 'mining',
    name: z.name,
    polygon: z.polygon,
  })),
];

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function pointInPolygon(lat: number, lng: number, polygon: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0];
    const yi = polygon[i][1];
    const xj = polygon[j][0];
    const yj = polygon[j][1];
    const intersect =
      yi > lng !== yj > lng &&
      lat < ((xj - xi) * (lng - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

async function fetchNearestRoadMeters(lat: number, lng: number): Promise<number | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(
      `https://router.project-osrm.org/nearest/v1/driving/${lng},${lat}?number=1`,
      { signal: controller.signal }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      waypoints?: Array<{ distance?: number }>;
    };
    const dist = data.waypoints?.[0]?.distance;
    return typeof dist === 'number' && Number.isFinite(dist) ? Math.round(dist) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface ValuateRequestBody {
  points?: unknown;
  metrics?: {
    areaSqFeet?: unknown;
    areaAcres?: unknown;
    perimeterFeet?: unknown;
  };
  lang?: unknown;
}

interface ScanDeedRequestBody {
  fileDataBase64?: unknown;
  mimeType?: unknown;
  lang?: unknown;
  referenceCenter?: unknown;
}

const ALLOWED_DEED_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

async function createApp() {
  const app = express();

  app.post(
    '/api/scan-deed',
    express.json({ limit: '8mb' }),
    async (req, res) => {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
        });
        return;
      }

      const body = (req.body ?? {}) as ScanDeedRequestBody;
      const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim() : '';
      if (!ALLOWED_DEED_MIMES.has(mimeType)) {
        res.status(400).json({
          error:
            'Unsupported file type. Please upload a JPEG, PNG, WebP image, or PDF document.',
        });
        return;
      }

      const rawBase64Input =
        typeof body.fileDataBase64 === 'string' ? body.fileDataBase64.trim() : '';
      const cleanBase64 = rawBase64Input.replace(/^data:[^;]+;base64,/, '');

      if (!cleanBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
        res.status(400).json({
          error: 'Invalid or empty document payload.',
        });
        return;
      }

      // Limit decoded file size to ~5.5 MB
      const approxBytes = Math.floor((cleanBase64.length * 3) / 4);
      if (approxBytes > 5.5 * 1024 * 1024) {
        res.status(413).json({
          error: 'Document exceeds the 5.5 MB size limit.',
        });
        return;
      }

      const lang = body.lang === 'my' ? 'my' : 'en';
      const refCenter =
        Array.isArray(body.referenceCenter) &&
        body.referenceCenter.length === 2 &&
        typeof body.referenceCenter[0] === 'number' &&
        typeof body.referenceCenter[1] === 'number' &&
        Number.isFinite(body.referenceCenter[0]) &&
        Number.isFinite(body.referenceCenter[1])
          ? body.referenceCenter
          : [22.9183, 96.5015];

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const responseLanguage =
        lang === 'my'
          ? 'Burmese (Myanmar Unicode)'
          : 'English';

      const contentBlock =
        mimeType === 'application/pdf'
          ? {
              type: 'document' as const,
              mime_type: 'application/pdf',
              data: cleanBase64,
            }
          : {
              type: 'image' as const,
              mime_type: mimeType,
              data: cleanBase64,
            };

      const ocrPrompt = `
Perform high-accuracy OCR and structured extraction on this Myanmar / Mogok land deed, grant, Form-7 (ပုံစံ ၇), Form-105 survey map, or property contract.
Context center if needed: ${refCenter[0].toFixed(5)}, ${refCenter[1].toFixed(5)} (Mogok Township, Mandalay Region).

Instructions:
1. Extract ALL registered owner, grantee, or buyer/seller names visible on the document into "ownerNames". Preserve original Myanmar Unicode or English names accurately.
2. Extract the deed / grant / U Paing / Plot / Kwins reference number ("deedNumber") and document type ("deedType").
3. Extract the parcel address / ward / quarter / township ("parcelLocationText") and recorded area text ("recordedAreaText").
4. Extract the 4 cardinal boundary descriptions ("boundaryDescriptions": north, south, east, west — adjacent streets, plots, neighbors, or landmarks written on the deed or survey diagram).
5. If explicit GPS decimal latitude/longitude polygon vertices are printed on the deed or survey map, return them in "extractedCoordinates" (at least 3 vertices in [lat, lng] order within Myanmar). Otherwise return an empty array [] and extract numeric "estimatedWidthFeet" and "estimatedLengthFeet" (or convert from acres/sq ft if rectangular dimensions are shown; 0 if unknown).
6. Write "confidenceNotes" in ${responseLanguage} summarizing which fields were clearly legible or unclear.
`.trim();

      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          input: [
            contentBlock,
            {
              type: 'text',
              text: ocrPrompt,
            },
          ],
          system_instruction:
            'You are a specialized Myanmar land registry OCR extractor for Mogok Township property deeds, Form-7, Form-105 survey plans, and land contracts. Never fabricate owner names or coordinates that are not present in the document; leave unknown string fields empty ("") and unknown numeric fields as 0.',
          generation_config: { thinking_level: 'low' },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                ownerNames: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Extracted owner or holder names.',
                },
                deedNumber: {
                  type: 'string',
                  description: 'Grant / Form-7 / Plot / U Paing reference number.',
                },
                deedType: {
                  type: 'string',
                  description: 'Type of land document (e.g., Grant, Form-7, Form-105, Contract).',
                },
                parcelLocationText: {
                  type: 'string',
                  description: 'Ward, quarter, street, or township from the deed.',
                },
                recordedAreaText: {
                  type: 'string',
                  description: 'Recorded area or dimensions text from the deed.',
                },
                boundaryDescriptions: {
                  type: 'object',
                  properties: {
                    north: { type: 'string' },
                    south: { type: 'string' },
                    east: { type: 'string' },
                    west: { type: 'string' },
                  },
                  required: ['north', 'south', 'east', 'west'],
                },
                extractedCoordinates: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      lat: { type: 'number' },
                      lng: { type: 'number' },
                    },
                    required: ['lat', 'lng'],
                  },
                  description: 'Explicit GPS polygon vertices if printed on the deed.',
                },
                estimatedWidthFeet: {
                  type: 'number',
                  description: 'Parcel frontage width in feet if stated (0 if unknown).',
                },
                estimatedLengthFeet: {
                  type: 'number',
                  description: 'Parcel depth/length in feet if stated (0 if unknown).',
                },
                confidenceNotes: {
                  type: 'string',
                  description: 'Concise OCR summary in the requested language.',
                },
              },
              required: [
                'ownerNames',
                'deedNumber',
                'deedType',
                'parcelLocationText',
                'recordedAreaText',
                'boundaryDescriptions',
                'extractedCoordinates',
                'estimatedWidthFeet',
                'estimatedLengthFeet',
                'confidenceNotes',
              ],
            },
          },
        });

        const rawText = interaction.output_text?.trim();
        if (!rawText) {
          res.status(502).json({
            error: 'OCR scanner returned an empty response. Please try a clearer image.',
          });
          return;
        }

        const parsed = JSON.parse(rawText);
        res.json({ result: parsed });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to scan land deed document.';
        res.status(500).json({ error: message });
      }
    }
  );

  app.use(express.json({ limit: '256kb' }));

  app.post('/api/valuate-land', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const body = (req.body ?? {}) as ValuateRequestBody;
    const rawPoints = Array.isArray(body.points) ? body.points : [];
    const points: [number, number][] = rawPoints.filter(
      (pt): pt is [number, number] =>
        Array.isArray(pt) &&
        pt.length === 2 &&
        typeof pt[0] === 'number' &&
        typeof pt[1] === 'number' &&
        Number.isFinite(pt[0]) &&
        Number.isFinite(pt[1])
    );

    if (points.length < 3) {
      res.status(400).json({
        error: 'At least 3 valid polygon coordinates are required.',
      });
      return;
    }

    const areaSqFeet = Number(body.metrics?.areaSqFeet ?? 0);
    const areaAcres = Number(body.metrics?.areaAcres ?? 0);
    const perimeterFeet = Number(body.metrics?.perimeterFeet ?? 0);

    if (!Number.isFinite(areaSqFeet) || areaSqFeet <= 0) {
      res.status(400).json({ error: 'Invalid polygon area metrics.' });
      return;
    }

    const lang = body.lang === 'my' ? 'my' : 'en';

    const centroidLat =
      points.reduce((sum, p) => sum + p[0], 0) / points.length;
    const centroidLng =
      points.reduce((sum, p) => sum + p[1], 0) / points.length;

    const nearestMining = GEM_MINING_ZONES.map((z) => ({
      name: z.name,
      distanceKm: haversineKm(centroidLat, centroidLng, z.lat, z.lng),
    })).sort((a, b) => a.distanceKm - b.distanceKm)[0];

    const nearestHub = COMMERCIAL_HUBS.map((h) => ({
      name: h.name,
      distanceKm: haversineKm(centroidLat, centroidLng, h.lat, h.lng),
    })).sort((a, b) => a.distanceKm - b.distanceKm)[0];

    const matchedZone = ZONES_FOR_CLASSIFICATION.find((z) =>
      pointInPolygon(centroidLat, centroidLng, z.polygon)
    );

    const nearestRoadMeters = await fetchNearestRoadMeters(centroidLat, centroidLng);

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const responseLanguage =
      lang === 'my'
        ? 'Burmese (Myanmar Unicode, natural real estate tone)'
        : 'English';

    const promptText = `
Evaluate this measured land polygon in Mogok, Mandalay Region, Myanmar:
- Centroid Coordinates: ${centroidLat.toFixed(6)}, ${centroidLng.toFixed(6)}
- Measured Area: ${areaSqFeet.toFixed(1)} sq ft (${areaAcres.toFixed(4)} acres), Perimeter: ${perimeterFeet.toFixed(0)} ft
- Detected Zoning Classification: ${matchedZone ? `${matchedZone.type} (${matchedZone.name})` : 'Mixed / Outer Mogok Valley'}
- Nearest Gem Mining Zone: ${nearestMining.name} (${nearestMining.distanceKm.toFixed(2)} km away)
- Nearest Commercial / Highway Hub: ${nearestHub.name} (${nearestHub.distanceKm.toFixed(2)} km away)
- Nearest Drivable Road Distance (OSRM): ${nearestRoadMeters !== null ? `${nearestRoadMeters} meters` : 'Unavailable (infer from Mogok highway & valley coordinates)'}

Respond in ${responseLanguage} for all text descriptions.
Provide realistic Mogok market estimates:
- Commercial core / Bogyoke Rd / Min Ta Dar area plots: higher per-sq-ft value (~1.5 to 4.5 Lakhs MMK/sq ft depending on road frontage & size).
- Lakeside / Htin Shu Chan / town residential plots: moderate value (~0.6 to 1.8 Lakhs MMK/sq ft).
- Gem mining tracts / outer ridges / Bernardmyo / agricultural hillside tracts: priced lower per sq ft (~0.1 to 0.7 Lakhs MMK/sq ft) or evaluated per acre with mining proximity potential noted.
Ensure estimatedTotalLakhs equals areaSqFeet * estimatedPricePerSqFtLakhs (rounded reasonably), and estimatedTotalUsd reflects an approximate Myanmar market USD equivalent.
`.trim();

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: promptText,
        system_instruction:
          'You are an expert Mogok, Myanmar real estate land appraiser specializing in ruby/gemstone district valuation, zoning value tiers, and mountain valley road accessibility. Return strict JSON matching the schema.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              estimatedPricePerSqFtLakhs: {
                type: 'number',
                description: 'Estimated unit price in Lakhs MMK per square foot.',
              },
              estimatedTotalLakhs: {
                type: 'number',
                description: 'Estimated total parcel value in Lakhs MMK.',
              },
              estimatedTotalUsd: {
                type: 'number',
                description: 'Estimated total parcel value in USD.',
              },
              valuationTier: {
                type: 'string',
                description: 'Short land classification tier label in the requested language.',
              },
              miningProximityScore: {
                type: 'integer',
                description: 'Score from 1 to 10 indicating strategic proximity to Mogok gem mining tracts.',
              },
              roadAccessScore: {
                type: 'integer',
                description: 'Score from 1 to 10 indicating vehicle & highway road accessibility.',
              },
              miningSummary: {
                type: 'string',
                description: 'One concise sentence on gem mining proximity impact.',
              },
              roadAccessSummary: {
                type: 'string',
                description: 'One concise sentence on road access impact.',
              },
              rationale: {
                type: 'string',
                description: 'Two concise sentences summarizing the overall valuation drivers.',
              },
            },
            required: [
              'estimatedPricePerSqFtLakhs',
              'estimatedTotalLakhs',
              'estimatedTotalUsd',
              'valuationTier',
              'miningProximityScore',
              'roadAccessScore',
              'miningSummary',
              'roadAccessSummary',
              'rationale',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'AI returned an empty valuation response. Please try again.',
        });
        return;
      }

      const valuation = JSON.parse(rawText);
      res.json({
        valuation,
        spatialContext: {
          nearestMiningName: nearestMining.name,
          nearestMiningKm: Number(nearestMining.distanceKm.toFixed(2)),
          nearestHubName: nearestHub.name,
          nearestHubKm: Number(nearestHub.distanceKm.toFixed(2)),
          nearestRoadMeters,
          detectedZone: matchedZone?.type ?? null,
        },
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate AI valuation.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/')) return next();
      try {
        const htmlPath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(htmlPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mogok Map server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp();
