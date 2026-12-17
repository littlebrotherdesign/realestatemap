export type Language = 'my' | 'en';

export type LocationCategory =
  | 'all'
  | 'downtown'
  | 'landmarks'
  | 'food'
  | 'services'
  | 'parks';

export type MarkerColorTheme = 'purple' | 'blue';

export type MarkerIconKind =
  | 'landmark'
  | 'shop'
  | 'building'
  | 'park'
  | 'utensils'
  | 'briefcase';

export interface MapLocation {
  id: string;
  lat: number;
  lng: number;
  category: Exclude<LocationCategory, 'all'>;
  colorTheme: MarkerColorTheme;
  iconKind: MarkerIconKind;
  name: {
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
  hours?: string;
}

export const CITY_CENTER: [number, number] = [22.9183, 96.5015];
export const INITIAL_ZOOM = 14;

export const CATEGORY_LABELS: Record<LocationCategory, { en: string; my: string }> = {
  all: { en: 'All', my: 'အားလုံး' },
  downtown: { en: 'Downtown', my: 'မြို့လယ်' },
  landmarks: { en: 'Landmarks', my: 'အထင်ကရ' },
  food: { en: 'Food', my: 'အစားအသောက်' },
  services: { en: 'Services', my: 'ဝန်ဆောင်မှု' },
  parks: { en: 'Parks', my: 'ပန်းခြံ' },
};

export const UI_TEXT = {
  appName: { en: 'Mogok Map', my: 'မိုးကုတ်မြေပုံ' },
  subtitle: { en: 'Mogok · Satellite Explorer', my: 'မိုးကုတ် · ဂြိုဟ်တုမြေပုံ' },
  searchPlaceholder: {
    en: 'Search Mogok places, markets, or hills...',
    my: 'မိုးကုတ်ရှိ နေရာ၊ ဈေး သို့မဟုတ် တောင်ကုန်း ရှာပါ...',
  },
  noResults: {
    en: 'No matching places in Mogok',
    my: 'မိုးကုတ်တွင် ကိုက်ညီသော နေရာမတွေ့ပါ',
  },
  myLocation: { en: 'My Location', my: 'ကျွန်ုပ်၏နေရာ' },
  satelliteLabels: { en: 'Satellite', my: 'ဂြိုဟ်တု' },
  streetMap: { en: 'Street', my: 'လမ်းမြေပုံ' },
  directions: { en: 'Directions', my: 'လမ်းညွှန်' },
  clearRoute: { en: 'Clear Route', my: 'လမ်းကြောင်းဖျက်မည်' },
  openExternal: { en: 'Open Maps', my: 'မြေပုံဖွင့်မည်' },
  routePreview: { en: 'Route Preview', my: 'ခရီးလမ်းကြောင်း' },
  distanceAway: { en: 'away', my: 'အကွာ' },
  locatingError: {
    en: 'Location access was denied. Centered on Mogok.',
    my: 'တည်နေရာအသုံးပြုခွင့် မရရှိပါ။ မိုးကုတ်မြို့လယ်သို့ ပြန်ရွှေ့ထားပါသည်။',
  },
  measureArea: { en: 'Measure Area', my: 'ဧရိယာတိုင်းမည်' },
  measureTitle: { en: 'Land Area Measurement', my: 'မြေဧရိယာ တိုင်းတာခြင်း' },
  measureHintEmpty: {
    en: 'Tap on the map to place polygon corners (at least 3 points).',
    my: 'မြေပုံပေါ်တွင် ထောင့်စွန်းအမှတ် (အနည်းဆုံး ၃ မှတ်) နှိပ်၍ မြေကွက်ပုံစံဆွဲပါ။',
  },
  measureHintNeedMore: {
    en: 'Tap more corners to close the polygon & calculate area.',
    my: 'ဧရိယာတွက်ချက်ရန် ထောင့်အမှတ် ထပ်မံနှိပ်ပါ (အနည်းဆုံး ၃ မှတ်)။',
  },
  measureHintDrag: {
    en: 'Drag any corner point to adjust boundaries live.',
    my: 'အတိုင်းအတာပြင်ဆင်ရန် ထောင့်အမှတ်များကို ဆွဲရွှေ့နိုင်ပါသည်။',
  },
  squareFeetLabel: { en: 'Square Feet', my: 'စတုရန်းပေ (Sq Ft)' },
  acresLabel: { en: 'Acres', my: 'ဧက (Acres)' },
  perimeterLabel: { en: 'Perimeter', my: 'ပတ်လည်အနား' },
  pointsLabel: { en: 'points', my: 'မှတ်' },
  undo: { en: 'Undo', my: 'နောက်ပြန်' },
  clear: { en: 'Clear', my: 'ဖျက်မည်' },
  close: { en: 'Done', my: 'ပိတ်မည်' },
  priceEstimatorTitle: { en: 'Price Estimator', my: 'မြေဈေးနှုန်း တွက်ချက်စက်' },
  rateInputLabel: { en: 'Unit Price', my: 'နှုန်းထား' },
  perSqFt: { en: '/ sq ft', my: '/ ပေ' },
  perAcre: { en: '/ acre', my: '/ ဧက' },
  estimatedTotal: { en: 'Estimated Value', my: 'ခန့်မှန်းတန်ဖိုး' },
  lakhsUnit: { en: 'Lakhs', my: 'သိန်း' },
  currencyLakh: { en: 'MMK (Lakh)', my: 'ကျပ် (သိန်း)' },
  currencyUsd: { en: 'USD', my: 'USD' },
  plotNamePlaceholder: { en: 'Parcel name (e.g. Plot A)', my: 'မြေကွက်အမည် (ဥပမာ - မြေကွက် ၁)' },
  saveMeasurement: { en: 'Save', my: 'သိမ်းဆည်းမည်' },
  savedBadge: { en: 'Saved!', my: 'သိမ်းပြီးပါပြီ' },
  exportPdf: { en: 'Export PDF', my: 'PDF ထုတ်မည်' },
  exportJson: { en: 'Export JSON', my: 'JSON ထုတ်မည်' },
  savedListTitle: { en: 'Saved Parcels', my: 'သိမ်းဆည်းထားသော မြေကွက်များ' },
  loadOnMap: { en: 'Load', my: 'မြေပုံတွင်ကြည့်မည်' },
  trendChartTitle: {
    en: 'Mogok Land Appreciation',
    my: 'မိုးကုတ်မြေဈေးနှုန်း တိုးတက်မှု',
  },
  trendChartSubtitle: {
    en: 'Est. value over recent 8 quarters',
    my: 'လတ်တလော ၈ သုံးလပတ် ခန့်မှန်းတန်ဖိုး',
  },
  zoningToggle: { en: 'Zoning', my: 'မြေဇုန်' },
  zoningLegendTitle: { en: 'Mogok Zoning', my: 'မိုးကုတ် မြေဇုန်အညွှန်း' },
  zoningAll: { en: 'All Zones', my: 'အားလုံး' },
  zoningSettingsTitle: { en: 'Zoning Color Settings', my: 'မြေဇုန်အရောင် သတ်မှတ်ချက်' },
  zoningSettingsSubtitle: {
    en: 'Customize overlay colors for Mogok land zones',
    my: 'မိုးကုတ်မြေအသုံးချမှုဇုန် အရောင်များကို စိတ်ကြိုက်ပြောင်းလဲပါ',
  },
  showZoningLabel: {
    en: 'Show zoning overlay on map',
    my: 'မြေပုံပေါ်တွင် ဇုန်အရောင်များ ပြသမည်',
  },
  resetDefaults: { en: 'Reset Defaults', my: 'မူလအတိုင်း' },
  customColor: { en: 'Custom', my: 'စိတ်ကြိုက်' },
  compareParcels: { en: 'Compare', my: 'နှိုင်းယှဉ်မည်' },
  compareTitle: { en: 'Parcel Comparison', my: 'မြေကွက် နှိုင်းယှဉ်ချက်' },
  compareSubtitle: {
    en: 'Side-by-side measurements & price estimates',
    my: 'မြေဧရိယာနှင့် ခန့်မှန်းဈေးနှုန်း နှိုင်းယှဉ်ကြည့်ရှုခြင်း',
  },
  parcelA: { en: 'Parcel A', my: 'မြေကွက် (က)' },
  parcelB: { en: 'Parcel B', my: 'မြေကွက် (ခ)' },
  effectivePerSqFt: { en: 'Eff. Rate / Sq Ft', my: '၁ ပေ ပျမ်းမျှနှုန်း' },
  differenceLabel: { en: 'Difference (A vs B)', my: 'ကွာခြားချက် (က နှင့် ခ)' },
  mixedCurrenciesNote: {
    en: 'Different currencies selected (MMK vs USD)',
    my: 'ငွေကြေးယူနစ် မတူညီပါ (ကျပ် နှင့် USD)',
  },
  viewOnMap: { en: 'View on Map', my: 'မြေပုံတွင်ကြည့်မည်' },
  aiAssistantTitle: {
    en: 'AI Valuation Assistant',
    my: 'AI မြေတန်ဖိုး ခန့်မှန်းအကူ',
  },
  aiAssistantSubtitle: {
    en: 'Analyzes Mogok gem mining proximity & road access',
    my: 'မိုးကုတ် ကျောက်တွင်းအကွာအဝေးနှင့် လမ်းပန်းဆက်သွယ်ရေးအပေါ် တွက်ချက်မှု',
  },
  aiAnalyzeBtn: {
    en: 'Analyze Market Value',
    my: 'AI ဖြင့် တွက်ချက်မည်',
  },
  aiAnalyzingBtn: {
    en: 'Analyzing Mogok terrain...',
    my: 'တွက်ချက်နေပါသည်...',
  },
  aiMiningScore: { en: 'Mining Proximity', my: 'ကျောက်တွင်းအနီးအနား' },
  aiRoadScore: { en: 'Road Access', my: 'လမ်းပန်းဆက်သွယ်ရေး' },
  aiApplyRate: { en: 'Use AI Rate', my: 'ဤနှုန်းထားအသုံးပြုမည်' },
  aiAppliedRate: { en: 'Applied', my: 'အသုံးပြုပြီး' },
  sitePhotosLabel: { en: 'Site Photos', my: 'မြေကွက်ဓာတ်ပုံများ' },
  addPhotosBtn: { en: 'Add Photos', my: 'ဓာတ်ပုံထည့်မည်' },
  noPhotosHint: {
    en: 'Attach site photos of boundaries, road frontage, or surroundings.',
    my: 'မြေကွက်နယ်နိမိတ်၊ လမ်းမျက်နှာစာနှင့် ပတ်ဝန်းကျင်ဓာတ်ပုံများ တွဲထည့်နိုင်ပါသည်။',
  },
  savedParcelBadge: { en: 'Saved Land Parcel', my: 'သိမ်းဆည်းထားသော မြေကွက်' },
  editInMeasure: { en: 'Edit Polygon & Price', my: 'တိုင်းတာရေးတွင် ပြင်မည်' },
  photosCount: { en: 'photos', my: 'ပုံ' },
  snapToggleLabel: { en: 'Snap to Boundaries', my: 'နယ်နိမိတ်ကပ်တွယ်မည်' },
  snapActiveHint: {
    en: 'Vertices align to nearby Mogok cadastral parcel lines',
    my: 'ထောင့်အမှတ်များသည် မိုးကုတ်မြေကွက်နယ်နိမိတ်များသို့ အလိုအလျောက် ကပ်တွယ်မည်',
  },
  snappedVertexBadge: { en: 'Corner Snapped', my: 'ထောင့်ကပ်တွယ်ပြီး' },
  snappedEdgeBadge: { en: 'Edge Snapped', my: 'အနားကပ်တွယ်ပြီး' },
  terrain3D: { en: '3D Terrain', my: '3D မြေပြင်' },
  terrain2D: { en: '2D Map', my: '2D မြေပုံ' },
  terrainOverviewTitle: {
    en: 'Mogok Valley 3D Elevation',
    my: 'မိုးကုတ်ချိုင့်ဝှမ်း 3D အမြင့်မြေပုံ',
  },
  terrainExaggeration: { en: 'Relief', my: 'တောင်မြင့်အချိုး' },
  terrainContours: { en: 'Contours', my: 'ကွန်တိုမျဉ်း' },
  terrainZoning: { en: 'Zoning', my: 'မြေဇုန်' },
  terrainWireframe: { en: 'Mesh', my: 'ဇယားကွက်' },
  terrainHideControls: { en: 'Hide Controls', my: 'ခလုတ်များဝှက်မည်' },
  terrainShowControls: { en: 'Terrain Controls', my: 'မြေပြင်ထိန်းချုပ်မှု' },
  terrainCameraValley: { en: 'Valley', my: 'ချိုင့်ဝှမ်း' },
  terrainCameraCentral: { en: 'Central Lake', my: 'မြို့လယ်ကန်' },
  terrainCameraRidge: { en: 'Daw Nan Kyi', my: 'ဒေါ်နန်းကြည်' },
  terrainCameraPlateau: { en: 'Bernardmyo', my: 'ဘားနဒ်မြို့' },
  terrainElevationReadout: { en: 'Elevation', my: 'ပင်လယ်ရေမျက်နှာပြင်အမြင့်' },
  terrainWebGLFallback: {
    en: '3D WebGL terrain is unavailable on this browser context. Switch back to 2D Map to continue exploring.',
    my: 'ဤဘရောက်ဇာတွင် 3D WebGL မြေပြင်ပုံစံ ဖွင့်၍မရပါ။ ဆက်လက်အသုံးပြုရန် 2D မြေပုံသို့ ပြန်ပြောင်းပါ။',
  },
  deedScannerTitle: {
    en: 'Land Deed OCR Scanner',
    my: 'မြေဂရန်/စာချုပ် OCR စကင်နာ',
  },
  deedScannerSubtitle: {
    en: 'Extract owner names & parcel boundaries from deed photo or PDF',
    my: 'မြေစာချုပ်ဓာတ်ပုံ သို့မဟုတ် PDF မှ ပိုင်ရှင်အမည်နှင့် နယ်နိမိတ်များ ဖတ်ယူမည်',
  },
  deedUploadBtn: {
    en: 'Scan Land Deed',
    my: 'စာချုပ်စကင်ဖတ်မည်',
  },
  deedScanningBtn: {
    en: 'Scanning document...',
    my: 'စာချုပ်ဖတ်ရှုနေပါသည်...',
  },
  deedOwnersLabel: { en: 'Owner Name(s)', my: 'မြေပိုင်ရှင်အမည်' },
  deedRefLabel: { en: 'Deed / Plot No.', my: 'ဂရန် / အကွက်အမှတ်' },
  deedAreaLabel: { en: 'Recorded Area', my: 'စာချုပ်ပါ ဧရိယာ' },
  deedBoundariesLabel: { en: 'Parcel Boundaries', my: 'လေးဘက်လေးတန် နယ်နိမိတ်' },
  deedNorth: { en: 'N', my: 'မြောက်' },
  deedSouth: { en: 'S', my: 'တောင်' },
  deedEast: { en: 'E', my: 'အရှေ့' },
  deedWest: { en: 'W', my: 'အနောက်' },
  deedApplyBoundaryBtn: {
    en: 'Apply Boundary to Map',
    my: 'နယ်နိမိတ် မြေပုံပေါ်တင်မည်',
  },
  deedSaveRecordBtn: {
    en: 'Save Owner & Deed Info',
    my: 'ပိုင်ရှင်အချက်အလက် သိမ်းမည်',
  },
  deedSavedNotice: {
    en: 'Deed info saved to parcel',
    my: 'စာချုပ်အချက်အလက် သိမ်းဆည်းပြီးပါပြီ',
  },
  cadastralToggle: { en: 'Survey Lots', my: 'မြေတိုင်းအကွက်' },
  cadastralLegendTitle: {
    en: 'Cadastral Survey Lots',
    my: 'မိုးကုတ် မြေတိုင်းအကွက်နံပါတ်များ',
  },
  cadastralAllQuarters: { en: 'All', my: 'အားလုံး' },
  cadastralBadge: {
    en: 'Official Survey Lot',
    my: 'တရားဝင် မြေတိုင်းအကွက်',
  },
  cadastralKwinLabel: { en: 'Survey Sheet', my: 'ကွင်းအမှတ်' },
  cadastralClassLabel: { en: 'Land Class', my: 'မြေအမျိုးအစား' },
  cadastralLoadIntoTool: {
    en: 'Measure & Value Lot',
    my: 'တိုင်းတာ/ဈေးတွက်မည်',
  },
  compassLabel: {
    en: 'Compass · Click to align North',
    my: 'အိမ်မြှောင် · မြောက်ဘက်သို့ ပြန်ညှိရန် နှိပ်ပါ',
  },
  propertyFiltersBtn: {
    en: 'Property Filters',
    my: 'အိမ်ခြံမြေစစ်ထုတ်ရန်',
  },
  allListings: { en: 'All Listings', my: 'အားလုံး' },
  forSale: { en: 'For Sale', my: 'ရောင်းရန်' },
  forRent: { en: 'For Rent', my: 'ငှားရန်' },
  soldRented: { en: 'Sold / Rented', my: 'ရောင်းပြီး/ငှားပြီး' },
  listingTypeLabel: { en: 'Listing Status', my: 'ရောင်း / ငှား အမျိုးအစား' },
  landTitleLabel: { en: 'Land Title Type', my: 'မြေပိုင်ဆိုင်မှု အမျိုးအစား' },
  allTitles: { en: 'All Titles', my: 'အားလုံး' },
  priceRangeLakhs: { en: 'Price Range (Lakhs)', my: 'ဈေးနှုန်း (ကျပ်သိန်း)' },
  areaRangeSqFt: { en: 'Area Size (sq ft)', my: 'မြေအကျယ်အဝန်း (စတုရန်းပေ)' },
  minLabel: { en: 'Min', my: 'အနည်းဆုံး' },
  maxLabel: { en: 'Max', my: 'အများဆုံး' },
  clearFilters: { en: 'Reset Filters', my: 'ပြန်လည်သတ်မှတ်မည်' },
  neighborhoodJumpLabel: { en: 'Neighborhoods', my: 'ရပ်ကွက်/ဒေသ' },
  allNeighborhoods: { en: 'All Mogok Areas', my: 'မိုးကုတ်တစ်မြို့လုံး' },
  showingPropertiesCount: { en: 'properties shown', my: 'ခု ပြသနေသည်' },
  propertyDetailsBadge: { en: 'Mogok Real Estate', my: 'မိုးကုတ် အိမ်ခြံမြေ' },
  landSizeLabel: { en: 'Land Size', my: 'မြေအကျယ်အဝန်း' },
  unitSqFt: { en: 'sq ft', my: 'စတုရန်းပေ' },
  unitDimensions: { en: 'ft × ft', my: 'ပေ × ပေ' },
  unitAcres: { en: 'acres', my: 'ဧက' },
  callAgent: { en: 'Call', my: 'ဖုန်းခေါ်မည်' },
  viberChat: { en: 'Viber', my: 'Viber' },
  telegramChat: { en: 'Telegram', my: 'Telegram' },
  shareLocation: { en: 'Share Location', my: 'တည်နေရာမျှဝေမည်' },
  copiedToast: {
    en: 'Property link & coordinates copied!',
    my: 'တည်နေရာလင့်ခ်နှင့် ကိုဩဒိနိတ် ကူးယူပြီးပါပြီ',
  },
  nearbyPoisTitle: { en: 'Nearby Landmarks', my: 'အနီးအနား အထင်ကရနေရာများ' },
  perMonthSuffix: { en: '/ month', my: '/ လ' },
  loadBoundaryToMeasure: {
    en: 'Measure & Value Plot',
    my: 'ဧရိယာနှင့်တန်ဖိုး တွက်မည်',
  },
  deleteListing: { en: 'Remove Pin', my: 'ပင်ဖျက်မည်' },
  markAsSold: { en: 'Mark Sold', my: 'ရောင်းပြီးမှတ်မည်' },
  relistForSale: { en: 'Re-list Sale', my: 'ပြန်ရောင်းမည်' },
  addPropertyBtn: { en: 'Add Property', my: 'အိမ်ခြံမြေထည့်မည်' },
  addPropertyTitle: {
    en: 'Add Mogok Property Listing',
    my: 'မိုးကုတ် အိမ်ခြံမြေအသစ် ထည့်သွင်းရန်',
  },
  addPropertySubtitle: {
    en: 'Saved offline on this device for field agents',
    my: 'အင်တာနက်မရှိချိန်တွင်လည်း စက်ထဲ၌ သိမ်းဆည်းထားနိုင်သည်',
  },
  pickOnMapBtn: { en: 'Tap Map to Pin', my: 'မြေပုံပေါ်နှိပ်၍ နေရာရွေးမည်' },
  useMyGpsBtn: { en: 'Use My GPS', my: 'လက်ရှိ GPS သုံးမည်' },
  pickOnMapBanner: {
    en: 'Tap anywhere on the Mogok map to place your property pin',
    my: 'အိမ်ခြံမြေပင်ချရန် မြေပုံပေါ်ရှိ နေရာတစ်ခုကို နှိပ်ပါ',
  },
  cancelBtn: { en: 'Cancel', my: 'မလုပ်တော့ပါ' },
  propTitleLabel: { en: 'Property Title', my: 'အိမ်ခြံမြေ ခေါင်းစဉ်' },
  propTitlePlaceholder: {
    en: 'e.g. Myoma 2-Story House & Yard',
    my: 'ဥပမာ - မြို့မရပ်ကွက် နှစ်ထပ်တိုက်နှင့်ခြံ',
  },
  propPriceLabel: { en: 'Price (MMK Lakhs)', my: 'ဈေးနှုန်း (ကျပ်သိန်း)' },
  propWidthFt: { en: 'Width (ft)', my: 'အကျယ် (ပေ)' },
  propLengthFt: { en: 'Length (ft)', my: 'အလျား (ပေ)' },
  propNeighborhood: { en: 'Neighborhood', my: 'ရပ်ကွက် / ဒေသ' },
  propPhone: { en: 'Agent Phone', my: 'အကျိုးဆောင် ဖုန်းနံပါတ်' },
  propNotes: { en: 'Notes / Details', my: 'အသေးစိတ် မှတ်ချက်' },
  propNotesPlaceholder: {
    en: 'Road width, electricity, water source, corner lot...',
    my: 'လမ်းအကျယ်၊ မီး/ရေ၊ ထောင့်ကွက် အချက်အလက်များ...',
  },
  savePropertyBtn: { en: 'Save Property Offline', my: 'မြေပုံတွင် သိမ်းဆည်းမည်' },
  offlineSavedBadge: { en: 'Saved Offline Pin', my: 'အော့ဖ်လိုင်းသိမ်းပြီးပင်' },
} as const;

export const SAMPLE_LOCATIONS: MapLocation[] = [
  {
    id: 'mogok-lake',
    lat: 22.9183,
    lng: 96.5008,
    category: 'parks',
    colorTheme: 'blue',
    iconKind: 'park',
    name: {
      en: 'Mogok Central Lake',
      my: 'မိုးကုတ်ကန်',
    },
    address: {
      en: 'Central Valley, Mogok Township, Mandalay Region',
      my: 'မြို့လယ်ကန်ပတ်လမ်း၊ မိုးကုတ်မြို့နယ်',
    },
    description: {
      en: 'Scenic central lake nestled in the heart of Mogok valley, surrounded by lakeside walkways and surrounding mountain views.',
      my: 'မိုးကုတ်မြို့လယ် ချိုင့်ဝှမ်းအတွင်း တည်ရှိပြီး တောင်တန်းရှုခင်းများနှင့် လမ်းလျှောက်အပန်းဖြေရန် ကောင်းမွန်သော ကန်ကြီး။',
    },
    hours: '05:00 – 21:00',
  },
  {
    id: 'myoma-market',
    lat: 22.9214,
    lng: 96.5054,
    category: 'downtown',
    colorTheme: 'purple',
    iconKind: 'shop',
    name: {
      en: 'Myoma Central Market',
      my: 'မြို့မဈေး',
    },
    address: {
      en: 'Myoma Quarter, Central Mogok',
      my: 'မြို့မရပ်ကွက်၊ မိုးကုတ်မြို့လယ်',
    },
    description: {
      en: 'Main municipal market of Mogok offering fresh highland produce, regional foods, textiles, and daily essentials.',
      my: 'မိုးကုတ်မြို့၏ အဓိကဈေးကြီးဖြစ်ပြီး ဒေသထွက် သစ်သီးဝလံ၊ စားသောက်ကုန်နှင့် လူသုံးကုန်ပစ္စည်းများ စုံလင်စွာ ရောင်းချရာနေရာ။',
    },
    hours: '05:30 – 17:00',
  },
  {
    id: 'phaung-daw-oo',
    lat: 22.9242,
    lng: 96.5078,
    category: 'landmarks',
    colorTheme: 'purple',
    iconKind: 'landmark',
    name: {
      en: 'Phaung Daw Oo Pagoda',
      my: 'ဖောင်တော်ဦးစေတီတော်',
    },
    address: {
      en: 'Htin Shu Chan Quarter, Mogok',
      my: 'ထင်းရှူးခြံရပ်ကွက်၊ မိုးကုတ်မြို့',
    },
    description: {
      en: 'Revered hilltop Buddhist pagoda famous for sacred Buddha images adorned with local Mogok gemstones.',
      my: 'မိုးကုတ်မြို့၏ အထင်ကရ ဘုရားစေတီတစ်ဆူဖြစ်ပြီး ရတနာပလ္လင်တော်များဖြင့် ထင်ရှားသော သမိုင်းဝင်နေရာ။',
    },
    hours: '05:00 – 20:00',
  },
  {
    id: 'chanthargyi',
    lat: 22.9158,
    lng: 96.4982,
    category: 'landmarks',
    colorTheme: 'blue',
    iconKind: 'landmark',
    name: {
      en: 'Chanthargyi Pagoda',
      my: 'ချမ်းသာကြီးစေတီ',
    },
    address: {
      en: 'West Lakeside, Central Mogok',
      my: 'ကန်အနောက်ဘက်ခြမ်း၊ မိုးကုတ်မြို့',
    },
    description: {
      en: 'Historic gilded pagoda beside Mogok Lake, serving as a peaceful cultural landmark and evening gathering spot.',
      my: 'မိုးကုတ်ကန်ဘေးတွင် တည်ရှိသော ရှေးဟောင်းစေတီတော်ဖြစ်ပြီး မြို့သူမြို့သားများ အမြတ်တနိုး ဖူးမြော်ရာနေရာ။',
    },
    hours: '05:00 – 20:30',
  },
  {
    id: 'min-ta-dar',
    lat: 22.9175,
    lng: 96.5038,
    category: 'downtown',
    colorTheme: 'blue',
    iconKind: 'shop',
    name: {
      en: 'Min Ta Dar Gem Market',
      my: 'မင်းတံတားကျောက်မျက်ဈေး',
    },
    address: {
      en: 'Min Ta Dar Quarter, Mogok',
      my: 'မင်းတံတားရပ်ကွက်၊ မိုးကုတ်မြို့',
    },
    description: {
      en: 'Renowned afternoon trading hub where local dealers buy and sell rubies, spinels, and rough gemstones.',
      my: 'ပတ္တမြား၊ နီလာနှင့် ကျောက်မျက်ရတနာ အရောင်းအဝယ် စည်ကားရာ နာမည်ကျော် ကျောက်ဝိုင်းဈေး။',
    },
    hours: '12:00 – 16:30',
  },
  {
    id: 'clock-tower',
    lat: 22.9204,
    lng: 96.5031,
    category: 'downtown',
    colorTheme: 'purple',
    iconKind: 'building',
    name: {
      en: 'Mogok Clock Tower',
      my: 'မိုးကုတ်နာရီစင်',
    },
    address: {
      en: 'Bogyoke Rd Junction, Central Mogok',
      my: 'ဗိုလ်ချုပ်လမ်းဆုံ၊ မိုးကုတ်မြို့လယ်',
    },
    description: {
      en: 'Iconic downtown crossroads landmark connecting Myoma Market, local banks, shops, and main valley roads.',
      my: 'မိုးကုတ်မြို့လယ်၏ အချက်အချာ လမ်းဆုံအမှတ်အသားဖြစ်ပြီး ဈေးနှင့် စီးပွားရေးဆိုင်ခန်းများ ဆုံစည်းရာနေရာ။',
    },
  },
  {
    id: 'daw-nan-kyi',
    lat: 22.8901,
    lng: 96.4232,
    category: 'parks',
    colorTheme: 'purple',
    iconKind: 'park',
    name: {
      en: 'Daw Nan Kyi Hill',
      my: 'ဒေါ်နန်းကြည်တောင်',
    },
    address: {
      en: 'Western Ridge above Kyatpyin, Mogok',
      my: 'ကျပ်ပြင်အနောက်ဘက် တောင်ကြော၊ မိုးကုတ်',
    },
    description: {
      en: 'Famous high-altitude mountain viewpoint rising over 5,200 ft with misty sunrise panoramas across the Mogok valley.',
      my: 'ပင်လယ်ရေမျက်နှာပြင်အထက် ပေ ၅၂၀၀ ကျော်မြင့်ပြီး မိုးကုတ်ချိုင့်ဝှမ်းနှင့် တိမ်ပင်လယ်ရှုခင်းများကို ကြည့်ရှုနိုင်သော တောင်ထိပ်။',
    },
    hours: '05:30 – 18:30',
  },
  {
    id: 'kyatpyin-center',
    lat: 22.8983,
    lng: 96.4148,
    category: 'downtown',
    colorTheme: 'blue',
    iconKind: 'building',
    name: {
      en: 'Kyatpyin Town',
      my: 'ကျပ်ပြင်မြို့',
    },
    address: {
      en: 'Mandalay–Mogok Hwy, Western Mogok',
      my: 'မန္တလေး-မိုးကုတ်ကားလမ်းမ၊ ကျပ်ပြင်',
    },
    description: {
      en: 'Historic ruby-mining satellite town west of central Mogok featuring morning markets and hilltop monasteries.',
      my: 'မိုးကုတ်မြို့အနောက်ဘက်ရှိ သမိုင်းဝင် ပတ္တမြားတွင်းဒေသနှင့် စည်ကားသော မြို့ငယ်။',
    },
  },
  {
    id: 'mogok-hospital',
    lat: 22.9228,
    lng: 96.4965,
    category: 'services',
    colorTheme: 'blue',
    iconKind: 'briefcase',
    name: {
      en: 'Mogok General Hospital',
      my: 'မိုးကုတ်ပြည်သူ့ဆေးရုံကြီး',
    },
    address: {
      en: 'Hospital Rd, Mogok Township',
      my: 'ဆေးရုံလမ်း၊ မိုးကုတ်မြို့နယ်',
    },
    description: {
      en: 'Primary public medical center serving Mogok town and surrounding highland mining villages with emergency care.',
      my: 'မိုးကုတ်မြို့နှင့် ပတ်ဝန်းကျင်ကျေးရွာများအတွက် အရေးပေါ်နှင့် ကျန်းမာရေးစောင့်ရှောက်မှု ပေးအပ်နေသော ဆေးရုံကြီး။',
    },
  },
  {
    id: 'ruby-valley-dining',
    lat: 22.9196,
    lng: 96.5062,
    category: 'food',
    colorTheme: 'purple',
    iconKind: 'utensils',
    name: {
      en: 'Ruby Land Shan Kitchen',
      my: 'ပတ္တမြားမြေ ရှမ်းစားသောက်ဆိုင်',
    },
    address: {
      en: 'East Market St, Mogok',
      my: 'ဈေးအရှေ့လမ်း၊ မိုးကုတ်မြို့',
    },
    description: {
      en: 'Cozy local eatery serving authentic Mogok Shan noodles, mustard leaf soup, bamboo shoot dishes, and tea.',
      my: 'မိုးကုတ်ဒေသထွက် ရှမ်းခေါက်ဆွဲ၊ မုန်ညင်းချဉ်ဟင်းနှင့် ရိုးရာအစားအစာများ ရရှိနိုင်သော ဆိုင်။',
    },
    hours: '06:30 – 20:00',
  },
  {
    id: 'lakeside-cafe',
    lat: 22.9169,
    lng: 96.4960,
    category: 'food',
    colorTheme: 'blue',
    iconKind: 'utensils',
    name: {
      en: 'Misty Lake Tea & Café',
      my: 'ကန်ဘောင်မြူနှင်းကဖေး',
    },
    address: {
      en: 'South Lakefront Rd, Mogok',
      my: 'ကန်တောင်ဘက်ပတ်လမ်း၊ မိုးကုတ်မြို့',
    },
    description: {
      en: 'Highland coffee and morning breakfast spot overlooking Mogok Lake with warm pastries and local roasted beans.',
      my: 'မိုးကုတ်ကန်ရှုခင်းကို ကြည့်ရှုရင်း မနက်စာနှင့် ဒေသထွက်ကော်ဖီ သုံးဆောင်နိုင်သော ကဖေးဆိုင်။',
    },
    hours: '06:00 – 21:00',
  },
  {
    id: 'bernardmyo',
    lat: 23.0100,
    lng: 96.4500,
    category: 'landmarks',
    colorTheme: 'purple',
    iconKind: 'landmark',
    name: {
      en: 'Bernardmyo (Ywar Thar Yar)',
      my: 'ဘားနဒ်မြို့ (ရွာသာယာ)',
    },
    address: {
      en: 'Northern Highland Plateau, Mogok Township',
      my: 'မြောက်ဘက်တောင်ပေါ်ဒေသ၊ မိုးကုတ်မြို့နယ်',
    },
    description: {
      en: 'Cool 6,000 ft highland plateau northwest of Mogok famous for peridot and sapphire deposits and pine-clad hills.',
      my: 'ပင်လယ်ရေမျက်နှာပြင်အထက် ပေ ၆၀၀၀ ခန့်မြင့်ပြီး ထင်းရှူးတောများနှင့် ပြောင်ခေါင်းစိမ်းထွက်ရှိရာ တောင်ပေါ်ရွာ။',
    },
  },
];
