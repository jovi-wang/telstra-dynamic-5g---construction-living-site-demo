import { useEffect, useMemo, useState } from 'react';
import { AboutView } from './components/AboutView';
import { CoverageMapScreen } from './components/CoverageMapScreen';
import { Header } from './components/Header';
import {
  LifecycleStageCardsStrip,
  TelstraEnterpriseHeroBanner,
} from './components/HeroInfographicHeader';
import { LivingSiteSimulator } from './components/LivingSiteSimulator';
import { LIFECYCLE_STAGES } from './data/constructionData';
import { computeSimulationSnapshot } from './logic/networkSimulation';
import {
  AppScreen,
  LifecycleStageId,
  PriorityChoiceId,
  SiteTokenId,
} from './types/simulation';

export default function App() {
  const [activeScreen, setActiveScreen] = useState<AppScreen>('coverage');
  const [activeStageId, setActiveStageId] = useState<LifecycleStageId>('setup');
  const [activeTokens, setActiveTokens] = useState<SiteTokenId[]>(
    LIFECYCLE_STAGES[0].activeTokensDefault,
  );
  const [dynamic5gActive, setDynamic5gActive] = useState<boolean>(false);
  const [selectedPriority, setSelectedPriority] =
    useState<PriorityChoiceId>('safety');
  const [fibreCutActive, setFibreCutActive] = useState<boolean>(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeScreen]);

  const handleNavigateScreen = (nextScreen: AppScreen) => {
    if (nextScreen === 'demo' && activeScreen !== 'demo') {
      setActiveStageId('setup');
      setActiveTokens(LIFECYCLE_STAGES[0].activeTokensDefault);
      setFibreCutActive(false);
    }
    setActiveScreen(nextScreen);
  };

  const handleSelectStage = (stageId: LifecycleStageId) => {
    setActiveStageId(stageId);
    const stage = LIFECYCLE_STAGES.find((s) => s.id === stageId);
    if (stage) {
      setActiveTokens(stage.activeTokensDefault);
    }
    if (stageId !== 'handover') {
      setFibreCutActive(false);
    }
  };

  const handleToggleToken = (tokenId: SiteTokenId) => {
    setActiveTokens((prev) =>
      prev.includes(tokenId)
        ? prev.filter((id) => id !== tokenId)
        : [...prev, tokenId],
    );
  };

  const handleLaunchSiteInSimulator = () => {
    handleNavigateScreen('demo');
  };

  const snapshot = useMemo(
    () =>
      computeSimulationSnapshot({
        stageId: activeStageId,
        activeTokens,
        dynamic5gActive,
        selectedPriority,
        fibreCutActive,
        sliceArchitecture: 'single_slice',
        slaMode: 'sla_backed',
      }),
    [
      activeStageId,
      activeTokens,
      dynamic5gActive,
      selectedPriority,
      fibreCutActive,
    ],
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F1E7] text-[#1C1917]">
      <Header activeScreen={activeScreen} onNavigate={handleNavigateScreen} />

      <main className="flex-1">
        {activeScreen === 'coverage' && (
          <>
            <TelstraEnterpriseHeroBanner />
            <CoverageMapScreen
              onLaunchSiteInSimulator={handleLaunchSiteInSimulator}
            />
          </>
        )}

        {activeScreen === 'demo' && (
          <>
            <LifecycleStageCardsStrip
              activeStageId={activeStageId}
              onSelectStage={handleSelectStage}
            />
            <LivingSiteSimulator
              activeTokens={activeTokens}
              onToggleToken={handleToggleToken}
              dynamic5gActive={dynamic5gActive}
              onToggleDynamic5g={setDynamic5gActive}
              selectedPriority={selectedPriority}
              onSelectPriority={setSelectedPriority}
              fibreCutActive={fibreCutActive}
              onToggleFibreCut={setFibreCutActive}
              snapshot={snapshot}
              onOpenCoverage={() => handleNavigateScreen('coverage')}
              onOpenAbout={() => handleNavigateScreen('about')}
            />
          </>
        )}

        {activeScreen === 'about' && (
          <AboutView
            onOpenLivingSite={() => handleNavigateScreen('demo')}
            onOpenCoverageMap={() => handleNavigateScreen('coverage')}
          />
        )}
      </main>

      <footer className="border-t border-[#E2D9C9] bg-[#FAF7F2] py-6">
        <div className="mx-auto flex w-full max-w-[1780px] flex-col gap-3 px-4 text-sm sm:text-base text-[#5C554B] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            Telstra Dynamic 5G Construction Showcase · Cradlepoint Fixed
            Wireless &amp; Direct 5G UEs · Illustrative scenario.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigateScreen('coverage')}
              className="hover:text-[#0D2853] font-medium transition-colors"
            >
              Coverage Map
            </button>
            <button
              type="button"
              onClick={() => handleNavigateScreen('demo')}
              className="hover:text-[#0D2853] font-medium transition-colors"
            >
              Living Site
            </button>
            <button
              type="button"
              onClick={() => handleNavigateScreen('about')}
              className="hover:text-[#C8522E] font-medium transition-colors"
            >
              About Dynamic 5G
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
