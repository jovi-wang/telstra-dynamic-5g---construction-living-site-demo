export type AppScreen = 'coverage' | 'demo' | 'about';

export type LifecycleStageId = 'setup' | 'build' | 'storm' | 'handover';

export interface LifecycleStage {
  id: LifecycleStageId;
  stepNumber: number;
  title: string;
  timelineLabel: string;
  infographicLabel: string;
  subtitle: string;
  siteContext: string;
  workerCount: number;
  activeTokensDefault: SiteTokenId[];
}

export type SiteTokenId =
  | 'site_office'
  | 'ai_camera'
  | 'ar_bim'
  | 'wearables'
  | 'drone'
  | 'iot_sensors'
  | 'teams_video'
  | 'autonomous_crane';

export type TokenConnectionPath = 'cradlepoint' | 'direct_ue';

export interface SiteToken {
  id: SiteTokenId;
  label: string;
  shortLabel: string;
  bandwidthMbps: number;
  uploadMbps: number;
  downloadMbps: number;
  uplinkHeavy: boolean;
  colorHex: string;
  connectionPath: TokenConnectionPath;
  connectionLabel: string;
}

export type PriorityChoiceId =
  | 'safety'
  | 'digital'
  | 'inspection'
  | 'operations';

export interface PriorityChoice {
  id: PriorityChoiceId;
  label: string;
  productTruthNote: string;
  truthLayer: 'today' | 'vision';
  protectedTokens: SiteTokenId[];
  outcomeHeadline: string;
  honestTradeoff: string;
}

export type AppStatusRating =
  | 'Guaranteed'
  | 'Smooth'
  | 'Fast'
  | 'Stable'
  | 'Adjusted'
  | 'Slow'
  | 'Unstable'
  | 'Delayed'
  | 'Standby';

export type SliceArchitectureMode = 'single_slice' | 'multi_slice';

export type SliceAssuranceMode = 'sla_backed' | 'isolation_only';

export type PduSessionMode =
  | 'single_shared_pdu'
  | 'single_slice_isolated'
  | 'multi_slice_isolated';

export type SiteSliceLaneId =
  | 'safety_slice'
  | 'collaboration_slice'
  | 'digital_slice'
  | 'best_effort_pdu';

export interface SiteSliceLane {
  id: SiteSliceLaneId;
  label: string;
  snssaiTag: string;
  colorHex: string;
  tokenIds: SiteTokenId[];
  truthLayer: 'today' | 'vision';
  truthLabel: string;
  description: string;
  hasSlaFloor: boolean;
  committedLabel: string;
  active: boolean;
  inspectPriorityId: PriorityChoiceId;
}

export interface WorkloadPerformance {
  tokenId: SiteTokenId;
  baselinePercent: number;
  baselineStatus: AppStatusRating;
  baselineUploadMbps: number;
  baselineDownloadMbps: number;
  slicedPercent: number;
  slicedStatus: AppStatusRating;
  latencyMs: number;
  uploadMbps: number;
  downloadMbps: number;
  isProtected: boolean;
  isAdjusted: boolean;
  sliceLaneId?: SiteSliceLaneId;
  pduLabel?: string;
}

export interface SimulationSnapshot {
  stage: LifecycleStage;
  activeTokens: SiteTokenId[];
  activeUeCount: number;
  totalDemandMbps: number;
  totalUploadMbps: number;
  totalDownloadMbps: number;
  cellCapacityMbps: number;
  uploadCapacityMbps: number;
  downloadCapacityMbps: number;
  congestionRatio: number;
  isStormOverloaded: boolean;
  intraDeviceContention: boolean;
  cradlepointPduUploadMbps: number;
  cradlepointPduDownloadMbps: number;
  dynamic5gActive: boolean;
  selectedPriority: PriorityChoiceId;
  sliceArchitecture: SliceArchitectureMode;
  slaMode: SliceAssuranceMode;
  pduSessionMode: PduSessionMode;
  activeSlices: SiteSliceLane[];
  fibreCutActive: boolean;
  safetyAlertStatus: 'nominal' | 'delayed' | 'protected' | 'degraded_tradeoff';
  safetyAlertMessage: string;
  cameraFeedState: 'sharp' | 'pixelated' | 'protected';
  excavatorStopped: boolean;
  workloads: WorkloadPerformance[];
  committedUploadMbps: number;
  committedDownloadMbps: number;
}

export type WorkloadFeedVisualState =
  | 'degraded'
  | 'adjusted'
  | 'nominal'
  | 'protected';

export type WorkloadFeedMetricTone = 'danger' | 'amber' | 'good' | 'brand';

export interface WorkloadFeedMetric {
  label: string;
  value: string;
  tone: WorkloadFeedMetricTone;
}

export interface WorkloadFeedInspectorData {
  priorityId: PriorityChoiceId;
  tokenId: SiteTokenId;
  buttonLabel: string;
  tabLabel: string;
  modalKicker: string;
  modalTitle: string;
  visualState: WorkloadFeedVisualState;
  uploadMbps: number;
  downloadMbps: number;
  latencyMs: number;
  percent: number;
  isTokenActive: boolean;
  summaryHeadline: string;
  summaryDetail: string;
  metrics: [
    WorkloadFeedMetric,
    WorkloadFeedMetric,
    WorkloadFeedMetric,
    WorkloadFeedMetric,
  ];
}

export interface IndustryBridgeItem {
  id: string;
  industry: string;
  siteEquivalent: string;
  whatToProtect: string;
  recommendedStart: string;
  mappingChoiceId: PriorityChoiceId;
}

export interface HourlySlaBlock {
  hourLabel: string;
  deliveredMbps: number;
  met: boolean;
  sliceCharged: boolean;
}

export type CoverageLayer = '5g_4g' | '5g_sa' | '5g' | '4g';

export type SignalCategory = 'Good' | 'Moderate' | 'Basic' | 'No Coverage';

export interface CoverageSitePin {
  id: string;
  name: string;
  city: string;
  state: string;
  projectType: string;
  coordinates: { x: number; y: number };
  latLngLabel: string;
  fiveGSaAvailable: boolean;
  fiveGAvailable: boolean;
  fourGAvailable: boolean;
  predictedDbm5gSa: number;
  predictedDbm5g: number;
  predictedDbm4g: number;
  leadTimeDynamic5g: string;
  leadTimeFibre: string;
  recommendedSlice: string;
  gatewayHardware: string;
  notes: string;
}
