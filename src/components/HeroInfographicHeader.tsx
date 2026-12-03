import { BarChart3, SlidersHorizontal, Zap } from 'lucide-react';
import { LIFECYCLE_STAGES } from '../data/constructionData';
import { LifecycleStageId } from '../types/simulation';

export function TelstraEnterpriseHeroBanner() {
  return (
    <section aria-label="Telstra Enterprise Dynamic 5G Overview">
      <div className="telstra-hero-gradient text-white border-b-2 border-[#C8522E]/60">
        <div className="mx-auto w-full max-w-[1780px] px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-7">
            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F6B092]">
                Telstra Enterprise · Dynamic 5G Fixed Wireless
              </p>
              <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.25rem] xl:text-[2.65rem] 2xl:text-[2.85rem] lg:leading-[1.12]">
                Build today. A more connected tomorrow.
              </h1>
              <p className="mt-2.5 text-base lg:text-[17px] text-blue-100 leading-relaxed">
                Connectivity that evolves as the build evolves. Deploy via a{' '}
                <strong className="font-semibold text-white">
                  Cradlepoint 5G Fixed Wireless gateway
                </strong>{' '}
                alongside direct 5G worker devices, protect critical site
                traffic under peak load, and retain resilient backup after
                handover.
              </p>
            </div>

            {/* Three Infographic Value Pillars in Telstra Cobalt + Neon Coral Portal tones */}
            <div className="grid grid-cols-3 gap-4 sm:gap-6 shrink-0">
              <div className="flex flex-col items-center text-center max-w-[140px]">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#F25B43]/75 bg-[#C8522E]/28">
                  <Zap
                    className="h-6 w-6 text-[#F6B092]"
                    aria-hidden="true"
                  />
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white leading-snug">
                  Get connected in days
                </span>
              </div>
              <div className="flex flex-col items-center text-center max-w-[140px]">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#56C2FA]/65 bg-[#0064D2]/35">
                  <BarChart3
                    className="h-6 w-6 text-[#56C2FA]"
                    aria-hidden="true"
                  />
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white leading-snug">
                  Committed performance
                </span>
              </div>
              <div className="flex flex-col items-center text-center max-w-[140px]">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#F25B43]/75 bg-[#C8522E]/28">
                  <SlidersHorizontal
                    className="h-6 w-6 text-[#F6B092]"
                    aria-hidden="true"
                  />
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white leading-snug">
                  Adapts as demand changes
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

interface LifecycleStageCardsStripProps {
  activeStageId: LifecycleStageId;
  onSelectStage: (stageId: LifecycleStageId) => void;
}

export function LifecycleStageCardsStrip({
  activeStageId,
  onSelectStage,
}: LifecycleStageCardsStripProps) {
  return (
    <section
      aria-label="Construction Lifecycle Stages"
      className="mx-auto w-full max-w-[1780px] px-4 pt-4 sm:px-6 lg:px-8"
    >
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {LIFECYCLE_STAGES.map((stage) => {
          const isActive = stage.id === activeStageId;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => onSelectStage(stage.id)}
              aria-pressed={isActive}
              className={`group flex h-full min-h-[156px] flex-col justify-between rounded-xl border p-4 sm:p-4.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2] ${
                isActive
                  ? 'border-[#C8522E] bg-[#FFFFFF] shadow-md ring-1 ring-[#F25B43]/35'
                  : 'border-[#DED5C5] bg-[#FAF7F2]/95 hover:border-[#355C96] hover:bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold tabular-nums ${
                        isActive
                          ? 'bg-[#C8522E] text-white'
                          : 'bg-[#E9EFF8] text-[#0D2853]'
                      }`}
                    >
                      {stage.stepNumber}
                    </span>
                    <span className="font-display text-base sm:text-lg font-bold text-[#1C1917]">
                      {stage.title}
                    </span>
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-[#5C554B] tabular-nums whitespace-nowrap">
                    {stage.infographicLabel}
                  </span>
                </div>
                <p className="mt-2 text-sm sm:text-[15px] text-[#4A433B] leading-snug">
                  {stage.subtitle}
                </p>
              </div>

              {stage.id === 'setup' && (
                <div className="mt-3 pt-2.5 border-t border-[#EAE2D3] space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm text-[#5C554B]">
                    <span>Fibre</span>
                    <span className="tabular-nums font-medium">8+ weeks</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#EDE5D6] overflow-hidden">
                    <div className="h-full w-4/5 rounded-full bg-[#B8AE9E]" />
                  </div>
                  <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-[#0D2853]">
                    <span>Dynamic 5G (Cradlepoint)</span>
                    <span className="tabular-nums text-[#C8522E]">
                      2–3 days
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#FCEBE4] overflow-hidden">
                    <div className="h-full w-1/5 rounded-full bg-[#F25B43]" />
                  </div>
                </div>
              )}

              {stage.id === 'build' && (
                <div className="mt-3 pt-2.5 border-t border-[#EAE2D3] flex items-center justify-between text-xs sm:text-sm text-[#5C554B]">
                  <span>CCTV · Teams · AR · IoT</span>
                  <span className="font-semibold text-[#0D2853] tabular-nums">
                    185 workers
                  </span>
                </div>
              )}

              {stage.id === 'storm' && (
                <div className="mt-3 pt-2.5 border-t border-[#EAE2D3] flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-semibold text-[#C8522E]">
                    High demand · 11:30 AM
                  </span>
                  <span className="font-semibold text-[#0D2853] tabular-nums">
                    400 workers
                  </span>
                </div>
              )}

              {stage.id === 'handover' && (
                <div className="mt-3 pt-2.5 border-t border-[#EAE2D3] flex items-center justify-between text-xs sm:text-sm text-[#5C554B]">
                  <span>Switch to fibre · Keep backup</span>
                  <span className="font-semibold text-[#0064D2]">
                    Resilient
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
