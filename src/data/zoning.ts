export type ZoneType = 'commercial' | 'residential' | 'mining';

export interface MogokZone {
  id: string;
  type: ZoneType;
  name: {
    en: string;
    my: string;
  };
  summary: {
    en: string;
    my: string;
  };
  polygon: [number, number][];
}

export type ZoningColorConfig = Record<ZoneType, string>;

export const DEFAULT_ZONING_COLORS: ZoningColorConfig = {
  commercial: '#f59e0b',
  residential: '#10b981',
  mining: '#e11d48',
};

export const ZONING_COLOR_PRESETS: string[] = [
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#e11d48', // Rose
  '#3b82f6', // Blue
  '#8b5cf6', // Purple
  '#06b6d4', // Cyan
  '#f97316', // Orange
  '#84cc16', // Lime
];

const ZONING_COLORS_STORAGE_KEY = 'mogok_zoning_colors_v1';

export function loadZoningColors(): ZoningColorConfig {
  try {
    const raw = window.localStorage.getItem(ZONING_COLORS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ZONING_COLORS };
    const parsed = JSON.parse(raw) as Partial<ZoningColorConfig>;
    return {
      commercial:
        typeof parsed.commercial === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.commercial)
          ? parsed.commercial
          : DEFAULT_ZONING_COLORS.commercial,
      residential:
        typeof parsed.residential === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.residential)
          ? parsed.residential
          : DEFAULT_ZONING_COLORS.residential,
      mining:
        typeof parsed.mining === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.mining)
          ? parsed.mining
          : DEFAULT_ZONING_COLORS.mining,
    };
  } catch {
    return { ...DEFAULT_ZONING_COLORS };
  }
}

export function persistZoningColors(colors: ZoningColorConfig): void {
  try {
    window.localStorage.setItem(ZONING_COLORS_STORAGE_KEY, JSON.stringify(colors));
  } catch {
    // Ignore storage quota errors
  }
}

export const ZONE_STYLE: Record<
  ZoneType,
  {
    fillColor: string;
    strokeColor: string;
    dotClass: string;
    badgeClass: string;
    label: { en: string; my: string };
  }
> = {
  commercial: {
    fillColor: '#f59e0b',
    strokeColor: '#d97706',
    dotClass: 'bg-amber-500',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    label: { en: 'Commercial', my: 'စီးပွားရေးဇုန်' },
  },
  residential: {
    fillColor: '#10b981',
    strokeColor: '#059669',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    label: { en: 'Residential', my: 'လူနေဇုန်' },
  },
  mining: {
    fillColor: '#e11d48',
    strokeColor: '#be123c',
    dotClass: 'bg-rose-600',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    label: { en: 'Mining Zone', my: 'ကျောက်တွင်းဇုန်' },
  },
};

export const MOGOK_ZONES: MogokZone[] = [
  {
    id: 'zone-downtown-commercial',
    type: 'commercial',
    name: {
      en: 'Central Mogok Commercial Core',
      my: 'မိုးကုတ်မြို့လယ် စီးပွားရေးဇုန်',
    },
    summary: {
      en: 'High-density trade corridor covering Myoma Market, Clock Tower, and Min Ta Dar Gem Market.',
      my: 'မြို့မဈေး၊ နာရီစင်နှင့် မင်းတံတားကျောက်မျက်ဈေးတို့ ပါဝင်သော အဓိက စီးပွားရေးနှင့် ကုန်သွယ်ရေးဇုန်။',
    },
    polygon: [
      [22.9234, 96.5018],
      [22.9232, 96.5081],
      [22.9171, 96.5078],
      [22.9168, 96.5021],
    ],
  },
  {
    id: 'zone-kyatpyin-commercial',
    type: 'commercial',
    name: {
      en: 'Kyatpyin Market Corridor',
      my: 'ကျပ်ပြင်ဈေးတန်း စီးပွားရေးဇုန်',
    },
    summary: {
      en: 'Main highway retail strip and morning market hub serving western Mogok.',
      my: 'ကျပ်ပြင်မြို့လယ် ကားလမ်းမဘေး ဈေးဆိုင်ခန်းများနှင့် ကုန်စည်ရောင်းဝယ်ရေးဇုန်။',
    },
    polygon: [
      [22.9008, 96.4122],
      [22.9005, 96.4188],
      [22.8965, 96.4184],
      [22.8968, 96.4119],
    ],
  },
  {
    id: 'zone-lakeside-residential',
    type: 'residential',
    name: {
      en: 'Lakeside & West Valley Residential',
      my: 'ကန်ပတ်လည်နှင့် အနောက်ပိုင်း လူနေဇုန်',
    },
    summary: {
      en: 'Quiet urban residential quarters surrounding Mogok Lake, Hospital Road, and Chanthargyi.',
      my: 'မိုးကုတ်ကန်ပတ်လည်၊ ဆေးရုံလမ်းနှင့် ချမ်းသာကြီးအနီးရှိ လူနေအိမ်ခြေ ရပ်ကွက်များ။',
    },
    polygon: [
      [22.9242, 96.4914],
      [22.9240, 96.5012],
      [22.9142, 96.5014],
      [22.9138, 96.4918],
    ],
  },
  {
    id: 'zone-htinshuchan-residential',
    type: 'residential',
    name: {
      en: 'Htin Shu Chan Hillside Residential',
      my: 'ထင်းရှူးခြံ တောင်ကုန်း လူနေဇုန်',
    },
    summary: {
      en: 'Elevated housing neighborhoods and hillside monasteries near Phaung Daw Oo Pagoda.',
      my: 'ဖောင်တော်ဦးစေတီအနီး တောင်ကုန်းပေါ်ရှိ အေးချမ်းသော လူနေရပ်ကွက်။',
    },
    polygon: [
      [22.9296, 96.5024],
      [22.9292, 96.5134],
      [22.9238, 96.5130],
      [22.9238, 96.5022],
    ],
  },
  {
    id: 'zone-kyatpyin-residential',
    type: 'residential',
    name: {
      en: 'Kyatpyin North Residential',
      my: 'ကျပ်ပြင်မြောက်ပိုင်း လူနေဇုန်',
    },
    summary: {
      en: 'Established hillside housing quarter north of Kyatpyin town center.',
      my: 'ကျပ်ပြင်မြို့ မြောက်ဘက်ခြမ်းရှိ လူနေအိမ်ခြေ ရပ်ကွက်ဇုန်။',
    },
    polygon: [
      [22.9068, 96.4126],
      [22.9065, 96.4216],
      [22.9014, 96.4212],
      [22.9015, 96.4124],
    ],
  },
  {
    id: 'zone-east-mining',
    type: 'mining',
    name: {
      en: 'East Valley Ruby Mining Belt',
      my: 'အရှေ့ပိုင်း ပတ္တမြားတွင်းဇုန်',
    },
    summary: {
      en: 'Active gem-bearing marble and alluvial ruby mining tract east of central Mogok.',
      my: 'မိုးကုတ်မြို့အရှေ့ဘက် ချိုင့်ဝှမ်းရှိ ပတ္တမြားနှင့် ကျောက်မျက်တူးဖော်ရေးဇုန်။',
    },
    polygon: [
      [22.9205, 96.5142],
      [22.9198, 96.5288],
      [22.9098, 96.5276],
      [22.9106, 96.5138],
    ],
  },
  {
    id: 'zone-dawnankyi-mining',
    type: 'mining',
    name: {
      en: 'Kyatpyin–Daw Nan Kyi Mining Ridge',
      my: 'ကျပ်ပြင်-ဒေါ်နန်းကြည် ကျောက်တွင်းဇုန်',
    },
    summary: {
      en: 'Traditional hillside ruby and spinel extraction zone along the western ridge.',
      my: 'အနောက်ဘက်တောင်ကြောတစ်လျှောက်ရှိ သမိုင်းဝင် ပတ္တမြားနှင့် ကျောက်မျက်တူးဖော်ရေးဇုန်။',
    },
    polygon: [
      [22.8955, 96.4192],
      [22.8952, 96.4342],
      [22.8858, 96.4328],
      [22.8862, 96.4184],
    ],
  },
  {
    id: 'zone-bernardmyo-mining',
    type: 'mining',
    name: {
      en: 'Bernardmyo Peridot & Sapphire Zone',
      my: 'ဘားနဒ်မြို့ ပြောင်ခေါင်းစိမ်းနှင့် နီလာဇုန်',
    },
    summary: {
      en: 'High-altitude plateau renowned for peridot and sapphire mining concessions.',
      my: 'ပြောင်ခေါင်းစိမ်းနှင့် နီလာတူးဖော်မှုဖြင့် ထင်ရှားသော မြောက်ဘက်တောင်ပေါ် ကျောက်တွင်းဇုန်။',
    },
    polygon: [
      [23.0182, 96.4395],
      [23.0176, 96.4612],
      [23.0018, 96.4598],
      [23.0024, 96.4384],
    ],
  },
];
