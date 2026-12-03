import {
  AlertTriangle,
  ArrowRight,
  Camera,
  Glasses,
  Plane,
  Power,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { PRIORITY_CHOICES } from '../data/constructionData';
import { getWorkloadFeedInspectorData } from '../logic/networkSimulation';
import {
  PriorityChoiceId,
  SimulationSnapshot,
  WorkloadFeedMetricTone,
  WorkloadFeedVisualState,
} from '../types/simulation';

interface PriorityFeedModalProps {
  isOpen: boolean;
  onClose: () => void;
  snapshot: SimulationSnapshot;
  onToggleDynamic5g: (active: boolean) => void;
  onSelectPriority: (priorityId: PriorityChoiceId) => void;
}

const CANVAS_W = 680;
const CANVAS_H = 340;

function PriorityTabIcon({
  priorityId,
  className,
}: {
  priorityId: PriorityChoiceId;
  className?: string;
}) {
  switch (priorityId) {
    case 'safety':
      return <Camera className={className} aria-hidden="true" />;
    case 'operations':
      return <Video className={className} aria-hidden="true" />;
    case 'digital':
      return <Glasses className={className} aria-hidden="true" />;
    case 'inspection':
      return <Plane className={className} aria-hidden="true" />;
  }
}

/* ============================================================================
 * 1. SAFETY · CAM-04 PERIMETER CCTV SCENE
 * ========================================================================== */
function drawCctvScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: { excavatorStopped: boolean },
) {
  ctx.save();
  ctx.scale(width / CANVAS_W, height / CANVAS_H);

  // Sky / backdrop
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 178);
  skyGrad.addColorStop(0, '#0D1E3A');
  skyGrad.addColorStop(1, '#1E3A5F');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_W, 178);

  // Distant hospital core & crane silhouette
  ctx.fillStyle = '#14294A';
  ctx.fillRect(36, 56, 130, 122);
  ctx.fillRect(190, 78, 92, 100);
  ctx.fillStyle = '#254778';
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      ctx.fillRect(46 + col * 22, 68 + row * 24, 14, 14);
    }
  }
  ctx.strokeStyle = '#31598E';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(570, 178);
  ctx.lineTo(570, 26);
  ctx.moveTo(450, 38);
  ctx.lineTo(635, 38);
  ctx.stroke();

  // Concrete construction slab
  const padGrad = ctx.createLinearGradient(0, 178, 0, CANVAS_H);
  padGrad.addColorStop(0, '#334155');
  padGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = padGrad;
  ctx.fillRect(0, 178, CANVAS_W, CANVAS_H - 178);

  // Slab expansion seams
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 224);
  ctx.lineTo(CANVAS_W, 224);
  ctx.moveTo(0, 280);
  ctx.lineTo(CANVAS_W, 280);
  ctx.moveTo(220, 178);
  ctx.lineTo(110, CANVAS_H);
  ctx.moveTo(450, 178);
  ctx.lineTo(560, CANVAS_H);
  ctx.stroke();

  // Safety exclusion zone behind excavator
  ctx.fillStyle = options.excavatorStopped
    ? 'rgba(16, 185, 129, 0.14)'
    : 'rgba(242, 91, 67, 0.22)';
  ctx.beginPath();
  ctx.moveTo(356, 206);
  ctx.lineTo(548, 206);
  ctx.lineTo(596, 304);
  ctx.lineTo(356, 304);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = options.excavatorStopped ? '#34D399' : '#F25B43';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Orange traffic cones
  const cones = [
    [95, 290],
    [325, 208],
    [606, 294],
  ];
  cones.forEach(([cx, cy]) => {
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy);
    ctx.lineTo(cx, cy - 26);
    ctx.lineTo(cx + 10, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(cx - 5, cy - 14, 10, 4);
  });

  // Excavator tracks
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(142, 232, 184, 38, 16);
  ctx.fill();
  ctx.fillStyle = '#475569';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(165 + i * 28, 251, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Excavator cab
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.roundRect(178, 148, 152, 86, 10);
  ctx.fill();
  ctx.fillStyle = '#B45309';
  ctx.fillRect(284, 160, 38, 62);
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(190, 160, 62, 46, 6);
  ctx.fill();
  ctx.fillStyle = '#93C5FD';
  ctx.globalAlpha = 0.25;
  ctx.fillRect(194, 164, 24, 38);
  ctx.globalAlpha = 1;

  // Articulated Boom & Bucket
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(186, 195);
  ctx.lineTo(118, 118);
  ctx.lineTo(66, 198);
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(52, 194);
  ctx.lineTo(84, 198);
  ctx.lineTo(74, 238);
  ctx.lineTo(40, 224);
  ctx.closePath();
  ctx.fill();

  // Strobe beacon
  ctx.fillStyle = options.excavatorStopped ? '#10B981' : '#EF4444';
  ctx.beginPath();
  ctx.arc(242, 142, 7, 0, Math.PI * 2);
  ctx.fill();

  // Reversing radar arcs
  ctx.strokeStyle = options.excavatorStopped ? '#34D399' : '#FB7185';
  ctx.lineWidth = 3;
  [24, 42, 60].forEach((r, idx) => {
    ctx.globalAlpha = 0.9 - idx * 0.22;
    ctx.beginPath();
    ctx.arc(334, 210, r, -0.45, 0.45);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  // Worker in blind spot
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(470, 294, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(454, 248, 13, 44);
  ctx.fillRect(473, 248, 13, 44);
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.roundRect(446, 194, 48, 58, 8);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(446, 216, 48, 6);
  ctx.fillRect(446, 232, 48, 6);
  ctx.fillStyle = '#F97316';
  ctx.fillRect(436, 198, 12, 36);
  ctx.fillRect(492, 198, 12, 36);
  ctx.fillStyle = '#FDBA74';
  ctx.beginPath();
  ctx.arc(470, 178, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(470, 174, 16, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(450, 172, 40, 5);

  ctx.restore();
}

function renderSafetyCanvas(
  ctx: CanvasRenderingContext2D,
  visualState: WorkloadFeedVisualState,
  excavatorStopped: boolean,
) {
  const isDegraded = visualState === 'degraded';
  const isProtected = visualState === 'protected';

  if (isDegraded) {
    const offscreen = document.createElement('canvas');
    offscreen.width = 44;
    offscreen.height = 22;
    const offCtx = offscreen.getContext('2d');
    if (offCtx) {
      drawCctvScene(offCtx, 44, 22, { excavatorStopped: false });
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(offscreen, 0, 0, CANVAS_W, CANVAS_H);

      const tearBands = [
        { y: 62, h: 24, dx: 26, tint: 'rgba(242, 91, 67, 0.26)' },
        { y: 128, h: 30, dx: -32, tint: 'rgba(16, 185, 129, 0.22)' },
        { y: 196, h: 36, dx: 38, tint: 'rgba(15, 23, 42, 0.35)' },
        { y: 266, h: 22, dx: -22, tint: 'rgba(217, 70, 239, 0.22)' },
      ];
      tearBands.forEach((band) => {
        ctx.drawImage(
          offscreen,
          0,
          (band.y / CANVAS_H) * 22,
          44,
          (band.h / CANVAS_H) * 22,
          band.dx,
          band.y,
          CANVAS_W,
          band.h,
        );
        ctx.fillStyle = band.tint;
        ctx.fillRect(0, band.y, CANVAS_W, band.h);
      });
    }

    ctx.imageSmoothingEnabled = true;
    const droppedMacroblocks = [
      [84, 72, 46, 30, 'rgba(15, 23, 42, 0.72)'],
      [430, 152, 62, 32, 'rgba(100, 116, 139, 0.65)'],
      [446, 198, 54, 42, 'rgba(242, 91, 67, 0.32)'],
      [195, 224, 48, 30, 'rgba(34, 197, 94, 0.34)'],
      [520, 250, 62, 30, 'rgba(15, 23, 42, 0.75)'],
    ] as const;
    droppedMacroblocks.forEach(([x, y, w, h, fill]) => {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
    });

    ctx.fillStyle = 'rgba(2, 6, 23, 0.22)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let sy = 0; sy < CANVAS_H; sy += 4) {
      ctx.fillRect(0, sy, CANVAS_W, 1);
    }

    ctx.strokeStyle = '#F25B43';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(418, 150, 96, 146);
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(216, 67, 43, 0.94)';
    ctx.fillRect(418, 126, 190, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 11px monospace';
    ctx.fillText('AI DETECTION STALLED · 2.4s LAG', 426, 141);

    drawTopLeftHud(ctx, 'CAM-04 · 240p MACROBLOCK · 4 FPS · 18% LOSS', true);
    drawCenterWarningBanner(ctx, 'UPLINK CONGESTION — HAZARD ALERT DELAYED');
  } else {
    ctx.imageSmoothingEnabled = true;
    drawCctvScene(ctx, CANVAS_W, CANVAS_H, { excavatorStopped });

    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(434, 152, 74, 146);
    ctx.fillStyle = 'rgba(6, 95, 70, 0.92)';
    ctx.fillRect(434, 128, 174, 22);
    ctx.fillStyle = '#ECFDF5';
    ctx.font = '700 11px monospace';
    ctx.fillText('WORKER DETECTED · 99% CONF', 442, 143);

    ctx.strokeStyle = '#56C2FA';
    ctx.lineWidth = 2;
    ctx.strokeRect(136, 134, 200, 142);
    ctx.fillStyle = 'rgba(13, 40, 83, 0.9)';
    ctx.fillRect(136, 110, 186, 22);
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '700 11px monospace';
    ctx.fillText(
      excavatorStopped
        ? 'PLANT STOPPED · BRAKE ACTIVE'
        : 'EXCAVATOR TRACKED · CLEAR',
      144,
      125,
    );

    drawTopLeftHud(
      ctx,
      isProtected
        ? 'CAM-04 · 1080p HD · 30 FPS · 0% LOSS (SLICE)'
        : 'CAM-04 · 1080p HD · 30 FPS · 0% LOSS',
      false,
    );
  }
}

/* ============================================================================
 * 2. OPERATIONS · MICROSOFT TEAMS VIDEO CALL SCENE
 * ========================================================================== */
function drawPersonPortrait(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  jacketColor: string,
  helmetColor: string | null,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Shoulders
  ctx.fillStyle = jacketColor;
  ctx.beginPath();
  ctx.roundRect(-28, 12, 56, 36, 14);
  ctx.fill();
  if (helmetColor) {
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-16, 18, 5, 28);
    ctx.fillRect(11, 18, 5, 28);
  }

  // Head
  ctx.fillStyle = '#FDBA74';
  ctx.beginPath();
  ctx.arc(0, -4, 14, 0, Math.PI * 2);
  ctx.fill();

  if (helmetColor) {
    ctx.fillStyle = helmetColor;
    ctx.beginPath();
    ctx.arc(0, -8, 16, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-19, -9, 38, 4);
  } else {
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(0, -8, 14.5, Math.PI, 0);
    ctx.fill();
  }

  ctx.restore();
}

function drawTeamsScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  ctx.save();
  ctx.scale(width / CANVAS_W, height / CANVAS_H);

  // Dark Teams application window shell
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Top meeting bar (right-aligned title so top-left HUD stays unobstructed)
  ctx.fillStyle = '#162038';
  ctx.fillRect(0, 0, CANVAS_W, 42);
  ctx.fillStyle = '#4F46E5';
  ctx.beginPath();
  ctx.roundRect(458, 11, 20, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 11px sans-serif';
  ctx.fillText('T', 464.5, 25);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 11px sans-serif';
  ctx.fillText('Northside Crane Briefing', 486, 25);

  // Main Shared Screen Stage (left: x 16..452, y 52..294)
  ctx.fillStyle = '#132445';
  ctx.strokeStyle = '#2B4474';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(16, 50, 436, 244, 10);
  ctx.fill();
  ctx.stroke();

  // Shared CAD / Crane Lift Schematic inside stage
  ctx.strokeStyle = 'rgba(86, 194, 250, 0.2)';
  ctx.lineWidth = 1;
  for (let gx = 36; gx < 440; gx += 28) {
    ctx.beginPath();
    ctx.moveTo(gx, 66);
    ctx.lineTo(gx, 276);
    ctx.stroke();
  }
  for (let gy = 66; gy < 280; gy += 28) {
    ctx.beginPath();
    ctx.moveTo(32, gy);
    ctx.lineTo(436, gy);
    ctx.stroke();
  }

  // Structural floor plan & crane swing radius
  ctx.strokeStyle = '#56C2FA';
  ctx.lineWidth = 2;
  ctx.strokeRect(108, 128, 224, 106);
  ctx.strokeStyle = '#38BDF8';
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(220, 166, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crane jib angle vector on shared screen
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(220, 166);
  ctx.lineTo(286, 118);
  ctx.stroke();
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(220, 166, 6, 0, Math.PI * 2);
  ctx.fill();

  // Picture-in-Picture Site Superintendent camera bottom-right of shared stage
  ctx.fillStyle = '#1E3A5F';
  ctx.strokeStyle = '#56C2FA';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(334, 198, 106, 84, 8);
  ctx.fill();
  ctx.stroke();
  drawPersonPortrait(ctx, 387, 236, 0.92, '#EA580C', '#FACC15');

  // Right column: 3 Participant Video Tiles (x 464..664)
  const tiles = [
    {
      y: 50,
      name: 'Structural Eng · HQ',
      bg: '#1A2D4F',
      jacket: '#3B82F6',
      helmet: null,
      activeSpeaker: true,
    },
    {
      y: 134,
      name: 'Crane Lead · Deck 4',
      bg: '#162845',
      jacket: '#F97316',
      helmet: '#FACC15',
      activeSpeaker: false,
    },
    {
      y: 218,
      name: 'Safety Officer · Gate B',
      bg: '#182A49',
      jacket: '#10B981',
      helmet: '#F8FAFC',
      activeSpeaker: false,
    },
  ];
  tiles.forEach((tile) => {
    ctx.fillStyle = tile.bg;
    ctx.strokeStyle = tile.activeSpeaker ? '#38BDF8' : '#2A4069';
    ctx.lineWidth = tile.activeSpeaker ? 2 : 1;
    ctx.beginPath();
    ctx.roundRect(464, tile.y, 200, 76, 8);
    ctx.fill();
    ctx.stroke();

    drawPersonPortrait(
      ctx,
      504,
      tile.y + 38,
      0.66,
      tile.jacket,
      tile.helmet,
    );

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 11px sans-serif';
    ctx.fillText(tile.name, 542, tile.y + 34);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 10px monospace';
    ctx.fillText(tile.activeSpeaker ? 'SPEAKING · HD' : 'VIDEO ON', 542, tile.y + 52);
  });

  // Bottom call control & audio waveform dock (y 304..332)
  ctx.fillStyle = '#162038';
  ctx.beginPath();
  ctx.roundRect(16, 302, 648, 28, 8);
  ctx.fill();

  // Audio spectrum bars
  const barHeights = [8, 14, 10, 18, 12, 16, 9, 14, 17, 11, 8, 13];
  barHeights.forEach((bh, idx) => {
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(32 + idx * 8, 323 - bh, 5, bh);
  });

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 11px sans-serif';
  ctx.fillText('Shared Plan: LVL-04 Crane Swing Corridor', 142, 320);

  ctx.restore();
}

function renderTeamsCanvas(
  ctx: CanvasRenderingContext2D,
  visualState: WorkloadFeedVisualState,
) {
  const isDegraded = visualState === 'degraded';
  const isProtected = visualState === 'protected';

  if (isDegraded) {
    // Downsample entire Teams screen to simulate severe 360p freeze & macroblocking
    const offscreen = document.createElement('canvas');
    offscreen.width = 58;
    offscreen.height = 29;
    const offCtx = offscreen.getContext('2d');
    if (offCtx) {
      drawTeamsScene(offCtx, 58, 29);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(offscreen, 0, 0, CANVAS_W, CANVAS_H);
    }

    ctx.imageSmoothingEnabled = true;
    // Freeze / Reconnecting tiles over right participants 2 and 3
    [134, 218].forEach((ty) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.strokeStyle = '#F25B43';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(464, ty, 200, 76, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FCA5A5';
      ctx.font = '700 11px monospace';
      ctx.fillText('VIDEO PAUSED · POOR NET', 480, ty + 36);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 10px monospace';
      ctx.fillText('RECONNECTING... 14% LOSS', 480, ty + 54);
    });

    // Coral chopped audio bars at bottom
    ctx.fillStyle = '#162038';
    ctx.fillRect(26, 304, 110, 24);
    [6, 3, 14, 2, 10, 2, 4, 15, 3, 7, 2, 4].forEach((bh, idx) => {
      ctx.fillStyle = idx % 3 === 1 ? '#475569' : '#F25B43';
      ctx.fillRect(32 + idx * 8, 323 - bh, 5, bh);
    });

    // Buffering spinner ring on main shared screen
    ctx.strokeStyle = 'rgba(242, 91, 67, 0.35)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(234, 172, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#F25B43';
    ctx.beginPath();
    ctx.arc(234, 172, 26, -Math.PI * 0.4, Math.PI * 0.65);
    ctx.stroke();

    drawTopLeftHud(ctx, 'TEAMS CALL · 360p FROZEN · 6 FPS · 14% LOSS', true);
    drawCenterWarningBanner(
      ctx,
      'JITTER BUFFER OVERFLOW — SCREEN SHARE & AUDIO DROPPING',
    );
  } else {
    ctx.imageSmoothingEnabled = true;
    drawTeamsScene(ctx, CANVAS_W, CANVAS_H);

    // Crisp QoS badge on bottom right of dock
    ctx.fillStyle = isProtected
      ? 'rgba(0, 100, 210, 0.92)'
      : 'rgba(16, 185, 129, 0.88)';
    ctx.beginPath();
    ctx.roundRect(458, 305, 198, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 10px monospace';
    ctx.fillText(
      isProtected
        ? 'DYNAMIC 5G VIDEO QOS · ACTIVE'
        : 'CALL HELD · 0% PACKET LOSS',
      468,
      319,
    );

    drawTopLeftHud(
      ctx,
      isProtected
        ? 'TEAMS CALL · 1080p HD · 30 FPS · 2ms JITTER (SLICE)'
        : 'TEAMS CALL · 720p HD · 30 FPS · SMOOTH',
      false,
    );
  }
}

/* ============================================================================
 * 3. DIGITAL · FIELD AR / BIM TABLET OVERLAY SCENE
 * ========================================================================== */
function drawArBimScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: { partialMesh: boolean },
) {
  ctx.save();
  ctx.scale(width / CANVAS_W, height / CANVAS_H);

  // Rugged tablet bezel
  ctx.fillStyle = '#0B1324';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Live camera viewport inside tablet
  const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  skyGrad.addColorStop(0, '#172C4F');
  skyGrad.addColorStop(1, '#263852');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(14, 14, CANVAS_W - 28, CANVAS_H - 28);

  // Physical steel beams & concrete floor slab (camera passthrough)
  ctx.fillStyle = '#334155';
  ctx.fillRect(14, 240, CANVAS_W - 28, 86);
  ctx.fillStyle = '#475569';
  [120, 270, 420].forEach((cx) => {
    ctx.fillRect(cx, 78, 16, 174);
  });
  ctx.fillRect(96, 118, 360, 14);
  ctx.fillRect(96, 190, 360, 14);

  // 3D BIM Holographic Structural & MEP Overlay (cyan / purple)
  if (!options.partialMesh) {
    // Full crisp 3D BIM wireframe + MEP ducts
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.strokeRect(114, 96, 330, 148);
    ctx.beginPath();
    ctx.moveTo(114, 96);
    ctx.lineTo(154, 70);
    ctx.lineTo(484, 70);
    ctx.lineTo(444, 96);
    ctx.moveTo(444, 244);
    ctx.lineTo(484, 218);
    ctx.lineTo(484, 70);
    ctx.stroke();

    // Glowing chilled-water & electrical MEP conduit run
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(132, 142);
    ctx.lineTo(395, 142);
    ctx.lineTo(436, 112);
    ctx.stroke();

    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(132, 162);
    ctx.lineTo(432, 162);
    ctx.stroke();

    // Precision beam tag callouts
    ctx.fillStyle = 'rgba(13, 40, 83, 0.9)';
    ctx.strokeStyle = '#56C2FA';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(148, 84, 154, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '700 10px monospace';
    ctx.fillText('BEAM B12 · ±2mm LOCKED', 158, 100);
  } else {
    // Broken / Missing 3D BIM tiles
    ctx.strokeStyle = 'rgba(242, 91, 67, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(126, 106, 160, 116);
    ctx.setLineDash([]);

    // Missing tile placeholder blocks
    ctx.fillStyle = 'rgba(242, 91, 67, 0.22)';
    ctx.fillRect(298, 92, 148, 134);
    ctx.strokeStyle = '#F25B43';
    ctx.strokeRect(298, 92, 148, 134);
    ctx.fillStyle = '#FECACA';
    ctx.font = '700 11px monospace';
    ctx.fillText('MESH TILE MISSING', 316, 156);
    ctx.font = '600 10px monospace';
    ctx.fillText('MEP-LVL4.nwd STALLED', 316, 174);
  }

  // Right-side BIM Model Sync HUD card (y=94..304 so center warning banner at y=50..84 never overlaps)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = options.partialMesh ? '#F25B43' : '#38BDF8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(496, 94, 158, 212, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 11px sans-serif';
  ctx.fillText('Revit / BIM Sync', 508, 116);

  const layers = [
    { name: 'IFC-STRUCT.rvt', ok: true },
    { name: 'MEP-LEVEL4.nwd', ok: !options.partialMesh },
    { name: 'CLASH-MATRIX', ok: !options.partialMesh },
    { name: 'CRANE-ENVELOPE', ok: !options.partialMesh },
  ];
  layers.forEach((layer, idx) => {
    const ly = 140 + idx * 30;
    ctx.fillStyle = layer.ok ? '#34D399' : '#F25B43';
    ctx.fillRect(508, ly - 8, 6, 15);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 10px monospace';
    ctx.fillText(layer.name, 520, ly + 3);
  });

  // Sync progress bar inside right card
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(508, 266, 134, 10, 5);
  ctx.fill();
  ctx.fillStyle = options.partialMesh ? '#F25B43' : '#34D399';
  ctx.beginPath();
  ctx.roundRect(508, 266, options.partialMesh ? 58 : 134, 10, 5);
  ctx.fill();
  ctx.fillStyle = options.partialMesh ? '#FCA5A5' : '#6EE7B7';
  ctx.font = '700 10px monospace';
  ctx.fillText(
    options.partialMesh ? '44% SYNCED · STALLED' : '100% SYNCED · LIVE',
    508,
    292,
  );

  ctx.restore();
}

function renderArBimCanvas(
  ctx: CanvasRenderingContext2D,
  visualState: WorkloadFeedVisualState,
) {
  const isDegraded = visualState === 'degraded';
  const isProtected = visualState === 'protected';

  if (isDegraded) {
    const offscreen = document.createElement('canvas');
    offscreen.width = 72;
    offscreen.height = 36;
    const offCtx = offscreen.getContext('2d');
    if (offCtx) {
      drawArBimScene(offCtx, 72, 36, { partialMesh: true });
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(offscreen, 0, 0, CANVAS_W, CANVAS_H);
    }
    ctx.imageSmoothingEnabled = true;
    // Crisp overlay of stalled missing mesh tiles on top so text remains legible
    drawArBimScene(ctx, CANVAS_W, CANVAS_H, { partialMesh: true });
    // Apply subtle pixel veil across left passthrough zone
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(14, 14, 470, CANVAS_H - 28);

    drawTopLeftHud(ctx, 'AR / BIM · PARTIAL MESH · 148 ms · SYNC STALLED', true);
    drawCenterWarningBanner(
      ctx,
      'DOWNLINK CONGESTION — 3D CLASH OVERLAY UNALIGNED',
    );
  } else {
    ctx.imageSmoothingEnabled = true;
    drawArBimScene(ctx, CANVAS_W, CANVAS_H, { partialMesh: false });
    drawTopLeftHud(
      ctx,
      isProtected
        ? 'AR / BIM · FULL 3D IFC · 14 ms · ±2mm LOCK (SLICE)'
        : 'AR / BIM · FULL 3D IFC · 52 ms · SYNCED',
      false,
    );
  }
}

/* ============================================================================
 * 4. INSPECTION · UAV-02 4K DRONE SURVEY UPLINK SCENE
 * ========================================================================== */
function drawDroneScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: { mode: 'degraded' | 'adjusted' | 'protected' },
) {
  ctx.save();
  ctx.scale(width / CANVAS_W, height / CANVAS_H);

  // Aerial construction roof deck & precinct top-down backdrop
  ctx.fillStyle = '#0F1C34';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Site precinct asphalt & perimeter lane
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(36, 48, 608, 268);

  // Northside Hospital Roof Structure (y=96..276 so center warning banner at y=50..84 clears it)
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2;
  ctx.fillRect(108, 96, 340, 180);
  ctx.strokeRect(108, 96, 340, 180);

  // Rooftop HVAC chillers & helipad circle
  ctx.fillStyle = '#475569';
  ctx.fillRect(132, 118, 68, 40);
  ctx.fillRect(132, 172, 68, 40);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(354, 184, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#FACC15';
  ctx.font = '800 28px sans-serif';
  ctx.fillText('H', 344, 194);

  // 4K Orthomosaic Grid Tiles (2x4 over roof)
  const tileCols = 4;
  const tileRows = 2;
  const tileW = 85;
  const tileH = 90;
  const tileNames = [
    'C-01',
    'C-02',
    'C-03',
    'C-04',
    'D-01',
    'D-02',
    'D-03',
    'D-04',
  ];
  for (let r = 0; r < tileRows; r++) {
    for (let c = 0; c < tileCols; c++) {
      const idx = r * tileCols + c;
      const tx = 108 + c * tileW;
      const ty = 96 + r * tileH;
      const isFailed = options.mode === 'degraded' && idx >= 4;
      const isPaced = options.mode === 'adjusted' && idx >= 5;

      ctx.strokeStyle = isFailed
        ? '#F25B43'
        : isPaced
          ? '#F59E0B'
          : '#34D399';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tx + 2, ty + 2, tileW - 4, tileH - 4);

      if (isFailed) {
        ctx.fillStyle = 'rgba(242, 91, 67, 0.24)';
        ctx.fillRect(tx + 2, ty + 2, tileW - 4, tileH - 4);
      } else if (isPaced) {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
        ctx.fillRect(tx + 2, ty + 2, tileW - 4, tileH - 4);
      } else {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.1)';
        ctx.fillRect(tx + 2, ty + 2, tileW - 4, tileH - 4);
      }

      ctx.fillStyle = isFailed
        ? '#FECACA'
        : isPaced
          ? '#FDE68A'
          : '#A7F3D0';
      ctx.font = '700 10px monospace';
      ctx.fillText(
        `${tileNames[idx]} ${isFailed ? 'ERR' : isPaced ? 'QUEUE' : 'OK'}`,
        tx + 8,
        ty + 18,
      );
    }
  }

  // Right Drone Controller Upload Queue Panel (y=96..304)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.strokeStyle =
    options.mode === 'degraded'
      ? '#F25B43'
      : options.mode === 'adjusted'
        ? '#F59E0B'
        : '#38BDF8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(472, 96, 184, 208, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 11px sans-serif';
  ctx.fillText('UAV-02 Telemetry', 486, 118);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 10px monospace';
  ctx.fillText('ALT 42m AGL · WIND 14kt', 486, 136);
  ctx.fillText('CAM 4K60 · SD BUFFER:', 486, 158);

  // Buffer bar
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(486, 168, 154, 12, 6);
  ctx.fill();
  const bufW =
    options.mode === 'degraded'
      ? 142
      : options.mode === 'adjusted'
        ? 58
        : 12;
  ctx.fillStyle =
    options.mode === 'degraded'
      ? '#F25B43'
      : options.mode === 'adjusted'
        ? '#F59E0B'
        : '#34D399';
  ctx.beginPath();
  ctx.roundRect(486, 168, bufW, 12, 6);
  ctx.fill();

  ctx.fillStyle =
    options.mode === 'degraded'
      ? '#FCA5A5'
      : options.mode === 'adjusted'
        ? '#FDE68A'
        : '#6EE7B7';
  ctx.font = '700 10px monospace';
  ctx.fillText(
    options.mode === 'degraded'
      ? '92% FULL · TIMEOUT RISK'
      : options.mode === 'adjusted'
        ? '38% STEADY · PACED LANE'
        : '4% BUFFER · 40 Mbps BURST',
    486,
    198,
  );

  // Trade-off note inside panel when drone burst is prioritised
  if (options.mode === 'protected') {
    ctx.fillStyle = 'rgba(216, 67, 43, 0.24)';
    ctx.strokeStyle = '#F25B43';
    ctx.beginPath();
    ctx.roundRect(484, 218, 158, 70, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FECACA';
    ctx.font = '700 10px monospace';
    ctx.fillText('TRADEOFF ACTIVE:', 494, 236);
    ctx.font = '600 10px sans-serif';
    ctx.fillText('CAM-04 safety slice', 494, 254);
    ctx.fillText('delayed during burst', 494, 270);
  } else if (options.mode === 'adjusted') {
    ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
    ctx.strokeStyle = '#34D399';
    ctx.beginPath();
    ctx.roundRect(484, 218, 158, 70, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '700 10px monospace';
    ctx.fillText('CLEANLY PACED:', 494, 236);
    ctx.font = '600 10px sans-serif';
    ctx.fillText('Finishes +4 min later;', 494, 254);
    ctx.fillText('safety & ops protected', 494, 270);
  }

  // Center targeting reticle
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(264, 186);
  ctx.lineTo(292, 186);
  ctx.moveTo(278, 172);
  ctx.lineTo(278, 200);
  ctx.stroke();

  ctx.restore();
}

function renderDroneCanvas(
  ctx: CanvasRenderingContext2D,
  visualState: WorkloadFeedVisualState,
) {
  const isDegraded = visualState === 'degraded';
  const isAdjusted = visualState === 'adjusted';

  if (isDegraded) {
    const offscreen = document.createElement('canvas');
    offscreen.width = 64;
    offscreen.height = 32;
    const offCtx = offscreen.getContext('2d');
    if (offCtx) {
      drawDroneScene(offCtx, 64, 32, { mode: 'degraded' });
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(offscreen, 0, 0, CANVAS_W, CANVAS_H);
    }
    ctx.imageSmoothingEnabled = true;
    drawDroneScene(ctx, CANVAS_W, CANVAS_H, { mode: 'degraded' });
    // Corrupt block overlay on failed lower tiles (D-01 to D-04 at y=186..276)
    ctx.fillStyle = 'rgba(242, 91, 67, 0.2)';
    ctx.fillRect(108, 186, 340, 90);

    drawTopLeftHud(ctx, 'UAV-02 · 4K UPLINK STALLED · BUFFER 92%', true);
    drawCenterWarningBanner(
      ctx,
      'UPLINK SATURATED — ORTHOMOSAIC TILES TIMING OUT',
    );
  } else if (isAdjusted) {
    ctx.imageSmoothingEnabled = true;
    drawDroneScene(ctx, CANVAS_W, CANVAS_H, { mode: 'adjusted' });
    drawTopLeftHud(ctx, 'UAV-02 · PACED LANE · ↑23 Mbps · 0% LOSS', false);
  } else {
    ctx.imageSmoothingEnabled = true;
    drawDroneScene(ctx, CANVAS_W, CANVAS_H, { mode: 'protected' });
    drawTopLeftHud(
      ctx,
      visualState === 'protected'
        ? 'UAV-02 · 4K60 BURST · ↑40 Mbps · 14 ms (SLICE)'
        : 'UAV-02 · 4K SURVEY · NOMINAL UPLINK',
      false,
    );
  }
}

/* ============================================================================
 * SHARED CANVAS HUD HELPERS
 * ========================================================================== */
function drawTopLeftHud(
  ctx: CanvasRenderingContext2D,
  text: string,
  isAlert: boolean,
) {
  ctx.font = '700 12px monospace';
  const textW = ctx.measureText(text).width;
  ctx.fillStyle = isAlert ? 'rgba(15, 23, 42, 0.88)' : 'rgba(13, 40, 83, 0.88)';
  ctx.fillRect(14, 14, Math.max(290, textW + 20), 26);
  ctx.fillStyle = isAlert ? '#FCA5A5' : '#6EE7B7';
  ctx.fillText(text, 22, 31);
}

function drawCenterWarningBanner(ctx: CanvasRenderingContext2D, message: string) {
  ctx.font = '700 12px sans-serif';
  const bannerW = Math.min(540, Math.max(336, ctx.measureText(message).width + 44));
  const bx = (CANVAS_W - bannerW) / 2;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = 'rgba(242, 91, 67, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bx, 50, bannerW, 34, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FECACA';
  ctx.textAlign = 'center';
  ctx.fillText(message, CANVAS_W / 2, 71);
  ctx.textAlign = 'left';
}

function getMetricValueColor(tone: WorkloadFeedMetricTone): string {
  switch (tone) {
    case 'danger':
      return 'text-[#D8432B]';
    case 'amber':
      return 'text-amber-700';
    case 'good':
      return 'text-emerald-700';
    case 'brand':
      return 'text-[#0064D2]';
  }
}

export function PriorityFeedModal({
  isOpen,
  onClose,
  snapshot,
  onToggleDynamic5g,
  onSelectPriority,
}: PriorityFeedModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const feedData = getWorkloadFeedInspectorData(
    snapshot,
    snapshot.selectedPriority,
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    switch (feedData.priorityId) {
      case 'safety':
        renderSafetyCanvas(ctx, feedData.visualState, snapshot.excavatorStopped);
        break;
      case 'operations':
        renderTeamsCanvas(ctx, feedData.visualState);
        break;
      case 'digital':
        renderArBimCanvas(ctx, feedData.visualState);
        break;
      case 'inspection':
        renderDroneCanvas(ctx, feedData.visualState);
        break;
    }

    ctx.restore();
  }, [
    isOpen,
    feedData.priorityId,
    feedData.visualState,
    snapshot.excavatorStopped,
  ]);

  if (!isOpen) return null;

  const isDegraded = feedData.visualState === 'degraded';
  const isAdjusted = feedData.visualState === 'adjusted';
  const isProtected = feedData.visualState === 'protected';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B172A]/68 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="priority-feed-modal-title"
        data-testid="priority-feed-modal"
        data-priority-id={feedData.priorityId}
        data-feed-state={feedData.visualState}
        className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#DED5C5] bg-white shadow-2xl"
      >
        {/* Header */}
        <div
          className={`px-6 py-4 text-white flex items-start justify-between gap-4 border-b-2 ${
            isDegraded
              ? 'bg-[#7C2312] border-[#F25B43]/70'
              : isAdjusted
                ? 'bg-[#78350F] border-[#F59E0B]/70'
                : 'telstra-hero-gradient border-[#C8522E]/60'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 border border-white/25 shrink-0">
              <PriorityTabIcon
                priorityId={feedData.priorityId}
                className={`h-5 w-5 ${
                  isDegraded
                    ? 'text-[#FCA5A5]'
                    : isAdjusted
                      ? 'text-[#FCD34D]'
                      : 'text-[#56C2FA]'
                }`}
              />
            </div>
            <div>
              <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-widest text-white/80">
                {feedData.modalKicker}
              </p>
              <h2
                id="priority-feed-modal-title"
                className="mt-0.5 font-display text-lg sm:text-xl font-extrabold text-white"
              >
                {feedData.modalTitle}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Live Feed Inspector"
            data-testid="close-feed-modal-btn"
            className="rounded-lg p-2 text-white/80 hover:bg-white/15 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Synchronized Priority Switcher Bar */}
        <div className="border-b border-[#E2D9C9] bg-[#F6F1E7] px-5 py-2.5 sm:px-6">
          <div
            role="tablist"
            aria-label="Inspect priority traffic feed"
            className="flex flex-wrap items-center gap-1.5"
          >
            {PRIORITY_CHOICES.map((choice) => {
              const choiceFeed = getWorkloadFeedInspectorData(
                snapshot,
                choice.id,
              );
              const isSelected = choice.id === feedData.priorityId;
              return (
                <button
                  key={choice.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  data-testid={`modal-priority-tab-${choice.id}`}
                  onClick={() => onSelectPriority(choice.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2] ${
                    isSelected
                      ? 'bg-[#0D2853] text-white shadow-xs'
                      : 'bg-white text-[#4A433B] border border-[#DED5C5] hover:border-[#355C96] hover:text-[#0D2853]'
                  }`}
                >
                  <PriorityTabIcon
                    priorityId={choice.id}
                    className={`h-3.5 w-3.5 ${
                      isSelected ? 'text-[#56C2FA]' : 'text-[#5C554B]'
                    }`}
                  />
                  {choiceFeed.tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {/* Compact PDU & Slice Session Strip */}
          {(() => {
            const inspectedWorkload = snapshot.workloads.find(
              (w) => w.tokenId === feedData.tokenId,
            );
            const pduLabel = inspectedWorkload?.pduLabel ?? 'Shared Default PDU';
            return (
              <div
                data-testid="modal-pdu-topology"
                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2 text-xs ${
                  !snapshot.dynamic5gActive
                    ? 'border-[#C8522E]/40 bg-[#FDF1EC] text-[#5F1D0E]'
                    : 'border-[#B8CBE3] bg-[#EEF4FB] text-[#0D2853]'
                }`}
              >
                <span className="font-mono-tabular font-bold">
                  {!snapshot.dynamic5gActive
                    ? 'Session: 1 Shared Cradlepoint PDU (No Slice)'
                    : `Session: ${pduLabel} · ${
                        snapshot.sliceArchitecture === 'multi_slice'
                          ? 'Multi-Slice Site'
                          : 'Single Slice'
                      }`}
                </span>
                <span className="font-semibold">
                  {!snapshot.dynamic5gActive
                    ? snapshot.intraDeviceContention
                      ? `Intra-device contention: CCTV ↔ Teams (${snapshot.cradlepointPduUploadMbps} Mbps UL on CPE)`
                      : 'Shared best-effort radio queue'
                    : snapshot.slaMode === 'isolation_only'
                      ? 'Isolation Only (No SLA) — zero intra-device queuing'
                      : `T-Connect SLA Floor Active (↑${snapshot.committedUploadMbps} / ↓${snapshot.committedDownloadMbps} Mbps)`}
                </span>
              </div>
            );
          })()}

          {/* Canvas Traffic Illustration */}
          <div
            className={`relative overflow-hidden rounded-xl border-2 bg-slate-950 ${
              isDegraded
                ? 'border-[#F25B43]'
                : isAdjusted
                  ? 'border-amber-500'
                  : isProtected
                    ? 'border-[#0064D2]'
                    : 'border-[#355C96]'
            }`}
          >
            <canvas
              ref={canvasRef}
              aria-label={`Live traffic inspection visual for ${feedData.tabLabel} in ${feedData.visualState} state`}
              className="block w-full h-auto aspect-[2/1]"
            />
          </div>

          {/* 4-Card Telemetry Readout */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {feedData.metrics.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-[#DED5C5] bg-[#FAF7F2] px-3 py-2.5"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C554B]">
                  {metric.label}
                </p>
                <p
                  className={`mt-1 font-mono-tabular text-xs font-extrabold leading-snug ${getMetricValueColor(
                    metric.tone,
                  )}`}
                >
                  {metric.value}
                </p>
              </div>
            ))}
          </div>

          {/* Explanation & Interactive Traffic Steering Toggle */}
          <div className="flex flex-col gap-4 rounded-xl border border-[#DED5C5] bg-[#FAF7F2] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              {isDegraded ||
              (feedData.priorityId === 'inspection' && isProtected) ? (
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
              <div className="text-xs sm:text-sm text-[#3D3730]">
                <p className="font-bold text-[#0D2853]">
                  {feedData.summaryHeadline}
                </p>
                <p className="mt-0.5 text-[#5C554B]">{feedData.summaryDetail}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                data-testid="modal-traffic-steering-btn"
                onClick={() => onToggleDynamic5g(!snapshot.dynamic5gActive)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-bold text-white transition-colors whitespace-nowrap ${
                  snapshot.dynamic5gActive
                    ? 'bg-[#0064D2] hover:bg-[#0D2853]'
                    : 'bg-[#C8522E] hover:bg-[#A63E1E]'
                }`}
              >
                <Power className="h-4 w-4" aria-hidden="true" />
                {snapshot.dynamic5gActive
                  ? 'Traffic Steering Active · Reset'
                  : 'Activate Traffic Steering'}
                {!snapshot.dynamic5gActive && (
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                )}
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
