import {
  HOURLY_PROOF_BASELINE,
  LIFECYCLE_STAGES,
  MULTI_SLICE_DEFINITIONS,
  PRIORITY_CHOICES,
  SITE_TOKENS,
} from '../data/constructionData';
import {
  CoverageLayer,
  CoverageSitePin,
  HourlySlaBlock,
  LifecycleStageId,
  PduSessionMode,
  PriorityChoiceId,
  SignalCategory,
  SimulationSnapshot,
  SiteSliceLane,
  SiteTokenId,
  SliceArchitectureMode,
  SliceAssuranceMode,
  WorkloadFeedInspectorData,
  WorkloadFeedVisualState,
  WorkloadPerformance,
} from '../types/simulation';

const CELL_CAPACITY_BY_STAGE: Record<LifecycleStageId, number> = {
  setup: 120,
  build: 145,
  storm: 120, // Peak cell contention at 11:30 AM across 8 site workloads
  handover: 150,
};

const CELL_UPLOAD_CAPACITY_BY_STAGE: Record<LifecycleStageId, number> = {
  setup: 65,
  build: 85,
  storm: 68,
  handover: 90,
};

const CELL_DOWNLOAD_CAPACITY_BY_STAGE: Record<LifecycleStageId, number> = {
  setup: 160,
  build: 180,
  storm: 150,
  handover: 200,
};

const INFRASTRUCTURE_UES_PER_TOKEN: Record<SiteTokenId, number> = {
  site_office: 12,
  teams_video: 6,
  ai_camera: 8,
  ar_bim: 6,
  iot_sensors: 18,
  drone: 2,
  autonomous_crane: 4,
  wearables: 0, // Scaled by active site worker count below
};

export function computeActiveUeCount(
  workerCount: number,
  activeTokens: SiteTokenId[],
): number {
  const wearablesActive = activeTokens.includes('wearables');
  const workerUes = wearablesActive
    ? workerCount
    : Math.round(workerCount * 0.35);
  const gatewayUe = activeTokens.some((id) =>
    ['site_office', 'teams_video', 'ai_camera', 'iot_sensors'].includes(id),
  )
    ? 1
    : 0;
  const tokenUes = activeTokens.reduce(
    (sum, tokenId) => sum + (INFRASTRUCTURE_UES_PER_TOKEN[tokenId] ?? 0),
    0,
  );
  return workerUes + gatewayUe + tokenUes;
}

export function computeSimulationSnapshot(params: {
  stageId: LifecycleStageId;
  activeTokens: SiteTokenId[];
  dynamic5gActive: boolean;
  selectedPriority: PriorityChoiceId;
  fibreCutActive: boolean;
  sliceArchitecture?: SliceArchitectureMode;
  slaMode?: SliceAssuranceMode;
}): SimulationSnapshot {
  const sliceArchitecture: SliceArchitectureMode =
    params.sliceArchitecture ?? 'single_slice';
  const slaMode: SliceAssuranceMode = params.slaMode ?? 'sla_backed';

  const stage =
    LIFECYCLE_STAGES.find((s) => s.id === params.stageId) ?? LIFECYCLE_STAGES[0];
  const priority =
    PRIORITY_CHOICES.find((p) => p.id === params.selectedPriority) ??
    PRIORITY_CHOICES[0];

  const activeTokenObjects = SITE_TOKENS.filter((t) =>
    params.activeTokens.includes(t.id),
  );

  // Worker density adds background contention multiplier in Build & Storm
  const workerLoadFactor =
    stage.id === 'storm' ? 1.15 : stage.id === 'build' ? 0.95 : 0.75;

  const totalDemandMbps = Math.round(
    activeTokenObjects.reduce((sum, t) => sum + t.bandwidthMbps, 0) *
      workerLoadFactor,
  );
  const totalUploadMbps = Math.round(
    activeTokenObjects.reduce((sum, t) => sum + t.uploadMbps, 0) *
      workerLoadFactor,
  );
  const totalDownloadMbps = Math.round(
    activeTokenObjects.reduce((sum, t) => sum + t.downloadMbps, 0) *
      workerLoadFactor,
  );

  const cradlepointTokens = activeTokenObjects.filter(
    (t) => t.connectionPath === 'cradlepoint',
  );
  const cradlepointPduUploadMbps = Math.round(
    cradlepointTokens.reduce((sum, t) => sum + t.uploadMbps, 0) *
      workerLoadFactor,
  );
  const cradlepointPduDownloadMbps = Math.round(
    cradlepointTokens.reduce((sum, t) => sum + t.downloadMbps, 0) *
      workerLoadFactor,
  );

  const cellCapacityMbps = CELL_CAPACITY_BY_STAGE[stage.id];
  const uploadCapacityMbps = CELL_UPLOAD_CAPACITY_BY_STAGE[stage.id];
  const downloadCapacityMbps = CELL_DOWNLOAD_CAPACITY_BY_STAGE[stage.id];

  const congestionRatio =
    cellCapacityMbps > 0 ? Number((totalDemandMbps / cellCapacityMbps).toFixed(2)) : 0;

  // Intra-device Cradlepoint single-PDU contention: e.g. heavy AI CCTV competing with Teams & Office inside one shared PDU
  const hasCameraAndTeamsOnCpe =
    cradlepointTokens.some((t) => t.id === 'ai_camera') &&
    cradlepointTokens.some((t) => t.id === 'teams_video');
  const intraDeviceContention =
    !params.dynamic5gActive &&
    hasCameraAndTeamsOnCpe &&
    (stage.id === 'storm' || cradlepointTokens.length >= 4) &&
    cradlepointPduUploadMbps >= 44;

  const isStormOverloaded =
    ((stage.id === 'storm' || congestionRatio > 1.05) &&
      activeTokenObjects.length >= 4) ||
    intraDeviceContention;

  const pduSessionMode: PduSessionMode = !params.dynamic5gActive
    ? 'single_shared_pdu'
    : sliceArchitecture === 'multi_slice'
      ? 'multi_slice_isolated'
      : 'single_slice_isolated';

  const hasCommittedSla = params.dynamic5gActive && slaMode === 'sla_backed';
  const committedUploadMbps = hasCommittedSla ? 55 : 0;
  const committedDownloadMbps = hasCommittedSla ? 120 : 0;

  const activeSlices: SiteSliceLane[] = MULTI_SLICE_DEFINITIONS.map((def) => {
    const isBestEffort = def.id === 'best_effort_pdu';
    const isMultiActive = params.dynamic5gActive && sliceArchitecture === 'multi_slice';
    const isSingleSliceActive =
      params.dynamic5gActive &&
      sliceArchitecture === 'single_slice' &&
      def.tokenIds.some((tid) => priority.protectedTokens.includes(tid));

    return {
      ...def,
      hasSlaFloor: !isBestEffort && hasCommittedSla && (isMultiActive || isSingleSliceActive),
      committedLabel: isBestEffort
        ? 'Shared Best-Effort PDU'
        : hasCommittedSla
          ? 'Committed SLA Floor'
          : 'Slice Isolated (No SLA)',
      active: isMultiActive ? true : isSingleSliceActive,
    };
  });

  const workloads: WorkloadPerformance[] = activeTokenObjects.map((token) => {
    const sliceDef = MULTI_SLICE_DEFINITIONS.find((s) =>
      s.tokenIds.includes(token.id),
    );
    const isInDedicatedMultiSlice =
      params.dynamic5gActive &&
      sliceArchitecture === 'multi_slice' &&
      sliceDef !== undefined &&
      sliceDef.id !== 'best_effort_pdu';

    const isProtected =
      params.dynamic5gActive &&
      (sliceArchitecture === 'multi_slice'
        ? isInDedicatedMultiSlice
        : priority.protectedTokens.includes(token.id));

    const isAdjusted =
      params.dynamic5gActive &&
      isStormOverloaded &&
      !isProtected &&
      token.id === 'drone';

    // Baseline (without slicing: single shared PDU session)
    let baselinePercent = 92;
    let baselineStatus: WorkloadPerformance['baselineStatus'] = 'Stable';

    if (isStormOverloaded) {
      if (token.id === 'ai_camera' || token.id === 'wearables') {
        baselinePercent = 28;
        baselineStatus = 'Slow';
      } else if (token.id === 'teams_video') {
        baselinePercent = 38;
        baselineStatus = 'Unstable';
      } else if (token.id === 'ar_bim' || token.id === 'drone') {
        baselinePercent = 44;
        baselineStatus = 'Delayed';
      } else {
        baselinePercent = 66;
        baselineStatus = 'Stable';
      }
    } else if (congestionRatio > 0.8) {
      baselinePercent = token.uplinkHeavy ? 68 : 76;
      baselineStatus = 'Stable';
    }

    // With Dynamic 5G slicing active
    let slicedPercent = baselinePercent;
    let slicedStatus: WorkloadPerformance['slicedStatus'] = baselineStatus;

    if (params.dynamic5gActive) {
      if (isProtected) {
        if (slaMode === 'sla_backed') {
          slicedPercent = 96;
          slicedStatus = 'Guaranteed';
        } else {
          // Slice Isolation (No SLA): eliminates intra-device PDU contention without hard Mbps SLA
          slicedPercent = 90;
          slicedStatus =
            token.id === 'teams_video'
              ? 'Smooth'
              : token.id === 'ar_bim'
                ? 'Fast'
                : 'Stable';
        }
      } else if (isAdjusted) {
        slicedPercent = 54;
        slicedStatus = 'Adjusted';
      } else if (token.id === 'teams_video') {
        slicedPercent = 88;
        slicedStatus = 'Smooth';
      } else if (token.id === 'ar_bim') {
        slicedPercent = 84;
        slicedStatus = 'Fast';
      } else if (token.id === 'ai_camera' && priority.id === 'inspection') {
        slicedPercent = 58;
        slicedStatus = 'Delayed';
      } else {
        slicedPercent = 78;
        slicedStatus = 'Stable';
      }
    }

    const activePercent = params.dynamic5gActive ? slicedPercent : baselinePercent;
    const latencyMs = Math.round(
      isProtected
        ? slaMode === 'sla_backed'
          ? 14
          : 20
        : isStormOverloaded && !params.dynamic5gActive
          ? 148
          : 38 + (100 - activePercent) * 0.9,
    );
    const baselineUploadMbps = Math.max(
      1,
      Math.round((token.uploadMbps * baselinePercent) / 100),
    );
    const baselineDownloadMbps = Math.max(
      1,
      Math.round((token.downloadMbps * baselinePercent) / 100),
    );
    const uploadMbps = Math.max(
      1,
      Math.round((token.uploadMbps * activePercent) / 100),
    );
    const downloadMbps = Math.max(
      1,
      Math.round((token.downloadMbps * activePercent) / 100),
    );

    const pduLabel = !params.dynamic5gActive
      ? 'Shared Default PDU'
      : isProtected
        ? sliceDef?.snssaiTag ?? 'S-NSSAI Slice'
        : 'Default PDU';

    return {
      tokenId: token.id,
      baselinePercent,
      baselineStatus,
      baselineUploadMbps,
      baselineDownloadMbps,
      slicedPercent,
      slicedStatus,
      latencyMs,
      uploadMbps,
      downloadMbps,
      isProtected,
      isAdjusted,
      sliceLaneId: params.dynamic5gActive && isProtected ? sliceDef?.id : 'best_effort_pdu',
      pduLabel,
    };
  });

  // Safety hazard resolution state (Beat 4 & Beat 5)
  let safetyAlertStatus: SimulationSnapshot['safetyAlertStatus'] = 'nominal';
  let safetyAlertMessage = 'Site sensors & safety telemetry operating normally.';
  let excavatorStopped = false;

  if (stage.id === 'handover') {
    if (params.fibreCutActive) {
      safetyAlertStatus = params.dynamic5gActive ? 'protected' : 'delayed';
      safetyAlertMessage = params.dynamic5gActive
        ? 'Fibre down. Dynamic 5G backup: holding.'
        : 'Fibre cut detected — 5G best-effort failover active, contended without Dynamic 5G.';
    } else {
      safetyAlertStatus = 'nominal';
      safetyAlertMessage =
        'Hospital complete. Primary fibre online; Dynamic 5G standing by as resilient backup.';
    }
  } else if (isStormOverloaded) {
    if (!params.dynamic5gActive) {
      safetyAlertStatus = 'delayed';
      safetyAlertMessage = intraDeviceContention
        ? 'ALERT DELAYED: Single PDU session congested — CCTV & Teams competing intra-device.'
        : 'ALERT DELAYED: Reversing excavator near worker — camera stream congested.';
      excavatorStopped = false;
    } else if (sliceArchitecture === 'multi_slice') {
      safetyAlertStatus = 'protected';
      safetyAlertMessage =
        slaMode === 'sla_backed'
          ? 'Multi-slice active with SLA: Safety, Teams & BIM isolated on dedicated S-NSSAI lanes.'
          : 'Multi-slice isolation active (No SLA): Separate PDU sessions eliminate intra-device contention.';
      excavatorStopped = true;
    } else if (priority.id === 'safety') {
      safetyAlertStatus = 'protected';
      safetyAlertMessage =
        slaMode === 'sla_backed'
          ? 'Worker alerted. Plant stopped. Safety stream in protected lane.'
          : 'Worker alerted. Plant stopped. Safety slice isolated (No SLA required).';
      excavatorStopped = true;
    } else if (priority.id === 'inspection') {
      safetyAlertStatus = 'degraded_tradeoff';
      safetyAlertMessage =
        'Drone upload fast, but safety alert was delayed. Would you make that call at 11:30?';
      excavatorStopped = false;
    } else {
      safetyAlertStatus = 'protected';
      safetyAlertMessage =
        slaMode === 'sla_backed'
          ? `${priority.outcomeHeadline} Core site ops & safety maintained.`
          : `${priority.outcomeHeadline} Slice isolation prevents intra-device queue starvation (No SLA).`;
      excavatorStopped = true;
    }
  }

  const cameraFeedState: SimulationSnapshot['cameraFeedState'] =
    safetyAlertStatus === 'delayed' || safetyAlertStatus === 'degraded_tradeoff'
      ? 'pixelated'
      : safetyAlertStatus === 'protected'
        ? 'protected'
        : 'sharp';

  const activeUeCount = computeActiveUeCount(
    stage.workerCount,
    params.activeTokens,
  );

  return {
    stage,
    activeTokens: params.activeTokens,
    activeUeCount,
    totalDemandMbps,
    totalUploadMbps,
    totalDownloadMbps,
    cellCapacityMbps,
    uploadCapacityMbps,
    downloadCapacityMbps,
    congestionRatio,
    isStormOverloaded,
    intraDeviceContention,
    cradlepointPduUploadMbps,
    cradlepointPduDownloadMbps,
    dynamic5gActive: params.dynamic5gActive,
    selectedPriority: params.selectedPriority,
    sliceArchitecture,
    slaMode,
    pduSessionMode,
    activeSlices,
    fibreCutActive: params.fibreCutActive,
    safetyAlertStatus,
    safetyAlertMessage,
    cameraFeedState,
    excavatorStopped,
    workloads,
    committedUploadMbps,
    committedDownloadMbps,
  };
}

export function classifyDbmSignal(dbm: number): SignalCategory {
  if (dbm >= -95) return 'Good';
  if (dbm >= -105) return 'Moderate';
  if (dbm >= -115) return 'Basic';
  return 'No Coverage';
}

export function getSiteLayerSignal(
  site: CoverageSitePin,
  layer: CoverageLayer,
): { available: boolean; dbm: number; category: SignalCategory } {
  if (layer === '5g_4g') {
    const combinedDbm = Math.max(site.predictedDbm5g, site.predictedDbm4g);
    return {
      available: site.fiveGAvailable || site.fourGAvailable,
      dbm: combinedDbm,
      category: classifyDbmSignal(combinedDbm),
    };
  }
  if (layer === '5g_sa') {
    return {
      available: site.fiveGSaAvailable,
      dbm: site.predictedDbm5gSa,
      category: classifyDbmSignal(site.predictedDbm5gSa),
    };
  }
  if (layer === '5g') {
    return {
      available: site.fiveGAvailable,
      dbm: site.predictedDbm5g,
      category: classifyDbmSignal(site.predictedDbm5g),
    };
  }
  return {
    available: site.fourGAvailable,
    dbm: site.predictedDbm4g,
    category: classifyDbmSignal(site.predictedDbm4g),
  };
}

export function computePayForPerformanceSummary(
  blocks: HourlySlaBlock[] = HOURLY_PROOF_BASELINE,
): {
  totalHours: number;
  hoursMet: number;
  hoursMissed: number;
  hoursBilled: number;
  complianceRatePercent: number;
} {
  const totalHours = blocks.length;
  const hoursMet = blocks.filter((b) => b.met).length;
  const hoursMissed = totalHours - hoursMet;
  const hoursBilled = blocks.filter((b) => b.sliceCharged).length;
  const complianceRatePercent =
    totalHours > 0 ? Math.round((hoursMet / totalHours) * 100) : 0;

  return {
    totalHours,
    hoursMet,
    hoursMissed,
    hoursBilled,
    complianceRatePercent,
  };
}

const PRIORITY_FEED_TOKEN: Record<PriorityChoiceId, SiteTokenId> = {
  safety: 'ai_camera',
  operations: 'teams_video',
  digital: 'ar_bim',
  inspection: 'drone',
};

export function getWorkloadFeedInspectorData(
  snapshot: SimulationSnapshot,
  priorityId: PriorityChoiceId = snapshot.selectedPriority,
): WorkloadFeedInspectorData {
  const tokenId = PRIORITY_FEED_TOKEN[priorityId];
  const workload = snapshot.workloads.find((w) => w.tokenId === tokenId);
  const isTokenActive = Boolean(workload);
  const activeChoice =
    PRIORITY_CHOICES.find((c) => c.id === snapshot.selectedPriority) ??
    PRIORITY_CHOICES[0];

  const uploadMbps = workload?.uploadMbps ?? 0;
  const downloadMbps = workload?.downloadMbps ?? 0;
  const latencyMs = workload?.latencyMs ?? 0;
  const percent = workload
    ? snapshot.dynamic5gActive
      ? workload.slicedPercent
      : workload.baselinePercent
    : 0;

  let visualState: WorkloadFeedVisualState = 'nominal';
  if (priorityId === 'safety') {
    visualState =
      snapshot.cameraFeedState === 'pixelated'
        ? 'degraded'
        : snapshot.cameraFeedState === 'protected'
          ? 'protected'
          : 'nominal';
  } else if (workload) {
    const activeStatus = snapshot.dynamic5gActive
      ? workload.slicedStatus
      : workload.baselineStatus;
    if (snapshot.dynamic5gActive && workload.isProtected) {
      visualState = 'protected';
    } else if (snapshot.dynamic5gActive && workload.isAdjusted) {
      visualState = 'adjusted';
    } else if (
      activeStatus === 'Slow' ||
      activeStatus === 'Unstable' ||
      activeStatus === 'Delayed'
    ) {
      visualState = 'degraded';
    } else {
      visualState = 'nominal';
    }
  }

  const isIsolationOnly =
    snapshot.dynamic5gActive && snapshot.slaMode === 'isolation_only';
  const isMultiSlice =
    snapshot.dynamic5gActive && snapshot.sliceArchitecture === 'multi_slice';

  if (priorityId === 'safety') {
    const isDegraded = visualState === 'degraded';
    const isProtected = visualState === 'protected';
    return {
      priorityId,
      tokenId,
      buttonLabel: 'Inspect CAM-04 Feed',
      tabLabel: 'CAM-04 Safety',
      modalKicker: `CAM-04 · AI Safety Perimeter Feed · ${snapshot.stage.timelineLabel}`,
      modalTitle: isDegraded
        ? 'Single PDU Contention: Macroblock Tearing & Stalled AI Alert'
        : isProtected
          ? isMultiSlice
            ? 'Slice 01 Active: Isolated 1080p HD Safety Feed'
            : isIsolationOnly
              ? 'Slice Isolation Active (No SLA): Clean 1080p Safety Feed'
              : 'Traffic Steering Active: Protected 1080p HD Safety Feed'
          : 'Nominal 1080p HD Safety Feed',
      visualState,
      uploadMbps,
      downloadMbps,
      latencyMs,
      percent,
      isTokenActive,
      summaryHeadline: snapshot.safetyAlertMessage,
      summaryDetail: isDegraded
        ? snapshot.dynamic5gActive
          ? `${activeChoice.label} is currently prioritised over safety cameras—switch to Safety priority to restore HD detection (multi-slice is on the roadmap).`
          : 'With 1 shared PDU session on Cradlepoint, CCTV (30 Mbps UL), Teams, and Office Wi-Fi collide intra-device before even hitting the cell.'
        : isIsolationOnly
          ? 'Separating CAM-04 onto its own S-NSSAI PDU session eliminates intra-device competition with Teams & Office traffic—even without an SLA floor.'
          : 'Dedicated S-NSSAI slice isolates perimeter CCTV from Teams & drone bursts so AI worker detection fires in 14 ms.',
      metrics: [
        {
          label: 'Resolution & Rate',
          value: isDegraded ? '240p · 380 Kbps' : `1080p · ↑${uploadMbps || 29} Mbps`,
          tone: isDegraded ? 'danger' : 'brand',
        },
        {
          label: 'Frame Rate',
          value: isDegraded ? '4 fps · 2.4s lag' : '30 fps · Live',
          tone: isDegraded ? 'danger' : 'good',
        },
        {
          label: 'Uplink Latency',
          value: isDegraded
            ? `${latencyMs || 148} ms · 1 PDU`
            : `${latencyMs || 14} ms · ${isIsolationOnly ? 'Isolated' : '5G SA'}`,
          tone: isDegraded ? 'danger' : 'brand',
        },
        {
          label: 'Packet Loss & AI',
          value: isDegraded ? '18% · Delayed' : '0% · Verified',
          tone: isDegraded ? 'danger' : 'good',
        },
      ],
    };
  }

  if (priorityId === 'operations') {
    const isDegraded = visualState === 'degraded';
    const isProtected = visualState === 'protected';
    return {
      priorityId,
      tokenId,
      buttonLabel: 'Inspect Teams Call',
      tabLabel: 'Teams Call',
      modalKicker: `Site Briefing · Microsoft Teams Call · ${snapshot.stage.timelineLabel}`,
      modalTitle: isDegraded
        ? 'Intra-Device PDU Contention: CCTV vs. Teams on 1 Shared Pathway'
        : isProtected
          ? isMultiSlice
            ? 'Slice 02 Dedicated (Teams): Held HD Briefing Alongside Safety'
            : isIsolationOnly
              ? 'Slice Isolation Active (No SLA): Teams Clear of CCTV Burst'
              : 'Dynamic 5G for Video Calling: Held HD Briefing & Crane Ops'
          : 'Nominal Microsoft Teams Collaboration Stream',
      visualState,
      uploadMbps,
      downloadMbps,
      latencyMs,
      percent,
      isTokenActive,
      summaryHeadline: isDegraded
        ? 'INTRA-DEVICE CONTENTION: CCTV (30 Mbps UL) starving Teams inside Cradlepoint’s single PDU.'
        : isProtected
          ? isIsolationOnly
            ? 'Teams isolated onto its own PDU session — jitter eliminated without requiring a throughput SLA.'
            : 'Teams video & crane ops holding cleanly via Dynamic 5G for Video Calling.'
          : 'Site Teams briefing holding smoothly with low jitter.',
      summaryDetail: isDegraded
        ? 'Without a slice, Teams shares one Cradlepoint PDU session with heavy AI CCTV & Office traffic—intra-device queuing overflows the jitter buffer.'
        : isMultiSlice
          ? 'Available today: Multi-slice assigns Teams to its own S-NSSAI lane (Slice 02) so CCTV and BIM run on separate slices without intra-device conflict.'
          : 'Available today: Dynamic 5G for Video Calling pins Microsoft Teams into its own isolated lane, avoiding intra-device CCTV contention even without an SLA.',
      metrics: [
        {
          label: 'Call Throughput',
          value: isDegraded
            ? `360p · ↑${uploadMbps} ↓${downloadMbps} Mbps`
            : `1080p · ↑${uploadMbps} ↓${downloadMbps} Mbps`,
          tone: isDegraded ? 'danger' : 'brand',
        },
        {
          label: 'Video & Audio',
          value: isDegraded ? '6 fps · Choppy' : '30 fps · Crisp',
          tone: isDegraded ? 'danger' : 'good',
        },
        {
          label: 'Latency & Jitter',
          value: isDegraded ? `${latencyMs} ms · 62ms jitter` : `${latencyMs} ms · 2ms jitter`,
          tone: isDegraded ? 'danger' : 'brand',
        },
        {
          label: 'Packet Loss',
          value: isDegraded ? '14% · 1 PDU queue' : '0% · Isolated',
          tone: isDegraded ? 'danger' : 'good',
        },
      ],
    };
  }

  if (priorityId === 'digital') {
    const isDegraded = visualState === 'degraded';
    const isProtected = visualState === 'protected';
    return {
      priorityId,
      tokenId,
      buttonLabel: 'Inspect AR / BIM Sync',
      tabLabel: 'AR / BIM Sync',
      modalKicker: `Field Tablet · AR / BIM Model Sync · ${snapshot.stage.timelineLabel}`,
      modalTitle: isDegraded
        ? 'Shared PDU & Cell Congestion: Missing 3D Mesh Tiles'
        : isProtected
          ? isMultiSlice
            ? 'Slice 03 Dedicated (Digital): On-Demand 3D BIM Locked (±2 mm)'
            : isIsolationOnly
              ? 'Slice Isolation Active (No SLA): Full 3D BIM Sync Restored'
              : 'Traffic Steering Active: On-Demand 3D BIM Overlay Locked (±2 mm)'
          : 'Nominal Field AR / BIM Model Sync',
      visualState,
      uploadMbps,
      downloadMbps,
      latencyMs,
      percent,
      isTokenActive,
      summaryHeadline: isDegraded
        ? 'SYNC STALLED: Level 4 Revit clash delta paused at 44% — missing MEP tiles.'
        : isProtected
          ? isMultiSlice
            ? 'Dedicated Slice 03 syncs 3D Revit & IoT telemetry cleanly while Safety & Teams stay on separate slices.'
            : '3D Revit structural & MEP overlays synced cleanly with autonomous crane telemetry.'
          : 'Field AR tablets receiving live BIM updates cleanly.',
      summaryDetail: isDegraded
        ? 'Without dedicated slice separation, direct-to-tower AR tablets & Cradlepoint IoT compete on the shared default PDU.'
        : 'Dedicated digital slice delivers uninterrupted IFC structural geometry and IoT telemetry—avoiding cross-traffic stalls even without a hard SLA.',
      metrics: [
        {
          label: 'BIM Downlink',
          value: isDegraded
            ? `↓${downloadMbps} Mbps · Stalled`
            : `↓${downloadMbps} Mbps · Synced`,
          tone: isDegraded ? 'danger' : 'brand',
        },
        {
          label: '3D Mesh Integrity',
          value: isDegraded ? `${percent}% · Missing tiles` : '100% · Full IFC',
          tone: isDegraded ? 'danger' : 'good',
        },
        {
          label: 'Sync Latency',
          value: isDegraded
            ? `${latencyMs} ms · Queued`
            : `${latencyMs} ms · ${isIsolationOnly ? 'Isolated' : '5G SA'}`,
          tone: isDegraded ? 'danger' : 'brand',
        },
        {
          label: 'Overlay Lock',
          value: isDegraded ? '±18 cm · Stale' : '±2 mm · Live',
          tone: isDegraded ? 'danger' : 'good',
        },
      ],
    };
  }

  // priorityId === 'inspection'
  const isDegraded = visualState === 'degraded';
  const isAdjusted = visualState === 'adjusted';
  const isProtected = visualState === 'protected';
  return {
    priorityId,
    tokenId,
    buttonLabel: 'Inspect Drone Uplink',
    tabLabel: 'Drone Uplink',
    modalKicker: `UAV-02 · 4K Drone Inspection Uplink · ${snapshot.stage.timelineLabel}`,
    modalTitle: isDegraded
      ? 'Shared PDU Saturated: 4K Survey Tile Timeouts & Buffer Overflow'
      : isAdjusted
        ? isMultiSlice
          ? 'Default Bulk PDU: 4K Survey Isolated Away from Safety & Teams Slices'
          : 'Paced Lower Lane: 4K Survey Preserved Without Dropping Safety'
        : isProtected
          ? 'Drone Burst Prioritised: 4K60 Survey Rapid (Safety Alert Trade-Off)'
          : 'Nominal 4K Drone Survey Uplink',
    visualState,
    uploadMbps,
    downloadMbps,
    latencyMs,
    percent,
    isTokenActive,
    summaryHeadline: isDegraded
      ? 'UPLOAD STALLED: Orthomosaic tiles D-01 to D-04 failing — drone SD buffer at 92%.'
      : isAdjusted
        ? isMultiSlice
          ? '4K survey runs on the standard PDU while Safety (Slice 01), Teams (Slice 02) & BIM (Slice 03) stay completely isolated.'
          : '4K survey upload paced cleanly at lower throughput; finishes in a few minutes with zero loss.'
        : isProtected
          ? 'Drone 4K survey burst fast at 40 Mbps — but CAM-04 safety alert was delayed.'
          : 'Drone 4K inspection stream uploading cleanly.',
    summaryDetail: isDegraded
      ? 'Single shared PDU contention stalls 4K survey chunks while dragging down CCTV & Teams—activate slicing to separate traffic pathways.'
      : isAdjusted
        ? 'Separating bulk drone transfers onto their own PDU path keeps safety & Teams protected while completing the survey cleanly.'
        : 'Prioritising the 4K drone burst clears the roof survey rapidly, illustrating the honest trade-off in Single-Slice mode against CAM-04 latency.',
    metrics: [
      {
        label: '4K Uplink Rate',
        value: isDegraded
          ? `↑${uploadMbps} Mbps · Stalled`
          : isAdjusted
            ? `↑${uploadMbps} Mbps · Paced`
            : `↑${uploadMbps} Mbps · Burst`,
        tone: isDegraded ? 'danger' : isAdjusted ? 'amber' : 'brand',
      },
      {
        label: 'Tile Queue',
        value: isDegraded
          ? '92% · Retrying'
          : isAdjusted
            ? '38% · Steady'
            : '4% · Streaming',
        tone: isDegraded ? 'danger' : isAdjusted ? 'amber' : 'good',
      },
      {
        label: 'Uplink Latency',
        value: isDegraded
          ? `${latencyMs} ms · Congested`
          : `${latencyMs} ms · ${isIsolationOnly ? 'Isolated' : '5G SA'}`,
        tone: isDegraded ? 'danger' : isAdjusted ? 'amber' : 'brand',
      },
      {
        label: 'Safety Impact',
        value: isProtected
          ? 'CAM-04 Delayed'
          : isDegraded
            ? 'All Streams Hurt'
            : 'Safety Protected',
        tone: isProtected || isDegraded ? 'danger' : 'good',
      },
    ],
  };
}
