import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyDbmSignal,
  computePayForPerformanceSummary,
  computeSimulationSnapshot,
  getSiteLayerSignal,
  getWorkloadFeedInspectorData,
} from './networkSimulation';
import { COVERAGE_SITES, SITE_TOKENS } from '../data/constructionData';

const ALL_TOKENS = SITE_TOKENS.map((t) => t.id);

test('storm without Dynamic 5G triggers overload and delays safety alert', () => {
  const snap = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: false,
    selectedPriority: 'safety',
    fibreCutActive: false,
  });

  assert.equal(snap.isStormOverloaded, true);
  assert.equal(snap.safetyAlertStatus, 'delayed');
  assert.equal(snap.excavatorStopped, false);
  const camera = snap.workloads.find((w) => w.tokenId === 'ai_camera');
  assert.equal(camera?.baselineStatus, 'Slow');
});

test('activating Dynamic 5G with Safety priority guarantees camera & stops excavator with honest drone tradeoff', () => {
  const snap = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: true,
    selectedPriority: 'safety',
    fibreCutActive: false,
  });

  assert.equal(snap.safetyAlertStatus, 'protected');
  assert.equal(snap.excavatorStopped, true);

  const camera = snap.workloads.find((w) => w.tokenId === 'ai_camera');
  const drone = snap.workloads.find((w) => w.tokenId === 'drone');
  assert.equal(camera?.slicedStatus, 'Guaranteed');
  assert.equal(camera?.isProtected, true);
  assert.equal(drone?.slicedStatus, 'Adjusted');
  assert.equal(drone?.isAdjusted, true);
});

test('prioritising drone inspection surfaces honest safety tradeoff question', () => {
  const snap = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: true,
    selectedPriority: 'inspection',
    fibreCutActive: false,
  });

  assert.equal(snap.safetyAlertStatus, 'degraded_tradeoff');
  const drone = snap.workloads.find((w) => w.tokenId === 'drone');
  const camera = snap.workloads.find((w) => w.tokenId === 'ai_camera');
  assert.equal(drone?.slicedStatus, 'Guaranteed');
  assert.equal(camera?.slicedStatus, 'Delayed');
});

test('handover fibre cut holds when Dynamic 5G backup is active', () => {
  const holding = computeSimulationSnapshot({
    stageId: 'handover',
    activeTokens: ['site_office', 'teams_video', 'ai_camera'],
    dynamic5gActive: true,
    selectedPriority: 'safety',
    fibreCutActive: true,
  });

  assert.equal(holding.safetyAlertStatus, 'protected');
  assert.match(holding.safetyAlertMessage, /holding/i);

  const down = computeSimulationSnapshot({
    stageId: 'handover',
    activeTokens: ['site_office', 'teams_video', 'ai_camera'],
    dynamic5gActive: false,
    selectedPriority: 'safety',
    fibreCutActive: true,
  });
  assert.equal(down.safetyAlertStatus, 'delayed');
});

test('pay-for-performance summary does not charge missed SLA hours', () => {
  const summary = computePayForPerformanceSummary();
  assert.equal(summary.totalHours, 8);
  assert.equal(summary.hoursMet, 7);
  assert.equal(summary.hoursMissed, 1);
  assert.equal(summary.hoursBilled, 7);
  assert.equal(summary.complianceRatePercent, 88);
});

test('ACMA coverage dBm thresholds classify Good, Moderate, Basic, and No Coverage', () => {
  assert.equal(classifyDbmSignal(-85), 'Good');
  assert.equal(classifyDbmSignal(-95), 'Good');
  assert.equal(classifyDbmSignal(-99), 'Moderate');
  assert.equal(classifyDbmSignal(-105), 'Moderate');
  assert.equal(classifyDbmSignal(-110), 'Basic');
  assert.equal(classifyDbmSignal(-116), 'No Coverage');

  const perth = COVERAGE_SITES.find((s) => s.id === 'alkimos-per');
  assert.ok(perth);
  const saSignal = getSiteLayerSignal(perth, '5g_sa');
  assert.equal(saSignal.available, true);
  assert.equal(saSignal.category, 'Moderate');
});

test('site tokens include both Cradlepoint Fixed Wireless and Direct 5G UE connections', () => {
  const cradlepointTokens = SITE_TOKENS.filter(
    (t) => t.connectionPath === 'cradlepoint',
  );
  const directUeTokens = SITE_TOKENS.filter(
    (t) => t.connectionPath === 'direct_ue',
  );

  assert.ok(cradlepointTokens.length >= 3);
  assert.ok(directUeTokens.length >= 2);
});

test('combined 5g_4g layer uses best available 5G/4G predicted dBm for site', () => {
  const toowoomba = COVERAGE_SITES.find((s) => s.id === 'toowoomba-reg');
  assert.ok(toowoomba);
  const saSignal = getSiteLayerSignal(toowoomba, '5g_sa');
  const combinedSignal = getSiteLayerSignal(toowoomba, '5g_4g');

  assert.equal(saSignal.category, 'No Coverage');
  assert.equal(combinedSignal.available, true);
  assert.equal(combinedSignal.dbm, -96);
  assert.equal(combinedSignal.category, 'Moderate');
});

test('snapshot and workloads expose both upload and download speeds across baseline and sliced modes', () => {
  const baseline = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: false,
    selectedPriority: 'safety',
    fibreCutActive: false,
  });

  const sliced = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: true,
    selectedPriority: 'safety',
    fibreCutActive: false,
  });

  assert.ok(baseline.totalUploadMbps > baseline.uploadCapacityMbps);
  assert.ok(baseline.totalDownloadMbps > 0);
  assert.equal(baseline.committedUploadMbps, 0);
  assert.equal(sliced.committedUploadMbps, 55);
  assert.equal(sliced.committedDownloadMbps, 120);

  const baselineCam = baseline.workloads.find((w) => w.tokenId === 'ai_camera');
  const slicedCam = sliced.workloads.find((w) => w.tokenId === 'ai_camera');
  assert.ok(baselineCam && slicedCam);
  assert.ok(slicedCam.uploadMbps > baselineCam.uploadMbps);
  assert.ok(slicedCam.downloadMbps >= baselineCam.downloadMbps);

  const officeToken = SITE_TOKENS.find((t) => t.id === 'site_office');
  assert.equal(officeToken?.label, 'Site Office Wi-Fi & Laptops');
});

test('SITE_TOKENS contains 8 workloads including autonomous_crane and digital priority protects it', () => {
  assert.equal(SITE_TOKENS.length, 8);
  const crane = SITE_TOKENS.find((t) => t.id === 'autonomous_crane');
  assert.ok(crane);
  assert.equal(crane.connectionPath, 'direct_ue');

  const digitalSlice = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: true,
    selectedPriority: 'digital',
    fibreCutActive: false,
  });
  const cranePerf = digitalSlice.workloads.find(
    (w) => w.tokenId === 'autonomous_crane',
  );
  assert.equal(cranePerf?.isProtected, true);
  assert.equal(cranePerf?.slicedStatus, 'Guaranteed');
});

test('cameraFeedState pixelates during storm contention and snaps sharp/protected when safety steering activates', () => {
  const storm = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: false,
    selectedPriority: 'safety',
    fibreCutActive: false,
  });
  assert.equal(storm.cameraFeedState, 'pixelated');

  const protectedSafety = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: true,
    selectedPriority: 'safety',
    fibreCutActive: false,
  });
  assert.equal(protectedSafety.cameraFeedState, 'protected');

  const tradeoff = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: true,
    selectedPriority: 'inspection',
    fibreCutActive: false,
  });
  assert.equal(tradeoff.cameraFeedState, 'pixelated');

  const build = computeSimulationSnapshot({
    stageId: 'build',
    activeTokens: ['site_office', 'teams_video', 'ai_camera'],
    dynamic5gActive: false,
    selectedPriority: 'safety',
    fibreCutActive: false,
  });
  assert.equal(build.cameraFeedState, 'sharp');
});

test('activeUeCount reflects active workers and workload UEs across stages and toggles', () => {
  const setup = computeSimulationSnapshot({
    stageId: 'setup',
    activeTokens: ['site_office', 'teams_video'],
    dynamic5gActive: false,
    selectedPriority: 'safety',
    fibreCutActive: false,
  });
  const storm = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: false,
    selectedPriority: 'safety',
    fibreCutActive: false,
  });
  const stormWithoutIot = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS.filter((id) => id !== 'iot_sensors'),
    dynamic5gActive: false,
    selectedPriority: 'safety',
    fibreCutActive: false,
  });

  assert.ok(setup.activeUeCount > 0);
  assert.ok(storm.activeUeCount > setup.activeUeCount);
  assert.equal(storm.activeUeCount - stormWithoutIot.activeUeCount, 18);
});

test('getWorkloadFeedInspectorData adapts labels, visualState, and telemetry across all 4 priorities', () => {
  const baselineStorm = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: false,
    selectedPriority: 'safety',
    fibreCutActive: false,
  });

  const safetyDegraded = getWorkloadFeedInspectorData(baselineStorm, 'safety');
  const opsDegraded = getWorkloadFeedInspectorData(baselineStorm, 'operations');
  const digitalDegraded = getWorkloadFeedInspectorData(baselineStorm, 'digital');
  const droneDegraded = getWorkloadFeedInspectorData(
    baselineStorm,
    'inspection',
  );

  assert.equal(safetyDegraded.buttonLabel, 'Inspect CAM-04 Feed');
  assert.equal(opsDegraded.buttonLabel, 'Inspect Teams Call');
  assert.equal(digitalDegraded.buttonLabel, 'Inspect AR / BIM Sync');
  assert.equal(droneDegraded.buttonLabel, 'Inspect Drone Uplink');
  assert.equal(safetyDegraded.visualState, 'degraded');
  assert.equal(opsDegraded.visualState, 'degraded');
  assert.equal(digitalDegraded.visualState, 'degraded');
  assert.equal(droneDegraded.visualState, 'degraded');

  // With Traffic Steering active on Teams Operations
  const opsProtectedSnap = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: true,
    selectedPriority: 'operations',
    fibreCutActive: false,
  });
  const opsProtected = getWorkloadFeedInspectorData(
    opsProtectedSnap,
    'operations',
  );
  const droneAdjusted = getWorkloadFeedInspectorData(
    opsProtectedSnap,
    'inspection',
  );
  assert.equal(opsProtected.visualState, 'protected');
  assert.equal(droneAdjusted.visualState, 'adjusted');

  // With Traffic Steering active on AR / BIM
  const digitalProtectedSnap = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: true,
    selectedPriority: 'digital',
    fibreCutActive: false,
  });
  assert.equal(
    getWorkloadFeedInspectorData(digitalProtectedSnap, 'digital').visualState,
    'protected',
  );

  // With Traffic Steering active on Drone Burst (honest safety trade-off)
  const droneBurstSnap = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: true,
    selectedPriority: 'inspection',
    fibreCutActive: false,
  });
  assert.equal(
    getWorkloadFeedInspectorData(droneBurstSnap, 'inspection').visualState,
    'protected',
  );
  assert.equal(
    getWorkloadFeedInspectorData(droneBurstSnap, 'safety').visualState,
    'degraded',
  );
});

test('single shared PDU triggers intra-device contention on Cradlepoint without drone burst', () => {
  const intraCpeSnap = computeSimulationSnapshot({
    stageId: 'build',
    activeTokens: ['ai_camera', 'teams_video', 'site_office', 'iot_sensors'],
    dynamic5gActive: false,
    selectedPriority: 'safety',
    fibreCutActive: false,
  });

  assert.equal(intraCpeSnap.pduSessionMode, 'single_shared_pdu');
  assert.equal(intraCpeSnap.intraDeviceContention, true);
  assert.equal(intraCpeSnap.isStormOverloaded, true);
  assert.equal(intraCpeSnap.safetyAlertStatus, 'delayed');
  assert.match(intraCpeSnap.safetyAlertMessage, /Single PDU/i);
});

test('isolation_only slice mode eliminates intra-device contention without requiring an SLA floor', () => {
  const isolatedNoSla = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: true,
    selectedPriority: 'operations',
    fibreCutActive: false,
    sliceArchitecture: 'single_slice',
    slaMode: 'isolation_only',
  });

  assert.equal(isolatedNoSla.committedUploadMbps, 0);
  assert.equal(isolatedNoSla.committedDownloadMbps, 0);
  assert.equal(isolatedNoSla.safetyAlertStatus, 'protected');
  const teams = isolatedNoSla.workloads.find((w) => w.tokenId === 'teams_video');
  assert.equal(teams?.isProtected, true);
  assert.equal(teams?.slicedStatus, 'Smooth');
  assert.equal(teams?.latencyMs, 20);

  const teamsFeed = getWorkloadFeedInspectorData(isolatedNoSla, 'operations');
  assert.equal(teamsFeed.visualState, 'protected');
  assert.match(teamsFeed.modalTitle, /No SLA/i);
});

test('multi_slice architecture simultaneously isolates Safety, Teams, and Digital slices while keeping Drone on best-effort PDU', () => {
  const multiSlice = computeSimulationSnapshot({
    stageId: 'storm',
    activeTokens: ALL_TOKENS,
    dynamic5gActive: true,
    selectedPriority: 'safety',
    fibreCutActive: false,
    sliceArchitecture: 'multi_slice',
    slaMode: 'sla_backed',
  });

  assert.equal(multiSlice.pduSessionMode, 'multi_slice_isolated');
  assert.equal(multiSlice.safetyAlertStatus, 'protected');
  assert.equal(multiSlice.excavatorStopped, true);

  const cam = multiSlice.workloads.find((w) => w.tokenId === 'ai_camera');
  const teams = multiSlice.workloads.find((w) => w.tokenId === 'teams_video');
  const ar = multiSlice.workloads.find((w) => w.tokenId === 'ar_bim');
  const drone = multiSlice.workloads.find((w) => w.tokenId === 'drone');

  assert.equal(cam?.isProtected, true);
  assert.equal(cam?.sliceLaneId, 'safety_slice');
  assert.equal(teams?.isProtected, true);
  assert.equal(teams?.sliceLaneId, 'collaboration_slice');
  assert.equal(ar?.isProtected, true);
  assert.equal(ar?.sliceLaneId, 'digital_slice');
  assert.equal(drone?.isProtected, false);
  assert.equal(drone?.isAdjusted, true);
  assert.equal(drone?.sliceLaneId, 'best_effort_pdu');

  assert.equal(
    getWorkloadFeedInspectorData(multiSlice, 'operations').visualState,
    'protected',
  );
  assert.equal(
    getWorkloadFeedInspectorData(multiSlice, 'digital').visualState,
    'protected',
  );
  assert.equal(
    getWorkloadFeedInspectorData(multiSlice, 'inspection').visualState,
    'adjusted',
  );
});

