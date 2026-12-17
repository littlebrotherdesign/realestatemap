export type CadastralQuarterCode = 'MYM' | 'MTD' | 'MLK' | 'HSC' | 'KYP';

export interface CadastralParcel {
  id: string;
  blockCode: string;
  quarterCode: CadastralQuarterCode;
  lotNumber: string;
  kwinNumber: {
    en: string;
    my: string;
  };
  quarter: {
    en: string;
    my: string;
  };
  landClass: {
    en: string;
    my: string;
  };
  polygon: [number, number][];
}

export const CADASTRAL_QUARTER_LABELS: Record<
  CadastralQuarterCode,
  { en: string; my: string }
> = {
  MYM: { en: 'Myoma', my: 'မြို့မ' },
  MTD: { en: 'Min Ta Dar', my: 'မင်းတံတား' },
  MLK: { en: 'Lakefront', my: 'ကန်ပတ်လည်' },
  HSC: { en: 'Htin Shu Chan', my: 'ထင်းရှူးခြံ' },
  KYP: { en: 'Kyatpyin', my: 'ကျပ်ပြင်' },
};

/**
 * Representative cadastral land administration parcels across Mogok quarters
 * (Myoma, Min Ta Dar, Lakefront, Htin Shu Chan, and Kyatpyin) for survey lot display
 * and vertex/edge snapping.
 */
export const MOGOK_CADASTRAL_PARCELS: CadastralParcel[] = [
  // Myoma Quarter Blocks (near Clock Tower & Market)
  {
    id: 'cad-myoma-01',
    blockCode: 'MYM-101',
    quarterCode: 'MYM',
    lotNumber: 'U Paing 14/A',
    kwinNumber: { en: 'Kwin 412 (Myoma Central)', my: 'ကွင်းအမှတ် ၄၁၂ (မြို့မ)' },
    quarter: { en: 'Myoma Quarter, Mogok', my: 'မြို့မရပ်ကွက်၊ မိုးကုတ်' },
    landClass: { en: 'Grant Land · Commercial', my: 'ဂရန်မြေ · စီးပွားရေး' },
    polygon: [
      [22.9219, 96.5042],
      [22.9219, 96.5051],
      [22.9211, 96.5051],
      [22.9211, 96.5042],
    ],
  },
  {
    id: 'cad-myoma-02',
    blockCode: 'MYM-102',
    quarterCode: 'MYM',
    lotNumber: 'U Paing 14/B',
    kwinNumber: { en: 'Kwin 412 (Myoma Central)', my: 'ကွင်းအမှတ် ၄၁၂ (မြို့မ)' },
    quarter: { en: 'Myoma Quarter, Mogok', my: 'မြို့မရပ်ကွက်၊ မိုးကုတ်' },
    landClass: { en: 'Grant Land · Commercial', my: 'ဂရန်မြေ · စီးပွားရေး' },
    polygon: [
      [22.9219, 96.5051],
      [22.9219, 96.506],
      [22.9211, 96.506],
      [22.9211, 96.5051],
    ],
  },
  {
    id: 'cad-myoma-03',
    blockCode: 'MYM-103',
    quarterCode: 'MYM',
    lotNumber: 'U Paing 15/A',
    kwinNumber: { en: 'Kwin 412 (Myoma Central)', my: 'ကွင်းအမှတ် ၄၁၂ (မြို့မ)' },
    quarter: { en: 'Myoma Quarter, Mogok', my: 'မြို့မရပ်ကွက်၊ မိုးကုတ်' },
    landClass: { en: 'Freehold Town Plot', my: 'ဘိုးဘွားပိုင် မြို့မြေကွက်' },
    polygon: [
      [22.9211, 96.5042],
      [22.9211, 96.5051],
      [22.9203, 96.5051],
      [22.9203, 96.5042],
    ],
  },
  {
    id: 'cad-myoma-04',
    blockCode: 'MYM-104',
    quarterCode: 'MYM',
    lotNumber: 'U Paing 15/B',
    kwinNumber: { en: 'Kwin 412 (Myoma Central)', my: 'ကွင်းအမှတ် ၄၁၂ (မြို့မ)' },
    quarter: { en: 'Myoma Quarter, Mogok', my: 'မြို့မရပ်ကွက်၊ မိုးကုတ်' },
    landClass: { en: 'Grant Land · Mixed Use', my: 'ဂရန်မြေ · ရောနှောအသုံးပြု' },
    polygon: [
      [22.9211, 96.5051],
      [22.9211, 96.506],
      [22.9203, 96.506],
      [22.9203, 96.5051],
    ],
  },
  // Min Ta Dar Gem Quarter Blocks
  {
    id: 'cad-mintadar-01',
    blockCode: 'MTD-201',
    quarterCode: 'MTD',
    lotNumber: 'U Paing 27/1',
    kwinNumber: { en: 'Kwin 415 (Min Ta Dar)', my: 'ကွင်းအမှတ် ၄၁၅ (မင်းတံတား)' },
    quarter: { en: 'Min Ta Dar Quarter, Mogok', my: 'မင်းတံတားရပ်ကွက်၊ မိုးကုတ်' },
    landClass: { en: 'Gem Market Commercial', my: 'ကျောက်မျက်ဈေး စီးပွားရေးမြေ' },
    polygon: [
      [22.9184, 96.5029],
      [22.9184, 96.5038],
      [22.9175, 96.5038],
      [22.9175, 96.5029],
    ],
  },
  {
    id: 'cad-mintadar-02',
    blockCode: 'MTD-202',
    quarterCode: 'MTD',
    lotNumber: 'U Paing 27/2',
    kwinNumber: { en: 'Kwin 415 (Min Ta Dar)', my: 'ကွင်းအမှတ် ၄၁၅ (မင်းတံတား)' },
    quarter: { en: 'Min Ta Dar Quarter, Mogok', my: 'မင်းတံတားရပ်ကွက်၊ မိုးကုတ်' },
    landClass: { en: 'Grant Land · Commercial', my: 'ဂရန်မြေ · စီးပွားရေး' },
    polygon: [
      [22.9184, 96.5038],
      [22.9184, 96.5047],
      [22.9175, 96.5047],
      [22.9175, 96.5038],
    ],
  },
  {
    id: 'cad-mintadar-03',
    blockCode: 'MTD-203',
    quarterCode: 'MTD',
    lotNumber: 'U Paing 28/1',
    kwinNumber: { en: 'Kwin 415 (Min Ta Dar)', my: 'ကွင်းအမှတ် ၄၁၅ (မင်းတံတား)' },
    quarter: { en: 'Min Ta Dar Quarter, Mogok', my: 'မင်းတံတားရပ်ကွက်၊ မိုးကုတ်' },
    landClass: { en: 'Town Residential Plot', my: 'မြို့ပြလူနေမြေကွက်' },
    polygon: [
      [22.9175, 96.5029],
      [22.9175, 96.5038],
      [22.9167, 96.5038],
      [22.9167, 96.5029],
    ],
  },
  // Mogok Lakefront West & South Plots
  {
    id: 'cad-lake-01',
    blockCode: 'MLK-301',
    quarterCode: 'MLK',
    lotNumber: 'U Paing 08/A',
    kwinNumber: { en: 'Kwin 408 (West Lakefront)', my: 'ကွင်းအမှတ် ၄၀၈ (ကန်အနောက်)' },
    quarter: { en: 'West Lakefront, Mogok', my: 'ကန်အနောက်ရပ်ကွက်၊ မိုးကုတ်' },
    landClass: { en: 'Grant Land · Residential', my: 'ဂရန်မြေ · လူနေအိမ်ခြေ' },
    polygon: [
      [22.9194, 96.4981],
      [22.9194, 96.4991],
      [22.9185, 96.4991],
      [22.9185, 96.4981],
    ],
  },
  {
    id: 'cad-lake-02',
    blockCode: 'MLK-302',
    quarterCode: 'MLK',
    lotNumber: 'U Paing 08/B',
    kwinNumber: { en: 'Kwin 408 (West Lakefront)', my: 'ကွင်းအမှတ် ၄၀၈ (ကန်အနောက်)' },
    quarter: { en: 'West Lakefront, Mogok', my: 'ကန်အနောက်ရပ်ကွက်၊ မိုးကုတ်' },
    landClass: { en: 'Grant Land · Residential', my: 'ဂရန်မြေ · လူနေအိမ်ခြေ' },
    polygon: [
      [22.9185, 96.4981],
      [22.9185, 96.4991],
      [22.9176, 96.4991],
      [22.9176, 96.4981],
    ],
  },
  {
    id: 'cad-lake-03',
    blockCode: 'MLK-303',
    quarterCode: 'MLK',
    lotNumber: 'U Paing 09/A',
    kwinNumber: { en: 'Kwin 409 (South Lakefront)', my: 'ကွင်းအမှတ် ၄၀၉ (ကန်တောင်)' },
    quarter: { en: 'South Lakefront, Mogok', my: 'ကန်တောင်ရပ်ကွက်၊ မိုးကုတ်' },
    landClass: { en: 'Residential · Lake View', my: 'ကန်ဘေး လူနေမြေကွက်' },
    polygon: [
      [22.9168, 96.4962],
      [22.9168, 96.4974],
      [22.9159, 96.4974],
      [22.9159, 96.4962],
    ],
  },
  {
    id: 'cad-lake-04',
    blockCode: 'MLK-304',
    quarterCode: 'MLK',
    lotNumber: 'U Paing 09/B',
    kwinNumber: { en: 'Kwin 409 (South Lakefront)', my: 'ကွင်းအမှတ် ၄၀၉ (ကန်တောင်)' },
    quarter: { en: 'South Lakefront, Mogok', my: 'ကန်တောင်ရပ်ကွက်၊ မိုးကုတ်' },
    landClass: { en: 'Residential · Lake View', my: 'ကန်ဘေး လူနေမြေကွက်' },
    polygon: [
      [22.9168, 96.4974],
      [22.9168, 96.4985],
      [22.9159, 96.4985],
      [22.9159, 96.4974],
    ],
  },
  // Htin Shu Chan Hillside Parcels
  {
    id: 'cad-hsc-01',
    blockCode: 'HSC-401',
    quarterCode: 'HSC',
    lotNumber: 'U Paing 33/A',
    kwinNumber: { en: 'Kwin 419 (Htin Shu Chan)', my: 'ကွင်းအမှတ် ၄၁၉ (ထင်းရှူးခြံ)' },
    quarter: { en: 'Htin Shu Chan Quarter, Mogok', my: 'ထင်းရှူးခြံရပ်ကွက်၊ မိုးကုတ်' },
    landClass: { en: 'Hillside Residential Grant', my: 'တောင်ကုန်း လူနေဂရန်မြေ' },
    polygon: [
      [22.9248, 96.5068],
      [22.9248, 96.5081],
      [22.9238, 96.5081],
      [22.9238, 96.5068],
    ],
  },
  {
    id: 'cad-hsc-02',
    blockCode: 'HSC-402',
    quarterCode: 'HSC',
    lotNumber: 'U Paing 33/B',
    kwinNumber: { en: 'Kwin 419 (Htin Shu Chan)', my: 'ကွင်းအမှတ် ၄၁၉ (ထင်းရှူးခြံ)' },
    quarter: { en: 'Htin Shu Chan Quarter, Mogok', my: 'ထင်းရှူးခြံရပ်ကွက်၊ မိုးကုတ်' },
    landClass: { en: 'Hillside Residential Grant', my: 'တောင်ကုန်း လူနေဂရန်မြေ' },
    polygon: [
      [22.9258, 96.5068],
      [22.9258, 96.5081],
      [22.9248, 96.5081],
      [22.9248, 96.5068],
    ],
  },
  // Kyatpyin Town Blocks
  {
    id: 'cad-kyp-01',
    blockCode: 'KYP-501',
    quarterCode: 'KYP',
    lotNumber: 'U Paing 51/1',
    kwinNumber: { en: 'Kwin 502 (Kyatpyin)', my: 'ကွင်းအမှတ် ၅၀၂ (ကျပ်ပြင်)' },
    quarter: { en: 'Kyatpyin Town, Mogok', my: 'ကျပ်ပြင်မြို့၊ မိုးကုတ်' },
    landClass: { en: 'Highway Commercial Plot', my: 'ကားလမ်းမဘေး စီးပွားရေးမြေ' },
    polygon: [
      [22.8992, 96.414],
      [22.8992, 96.4152],
      [22.8981, 96.4152],
      [22.8981, 96.414],
    ],
  },
  {
    id: 'cad-kyp-02',
    blockCode: 'KYP-502',
    quarterCode: 'KYP',
    lotNumber: 'U Paing 51/2',
    kwinNumber: { en: 'Kwin 502 (Kyatpyin)', my: 'ကွင်းအမှတ် ၅၀၂ (ကျပ်ပြင်)' },
    quarter: { en: 'Kyatpyin Town, Mogok', my: 'ကျပ်ပြင်မြို့၊ မိုးကုတ်' },
    landClass: { en: 'Highway Commercial Plot', my: 'ကားလမ်းမဘေး စီးပွားရေးမြေ' },
    polygon: [
      [22.8992, 96.4152],
      [22.8992, 96.4164],
      [22.8981, 96.4164],
      [22.8981, 96.4152],
    ],
  },
];
