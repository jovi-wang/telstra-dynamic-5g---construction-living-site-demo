import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Info,
  MapPin,
  Radio,
  RotateCcw,
  Router,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { COVERAGE_SITES } from '../data/constructionData';
import { getSiteLayerSignal } from '../logic/networkSimulation';
import { CoverageLayer } from '../types/simulation';

interface CoverageMapScreenProps {
  onLaunchSiteInSimulator: () => void;
}

const LAYER_OPTIONS: {
  id: CoverageLayer;
  label: string;
  swatchStyle: string;
}[] = [
  {
    id: '5g_4g',
    label: '5G & 4G',
    swatchStyle: 'linear-gradient(135deg, #A4007A 50%, #008A00 50%)',
  },
  {
    id: '5g_sa',
    label: '5G Standalone (Dynamic 5G)',
    swatchStyle: '#61004B',
  },
  {
    id: '5g',
    label: '5G',
    swatchStyle: '#A4007A',
  },
  {
    id: '4g',
    label: '4G / 4GX',
    swatchStyle: '#008A00',
  },
];

// Telstra Our Coverage official ACMA-standard legend palette:
// 5G Magenta-Purple (#61004B / #A4007A / #D666BA) + 4G Green (#005400 / #008A00 / #5AC44D)
const TELSTRA_PALETTE = {
  fiveG: {
    good: '#61004B',
    moderate: '#A4007A',
    basic: '#D666BA',
  },
  fourG: {
    good: '#005400',
    moderate: '#008A00',
    basic: '#5AC44D',
  },
  none: '#E5E7EB',
};

export function CoverageMapScreen({
  onLaunchSiteInSimulator,
}: CoverageMapScreenProps) {
  const [selectedLayer, setSelectedLayer] = useState<CoverageLayer>('5g_4g');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSiteId, setSelectedSiteId] = useState<string>(
    COVERAGE_SITES[0].id,
  );
  const [hasFocusedSite, setHasFocusedSite] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  const is4gOnly = selectedLayer === '4g';
  const isCombined = selectedLayer === '5g_4g';

  const legendTiers = useMemo(() => {
    const tiers = [
      {
        category: 'Good' as const,
        threshold: '>= -95 dBm',
        fiveGColor: TELSTRA_PALETTE.fiveG.good,
        fourGColor: TELSTRA_PALETTE.fourG.good,
        description:
          'High-quality outdoor mobile experience across voice, streaming, and Dynamic 5G slicing.',
      },
      {
        category: 'Moderate' as const,
        threshold: '-105 to -95 dBm',
        fiveGColor: TELSTRA_PALETTE.fiveG.moderate,
        fourGColor: TELSTRA_PALETTE.fourG.moderate,
        description:
          'Stable outdoor footprint; roof-mounted Cradlepoint directional antenna recommended.',
      },
      {
        category: 'Basic' as const,
        threshold: '-115 to -105 dBm',
        fiveGColor: TELSTRA_PALETTE.fiveG.basic,
        fourGColor: TELSTRA_PALETTE.fourG.basic,
        description:
          'Edge-of-cell coverage; feasibility check required for Dynamic 5G Fixed Wireless.',
      },
      {
        category: 'No Coverage' as const,
        threshold: '< -115 dBm',
        fiveGColor: TELSTRA_PALETTE.none,
        fourGColor: TELSTRA_PALETTE.none,
        description: 'No or incidental predicted outdoor coverage for this layer.',
      },
    ];

    return tiers.map((t) => {
      let swatchBackground = t.fiveGColor;
      if (t.category === 'No Coverage') {
        swatchBackground = TELSTRA_PALETTE.none;
      } else if (isCombined) {
        swatchBackground = `linear-gradient(135deg, ${t.fiveGColor} 50%, ${t.fourGColor} 50%)`;
      } else if (is4gOnly) {
        swatchBackground = t.fourGColor;
      }
      return {
        ...t,
        swatchBackground,
      };
    });
  }, [is4gOnly, isCombined]);

  const filteredSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return COVERAGE_SITES;
    return COVERAGE_SITES.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.state.toLowerCase().includes(q) ||
        s.projectType.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const activeSite =
    COVERAGE_SITES.find((s) => s.id === selectedSiteId) ?? COVERAGE_SITES[0];
  const activeSignal = getSiteLayerSignal(activeSite, selectedLayer);

  const handleSelectSite = (siteId: string) => {
    setSelectedSiteId(siteId);
    setHasFocusedSite(true);
    setZoomLevel((prev) => (prev < 2.25 ? 2.35 : prev));
  };

  const handleResetView = () => {
    setZoomLevel(1);
    setHasFocusedSite(false);
  };

  const getCategorySwatchHex = (category: string) => {
    if (is4gOnly) {
      if (category === 'Good') return TELSTRA_PALETTE.fourG.good;
      if (category === 'Moderate') return TELSTRA_PALETTE.fourG.moderate;
      if (category === 'Basic') return TELSTRA_PALETTE.fourG.basic;
      return '#CBD5E1';
    }
    if (category === 'Good') return TELSTRA_PALETTE.fiveG.good;
    if (category === 'Moderate') return TELSTRA_PALETTE.fiveG.moderate;
    if (category === 'Basic') return TELSTRA_PALETTE.fiveG.basic;
    return '#CBD5E1';
  };

  const getCategorySwatchBackground = (category: string) => {
    if (category === 'No Coverage') return TELSTRA_PALETTE.none;
    if (isCombined) {
      if (category === 'Good') {
        return `linear-gradient(135deg, ${TELSTRA_PALETTE.fiveG.good} 50%, ${TELSTRA_PALETTE.fourG.good} 50%)`;
      }
      if (category === 'Moderate') {
        return `linear-gradient(135deg, ${TELSTRA_PALETTE.fiveG.moderate} 50%, ${TELSTRA_PALETTE.fourG.moderate} 50%)`;
      }
      return `linear-gradient(135deg, ${TELSTRA_PALETTE.fiveG.basic} 50%, ${TELSTRA_PALETTE.fourG.basic} 50%)`;
    }
    return getCategorySwatchHex(category);
  };

  // Compute smooth centered zoom translation toward activeSite.coordinates
  const panWeight = zoomLevel <= 1 ? 0 : Math.min(1, (zoomLevel - 1) / 0.75);
  const px = activeSite.coordinates.x / 1000;
  const py = activeSite.coordinates.y / 760;
  const txPct = (0.5 - px) * 100 * panWeight;
  const tyPct = (0.5 - py) * 100 * panWeight;
  const markerInvScale = 1 / Math.sqrt(zoomLevel);

  return (
    <section
      aria-label="Telstra Network Coverage Map"
      className="mx-auto w-full max-w-[1780px] px-4 py-5 sm:px-6 lg:px-8 space-y-5"
    >
      {/* Telstra Our Coverage Top Control Header */}
      <div className="rounded-2xl border border-[#DED5C5] bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0064D2]">
              Telstra Mobile Network · Our Coverage
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#0D2853] sm:text-[2rem]">
              Explore 5G Standalone &amp; 4G coverage across Australia
            </h2>
            <p className="mt-1.5 text-sm sm:text-base lg:text-[17px] text-[#4A433B] max-w-3xl">
              Select a construction precinct to zoom directly to its location
              and inspect predicted outdoor coverage using Telstra’s ACMA
              colour scale.
            </p>
          </div>

          {/* Technology Layer Switcher (Telstra Our Coverage style) */}
          <div
            role="group"
            aria-label="Outdoor coverage layers"
            className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#EDE5D6] border border-[#DED5C5]/80 p-1.5 shrink-0"
          >
            {LAYER_OPTIONS.map((layer) => {
              const isSelected = layer.id === selectedLayer;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setSelectedLayer(layer.id)}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm lg:text-[15px] font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2] ${
                    isSelected
                      ? 'bg-white text-[#0D2853] shadow-sm'
                      : 'text-[#4A433B] hover:text-[#1C1917]'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-sm shrink-0"
                    style={{ background: layer.swatchStyle }}
                    aria-hidden="true"
                  />
                  {layer.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Telstra Map Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left Rail: Location Search + Site List + Telstra Legend */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-[#DED5C5] bg-white p-4 shadow-xs">
            <label
              htmlFor="coverage-site-search"
              className="block text-sm sm:text-[15px] font-bold text-[#0D2853]"
            >
              Search a construction site, suburb, or city
            </label>
            <div className="relative mt-2">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#787065]"
                aria-hidden="true"
              />
              <input
                id="coverage-site-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Sydney, Melbourne, Perth..."
                className="w-full rounded-xl border border-[#D4C9B6] bg-[#FAF7F2] py-2.5 pl-9 pr-3 text-sm sm:text-base text-[#1C1917] placeholder:text-[#787065] focus:border-[#0064D2] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="mt-4 space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {filteredSites.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#5C554B]">
                  No matching sites found. Try &quot;Sydney&quot;, &quot;Perth&quot;, or
                  clear your search.
                </p>
              ) : (
                filteredSites.map((site) => {
                  const sig = getSiteLayerSignal(site, selectedLayer);
                  const isActive = site.id === activeSite.id;
                  return (
                    <button
                      key={site.id}
                      type="button"
                      onClick={() => handleSelectSite(site.id)}
                      aria-pressed={isActive && hasFocusedSite}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2] ${
                        isActive
                          ? 'border-[#355C96] bg-[#EEF4FB]'
                          : 'border-[#DED5C5] bg-white hover:border-[#B8AD9B]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm sm:text-[15px] font-bold text-[#1C1917] truncate">
                          {site.name}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-[#3D3730] whitespace-nowrap shrink-0">
                          <span
                            className="h-3 w-3 rounded-sm"
                            style={{
                              background: getCategorySwatchBackground(
                                sig.category,
                              ),
                            }}
                            aria-hidden="true"
                          />
                          {sig.category}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs sm:text-[13px] text-[#5C554B]">
                        {site.city}, {site.state} · {site.projectType}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Telstra Our Coverage Predicted Coverage Level Legend */}
          <div className="rounded-2xl border border-[#DED5C5] bg-white p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0D2853]">
                Predicted Coverage Level Legend
              </h3>
              <span className="text-xs font-semibold text-[#5C554B]">
                ACMA Standard
              </span>
            </div>

            {isCombined && (
              <div className="mt-2 flex items-center gap-3 text-xs font-semibold text-[#4A433B]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-xs"
                    style={{ backgroundColor: TELSTRA_PALETTE.fiveG.moderate }}
                  />
                  5G (Magenta)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-xs"
                    style={{ backgroundColor: TELSTRA_PALETTE.fourG.moderate }}
                  />
                  4G / 4GX (Green)
                </span>
              </div>
            )}

            <div className="mt-3 space-y-2.5">
              {legendTiers.map((item) => (
                <div key={item.category} className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 h-4 w-4 rounded-xs shrink-0 border border-[#C7BDAE]"
                    style={{ background: item.swatchBackground }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-bold text-[#1C1917]">
                        {item.category}
                      </span>
                      <span className="font-mono-tabular text-xs text-[#5C554B]">
                        {item.threshold}
                      </span>
                    </div>
                    <p className="text-xs sm:text-[13px] text-[#4A433B] leading-snug">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Center/Right Interactive Telstra Australian Map + Selected Site Card */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div
            data-testid="coverage-map-viewport"
            data-zoom={zoomLevel}
            data-selected-site={activeSite.id}
            data-marker-active={hasFocusedSite ? 'true' : 'false'}
            className="relative overflow-hidden rounded-2xl border border-[#D4C9B6] bg-[#E5DFD3]"
          >
            {/* Map Floating Top-Left Pill */}
            <div className="absolute left-4 top-4 z-10 flex items-center gap-2 rounded-xl border border-[#DED5C5] bg-white/95 px-3.5 py-2 shadow-sm">
              <Compass
                className="h-4 w-4 text-[#0064D2]"
                aria-hidden="true"
              />
              <span className="text-xs sm:text-sm font-bold text-[#0D2853]">
                {hasFocusedSite
                  ? `${activeSite.city.split(' ')[0]} · ${activeSite.name}`
                  : `Australia · ${LAYER_OPTIONS.find((l) => l.id === selectedLayer)?.label}`}
              </span>
            </div>

            {/* Map Floating Zoom Controls + Reset Australia View */}
            <div className="absolute right-4 top-4 z-10 flex items-center gap-1 rounded-xl border border-[#DED5C5] bg-white/95 p-1 shadow-sm">
              {zoomLevel > 1 && (
                <button
                  type="button"
                  onClick={handleResetView}
                  aria-label="Reset map to full Australia view"
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#0064D2] hover:bg-[#EEF4FB]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
              )}
              <button
                type="button"
                aria-label="Zoom out coverage map"
                onClick={() =>
                  setZoomLevel((z) => Math.max(1, Number((z - 0.35).toFixed(2))))
                }
                className="rounded-lg p-1.5 text-[#3D3730] hover:bg-[#F6F1E7]"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="px-1.5 font-mono-tabular text-xs font-semibold text-[#3D3730]">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in coverage map"
                onClick={() =>
                  setZoomLevel((z) => Math.min(3, Number((z + 0.35).toFixed(2))))
                }
                className="rounded-lg p-1.5 text-[#3D3730] hover:bg-[#F6F1E7]"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>

            {/* Australian Vector Map with Telstra Magenta-Purple 5G / Green 4G Layers */}
            <div className="h-[460px] w-full overflow-hidden sm:h-[560px] lg:h-[660px] xl:h-[700px]">
              <svg
                viewBox="0 0 1000 760"
                role="img"
                aria-label="Telstra Australian 5G and 4G network coverage map"
                className="h-full w-full transition-transform duration-500 ease-out"
                style={{
                  transformOrigin: '50% 50%',
                  transform: `scale(${zoomLevel}) translate(${txPct.toFixed(2)}%, ${tyPct.toFixed(2)}%)`,
                }}
              >
                <defs>
                  <pattern
                    id="telstra-map-grid"
                    width="44"
                    height="44"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 44 0 L 0 0 0 44"
                      fill="none"
                      stroke="rgba(13, 40, 83, 0.05)"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect width="1000" height="760" fill="url(#telstra-map-grid)" />

                {/* Mainland Australia + Tasmania */}
                <path
                  d="M 185 330 L 245 250 L 330 215 L 405 140 L 495 110 L 555 155 L 595 125 L 660 110 L 705 185 L 775 245 L 855 345 L 892 435 L 875 525 L 835 605 L 775 660 L 690 662 L 620 605 L 575 565 L 495 525 L 385 540 L 265 595 L 185 570 L 155 475 L 152 395 Z"
                  fill="#FDFBF7"
                  stroke="#C7BDAE"
                  strokeWidth="3"
                />
                <path
                  d="M 730 695 L 785 692 L 778 738 L 735 740 Z"
                  fill="#FDFBF7"
                  stroke="#C7BDAE"
                  strokeWidth="2.5"
                />

                {/* State borders & Highway Corridors */}
                <g stroke="#E5DDD0" strokeWidth="1.5" strokeDasharray="5 5">
                  <line x1="415" y1="145" x2="415" y2="535" />
                  <line x1="595" y1="130" x2="595" y2="575" />
                  <line x1="595" y1="385" x2="872" y2="385" />
                  <line x1="595" y1="535" x2="852" y2="535" />
                </g>

                <g
                  stroke="#ECE5D9"
                  strokeWidth="2.2"
                  fill="none"
                  strokeLinecap="round"
                >
                  <path d="M 868 408 Q 860 485 842 558 Q 805 615 752 656 Q 690 620 632 584" />
                  <path d="M 632 584 Q 440 530 175 525" />
                  <path d="M 632 584 Q 560 360 495 140" />
                </g>

                {/* State Labels */}
                <g
                  fill="#94A3B8"
                  fontSize="15"
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  opacity="0.65"
                >
                  <text x="275" y="390">WA</text>
                  <text x="490" y="270">NT</text>
                  <text x="495" y="455">SA</text>
                  <text x="720" y="300">QLD</text>
                  <text x="735" y="485">NSW</text>
                  <text x="725" y="615">VIC</text>
                </g>

                {/* 4G / 4GX Green Base Footprint (Strong on 4G and 5G & 4G, subtle under 5G-only) */}
                <g
                  fill={
                    is4gOnly || isCombined
                      ? 'rgba(0, 138, 0, 0.24)'
                      : 'rgba(0, 138, 0, 0.06)'
                  }
                >
                  <ellipse cx="835" cy="520" rx="78" ry="135" />
                  <ellipse cx="755" cy="645" rx="94" ry="44" />
                  <ellipse cx="860" cy="400" rx="60" ry="92" />
                  <ellipse cx="635" cy="575" rx="66" ry="48" />
                  <ellipse cx="188" cy="530" rx="52" ry="70" />
                  <ellipse cx="495" cy="142" rx="38" ry="25" />
                </g>

                {/* Coverage Concentric Plumes around Sites (Telstra Magenta-Purple 5G / Green 4G) */}
                {COVERAGE_SITES.map((site) => {
                  const sig = getSiteLayerSignal(site, selectedLayer);
                  const outerColor = is4gOnly
                    ? 'rgba(90, 196, 77, 0.36)'
                    : isCombined
                      ? 'rgba(0, 138, 0, 0.28)'
                      : sig.category === 'Good'
                        ? 'rgba(214, 102, 186, 0.36)'
                        : sig.category === 'Moderate'
                          ? 'rgba(214, 102, 186, 0.26)'
                          : 'rgba(203, 213, 225, 0.3)';
                  const coreColor = is4gOnly
                    ? sig.category === 'Good'
                      ? 'rgba(0, 84, 0, 0.62)'
                      : 'rgba(0, 138, 0, 0.56)'
                    : sig.category === 'Good'
                      ? 'rgba(97, 0, 75, 0.68)'
                      : sig.category === 'Moderate'
                        ? 'rgba(164, 0, 122, 0.62)'
                        : sig.category === 'Basic'
                          ? 'rgba(214, 102, 186, 0.65)'
                          : 'rgba(203, 213, 225, 0.5)';

                  return (
                    <g key={`plume-${site.id}`}>
                      <circle
                        cx={site.coordinates.x}
                        cy={site.coordinates.y}
                        r={is4gOnly || isCombined ? 54 : 40}
                        fill={outerColor}
                      />
                      <circle
                        cx={site.coordinates.x}
                        cy={site.coordinates.y}
                        r={is4gOnly ? 30 : 22}
                        fill={coreColor}
                      />
                    </g>
                  );
                })}

                {/* Clickable Site Nodes */}
                {COVERAGE_SITES.map((site) => {
                  const isActive = site.id === activeSite.id;
                  const sig = getSiteLayerSignal(site, selectedLayer);
                  const pinFill = getCategorySwatchHex(sig.category);
                  return (
                    <g
                      key={site.id}
                      className="cursor-pointer"
                      onClick={() => handleSelectSite(site.id)}
                    >
                      <circle
                        cx={site.coordinates.x}
                        cy={site.coordinates.y}
                        r={isActive ? 8.5 * markerInvScale : 6.5 * markerInvScale}
                        fill={pinFill}
                        stroke="#FFFFFF"
                        strokeWidth={2.2 * markerInvScale}
                      />
                      <text
                        x={
                          site.id === 'toowoomba-reg'
                            ? site.coordinates.x - 13 * markerInvScale
                            : site.coordinates.x + 13 * markerInvScale
                        }
                        y={site.coordinates.y + 4 * markerInvScale}
                        textAnchor={
                          site.id === 'toowoomba-reg' ? 'end' : 'start'
                        }
                        fill="#0D2853"
                        fontSize={13 * markerInvScale}
                        fontWeight={isActive ? '700' : '600'}
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {site.city.split(' ')[0]}
                      </text>
                    </g>
                  );
                })}

                {/* Telstra-Themed Drop-Pin Marker added on selected site */}
                <g
                  data-testid="selected-site-marker"
                  transform={`translate(${activeSite.coordinates.x}, ${activeSite.coordinates.y}) scale(${markerInvScale})`}
                  className="pointer-events-none"
                >
                  {/* Concentric Telstra Blue + Coral Orange target rings */}
                  <circle
                    cx={0}
                    cy={0}
                    r={hasFocusedSite ? 26 : 18}
                    fill="rgba(0, 100, 210, 0.14)"
                    stroke="#0064D2"
                    strokeWidth="2"
                  />
                  <circle
                    cx={0}
                    cy={0}
                    r={hasFocusedSite ? 16 : 12}
                    fill="rgba(242, 91, 67, 0.16)"
                    stroke="#F25B43"
                    strokeWidth="2.2"
                  />

                  {/* Telstra Blue & Coral Teardrop Location Pin */}
                  <path
                    d="M 0 -2 C -10 -15 -14 -24 -14 -31 A 14 14 0 1 1 14 -31 C 14 -24 10 -15 0 -2 Z"
                    fill="#0064D2"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                  />
                  <circle cx={0} cy={-31} r={6} fill="#F25B43" stroke="#FFFFFF" strokeWidth="1.8" />

                  {/* Floating Precinct Callout Badge when zoomed to selected site */}
                  {hasFocusedSite && (() => {
                    const badgeW = Math.max(196, activeSite.name.length * 6.9 + 24);
                    return (
                      <g transform="translate(0, -56)">
                        <rect
                          x={-badgeW / 2}
                          y={-18}
                          width={badgeW}
                          height={24}
                          rx={7}
                          fill="#0D2853"
                          stroke="#F25B43"
                          strokeWidth="1.5"
                        />
                        <text
                          x={0}
                          y={-2}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="11"
                          fontWeight="700"
                          fontFamily="Plus Jakarta Sans, sans-serif"
                        >
                          {activeSite.name}
                        </text>
                      </g>
                    );
                  })()}
                </g>
              </svg>
            </div>
          </div>

          {/* Selected Site Predicted Experience & Cradlepoint Feasibility Card */}
          <div className="rounded-2xl border border-[#DED5C5] bg-white p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <MapPin
                    className="h-5 w-5 text-[#C8522E]"
                    aria-hidden="true"
                  />
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0D2853]">
                    {activeSite.name}
                  </h3>
                  <span className="inline-flex items-center gap-1.5 text-sm sm:text-[15px] font-bold text-[#2E2924] whitespace-nowrap">
                    <span
                      className="h-3 w-3 rounded-xs"
                      style={{
                        background: getCategorySwatchBackground(
                          activeSignal.category,
                        ),
                      }}
                      aria-hidden="true"
                    />
                    {activeSignal.category} ({activeSignal.dbm} dBm)
                  </span>
                </div>
                <p className="mt-1 text-sm sm:text-[15px] text-[#5C554B] font-mono-tabular">
                  {activeSite.city}, {activeSite.state} ·{' '}
                  {activeSite.latLngLabel} · {activeSite.projectType}
                </p>
                <p className="mt-2.5 text-base lg:text-[17px] text-[#3D3730] leading-relaxed">
                  {activeSite.notes}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onLaunchSiteInSimulator}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0064D2] px-4 py-2.5 text-sm sm:text-[15px] font-semibold text-white hover:bg-[#0D2853] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2]"
                >
                  Open in Living Site
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#EAE2D3] pt-4 sm:grid-cols-3 text-sm sm:text-[15px]">
              <div>
                <p className="text-[#5C554B]">Dynamic 5G Mobilisation</p>
                <p className="mt-1 font-semibold text-[#1C1917] flex items-center gap-1.5">
                  <Radio
                    className="h-4 w-4 text-[#A4007A]"
                    aria-hidden="true"
                  />
                  {activeSite.leadTimeDynamic5g}
                </p>
                <p className="mt-0.5 text-xs sm:text-sm text-[#5C554B]">
                  vs Fixed Fibre: {activeSite.leadTimeFibre}
                </p>
              </div>
              <div>
                <p className="text-[#5C554B]">Fixed Wireless Gateway</p>
                <p className="mt-1 font-semibold text-[#1C1917] flex items-start gap-1.5">
                  <Router
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#0064D2]"
                    aria-hidden="true"
                  />
                  <span>{activeSite.gatewayHardware}</span>
                </p>
              </div>
              <div>
                <p className="text-[#5C554B]">Recommended Slice</p>
                <p className="mt-1 font-semibold text-[#1C1917] flex items-start gap-1.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#008A00]"
                    aria-hidden="true"
                  />
                  <span>{activeSite.recommendedSlice}</span>
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#FAF7F2] border border-[#EAE2D3] px-3.5 py-2.5 text-xs sm:text-sm text-[#4A433B]">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-[#5C554B]"
                aria-hidden="true"
              />
              <p>
                Maps display predicted outdoor coverage only under ACMA industry
                standards. Formal site feasibility checks validate 5G Standalone
                slicing and Cradlepoint Fixed Wireless placement prior to
                mobilisation.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
