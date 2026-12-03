import {
  CheckCircle2,
  FileText,
  MapPin,
  Receipt,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect } from 'react';
import {
  HOURLY_PROOF_BASELINE,
  PRIORITY_CHOICES,
} from '../data/constructionData';
import { computePayForPerformanceSummary } from '../logic/networkSimulation';
import { SimulationSnapshot } from '../types/simulation';

interface PerformanceDocketModalProps {
  isOpen: boolean;
  onClose: () => void;
  snapshot: SimulationSnapshot;
  onOpenCoverage: () => void;
}

export function PerformanceDocketModal({
  isOpen,
  onClose,
  snapshot,
  onOpenCoverage,
}: PerformanceDocketModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const summary = computePayForPerformanceSummary(HOURLY_PROOF_BASELINE);
  const activePriority =
    PRIORITY_CHOICES.find((p) => p.id === snapshot.selectedPriority) ??
    PRIORITY_CHOICES[0];

  const handleCheckCoverage = () => {
    onClose();
    onOpenCoverage();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B172A]/65 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="performance-docket-title"
        data-testid="performance-docket-modal"
        className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#DED5C5] bg-white shadow-2xl"
      >
        {/* Top Telstra Brand Docket Header */}
        <div className="telstra-hero-gradient px-6 py-5 text-white flex items-start justify-between gap-4 border-b-2 border-[#C8522E]/60">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 border border-white/25 shrink-0">
              <Receipt className="h-5 w-5 text-[#F6B092]" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-widest text-[#F6B092]">
                Telstra Dynamic 5G · Site Performance Docket
              </p>
              <h2
                id="performance-docket-title"
                className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold text-white"
              >
                Northside Hospital Greenfield
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-blue-100">
                Handover &amp; Resilience Summary · Cradlepoint 5G Fixed
                Wireless + Direct UEs
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Performance Docket"
            data-testid="close-docket-btn"
            className="rounded-lg p-2 text-blue-100 hover:bg-white/15 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Receipt Body */}
        <div className="p-6 space-y-5">
          {/* Site Decision & Speed Readout */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#DED5C5] bg-[#FAF7F2] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#5C554B]">
                Slice Architecture &amp; Decision
              </p>
              <p className="mt-1 font-display text-base font-bold text-[#0D2853]">
                {!snapshot.dynamic5gActive
                  ? 'Single Shared PDU Session'
                  : snapshot.sliceArchitecture === 'multi_slice'
                    ? 'Multi-Slice Site (Concurrent S-NSSAI)'
                    : `Single Slice · ${activePriority.label}`}
              </p>
              <p className="mt-1 text-xs text-[#4A433B] leading-relaxed">
                {snapshot.fibreCutActive
                  ? snapshot.dynamic5gActive
                    ? 'Street fibre cut active — Dynamic 5G wireless backup holding steady.'
                    : 'Street fibre cut active — 5G best-effort failover active; activate Dynamic 5G for SLA resilience.'
                  : 'Primary street fibre online; Cradlepoint Dynamic 5G slice standing by as failover.'}
              </p>
            </div>

            <div className="rounded-xl border border-[#B8CBE3] bg-[#F2F6FC] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0064D2]">
                Assurance &amp; Live Throughput
              </p>
              <div className="mt-1.5 font-mono-tabular text-base font-extrabold text-[#0D2853]">
                ↑ {snapshot.totalUploadMbps} Mbps UL · ↓{' '}
                {snapshot.totalDownloadMbps} Mbps DL
              </div>
              <p className="mt-1 text-xs text-[#4A433B]">
                {!snapshot.dynamic5gActive
                  ? 'Best-effort single PDU (activate Traffic Steering to isolate lanes)'
                  : snapshot.slaMode === 'isolation_only'
                    ? 'Pure PDU slice isolation active — zero intra-device contention, no hourly SLA fee applies.'
                    : `Committed SLA floor active: ↑${snapshot.committedUploadMbps} / ↓${snapshot.committedDownloadMbps} Mbps`}
              </p>
            </div>
          </div>

          {snapshot.dynamic5gActive && snapshot.sliceArchitecture === 'multi_slice' && (
            <div
              data-testid="docket-multi-slice-strip"
              className="rounded-xl border border-[#DED5C5] bg-[#FAF7F2] p-3.5"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0D2853]">
                Active Concurrent Site Slices
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {snapshot.activeSlices.map((slice) => (
                  <div
                    key={slice.id}
                    className="rounded-lg border border-[#DED5C5] bg-white px-3 py-2 text-xs"
                  >
                    <p className="font-mono-tabular text-[10.5px] font-bold text-[#0064D2]">
                      {slice.snssaiTag}
                    </p>
                    <p className="mt-0.5 font-semibold text-[#0D2853]">
                      {slice.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* T-Connect Pay-for-Performance 8h Hourly Receipt */}
          <div className="rounded-xl border border-[#DED5C5] bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE2D3] pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0064D2]">
                  T-Connect Hourly Proof · Pay for Performance
                </p>
                <h3 className="mt-0.5 font-display text-base font-bold text-[#0D2853]">
                  The network that comes with a receipt
                </h3>
              </div>
              <div className="flex items-center gap-4 text-right font-mono-tabular">
                <div>
                  <span className="block text-[11px] text-[#5C554B]">
                    Hours Met
                  </span>
                  <span className="text-sm font-extrabold text-[#0064D2]">
                    {summary.hoursMet} / {summary.totalHours} (
                    {summary.complianceRatePercent}%)
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-[#5C554B]">
                    Missed Usage Fee
                  </span>
                  <span className="text-sm font-extrabold text-[#C8522E]">
                    Not Charged
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-4 sm:grid-cols-8 gap-2">
              {HOURLY_PROOF_BASELINE.map((block) => (
                <div
                  key={block.hourLabel}
                  className={`rounded-lg border p-2 text-center ${
                    block.met
                      ? 'border-[#B8CBE3] bg-[#F2F6FC]'
                      : 'border-[#C8522E]/60 bg-[#FDF1EC]'
                  }`}
                >
                  <p className="font-mono-tabular text-[11px] font-bold text-[#2E2924]">
                    {block.hourLabel}
                  </p>
                  <div className="my-1.5 flex justify-center">
                    {block.met ? (
                      <CheckCircle2
                        className="h-4 w-4 text-[#0064D2]"
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        className="h-4 w-4 text-[#C8522E]"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="font-mono-tabular text-[11px] font-bold text-[#0D2853]">
                    {block.deliveredMbps}M
                  </p>
                  <p
                    className={`text-[10px] font-semibold ${
                      block.sliceCharged ? 'text-[#5C554B]' : 'text-[#C8522E]'
                    }`}
                  >
                    {block.sliceCharged ? 'Billed' : 'Waived'}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-2 rounded-lg border border-dashed border-[#C8522E]/60 bg-[#FDF1EC] px-3.5 py-2 text-xs font-semibold text-[#5F1D0E]">
              <FileText
                className="h-4 w-4 text-[#C8522E] shrink-0"
                aria-hidden="true"
              />
              <span>
                12:00 block (91 Mbps vs 100 Mbps floor): Not met = slice usage
                not charged.
              </span>
            </div>
          </div>

          {/* Next Step & QR Strip */}
          <div className="flex flex-col gap-4 rounded-xl border border-[#DED5C5] bg-[#FAF7F2] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              {/* Crisp inline QR badge */}
              <svg
                viewBox="0 0 44 44"
                className="h-12 w-12 shrink-0 rounded-lg border border-[#D4C9B6] bg-white p-1"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="12" height="12" fill="#0D2853" />
                <rect x="6" y="6" width="6" height="6" fill="#FFFFFF" />
                <rect x="8" y="8" width="2" height="2" fill="#0D2853" />
                <rect x="29" y="3" width="12" height="12" fill="#0D2853" />
                <rect x="32" y="6" width="6" height="6" fill="#FFFFFF" />
                <rect x="34" y="8" width="2" height="2" fill="#0D2853" />
                <rect x="3" y="29" width="12" height="12" fill="#0D2853" />
                <rect x="6" y="32" width="6" height="6" fill="#FFFFFF" />
                <rect x="8" y="34" width="2" height="2" fill="#0D2853" />
                <rect x="19" y="5" width="4" height="4" fill="#0064D2" />
                <rect x="19" y="13" width="6" height="4" fill="#F25B43" />
                <rect x="19" y="21" width="5" height="5" fill="#0D2853" />
                <rect x="28" y="20" width="4" height="6" fill="#0064D2" />
                <rect x="35" y="22" width="6" height="4" fill="#0D2853" />
                <rect x="20" y="31" width="6" height="4" fill="#0D2853" />
                <rect x="30" y="30" width="5" height="5" fill="#F25B43" />
                <rect x="36" y="35" width="5" height="6" fill="#0D2853" />
              </svg>
              <div>
                <p className="text-xs font-bold text-[#0D2853] flex items-center gap-1.5">
                  <ShieldCheck
                    className="h-4 w-4 text-[#0064D2]"
                    aria-hidden="true"
                  />
                  Ready for site connectivity validation
                </p>
                <p className="mt-0.5 text-xs text-[#5C554B]">
                  Inspect 5G Standalone signal on the Telstra Coverage Map for
                  your next build. (Illustrative simulated docket)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleCheckCoverage}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0064D2] px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[#0D2853] transition-colors whitespace-nowrap"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                Check Coverage Map
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#D4C9B6] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#2E2924] hover:bg-[#EDE5D6] transition-colors whitespace-nowrap"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
