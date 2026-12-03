import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Construction,
  Cpu,
  Glasses,
  HardHat,
  Layers,
  Plane,
  Power,
  Radio,
  Receipt,
  Router,
  ShieldCheck,
  Smartphone,
  Video,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useState } from 'react';
import {
  PRIORITY_CHOICES,
  SITE_TOKENS,
} from '../data/constructionData';
import { getWorkloadFeedInspectorData } from '../logic/networkSimulation';
import {
  PriorityChoiceId,
  SimulationSnapshot,
  SiteTokenId,
} from '../types/simulation';
import { PerformanceDocketModal } from './PerformanceDocketModal';
import { PriorityFeedModal } from './PriorityFeedModal';
import { SiteTrafficCanvas } from './SiteTrafficCanvas';

interface LivingSiteSimulatorProps {
  activeTokens: SiteTokenId[];
  onToggleToken: (tokenId: SiteTokenId) => void;
  dynamic5gActive: boolean;
  onToggleDynamic5g: (active: boolean) => void;
  selectedPriority: PriorityChoiceId;
  onSelectPriority: (priorityId: PriorityChoiceId) => void;
  fibreCutActive: boolean;
  onToggleFibreCut: (cut: boolean) => void;
  snapshot: SimulationSnapshot;
  onOpenCoverage: () => void;
  onOpenAbout: () => void;
}

function TokenIcon({
  tokenId,
  className,
}: {
  tokenId: SiteTokenId;
  className?: string;
}) {
  switch (tokenId) {
    case 'ai_camera':
      return <Camera className={className} aria-hidden="true" />;
    case 'teams_video':
      return <Video className={className} aria-hidden="true" />;
    case 'ar_bim':
      return <Glasses className={className} aria-hidden="true" />;
    case 'wearables':
      return <HardHat className={className} aria-hidden="true" />;
    case 'drone':
      return <Plane className={className} aria-hidden="true" />;
    case 'iot_sensors':
      return <Cpu className={className} aria-hidden="true" />;
    case 'site_office':
      return <Wifi className={className} aria-hidden="true" />;
    case 'autonomous_crane':
      return <Construction className={className} aria-hidden="true" />;
  }
}

function PriorityIcon({
  priorityId,
  className,
}: {
  priorityId: PriorityChoiceId;
  className?: string;
}) {
  switch (priorityId) {
    case 'safety':
      return <HardHat className={className} aria-hidden="true" />;
    case 'operations':
      return <Video className={className} aria-hidden="true" />;
    case 'digital':
      return <Glasses className={className} aria-hidden="true" />;
    case 'inspection':
      return <Plane className={className} aria-hidden="true" />;
  }
}

export function LivingSiteSimulator({
  activeTokens,
  onToggleToken,
  dynamic5gActive,
  onToggleDynamic5g,
  selectedPriority,
  onSelectPriority,
  fibreCutActive,
  onToggleFibreCut,
  snapshot,
  onOpenCoverage,
  onOpenAbout,
}: LivingSiteSimulatorProps) {
  const [protectAllEasterEgg, setProtectAllEasterEgg] = useState(false);
  const [showWorkloadsDeck, setShowWorkloadsDeck] = useState(true);
  const [showPerformanceDocket, setShowPerformanceDocket] = useState(false);
  const [showFeedModal, setShowFeedModal] = useState(false);

  const activeChoiceObj =
    PRIORITY_CHOICES.find((c) => c.id === selectedPriority) ??
    PRIORITY_CHOICES[0];
  const activeFeedData = getWorkloadFeedInspectorData(snapshot, selectedPriority);

  const handleSelectPriority = (id: PriorityChoiceId) => {
    setProtectAllEasterEgg(false);
    onSelectPriority(id);
  };

  const getStatusBadgeClasses = (status: string) => {
    switch (status) {
      case 'Guaranteed':
        return 'text-[#0064D2] font-bold';
      case 'Smooth':
      case 'Fast':
      case 'Stable':
        return 'text-emerald-700 font-bold';
      case 'Adjusted':
        return 'text-[#C8522E] font-semibold';
      case 'Slow':
      case 'Delayed':
        return 'text-[#C8522E] font-bold';
      case 'Unstable':
        return 'text-amber-700 font-bold';
      default:
        return 'text-[#5C554B]';
    }
  };

  const getBarColor = (status: string, isDynamicView: boolean) => {
    if (isDynamicView) {
      if (status === 'Guaranteed') return 'bg-[#0064D2]';
      if (status === 'Smooth' || status === 'Fast') return 'bg-[#56C2FA]';
      if (status === 'Adjusted') return 'bg-[#F25B43]';
      if (status === 'Delayed') return 'bg-[#C8522E]';
      return 'bg-emerald-500';
    }
    if (status === 'Slow') return 'bg-[#F25B43]';
    if (status === 'Unstable' || status === 'Delayed') return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  return (
    <section
      id="living-site-simulator"
      aria-label="Interactive Living Site Network Simulation"
      className="mx-auto w-full max-w-[1780px] px-4 py-4 sm:px-6 lg:px-8 space-y-5"
    >
      {/* Full-Width Panoramic Network Traffic Simulation */}
      <div className="rounded-2xl border border-[#DED5C5] bg-white p-4 sm:p-6 shadow-xs">
        <div className="border-b border-[#EAE2D3] pb-3.5">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <h2 className="font-display text-2xl font-bold text-[#0D2853] sm:text-[1.85rem] lg:text-[2rem]">
              Live Construction Site Network Traffic
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-sm sm:text-base text-[#5C554B]">
              <span
                data-testid="stage-timeframe"
                className="font-semibold text-[#C8522E] tabular-nums"
              >
                {snapshot.stage.timelineLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span
                data-testid="worker-count"
                className="tabular-nums font-semibold text-[#0064D2]"
              >
                {snapshot.stage.workerCount} workers on site
              </span>
              <span aria-hidden="true">·</span>
              <span
                data-testid="active-ue-count"
                className="tabular-nums font-semibold text-[#0064D2]"
              >
                {snapshot.activeUeCount} active UEs on site
              </span>
            </div>
          </div>
          <p className="mt-1.5 text-sm sm:text-base lg:text-[17px] text-[#4A433B] w-full leading-snug">
            {snapshot.stage.siteContext} Fixed infrastructure routes via the{' '}
            <strong className="font-semibold text-[#1C1917]">
              Cradlepoint 5G gateway
            </strong>
            , while worker BYOD phones, field tablets, and drone UEs connect
            directly to the{' '}
            <strong className="font-semibold text-[#1C1917]">
              Telstra 5G cell tower
            </strong>
            .
          </p>
        </div>

        {/* Expanded Full-Width Panoramic Canvas */}
        <div className="mt-3.5 space-y-4">
          <SiteTrafficCanvas snapshot={snapshot} />

          {/* Consequence Status Banner */}
          <div
            role="status"
            aria-live="polite"
            className={`flex min-h-[78px] flex-col gap-3 rounded-xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
              snapshot.safetyAlertStatus === 'delayed' ||
              snapshot.safetyAlertStatus === 'degraded_tradeoff'
                ? 'border-[#C8522E]/40 bg-[#FDF1EC] text-[#5F1D0E]'
                : snapshot.safetyAlertStatus === 'protected'
                  ? 'border-[#355C96]/35 bg-[#EEF4FB] text-[#0D2853]'
                  : 'border-[#DED5C5] bg-[#FAF7F2] text-[#1C1917]'
            }`}
          >
            <div className="flex items-start gap-3">
              {snapshot.safetyAlertStatus === 'delayed' ||
              snapshot.safetyAlertStatus === 'degraded_tradeoff' ? (
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#C8522E]"
                  aria-hidden="true"
                />
              ) : (
                <ShieldCheck
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#0064D2]"
                  aria-hidden="true"
                />
              )}
              <div>
                <p className="text-base sm:text-lg font-bold">
                  {snapshot.safetyAlertMessage}
                </p>
                <p className="mt-0.5 text-sm sm:text-[15px] opacity-85">
                  {snapshot.stage.id === 'handover'
                    ? 'Cradlepoint Fixed Wireless stays active as post-completion resilient backup.'
                    : snapshot.dynamic5gActive
                      ? activeChoiceObj.honestTradeoff
                      : snapshot.intraDeviceContention
                        ? '1 shared Cradlepoint PDU session: heavy CCTV uplink (30 Mbps) competes directly with Teams & Office intra-device before even hitting the cell.'
                        : 'Best-effort contention: 1 shared PDU carries burst uploads alongside safety & video streams.'}
                </p>
              </div>
            </div>

            {snapshot.stage.id === 'storm' && (
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  data-testid="open-feed-modal-btn"
                  onClick={() => setShowFeedModal(true)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-xs sm:text-sm lg:text-[15px] font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2] ${
                    activeFeedData.visualState === 'degraded'
                      ? 'bg-[#C8522E] text-white hover:bg-[#A63E1E]'
                      : 'border border-[#0064D2] bg-white text-[#0064D2] hover:bg-[#EDF3FC]'
                  }`}
                >
                  {selectedPriority === 'safety' && (
                    <Camera className="h-4 w-4" aria-hidden="true" />
                  )}
                  {selectedPriority === 'operations' && (
                    <Video className="h-4 w-4" aria-hidden="true" />
                  )}
                  {selectedPriority === 'digital' && (
                    <Glasses className="h-4 w-4" aria-hidden="true" />
                  )}
                  {selectedPriority === 'inspection' && (
                    <Plane className="h-4 w-4" aria-hidden="true" />
                  )}
                  {activeFeedData.buttonLabel}
                </button>
              </div>
            )}

            {snapshot.stage.id === 'handover' && (
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  data-testid="open-docket-btn"
                  onClick={() => setShowPerformanceDocket(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#0064D2] bg-white px-4 py-2.5 text-xs sm:text-sm lg:text-[15px] font-bold text-[#0064D2] hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2]"
                >
                  <Receipt className="h-4 w-4" aria-hidden="true" />
                  Performance Docket
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFibreCut(!fibreCutActive)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-xs sm:text-sm lg:text-[15px] font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2] ${
                    fibreCutActive
                      ? 'bg-[#0D2853] text-white hover:bg-[#0064D2]'
                      : 'bg-[#C8522E] text-white hover:bg-[#A63E1E]'
                  }`}
                >
                  <WifiOff className="h-4 w-4" aria-hidden="true" />
                  {fibreCutActive
                    ? 'Restore Street Fibre'
                    : 'Simulate Fibre Cut'}
                </button>
              </div>
            )}
          </div>

          {/* Site Technology Tokens & Ingress Topology Deck */}
          <div className="rounded-xl border border-[#DED5C5] bg-[#FAF7F2] p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#0D2853]">
                  Site Workloads &amp; Radio Connection Paths
                </h3>
                <p className="text-sm sm:text-[15px] text-[#4A433B]">
                  Toggle active workloads across Cradlepoint Fixed Wireless and
                  direct-to-tower worker UEs.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
                <div className="text-left sm:text-right">
                  <div className="font-mono-tabular text-sm sm:text-[15px] font-bold text-[#0D2853] flex flex-wrap items-center gap-x-2.5 gap-y-0.5 sm:justify-end">
                    <span>
                      ↑ {snapshot.totalUploadMbps} /{' '}
                      {snapshot.uploadCapacityMbps} Mbps UL
                    </span>
                    <span className="text-[#C7BDAE]" aria-hidden="true">
                      |
                    </span>
                    <span>
                      ↓ {snapshot.totalDownloadMbps} /{' '}
                      {snapshot.downloadCapacityMbps} Mbps DL
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#5C554B]">
                    {snapshot.isStormOverloaded
                      ? 'Peak uplink contention'
                      : 'Normal operating load'}{' '}
                    · {snapshot.activeTokens.length} active
                  </p>
                </div>

                <div className="w-24 h-2.5 rounded-full bg-[#E6DDD0] overflow-hidden hidden sm:block">
                  <div
                    className={`h-full transition-all duration-300 ${
                      snapshot.isStormOverloaded && !snapshot.dynamic5gActive
                        ? 'bg-[#F25B43]'
                        : snapshot.dynamic5gActive
                          ? 'bg-[#0064D2]'
                          : 'bg-[#56C2FA]'
                    }`}
                    style={{
                      width: `${Math.min(100, Math.round(snapshot.congestionRatio * 82))}%`,
                    }}
                  />
                </div>

                <button
                  type="button"
                  data-testid="toggle-workloads-btn"
                  aria-expanded={showWorkloadsDeck}
                  aria-controls="workloads-deck-grid"
                  onClick={() => setShowWorkloadsDeck((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4C9B6] bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#0D2853] hover:border-[#355C96] hover:bg-[#EEF4FB] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2]"
                >
                  {showWorkloadsDeck ? (
                    <>
                      Hide workloads
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      Show workloads ({SITE_TOKENS.length})
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {showWorkloadsDeck && (
              <div
                id="workloads-deck-grid"
                className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
              >
                {SITE_TOKENS.map((token) => {
                  const isEnabled = activeTokens.includes(token.id);
                  const liveWorkload = snapshot.workloads.find(
                    (w) => w.tokenId === token.id,
                  );
                  const isProtected = Boolean(
                    dynamic5gActive && liveWorkload?.isProtected,
                  );
                  const isDirectUe = token.connectionPath === 'direct_ue';
                  const displayUp = liveWorkload
                    ? liveWorkload.uploadMbps
                    : token.uploadMbps;
                  const displayDown = liveWorkload
                    ? liveWorkload.downloadMbps
                    : token.downloadMbps;

                  return (
                    <button
                      key={token.id}
                      type="button"
                      onClick={() => onToggleToken(token.id)}
                      aria-pressed={isEnabled}
                      className={`flex flex-col justify-between rounded-xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2] ${
                        isEnabled
                          ? isProtected
                            ? 'border-[#355C96] bg-[#EEF4FB] text-[#1C1917]'
                            : 'border-[#D4C9B6] bg-white text-[#1C1917] hover:border-[#355C96]'
                          : 'border-[#E2D9C9] bg-[#EFE8DA]/75 text-[#5C554B] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${
                            isEnabled
                              ? isProtected
                                ? 'bg-[#0D2853] text-white'
                                : isDirectUe
                                  ? 'bg-[#FCEBE4] text-[#C8522E]'
                                  : 'bg-[#E9EFF8] text-[#0D2853]'
                              : 'bg-[#E2D9C9] text-[#787065]'
                          }`}
                        >
                          <TokenIcon tokenId={token.id} className="h-4 w-4" />
                        </span>
                        <span
                          className={`text-xs sm:text-sm font-bold whitespace-nowrap ${
                            isEnabled
                              ? isProtected
                                ? 'text-[#0064D2]'
                                : 'text-emerald-700'
                              : 'text-[#787065]'
                          }`}
                        >
                          {isEnabled
                            ? isProtected
                              ? 'Protected'
                              : 'Active'
                            : 'Off'}
                        </span>
                      </div>

                      <div className="mt-2.5">
                        <div className="text-sm sm:text-[15px] font-bold leading-snug">
                          {token.label}
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-1.5 text-xs sm:text-[13px] text-[#5C554B]">
                          <span className="flex items-center gap-1 min-w-0">
                            {isDirectUe ? (
                              <Smartphone
                                className="h-3.5 w-3.5 text-[#C8522E] shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <Router
                                className="h-3.5 w-3.5 text-[#0064D2] shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <span className="truncate">
                              {token.connectionLabel}
                            </span>
                          </span>
                          <span className="font-mono-tabular shrink-0 font-semibold text-[#3D3730]">
                            ↑{displayUp} ↓{displayDown} Mbps
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Infographic Signature Section: "See the difference" */}
      <div className="rounded-2xl border border-[#DED5C5] bg-white p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-[#EAE2D3] pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0D2853] sm:text-[1.85rem] lg:text-[2rem]">
              See the difference
            </h2>
            <p className="mt-1 text-base lg:text-[17px] text-[#4A433B]">
              When demand is high, Dynamic 5G keeps your critical applications
              running.
            </p>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onOpenCoverage}
              className="text-sm sm:text-[15px] font-semibold text-[#0064D2] hover:underline whitespace-nowrap shrink-0"
            >
              Check site 5G SA coverage →
            </button>
            <button
              type="button"
              onClick={onOpenAbout}
              className="text-sm sm:text-[15px] font-semibold text-[#C8522E] hover:underline whitespace-nowrap shrink-0"
            >
              How Dynamic 5G works →
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
          {/* Column 1: Without Prioritisation */}
          <div className="lg:col-span-4 rounded-xl border border-[#DED5C5] bg-[#FAF7F2] p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#1C1917]">
                  Without prioritisation
                </h3>
                <span className="text-xs sm:text-sm font-bold text-[#C8522E]">
                  {snapshot.intraDeviceContention
                    ? '1 Shared PDU · Contention'
                    : snapshot.isStormOverloaded
                      ? '1 Shared PDU · Overloaded'
                      : '1 Shared PDU · Best effort'}
                </span>
              </div>

              <div className="mt-4 space-y-4">
                {SITE_TOKENS.slice(0, 5).map((token) => {
                  const item = snapshot.workloads.find(
                    (w) => w.tokenId === token.id,
                  );
                  const statusLabel = item ? item.baselineStatus : 'Standby';
                  const pct = item ? item.baselinePercent : 0;
                  return (
                    <div key={token.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm sm:text-[15px]">
                        <span className="font-semibold text-[#2E2924] flex items-center gap-1.5 min-w-0">
                          <TokenIcon
                            tokenId={token.id}
                            className="h-4 w-4 text-[#5C554B] shrink-0"
                          />
                          <span className="truncate">{token.shortLabel}</span>
                        </span>
                        <span className="flex items-center gap-1.5 font-mono-tabular text-xs sm:text-[13px] shrink-0">
                          <span className="text-[#5C554B]">
                            {item
                              ? `↑${item.baselineUploadMbps} ↓${item.baselineDownloadMbps} Mbps`
                              : '—'}
                          </span>
                          <span
                            className={`tabular-nums ${getStatusBadgeClasses(statusLabel)}`}
                          >
                            {statusLabel}
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#E6DDD0] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${getBarColor(statusLabel, false)}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="mt-4 pt-3 border-t border-[#E2D9C9] text-xs sm:text-sm text-[#5C554B]">
              Without a slice, Cradlepoint apps (CCTV, Teams, Office) share 1 PDU
              session and compete intra-device before hitting the cell.
            </p>
          </div>

          {/* Column 2: You choose what to prioritise */}
          <div className="lg:col-span-4 rounded-xl border border-[#B8CBE3] bg-[#F2F6FC] p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#0D2853]">
                  You choose what to prioritise
                </h3>
                <button
                  type="button"
                  onClick={() => setProtectAllEasterEgg((v) => !v)}
                  className="text-xs sm:text-sm font-semibold text-[#5C554B] hover:text-[#1C1917] underline whitespace-nowrap shrink-0"
                >
                  Protect all?
                </button>
              </div>

              {protectAllEasterEgg && (
                <div
                  role="note"
                  className="mt-2.5 rounded-lg border border-[#F25B43]/50 bg-[#FFF4F1] px-3.5 py-2.5 text-xs sm:text-sm text-[#6B1D12]"
                >
                  <span className="font-bold">
                    When everything&apos;s on one slice, nothing is prioritised.
                  </span>{' '}
                  Pick one priority to protect today—multi-slice is on the
                  roadmap and will be released soon.
                </div>
              )}

              <div className="mt-3 space-y-2.5">
                {PRIORITY_CHOICES.map((choice) => {
                  const isChosen = choice.id === selectedPriority;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => handleSelectPriority(choice.id)}
                      aria-pressed={isChosen}
                      className={`w-full rounded-xl border px-3.5 py-3 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2] ${
                        isChosen
                          ? 'border-[#0D2853] bg-[#0D2853] text-white shadow-sm'
                          : 'border-[#DED5C5] bg-white text-[#1C1917] hover:border-[#0064D2]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="flex items-center gap-2 text-sm sm:text-[15px] font-bold leading-snug">
                          <PriorityIcon
                            priorityId={choice.id}
                            className={`h-4 w-4 shrink-0 ${isChosen ? 'text-[#F6B092]' : 'text-[#0064D2]'}`}
                          />
                          {choice.label}
                        </span>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                            isChosen ? 'text-[#56C2FA]' : 'text-[#5C554B]'
                          }`}
                        >
                          {choice.truthLayer === 'today'
                            ? 'Available today'
                            : 'Vision demo'}
                        </span>
                      </div>
                      <p
                        className={`mt-1 text-xs sm:text-[13px] leading-snug ${
                          isChosen ? 'text-[#E2ECFA]' : 'text-[#5C554B]'
                        }`}
                      >
                        {choice.productTruthNote}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Activate Traffic Steering Lever */}
            <div className="mt-4 pt-3 border-t border-[#C8D7EC]">
              <button
                type="button"
                data-testid="traffic-steering-btn"
                onClick={() => onToggleDynamic5g(!dynamic5gActive)}
                aria-pressed={dynamic5gActive}
                className={`flex w-full items-center justify-center gap-2 rounded-full px-4 py-3.5 text-sm sm:text-base font-bold whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2] ${
                  dynamic5gActive
                    ? 'bg-[#0064D2] text-white hover:bg-[#0D2853] shadow-sm'
                    : 'bg-[#C8522E] text-white hover:bg-[#A63E1E] shadow-sm'
                }`}
              >
                <Power className="h-4 w-4 shrink-0" aria-hidden="true" />
                {dynamic5gActive
                  ? 'Traffic Steering Active · Reset'
                  : 'Activate Traffic Steering'}
                {!dynamic5gActive && (
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Column 3: With Dynamic 5G */}
          <div className="lg:col-span-4 rounded-xl border border-[#DED5C5] bg-white p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#0D2853]">
                  With Dynamic 5G
                </h3>
                <span
                  className={`text-xs sm:text-sm font-bold ${
                    dynamic5gActive ? 'text-emerald-700' : 'text-[#787065]'
                  }`}
                >
                  {dynamic5gActive
                    ? 'Critical apps protected'
                    : 'Standby · Activate steering'}
                </span>
              </div>

              <div className="mt-4 space-y-3.5">
                {SITE_TOKENS.slice(0, 5).map((token) => {
                  const item = snapshot.workloads.find(
                    (w) => w.tokenId === token.id,
                  );
                  const pct = item
                    ? dynamic5gActive
                      ? item.slicedPercent
                      : item.baselinePercent
                    : 0;
                  const statusText = item
                    ? dynamic5gActive
                      ? item.slicedStatus
                      : item.baselineStatus
                    : 'Standby';
                  return (
                    <div key={token.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm sm:text-[15px]">
                        <span className="flex items-center gap-1.5 font-semibold text-[#2E2924] min-w-0">
                          <TokenIcon
                            tokenId={token.id}
                            className="h-4 w-4 text-[#0064D2] shrink-0"
                          />
                          <span className="truncate">{token.shortLabel}</span>
                          {item?.isProtected && dynamic5gActive && (
                            <CheckCircle2
                              className="h-3.5 w-3.5 text-[#0064D2] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                        <span className="flex items-center gap-1.5 font-mono-tabular text-xs sm:text-[13px] shrink-0">
                          <span className="text-[#5C554B]">
                            {item
                              ? `↑${item.uploadMbps} ↓${item.downloadMbps}M·${item.latencyMs}ms`
                              : '—'}
                          </span>
                          <span className={getStatusBadgeClasses(statusText)}>
                            {statusText}
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#EFE8DA] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${getBarColor(statusText, dynamic5gActive)}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      {dynamic5gActive && item?.pduLabel && (
                        <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono-tabular text-[#5C554B]">
                          <span>{item.pduLabel}</span>
                          <span>
                            {item.isProtected
                              ? 'SLA Floor'
                              : 'Best-Effort PDU'}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#EAE2D3] flex items-center justify-between gap-2 text-xs sm:text-sm">
              <span className="text-[#4A433B] flex items-center gap-1.5">
                <Radio
                  className="h-4 w-4 text-[#F25B43] shrink-0"
                  aria-hidden="true"
                />
                {dynamic5gActive
                  ? `Committed floor active (↑${snapshot.committedUploadMbps} / ↓${snapshot.committedDownloadMbps} Mbps)`
                  : 'Activate Traffic Steering to separate traffic'}
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-[#0064D2] shrink-0">
                <Layers className="h-4 w-4" aria-hidden="true" />
                5G SA
              </span>
            </div>
          </div>
        </div>
      </div>
      <PerformanceDocketModal
        isOpen={showPerformanceDocket}
        onClose={() => setShowPerformanceDocket(false)}
        snapshot={snapshot}
        onOpenCoverage={onOpenCoverage}
      />
      <PriorityFeedModal
        isOpen={showFeedModal && snapshot.stage.id === 'storm'}
        onClose={() => setShowFeedModal(false)}
        snapshot={snapshot}
        onToggleDynamic5g={onToggleDynamic5g}
        onSelectPriority={onSelectPriority}
      />
    </section>
  );
}
