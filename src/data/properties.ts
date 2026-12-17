import type { Language } from './locations';
import { PROPERTY_IMAGES } from './propertyPhotos';

export type ListingType = 'sale' | 'rent' | 'sold';

export type LandTitleType = 'freehold' | 'grant' | 'permit' | 'farmland';

export type MogokNeighborhoodId =
  | 'myoma'
  | 'mintadar'
  | 'lake'
  | 'htinchu'
  | 'kyatpyin'
  | 'bernardmyo';

export interface MogokNeighborhood {
  id: MogokNeighborhoodId;
  center: [number, number];
  zoom: number;
  label: {
    en: string;
    my: string;
  };
}

export interface RealEstateProperty {
  id: string;
  lat: number;
  lng: number;
  polygon: [number, number][];
  listingType: ListingType;
  titleType: LandTitleType;
  neighborhood: MogokNeighborhoodId;
  priceLakhs: number;
  widthFt: number;
  lengthFt: number;
  areaSqFt: number;
  areaAcres: number;
  title: {
    en: string;
    my: string;
  };
  address: {
    en: string;
    my: string;
  };
  description: {
    en: string;
    my: string;
  };
  photos: string[];
  agentName: string;
  agentPhone: string;
  viberPhone: string;
  telegramHandle: string;
  isUserAdded?: boolean;
  createdAt?: string;
}

export const MOGOK_NEIGHBORHOODS: MogokNeighborhood[] = [
  {
    id: 'myoma',
    center: [22.9212, 96.5052],
    zoom: 16,
    label: { en: 'Myoma Quarter', my: 'မြို့မရပ်ကွက်' },
  },
  {
    id: 'mintadar',
    center: [22.9175, 96.5038],
    zoom: 16,
    label: { en: 'Min Ta Dar', my: 'မင်းတံတား' },
  },
  {
    id: 'lake',
    center: [22.9178, 96.4988],
    zoom: 16,
    label: { en: 'Central Lakefront', my: 'မိုးကုတ်ကန်ပတ်ဝန်းကျင်' },
  },
  {
    id: 'htinchu',
    center: [22.9245, 96.5082],
    zoom: 16,
    label: { en: 'Htin Shu Chan', my: 'ထင်းရှူးခြံ' },
  },
  {
    id: 'kyatpyin',
    center: [22.8986, 96.4162],
    zoom: 15,
    label: { en: 'Kyatpyin', my: 'ကျပ်ပြင်' },
  },
  {
    id: 'bernardmyo',
    center: [23.0085, 96.4512],
    zoom: 15,
    label: { en: 'Bernardmyo', my: 'ဘားနဒ်မြို့' },
  },
];

export const LAND_TITLE_LABELS: Record<LandTitleType, { en: string; my: string }> = {
  freehold: { en: 'Freehold (Boe Ba Paing)', my: 'ဘိုးဘွားပိုင်မြေ' },
  grant: { en: 'Grant Land', my: 'ဂရန်မြေ' },
  permit: { en: 'Permit Land', my: 'ပါမစ်မြေ' },
  farmland: { en: 'Farmland / Form 7', my: 'လယ်ယာမြေ (ပုံစံ-၇)' },
};

export const LISTING_TYPE_LABELS: Record<ListingType, { en: string; my: string }> = {
  sale: { en: 'For Sale', my: 'ရောင်းရန်' },
  rent: { en: 'For Rent', my: 'ငှားရန်' },
  sold: { en: 'Sold / Rented', my: 'ရောင်းပြီး / ငှားပြီး' },
};

const MYANMAR_DIGITS = ['၀', '၁', '၂', '၃', '၄', '၅', '၆', '၇', '၈', '၉'];

export function toMyanmarNumerals(input: string | number): string {
  return String(input).replace(/\d/g, (d) => MYANMAR_DIGITS[Number(d)] ?? d);
}

export function formatPropertyShortPrice(
  priceLakhs: number,
  listingType: ListingType,
  lang: Language
): string {
  const numStr = priceLakhs.toLocaleString('en-US', {
    maximumFractionDigits: priceLakhs < 10 ? 1 : 0,
  });

  if (lang === 'my') {
    const mmNum = toMyanmarNumerals(numStr);
    return listingType === 'rent' ? `${mmNum} သိန်း/လ` : `${mmNum} သိန်း`;
  }
  return listingType === 'rent' ? `${numStr} L/mo` : `${numStr} Lakhs`;
}

export function buildRectPolygonFromSize(
  lat: number,
  lng: number,
  widthFt: number,
  lengthFt: number
): [number, number][] {
  const widthM = Math.max(15, widthFt) * 0.3048;
  const lengthM = Math.max(15, lengthFt) * 0.3048;
  const dLat = (lengthM / 2 / 111320);
  const dLng = widthM / 2 / (111320 * Math.cos((lat * Math.PI) / 180));
  return [
    [Number((lat + dLat).toFixed(6)), Number((lng - dLng).toFixed(6))],
    [Number((lat + dLat).toFixed(6)), Number((lng + dLng).toFixed(6))],
    [Number((lat - dLat).toFixed(6)), Number((lng + dLng).toFixed(6))],
    [Number((lat - dLat).toFixed(6)), Number((lng - dLng).toFixed(6))],
  ];
}

export const SAMPLE_PROPERTIES: RealEstateProperty[] = [
  {
    id: 'prop-myoma-shophouse',
    lat: 22.9218,
    lng: 96.5044,
    polygon: buildRectPolygonFromSize(22.9218, 96.5044, 45, 70),
    listingType: 'sale',
    titleType: 'freehold',
    neighborhood: 'myoma',
    priceLakhs: 1850,
    widthFt: 45,
    lengthFt: 70,
    areaSqFt: 3150,
    areaAcres: 3150 / 43560,
    title: {
      en: 'Myoma Main Road Corner Shophouse Plot',
      my: 'မြို့မလမ်းမကြီး ထောင့်ကွက် ဆိုင်ခန်းနှင့်မြေ',
    },
    address: {
      en: 'Bogyoke Rd, Myoma Quarter, Mogok',
      my: 'ဗိုလ်ချုပ်လမ်း၊ မြို့မရပ်ကွက်၊ မိုးကုတ်',
    },
    description: {
      en: 'Prime commercial corner plot steps from Myoma Central Market with clear Boe Ba Paing freehold papers and 3-phase electricity.',
      my: 'မြို့မဈေးအနီး အချက်အချာကျသော စီးပွားရေးထောင့်ကွက်ဖြစ်ပြီး ဘိုးဘွားပိုင်စာရွက်စာတမ်း အပြည့်အစုံနှင့် မီတာ ၃ ဖေ့စ် ပါရှိပါသည်။',
    },
    photos: [
      PROPERTY_IMAGES.shophouse,
      PROPERTY_IMAGES.villa,
      PROPERTY_IMAGES.lakesidePlot,
    ],
    agentName: 'U Kyaw Zin (Mogok Estate)',
    agentPhone: '+959402551801',
    viberPhone: '+959402551801',
    telegramHandle: 'mogokestatemap',
  },
  {
    id: 'prop-lake-villa-sale',
    lat: 22.9171,
    lng: 96.4976,
    polygon: buildRectPolygonFromSize(22.9171, 96.4976, 60, 80),
    listingType: 'sale',
    titleType: 'grant',
    neighborhood: 'lake',
    priceLakhs: 850,
    widthFt: 60,
    lengthFt: 80,
    areaSqFt: 4800,
    areaAcres: 4800 / 43560,
    title: {
      en: 'Lakefront Pine Residence & Garden Plot',
      my: 'ကန်ပတ်လမ်း မြူနှင်းတောင်တန်းမြင်ကွင်း နှစ်ထပ်အိမ်',
    },
    address: {
      en: 'West Lakefront Rd, Central Mogok',
      my: 'ကန်အနောက်ပတ်လမ်း၊ မိုးကုတ်မြို့လယ်',
    },
    description: {
      en: 'Two-story timber-accented home with paved compound overlooking Mogok Lake, updated 60-year municipal Grant title.',
      my: 'မိုးကုတ်ကန်ရှုခင်းကို ကြည့်ရှုနိုင်သော ခြံဝင်းကျယ် နှစ်ထပ်တိုက်နှင့် ဂရန်သက်တမ်းပြည့် မြေကွက်။',
    },
    photos: [
      PROPERTY_IMAGES.villa,
      PROPERTY_IMAGES.lakesidePlot,
      PROPERTY_IMAGES.highlandEstate,
    ],
    agentName: 'Daw Hnin Wai',
    agentPhone: '+959798114200',
    viberPhone: '+959798114200',
    telegramHandle: 'mogokrubyhomes',
  },
  {
    id: 'prop-mintadar-gem-rent',
    lat: 22.9182,
    lng: 96.5034,
    polygon: buildRectPolygonFromSize(22.9182, 96.5034, 30, 55),
    listingType: 'rent',
    titleType: 'freehold',
    neighborhood: 'mintadar',
    priceLakhs: 14,
    widthFt: 30,
    lengthFt: 55,
    areaSqFt: 1650,
    areaAcres: 1650 / 43560,
    title: {
      en: 'Min Ta Dar Gem Trading Showroom Floor',
      my: 'မင်းတံတား ကျောက်မျက်အရောင်းပြခန်း အငှား',
    },
    address: {
      en: 'Near Min Ta Dar Gem Market, Mogok',
      my: 'မင်းတံတားကျောက်ဝိုင်းအနီး၊ မိုးကုတ်',
    },
    description: {
      en: 'Bright ground-floor gem showroom & secure office space within 120m of Min Ta Dar afternoon ruby trading hub.',
      my: 'မင်းတံတားကျောက်ဝိုင်းမှ ပေ ၄၀၀ ခန့်အကွာရှိ လုံခြုံရေးကောင်းမွန်သော ကျောက်မျက်ရုံးခန်းနှင့် ဆိုင်ခန်း။',
    },
    photos: [
      PROPERTY_IMAGES.shophouse,
      PROPERTY_IMAGES.villa,
    ],
    agentName: 'Ko Min Htet',
    agentPhone: '+959256774110',
    viberPhone: '+959256774110',
    telegramHandle: 'mintadarestates',
  },
  {
    id: 'prop-htinchu-plot-sale',
    lat: 22.9248,
    lng: 96.5086,
    polygon: buildRectPolygonFromSize(22.9248, 96.5086, 50, 75),
    listingType: 'sale',
    titleType: 'permit',
    neighborhood: 'htinchu',
    priceLakhs: 490,
    widthFt: 50,
    lengthFt: 75,
    areaSqFt: 3750,
    areaAcres: 3750 / 43560,
    title: {
      en: 'Htin Shu Chan Elevated Brick-Walled Plot',
      my: 'ထင်းရှူးခြံ အုတ်တံတိုင်းခတ်ပြီး မြေကွက်လွတ်',
    },
    address: {
      en: 'Upper Htin Shu Chan Hill, Mogok',
      my: 'ထင်းရှူးခြံတောင်ကုန်း၊ မိုးကုတ်',
    },
    description: {
      en: 'Level cleared hillside plot near Phaung Daw Oo Pagoda with full perimeter brick wall, iron gate, and concrete access road.',
      my: 'ဖောင်တော်ဦးဘုရားအနီး အုတ်တံတိုင်းနှင့် သံတံခါးခတ်ပြီး ကွန်ကရစ်လမ်းမေးတင် မြေကွက်လှ။',
    },
    photos: [
      PROPERTY_IMAGES.lakesidePlot,
      PROPERTY_IMAGES.highlandEstate,
    ],
    agentName: 'U Kyaw Zin (Mogok Estate)',
    agentPhone: '+959402551801',
    viberPhone: '+959402551801',
    telegramHandle: 'mogokestatemap',
  },
  {
    id: 'prop-myoma-office-rent',
    lat: 22.9201,
    lng: 96.5061,
    polygon: buildRectPolygonFromSize(22.9201, 96.5061, 35, 60),
    listingType: 'rent',
    titleType: 'grant',
    neighborhood: 'myoma',
    priceLakhs: 9.5,
    widthFt: 35,
    lengthFt: 60,
    areaSqFt: 2100,
    areaAcres: 2100 / 43560,
    title: {
      en: 'Clock Tower Commercial Suite & Living Flat',
      my: 'နာရီစင်အနီး ရုံးခန်းနှင့် လူနေတိုက်ခန်း အငှား',
    },
    address: {
      en: 'East Market St, Myoma, Mogok',
      my: 'ဈေးအရှေ့လမ်း၊ မြို့မရပ်ကွက်၊ မိုးကုတ်',
    },
    description: {
      en: 'Second-floor corner commercial suite ideal for logistics office, boutique clinic, or family residence with balcony view.',
      my: 'မြို့လယ်စီးပွားရေးအချက်အချာနေရာရှိ ရုံးခန်း သို့မဟုတ် မိသားစုနေထိုင်ရန် သင့်တော်သော တိုက်ခန်းကျယ်။',
    },
    photos: [
      PROPERTY_IMAGES.shophouse,
      PROPERTY_IMAGES.lakesidePlot,
    ],
    agentName: 'Daw Hnin Wai',
    agentPhone: '+959798114200',
    viberPhone: '+959798114200',
    telegramHandle: 'mogokrubyhomes',
  },
  {
    id: 'prop-hospital-sold',
    lat: 22.9222,
    lng: 96.4981,
    polygon: buildRectPolygonFromSize(22.9222, 96.4981, 40, 60),
    listingType: 'sold',
    titleType: 'grant',
    neighborhood: 'lake',
    priceLakhs: 620,
    widthFt: 40,
    lengthFt: 60,
    areaSqFt: 2400,
    areaAcres: 2400 / 43560,
    title: {
      en: 'Hospital Road Residential Compound',
      my: 'ဆေးရုံလမ်း လူနေခြံဝင်း (ရောင်းပြီး)',
    },
    address: {
      en: 'Hospital Rd, Central Mogok',
      my: 'ဆေးရုံလမ်း၊ မိုးကုတ်မြို့',
    },
    description: {
      en: 'Recently closed residential transfer near Mogok General Hospital. Shown as benchmark reference pricing for this street.',
      my: 'မိုးကုတ်ဆေးရုံကြီးအနီး မကြာသေးမီက အရောင်းအဝယ်ပြီးစီးခဲ့သော ခြံဝင်းဖြစ်ပြီး ဈေးနှုန်းကိုးကားနိုင်ရန် ပြသထားပါသည်။',
    },
    photos: [
      PROPERTY_IMAGES.villa,
      PROPERTY_IMAGES.lakesidePlot,
    ],
    agentName: 'Ko Min Htet',
    agentPhone: '+959256774110',
    viberPhone: '+959256774110',
    telegramHandle: 'mintadarestates',
  },
  {
    id: 'prop-kyatpyin-highway-sale',
    lat: 22.8992,
    lng: 96.4176,
    polygon: buildRectPolygonFromSize(22.8992, 96.4176, 80, 110),
    listingType: 'sale',
    titleType: 'permit',
    neighborhood: 'kyatpyin',
    priceLakhs: 740,
    widthFt: 80,
    lengthFt: 110,
    areaSqFt: 8800,
    areaAcres: 8800 / 43560,
    title: {
      en: 'Kyatpyin Highway Frontage Depot & Residence',
      my: 'ကျပ်ပြင် ကားလမ်းမေးတင် ခြံကျယ်နှင့်ဂိုဒေါင်',
    },
    address: {
      en: 'Mandalay–Mogok Hwy, Kyatpyin',
      my: 'မန္တလေး-မိုးကုတ်ကားလမ်းမ၊ ကျပ်ပြင်',
    },
    description: {
      en: 'Wide truck-accessible frontage along the Mandalay–Mogok highway with strong rental and mining supply yard potential.',
      my: 'ကားကြီးဝင်ထွက်လွယ်ကူသော မန္တလေး-မိုးကုတ်လမ်းမေးတင် ခြံကွက်ကျယ်။',
    },
    photos: [
      PROPERTY_IMAGES.lakesidePlot,
      PROPERTY_IMAGES.shophouse,
    ],
    agentName: 'U Kyaw Zin (Mogok Estate)',
    agentPhone: '+959402551801',
    viberPhone: '+959402551801',
    telegramHandle: 'mogokestatemap',
  },
  {
    id: 'prop-kyatpyin-villa-rent',
    lat: 22.8965,
    lng: 96.4198,
    polygon: buildRectPolygonFromSize(22.8965, 96.4198, 55, 70),
    listingType: 'rent',
    titleType: 'freehold',
    neighborhood: 'kyatpyin',
    priceLakhs: 8,
    widthFt: 55,
    lengthFt: 70,
    areaSqFt: 3850,
    areaAcres: 3850 / 43560,
    title: {
      en: 'Daw Nan Kyi Foothill Furnished Residence',
      my: 'ဒေါ်နန်းကြည်တောင်ခြေ ပရိဘောဂစုံ အိမ်အငှား',
    },
    address: {
      en: 'East Ridge Rd, Kyatpyin, Mogok',
      my: 'တောင်ကြောအရှေ့လမ်း၊ ကျပ်ပြင်၊ မိုးကုတ်',
    },
    description: {
      en: 'Quiet highland family home with pine mountain views, fenced garden, and solar backup inverter system.',
      my: 'တောင်တန်းရှုခင်းလှပပြီး တိတ်ဆိတ်အေးချမ်းသော ခြံခတ်ပြီး အိမ်အငှား။',
    },
    photos: [
      PROPERTY_IMAGES.villa,
      PROPERTY_IMAGES.highlandEstate,
    ],
    agentName: 'Daw Hnin Wai',
    agentPhone: '+959798114200',
    viberPhone: '+959798114200',
    telegramHandle: 'mogokrubyhomes',
  },
  {
    id: 'prop-bernardmyo-farmland',
    lat: 23.0088,
    lng: 96.4528,
    polygon: buildRectPolygonFromSize(23.0088, 96.4528, 220, 260),
    listingType: 'sale',
    titleType: 'farmland',
    neighborhood: 'bernardmyo',
    priceLakhs: 560,
    widthFt: 220,
    lengthFt: 260,
    areaSqFt: 57200,
    areaAcres: 57200 / 43560,
    title: {
      en: 'Bernardmyo Terraced Orchard & Highland Estate',
      my: 'ဘားနဒ်မြို့ ၁.၃၁ ဧက စိုက်ပျိုးခြံမြေ (ပုံစံ-၇)',
    },
    address: {
      en: 'Ywar Thar Yar Valley, Bernardmyo',
      my: 'ရွာသာယာတောင်ကြား၊ ဘားနဒ်မြို့',
    },
    description: {
      en: '1.31-acre cool-climate terraced plateau land with Form 7 farmland documentation, natural spring water, and stone wall.',
      my: 'ပုံစံ(၇) ခိုင်မာပြီး သဘာဝစမ်းရေနှင့် ကျောက်စီခြံစည်းရိုးပါရှိသော ၁.၃၁ ဧက တောင်ပေါ်စိုက်ပျိုးမြေ။',
    },
    photos: [
      PROPERTY_IMAGES.highlandEstate,
      PROPERTY_IMAGES.lakesidePlot,
    ],
    agentName: 'U Kyaw Zin (Mogok Estate)',
    agentPhone: '+959402551801',
    viberPhone: '+959402551801',
    telegramHandle: 'mogokestatemap',
  },
  {
    id: 'prop-mintadar-sold',
    lat: 22.9163,
    lng: 96.5048,
    polygon: buildRectPolygonFromSize(22.9163, 96.5048, 35, 55),
    listingType: 'sold',
    titleType: 'freehold',
    neighborhood: 'mintadar',
    priceLakhs: 920,
    widthFt: 35,
    lengthFt: 55,
    areaSqFt: 1925,
    areaAcres: 1925 / 43560,
    title: {
      en: 'South Min Ta Dar Townhouse Lot (Closed)',
      my: 'မင်းတံတားတောင်ပိုင်း လုံးချင်းအိမ်မြေ (ရောင်းပြီး)',
    },
    address: {
      en: 'South Min Ta Dar, Mogok',
      my: 'မင်းတံတားတောင်ပိုင်း၊ မိုးကုတ်',
    },
    description: {
      en: 'Sold reference property in South Min Ta Dar showing recent freehold market value near the central market.',
      my: 'မင်းတံတားတောင်ပိုင်းရှိ လတ်တလော ရောင်းချပြီးစီးခဲ့သော ဘိုးဘွားပိုင်မြေကွက် ဈေးနှုန်းမှတ်တမ်း။',
    },
    photos: [
      PROPERTY_IMAGES.shophouse,
      PROPERTY_IMAGES.villa,
    ],
    agentName: 'Ko Min Htet',
    agentPhone: '+959256774110',
    viberPhone: '+959256774110',
    telegramHandle: 'mintadarestates',
  },
];

const AGENT_PROPERTIES_STORAGE_KEY = 'mogok_agent_properties_v1';

export function loadAgentProperties(): RealEstateProperty[] {
  try {
    const raw = window.localStorage.getItem(AGENT_PROPERTIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RealEstateProperty[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p) =>
        p &&
        typeof p.id === 'string' &&
        typeof p.lat === 'number' &&
        typeof p.lng === 'number' &&
        Array.isArray(p.polygon)
    );
  } catch {
    return [];
  }
}

export function persistAgentProperties(items: RealEstateProperty[]): void {
  try {
    window.localStorage.setItem(AGENT_PROPERTIES_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
