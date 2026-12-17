import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Building2,
  Compass,
  Home,
  Landmark,
  MapPin,
  Mountain,
  RotateCcw,
  Search,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Trees,
  Utensils,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  UI_TEXT,
  type Language,
  type LocationCategory,
  type MapLocation,
  type MarkerIconKind,
} from '../data/locations';
import {
  LAND_TITLE_LABELS,
  LISTING_TYPE_LABELS,
  MOGOK_NEIGHBORHOODS,
  formatPropertyShortPrice,
  type LandTitleType,
  type ListingType,
  type MogokNeighborhood,
  type RealEstateProperty,
} from '../data/properties';

export interface PropertyFilterState {
  listingType: ListingType | 'all';
  titleType: LandTitleType | 'all';
  minPriceLakhs: string;
  maxPriceLakhs: string;
  minAreaSqFt: string;
  maxAreaSqFt: string;
}

interface FloatingTopBarProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  searchQuery: string;
  onChangeSearch: (query: string) => void;
  selectedCategory: LocationCategory;
  onSelectCategory: (category: LocationCategory) => void;
  allLocations: MapLocation[];
  allProperties: RealEstateProperty[];
  filteredPropertyCount: number;
  onPickSearchLocation: (location: MapLocation) => void;
  onPickSearchProperty: (property: RealEstateProperty) => void;
  propertyFilters: PropertyFilterState;
  onChangePropertyFilters: (next: PropertyFilterState) => void;
  onJumpNeighborhood: (nb: MogokNeighborhood | null) => void;
  activeNeighborhoodId: string | 'all';
  onOpenSettings: () => void;
  is3DTerrain: boolean;
  onToggle3DTerrain: () => void;
  bearingDeg: number;
  onResetNorth: () => void;
}

const CATEGORIES: LocationCategory[] = [
  'all',
  'downtown',
  'landmarks',
  'food',
  'services',
  'parks',
];

function CategoryIcon({ category }: { category: LocationCategory }) {
  switch (category) {
    case 'downtown':
      return <Building2 className="w-3.5 h-3.5 shrink-0" />;
    case 'landmarks':
      return <Landmark className="w-3.5 h-3.5 shrink-0" />;
    case 'food':
      return <Utensils className="w-3.5 h-3.5 shrink-0" />;
    case 'services':
      return <Briefcase className="w-3.5 h-3.5 shrink-0" />;
    case 'parks':
      return <Trees className="w-3.5 h-3.5 shrink-0" />;
    case 'all':
    default:
      return <Compass className="w-3.5 h-3.5 shrink-0" />;
  }
}

function SuggestionIcon({ kind }: { kind: MarkerIconKind }) {
  switch (kind) {
    case 'landmark':
      return <Landmark className="w-4 h-4" />;
    case 'shop':
      return <ShoppingBag className="w-4 h-4" />;
    case 'building':
      return <Building2 className="w-4 h-4" />;
    case 'park':
      return <Trees className="w-4 h-4" />;
    case 'utensils':
      return <Utensils className="w-4 h-4" />;
    case 'briefcase':
    default:
      return <Briefcase className="w-4 h-4" />;
  }
}

function getCardinalDirection(deg: number): string {
  const normalized = ((Math.round(deg) % 360) + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(normalized / 45) % 8];
}

export function FloatingTopBar({
  lang,
  onChangeLang,
  searchQuery,
  onChangeSearch,
  selectedCategory,
  onSelectCategory,
  allLocations,
  allProperties,
  filteredPropertyCount,
  onPickSearchLocation,
  onPickSearchProperty,
  propertyFilters,
  onChangePropertyFilters,
  onJumpNeighborhood,
  activeNeighborhoodId,
  onOpenSettings,
  is3DTerrain,
  onToggle3DTerrain,
  bearingDeg,
  onResetNorth,
}: FloatingTopBarProps) {
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allLocations.filter(
      (loc) =>
        loc.name.en.toLowerCase().includes(q) ||
        loc.name.my.toLowerCase().includes(q) ||
        loc.address.en.toLowerCase().includes(q) ||
        loc.address.my.toLowerCase().includes(q) ||
        CATEGORY_LABELS[loc.category].en.toLowerCase().includes(q) ||
        CATEGORY_LABELS[loc.category].my.toLowerCase().includes(q)
    );
  }, [allLocations, searchQuery]);

  const propertySuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allProperties.filter(
      (prop) =>
        prop.title.en.toLowerCase().includes(q) ||
        prop.title.my.toLowerCase().includes(q) ||
        prop.address.en.toLowerCase().includes(q) ||
        prop.address.my.toLowerCase().includes(q) ||
        LAND_TITLE_LABELS[prop.titleType].en.toLowerCase().includes(q) ||
        LAND_TITLE_LABELS[prop.titleType].my.toLowerCase().includes(q)
    );
  }, [allProperties, searchQuery]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (propertyFilters.listingType !== 'all') count++;
    if (propertyFilters.titleType !== 'all') count++;
    if (propertyFilters.minPriceLakhs.trim() || propertyFilters.maxPriceLakhs.trim()) count++;
    if (propertyFilters.minAreaSqFt.trim() || propertyFilters.maxAreaSqFt.trim()) count++;
    return count;
  }, [propertyFilters]);

  const showDropdown = isSearchFocused && searchQuery.trim().length > 0;

  return (
    <header
      ref={wrapperRef}
      className="pointer-events-none fixed top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 z-[600] max-w-5xl mx-auto"
    >
      {/* Glassmorphic Floating Navigation & Search Bar */}
      <div
        className={`pointer-events-auto relative border border-white/70 shadow-lg rounded-2xl px-3 py-2.5 sm:px-4 sm:py-2.5 flex flex-wrap sm:flex-nowrap items-center gap-2.5 ${
          is3DTerrain ? 'bg-white/95' : 'bg-white/80 backdrop-blur-md'
        }`}
      >
        {/* Left: Brand Logo & Title */}
        <div className="order-1 flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-sm sm:text-base font-bold text-slate-900 whitespace-nowrap">
              {UI_TEXT.appName[lang]}
            </span>
            <span className="hidden sm:block text-[11px] font-medium text-slate-500 whitespace-nowrap">
              {UI_TEXT.subtitle[lang]}
            </span>
          </div>
        </div>

        {/* Center (Desktop) / Row 2 (Mobile): Integrated Search with Autocomplete */}
        <div className="order-3 sm:order-2 w-full sm:flex-1 relative">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onChange={(e) => {
                onChangeSearch(e.target.value);
                setIsSearchFocused(true);
              }}
              placeholder={UI_TEXT.searchPlaceholder[lang]}
              className="w-full min-h-[42px] pl-10 pr-9 py-2 bg-white/85 hover:bg-white focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 border border-slate-200/80 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 rounded-xl transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onChangeSearch('')}
                aria-label="Clear search"
                className="absolute right-1.5 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Autocomplete Results Dropdown */}
          {showDropdown && (
            <div
              className={`absolute left-0 right-0 top-full mt-2 border border-slate-200/90 rounded-2xl shadow-xl overflow-hidden max-h-64 overflow-y-auto z-50 ${
                is3DTerrain ? 'bg-white' : 'bg-white/95 backdrop-blur-md'
              }`}
            >
              {suggestions.length === 0 && propertySuggestions.length === 0 ? (
                <div className="px-4 py-3 text-sm text-slate-500 text-center">
                  {UI_TEXT.noResults[lang]}
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {propertySuggestions.map((prop) => (
                    <li key={prop.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onPickSearchProperty(prop);
                          setIsSearchFocused(false);
                        }}
                        className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-emerald-50/70 transition cursor-pointer"
                      >
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0 ${
                            prop.listingType === 'sale'
                              ? 'bg-emerald-600'
                              : prop.listingType === 'rent'
                                ? 'bg-orange-600'
                                : 'bg-slate-600'
                          }`}
                        >
                          <Home className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {prop.title[lang]}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {LISTING_TYPE_LABELS[prop.listingType][lang]} ·{' '}
                            {formatPropertyShortPrice(prop.priceLakhs, prop.listingType, lang)} ·{' '}
                            {prop.address[lang]}
                          </div>
                        </div>
                      </button>
                    </li>
                  ))}
                  {suggestions.map((loc) => (
                    <li key={loc.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onPickSearchLocation(loc);
                          setIsSearchFocused(false);
                        }}
                        className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-indigo-50/70 transition cursor-pointer"
                      >
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0 ${
                            loc.colorTheme === 'purple' ? 'bg-purple-600' : 'bg-blue-600'
                          }`}
                        >
                          <SuggestionIcon kind={loc.iconKind} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {loc.name[lang]}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {CATEGORY_LABELS[loc.category][lang]} · {loc.address[lang]}
                          </div>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Right: Directional Compass + 3D Terrain Toggle + Language Switcher (MM | EN) + Zoning Settings */}
        <div className="order-2 sm:order-3 ml-auto sm:ml-0 flex items-center gap-1.5 shrink-0">
          {/* Directional Compass Widget */}
          <button
            type="button"
            onClick={onResetNorth}
            aria-label={UI_TEXT.compassLabel[lang]}
            title={`${UI_TEXT.compassLabel[lang]} (${Math.round(((bearingDeg % 360) + 360) % 360)}° ${getCardinalDirection(bearingDeg)})`}
            className="h-10 px-2 sm:px-2.5 rounded-xl bg-slate-100/90 hover:bg-white border border-slate-200/80 text-slate-800 flex items-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <div className="relative w-7 h-7 flex items-center justify-center shrink-0">
              {/* Static top lubber notch indicating current screen-up direction */}
              <span
                aria-hidden="true"
                className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-indigo-600"
              />
              {/* Rotating Compass Rose & Needle (points True North) */}
              <svg
                viewBox="0 0 36 36"
                className="w-7 h-7 transition-transform duration-150 ease-out"
                style={{ transform: `rotate(${-bearingDeg}deg)` }}
                aria-hidden="true"
              >
                <circle
                  cx="18"
                  cy="18"
                  r="15.5"
                  fill="#ffffff"
                  stroke="#cbd5e1"
                  strokeWidth="1.4"
                />
                {/* Minor tick marks */}
                <line x1="18" y1="3" x2="18" y2="5.2" stroke="#dc2626" strokeWidth="1.5" />
                <line x1="33" y1="18" x2="30.8" y2="18" stroke="#94a3b8" strokeWidth="1.2" />
                <line x1="18" y1="33" x2="18" y2="30.8" stroke="#94a3b8" strokeWidth="1.2" />
                <line x1="3" y1="18" x2="5.2" y2="18" stroke="#94a3b8" strokeWidth="1.2" />
                {/* North & South diamond needle */}
                <polygon points="18,6.5 21,18 18,16.5 15,18" fill="#dc2626" />
                <polygon points="18,29.5 21,18 18,19.5 15,18" fill="#64748b" />
                <circle cx="18" cy="18" r="1.8" fill="#0f172a" />
                {/* Cardinal N glyph */}
                <text
                  x="18"
                  y="6.2"
                  textAnchor="middle"
                  fontSize="5.2"
                  fontWeight="800"
                  fill="#b91c1c"
                >
                  N
                </text>
              </svg>
            </div>
            <span className="hidden md:inline font-mono tabular-nums text-[11px] font-bold text-slate-700 whitespace-nowrap min-w-[44px] text-left">
              {Math.round(((bearingDeg % 360) + 360) % 360)}°{' '}
              {getCardinalDirection(bearingDeg)}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggle3DTerrain}
            aria-pressed={is3DTerrain}
            title={UI_TEXT.terrainOverviewTitle[lang]}
            className={`min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
              is3DTerrain
                ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white border-indigo-400/70 shadow-sm'
                : 'bg-slate-100/90 hover:bg-white text-slate-700 hover:text-indigo-700 border-slate-200/80'
            }`}
          >
            <Mountain className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">{is3DTerrain ? '2D' : '3D'}</span>
            <span className="hidden sm:inline">
              {is3DTerrain ? UI_TEXT.terrain2D[lang] : UI_TEXT.terrain3D[lang]}
            </span>
          </button>

          <div className="flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => onChangeLang('my')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                lang === 'my'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              MM
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={UI_TEXT.zoningSettingsTitle[lang]}
            title={UI_TEXT.zoningSettingsTitle[lang]}
            className="w-10 h-10 rounded-xl bg-slate-100/90 hover:bg-white border border-slate-200/80 text-slate-700 hover:text-indigo-700 flex items-center justify-center transition cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Scrollable Category & Real Estate Filter Chips Row */}
      <div className="pointer-events-auto mt-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {CATEGORIES.map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => onSelectCategory(category)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white border-white/80 shadow-md'
                  : is3DTerrain
                  ? 'bg-white/95 text-slate-700 border-white/80 hover:bg-white shadow-sm'
                  : 'bg-white/80 backdrop-blur-md text-slate-700 border-white/70 hover:bg-white shadow-sm'
              }`}
            >
              <CategoryIcon category={category} />
              <span>{CATEGORY_LABELS[category][lang]}</span>
            </button>
          );
        })}

        {/* Quick Real Estate Filter Chips: For Sale / For Rent */}
        <button
          type="button"
          onClick={() =>
            onChangePropertyFilters({
              ...propertyFilters,
              listingType: propertyFilters.listingType === 'sale' ? 'all' : 'sale',
            })
          }
          className={`min-h-[40px] px-3.5 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            propertyFilters.listingType === 'sale'
              ? 'bg-emerald-600 text-white border-emerald-400 shadow-md'
              : is3DTerrain
                ? 'bg-white/95 text-emerald-800 border-emerald-200 hover:bg-white shadow-sm'
                : 'bg-white/85 backdrop-blur-md text-emerald-800 border-emerald-200/80 hover:bg-white shadow-sm'
          }`}
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>{UI_TEXT.forSale[lang]}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            onChangePropertyFilters({
              ...propertyFilters,
              listingType: propertyFilters.listingType === 'rent' ? 'all' : 'rent',
            })
          }
          className={`min-h-[40px] px-3.5 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            propertyFilters.listingType === 'rent'
              ? 'bg-gradient-to-r from-purple-600 to-orange-500 text-white border-white/80 shadow-md'
              : is3DTerrain
                ? 'bg-white/95 text-orange-800 border-orange-200 hover:bg-white shadow-sm'
                : 'bg-white/85 backdrop-blur-md text-orange-800 border-orange-200/80 hover:bg-white shadow-sm'
          }`}
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>{UI_TEXT.forRent[lang]}</span>
        </button>

        {/* Compact Property Filters Drawer Toggle */}
        <button
          type="button"
          onClick={() => setIsFilterDrawerOpen((prev) => !prev)}
          aria-expanded={isFilterDrawerOpen}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            isFilterDrawerOpen || activeFilterCount > 0
              ? 'bg-slate-900 text-white border-slate-700 shadow-md'
              : is3DTerrain
                ? 'bg-white/95 text-slate-700 border-white/80 hover:bg-white shadow-sm'
                : 'bg-white/85 backdrop-blur-md text-slate-700 border-white/70 hover:bg-white shadow-sm'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
          <span>{UI_TEXT.propertyFiltersBtn[lang]}</span>
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-mono leading-none">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* Mogok Neighborhood Quick-Jump Dropdown */}
        <select
          aria-label={UI_TEXT.neighborhoodJumpLabel[lang]}
          value={activeNeighborhoodId}
          onChange={(e) => {
            const val = e.target.value;
            const found = MOGOK_NEIGHBORHOODS.find((n) => n.id === val) ?? null;
            onJumpNeighborhood(found);
          }}
          className={`min-h-[40px] px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer shrink-0 focus:outline-none ${
            is3DTerrain
              ? 'bg-white/95 text-slate-800 border-white/80 shadow-sm'
              : 'bg-white/85 backdrop-blur-md text-slate-800 border-white/70 shadow-sm'
          }`}
        >
          <option value="all">{UI_TEXT.allNeighborhoods[lang]}</option>
          {MOGOK_NEIGHBORHOODS.map((nb) => (
            <option key={nb.id} value={nb.id}>
              {nb.label[lang]}
            </option>
          ))}
        </select>
      </div>

      {/* Expandable Real Estate Filters Drawer */}
      {isFilterDrawerOpen && (
        <div
          className={`pointer-events-auto mt-2 border border-white/80 rounded-2xl shadow-xl p-3.5 sm:p-4 ${
            is3DTerrain ? 'bg-white/98' : 'bg-white/92 backdrop-blur-md'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900">
                {UI_TEXT.propertyFiltersBtn[lang]}
              </span>
              <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                · {filteredPropertyCount} {UI_TEXT.showingPropertiesCount[lang]}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onChangePropertyFilters({
                    listingType: 'all',
                    titleType: 'all',
                    minPriceLakhs: '',
                    maxPriceLakhs: '',
                    minAreaSqFt: '',
                    maxAreaSqFt: '',
                  })
                }
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{UI_TEXT.clearFilters[lang]}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsFilterDrawerOpen(false)}
                aria-label={UI_TEXT.close[lang]}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Listing Status */}
            <div>
              <span className="block text-[11px] font-semibold text-slate-500 mb-1.5">
                {UI_TEXT.listingTypeLabel[lang]}
              </span>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'all', label: UI_TEXT.allListings[lang] },
                    { id: 'sale', label: UI_TEXT.forSale[lang] },
                    { id: 'rent', label: UI_TEXT.forRent[lang] },
                    { id: 'sold', label: UI_TEXT.soldRented[lang] },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      onChangePropertyFilters({
                        ...propertyFilters,
                        listingType: item.id,
                      })
                    }
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      propertyFilters.listingType === item.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Land Title Type */}
            <div>
              <span className="block text-[11px] font-semibold text-slate-500 mb-1.5">
                {UI_TEXT.landTitleLabel[lang]}
              </span>
              <select
                value={propertyFilters.titleType}
                onChange={(e) =>
                  onChangePropertyFilters({
                    ...propertyFilters,
                    titleType: e.target.value as LandTitleType | 'all',
                  })
                }
                className="w-full min-h-[36px] px-2.5 py-1 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800"
              >
                <option value="all">{UI_TEXT.allTitles[lang]}</option>
                {(['freehold', 'grant', 'permit', 'farmland'] as const).map((t) => (
                  <option key={t} value={t}>
                    {LAND_TITLE_LABELS[t][lang]}
                  </option>
                ))}
              </select>
            </div>

            {/* Price Range (Lakhs) */}
            <div>
              <span className="block text-[11px] font-semibold text-slate-500 mb-1.5">
                {UI_TEXT.priceRangeLakhs[lang]}
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min="0"
                  placeholder={UI_TEXT.minLabel[lang]}
                  value={propertyFilters.minPriceLakhs}
                  onChange={(e) =>
                    onChangePropertyFilters({
                      ...propertyFilters,
                      minPriceLakhs: e.target.value,
                    })
                  }
                  className="w-full min-h-[36px] px-2.5 py-1 rounded-xl border border-slate-200 bg-white text-xs font-mono tabular-nums text-slate-900"
                />
                <span className="text-slate-400 text-xs">–</span>
                <input
                  type="number"
                  min="0"
                  placeholder={UI_TEXT.maxLabel[lang]}
                  value={propertyFilters.maxPriceLakhs}
                  onChange={(e) =>
                    onChangePropertyFilters({
                      ...propertyFilters,
                      maxPriceLakhs: e.target.value,
                    })
                  }
                  className="w-full min-h-[36px] px-2.5 py-1 rounded-xl border border-slate-200 bg-white text-xs font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>

            {/* Area Size Range (sq ft) */}
            <div>
              <span className="block text-[11px] font-semibold text-slate-500 mb-1.5">
                {UI_TEXT.areaRangeSqFt[lang]}
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min="0"
                  placeholder={UI_TEXT.minLabel[lang]}
                  value={propertyFilters.minAreaSqFt}
                  onChange={(e) =>
                    onChangePropertyFilters({
                      ...propertyFilters,
                      minAreaSqFt: e.target.value,
                    })
                  }
                  className="w-full min-h-[36px] px-2.5 py-1 rounded-xl border border-slate-200 bg-white text-xs font-mono tabular-nums text-slate-900"
                />
                <span className="text-slate-400 text-xs">–</span>
                <input
                  type="number"
                  min="0"
                  placeholder={UI_TEXT.maxLabel[lang]}
                  value={propertyFilters.maxAreaSqFt}
                  onChange={(e) =>
                    onChangePropertyFilters({
                      ...propertyFilters,
                      maxAreaSqFt: e.target.value,
                    })
                  }
                  className="w-full min-h-[36px] px-2.5 py-1 rounded-xl border border-slate-200 bg-white text-xs font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
