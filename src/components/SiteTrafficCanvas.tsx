import { useEffect, useRef } from 'react';
import { SITE_TOKENS } from '../data/constructionData';
import { SimulationSnapshot, SiteTokenId } from '../types/simulation';

interface SiteTrafficCanvasProps {
  snapshot: SimulationSnapshot;
}

interface Packet {
  tokenId: SiteTokenId;
  progress: number;
  speed: number;
  jitterSeed: number;
  laneOffset: number;
  workerIndex: number;
}

const TOKEN_SOURCE_ANCHORS: Record<
  SiteTokenId,
  {
    xRatio: number;
    yRatio: number;
    shortTag: string;
    labelPlacement?: 'right' | 'top' | 'bottom';
  }
> = {
  site_office: {
    xRatio: 0.1,
    yRatio: 0.65,
    shortTag: 'Office Wi-Fi',
    labelPlacement: 'right',
  },
  teams_video: {
    xRatio: 0.105,
    yRatio: 0.34,
    shortTag: 'Teams Video',
    labelPlacement: 'right',
  },
  ai_camera: {
    xRatio: 0.47,
    yRatio: 0.51,
    shortTag: 'AI Safety Cam',
    labelPlacement: 'top',
  },
  iot_sensors: {
    xRatio: 0.535,
    yRatio: 0.65,
    shortTag: 'IoT Sensors',
    labelPlacement: 'bottom',
  },
  ar_bim: {
    xRatio: 0.425,
    yRatio: 0.25,
    shortTag: 'AR / BIM (Direct UE)',
    labelPlacement: 'top',
  },
  drone: {
    xRatio: 0.175,
    yRatio: 0.185,
    shortTag: 'Drone 4K (Direct UE)',
    labelPlacement: 'right',
  },
  wearables: {
    xRatio: 0.31,
    yRatio: 0.77,
    shortTag: 'Worker Mobile UEs',
    labelPlacement: 'bottom',
  },
  autonomous_crane: {
    xRatio: 0.54,
    yRatio: 0.215,
    shortTag: 'Auto Crane (Direct UE)',
    labelPlacement: 'top',
  },
};

// Individual hard-hat workers carrying their own 5G mobile UEs across the site
const WORKER_UE_SPOTS = [
  { xRatio: 0.315, yRatio: 0.77, vest: '#F25B43', hat: '#FACC15' },
  { xRatio: 0.225, yRatio: 0.57, vest: '#38BDF8', hat: '#FFFFFF' },
  { xRatio: 0.415, yRatio: 0.43, vest: '#F25B43', hat: '#FACC15' },
  { xRatio: 0.425, yRatio: 0.73, vest: '#FB923C', hat: '#FFFFFF' },
];

export function SiteTrafficCanvas({ snapshot }: SiteTrafficCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const snapshotRef = useRef(snapshot);
  const packetsRef = useRef<Packet[]>([]);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const renderOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    snapshotRef.current = snapshot;
    renderOnceRef.current?.();
  }, [snapshot]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    const getStageProgress = (stageId: string): number => {
      if (stageId === 'setup') return 0;
      if (stageId === 'build') return 0.48;
      if (stageId === 'storm') return 0.86;
      return 1;
    };
    let visualBuildProgress = getStageProgress(snapshotRef.current.stage.id);

    // Preload Telstra Dynamic 5G brand image for the text-free 5G SA Core emblem
    if (!logoImgRef.current && typeof Image !== 'undefined') {
      const img = new Image();
      img.src = '/assets/telstra-dynamic5g-logo.jpg';
      img.onload = () => {
        if (prefersReducedMotion) {
          renderOnceRef.current?.();
        }
      };
      logoImgRef.current = img;
    }

    if (packetsRef.current.length === 0) {
      const seeded: Packet[] = [];
      SITE_TOKENS.forEach((token, idx) => {
        const count =
          token.id === 'drone'
            ? 7
            : token.id === 'wearables'
              ? 8
              : token.id === 'ai_camera'
                ? 6
                : 4;
        for (let i = 0; i < count; i++) {
          seeded.push({
            tokenId: token.id,
            progress: (i / count + idx * 0.11) % 1,
            speed: 0.22 + (token.bandwidthMbps / 120) * 0.18,
            jitterSeed: (idx * 31 + i * 17) % 100,
            laneOffset: ((i % 3) - 1) * 4,
            workerIndex: i % WORKER_UE_SPOTS.length,
          });
        }
      });
      packetsRef.current = seeded;
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(360, Math.round(rect.width));
      const h = Math.max(380, Math.round(rect.height));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const drawRoundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number,
    ) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
    };

    const drawTextPill = (
      text: string,
      x: number,
      y: number,
      font: string,
      textColor: string,
      align: CanvasTextAlign = 'left',
    ) => {
      ctx.save();
      ctx.font = font;
      const metrics = ctx.measureText(text);
      const pxMatch = font.match(/(\d+(?:\.\d+)?)px/);
      const pxSize = pxMatch ? parseFloat(pxMatch[1]) : 16;
      const padX = Math.round(pxSize * 0.56);
      const boxW = metrics.width + padX * 2;
      const boxH = Math.round(pxSize * 1.48);
      let boxX = x - padX;
      if (align === 'center') boxX = x - boxW / 2;
      if (align === 'right') boxX = x - boxW + padX;
      const boxY = y - Math.round(pxSize * 1.06);

      drawRoundedRect(boxX, boxY, boxW, boxH, 7);
      ctx.fillStyle = 'rgba(7, 20, 46, 0.86)';
      ctx.fill();

      ctx.fillStyle = textColor;
      ctx.textAlign = align;
      ctx.fillText(text, x, y);
      ctx.restore();
    };

    const drawSiteCrestIcon = (ix: number, iy: number) => {
      ctx.save();
      ctx.translate(ix, iy);
      ctx.scale(1.35, 1.35);
      drawRoundedRect(0, 0, 24, 24, 6);
      ctx.fillStyle = 'rgba(0, 100, 210, 0.9)';
      ctx.fill();
      ctx.strokeStyle = '#F25B43';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Crane mast + girder silhouette inside site crest
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(7, 19);
      ctx.lineTo(7, 6);
      ctx.lineTo(18, 6);
      ctx.moveTo(7, 10);
      ctx.lineTo(12, 6);
      ctx.moveTo(15.5, 6);
      ctx.lineTo(15.5, 13);
      ctx.stroke();

      ctx.fillStyle = '#FACC15';
      ctx.fillRect(13.5, 13, 4, 3.5);
      ctx.restore();
    };

    const drawHospitalCrossBadge = (
      cx: number,
      cy: number,
      radius: number,
      highlight = false,
    ) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = highlight ? '#EF4444' : '#DC2626';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const armLen = radius * 0.56;
      const armThick = radius * 0.34;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - armThick / 2, cy - armLen, armThick, armLen * 2);
      ctx.fillRect(cx - armLen, cy - armThick / 2, armLen * 2, armThick);
      ctx.restore();
    };

    // Network Traffic Thermal Heatmap across the Construction Site Pad
    const drawSiteTrafficHeatmap = (
      padX: number,
      padY: number,
      padW: number,
      padH: number,
      width: number,
      height: number,
      snap: SimulationSnapshot,
      protectedIds: SiteTokenId[],
      tElapsed: number,
    ) => {
      ctx.save();
      drawRoundedRect(padX, padY, padW, padH, 14);
      ctx.clip();

      const isStorm = snap.isStormOverloaded && !snap.dynamic5gActive;
      const pulseFactor = 1 + Math.sin(tElapsed * 2.2) * 0.06;

      interface HeatNode {
        x: number;
        y: number;
        radius: number;
        intensity: number; // 0.3 .. 1.0
        isProtectedZone: boolean;
      }

      const heatNodes: HeatNode[] = [];

      snap.activeTokens.forEach((tokenId) => {
        const anchor = TOKEN_SOURCE_ANCHORS[tokenId];
        const meta = SITE_TOKENS.find((t) => t.id === tokenId);
        if (!anchor || !meta) return;
        const wl = snap.workloads.find((w) => w.tokenId === tokenId);
        const totalMbps = wl
          ? wl.uploadMbps + wl.downloadMbps
          : meta.uploadMbps + meta.downloadMbps;
        const isProtectedNode =
          snap.dynamic5gActive && protectedIds.includes(tokenId);
        const baseIntensity = Math.min(
          1,
          0.35 + (totalMbps / 45) * 0.55 + (isStorm ? 0.18 : 0),
        );

        if (tokenId === 'wearables') {
          const visWorkers =
            snap.stage.id === 'setup' || snap.stage.id === 'handover' ? 2 : 4;
          WORKER_UE_SPOTS.slice(0, visWorkers).forEach((w) => {
            heatNodes.push({
              x: width * w.xRatio,
              y: height * w.yRatio,
              radius: (isStorm ? 64 : 52) * pulseFactor,
              intensity: Math.min(1, baseIntensity + (isStorm ? 0.16 : 0)),
              isProtectedZone: isProtectedNode,
            });
          });
        } else {
          heatNodes.push({
            x: width * anchor.xRatio,
            y: height * anchor.yRatio,
            radius:
              (74 + Math.min(48, totalMbps * 1.15)) *
              (isStorm ? 1.16 : 1) *
              pulseFactor,
            intensity: baseIntensity,
            isProtectedZone: isProtectedNode,
          });
        }
      });

      // Site office local aggregation glow
      heatNodes.push({
        x: width * 0.1,
        y: height * 0.675,
        radius: (isStorm ? 86 : 68) * pulseFactor,
        intensity: isStorm ? 0.86 : 0.55,
        isProtectedZone: snap.dynamic5gActive,
      });

      // Render thermal blobs (cyan/green -> amber -> coral/crimson; cool cyan/cobalt for protected slices)
      heatNodes.forEach((node, idx) => {
        const grad = ctx.createRadialGradient(
          node.x,
          node.y,
          4,
          node.x,
          node.y,
          node.radius,
        );

        if (node.isProtectedZone && snap.dynamic5gActive) {
          grad.addColorStop(0, `rgba(56, 189, 248, ${0.46 * node.intensity})`);
          grad.addColorStop(0.35, `rgba(0, 100, 210, ${0.34 * node.intensity})`);
          grad.addColorStop(0.7, `rgba(16, 185, 129, ${0.16 * node.intensity})`);
          grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        } else if (isStorm || node.intensity >= 0.78) {
          grad.addColorStop(0, `rgba(239, 68, 68, ${0.52 * node.intensity})`);
          grad.addColorStop(0.3, `rgba(242, 91, 67, ${0.4 * node.intensity})`);
          grad.addColorStop(0.6, `rgba(245, 158, 11, ${0.24 * node.intensity})`);
          grad.addColorStop(0.85, `rgba(34, 197, 94, ${0.1 * node.intensity})`);
          grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        } else {
          grad.addColorStop(0, `rgba(250, 204, 21, ${0.36 * node.intensity})`);
          grad.addColorStop(0.38, `rgba(34, 197, 94, ${0.28 * node.intensity})`);
          grad.addColorStop(0.72, `rgba(14, 165, 233, ${0.18 * node.intensity})`);
          grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fill();

        // Subtle thermal contour ring on high-traffic hotspots
        if (node.intensity >= 0.7 && idx % 2 === 0) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius * 0.44, 0, Math.PI * 2);
          ctx.setLineDash([3, 4]);
          ctx.strokeStyle = node.isProtectedZone
            ? 'rgba(86, 194, 250, 0.35)'
            : 'rgba(246, 176, 146, 0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.setLineDash([]);
        }
      });

      ctx.restore();
    };

    // Helper for rotating construction vehicle wheels
    const drawSpinningWheel = (
      wx: number,
      wy: number,
      r: number,
      angle: number,
      rimColor = '#94A3B8',
    ) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(wx, wy, r, 0, Math.PI * 2);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Rotating spoke cross
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1;
      for (let s = 0; s < 2; s++) {
        const a = angle + s * (Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(wx - Math.cos(a) * (r - 1.2), wy - Math.sin(a) * (r - 1.2));
        ctx.lineTo(wx + Math.cos(a) * (r - 1.2), wy + Math.sin(a) * (r - 1.2));
        ctx.stroke();
      }
      ctx.restore();
    };

    // Animated Worker with Hard Hat + Handheld 5G Mobile Smartphone UE
    const drawWorkerWithMobileUe = (
      wx: number,
      wy: number,
      vestColor: string,
      hatColor: string,
      isActiveUe: boolean,
      isAlertHazard: boolean,
      tElapsed: number,
      idx: number,
    ) => {
      ctx.save();
      const strideX = isAlertHazard ? 0 : Math.sin(tElapsed * 1.15 + idx * 1.7) * 5;
      const bob = Math.sin(tElapsed * 3.2 + idx * 1.4) * 1.4;
      const x = wx + strideX;
      const y = wy + bob;

      ctx.translate(x, y);
      ctx.scale(1.42, 1.42);
      ctx.translate(-x, -y);

      // Ground hazard/signal halo (pulses urgently when hazard is delayed)
      const hazardPulse = isAlertHazard ? 13 + Math.sin(tElapsed * 8) * 3 : 10;
      ctx.beginPath();
      ctx.arc(x, y, hazardPulse, 0, Math.PI * 2);
      ctx.fillStyle = isAlertHazard
        ? 'rgba(242, 91, 67, 0.38)'
        : isActiveUe
          ? 'rgba(86, 194, 250, 0.18)'
          : 'rgba(148, 163, 184, 0.14)';
      ctx.fill();

      // High-vis torso
      drawRoundedRect(x - 4.5, y - 1, 9, 9, 2.5);
      ctx.fillStyle = vestColor;
      ctx.fill();

      // Head + Hard hat
      ctx.beginPath();
      ctx.arc(x, y - 4.5, 3.3, 0, Math.PI * 2);
      ctx.fillStyle = '#FDE68A';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y - 5.5, 4.2, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = hatColor;
      ctx.fill();

      // Handheld Mobile Device (UE) raised in right hand
      const phoneX = x + 5.5;
      const phoneY = y - 5.5;
      drawRoundedRect(phoneX, phoneY, 4.8, 8.2, 1.1);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.strokeStyle = isActiveUe ? '#56C2FA' : '#94A3B8';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Glowing phone screen dot
      ctx.fillStyle = isActiveUe ? '#F6B092' : '#64748B';
      ctx.fillRect(phoneX + 1.2, phoneY + 1.6, 2.4, 4.2);

      // Dual pulsing 5G signal ripples off the worker's smartphone
      if (isActiveUe) {
        for (let r = 0; r < 2; r++) {
          const pulse = (tElapsed * 1.6 + idx * 0.35 + r * 0.5) % 1;
          ctx.beginPath();
          ctx.arc(
            phoneX + 2.4,
            phoneY,
            4 + pulse * 10,
            Math.PI * 1.15,
            Math.PI * 1.85,
          );
          ctx.strokeStyle = `rgba(246, 176, 146, ${(1 - pulse) * 0.85})`;
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
      }

      ctx.restore();
    };

    // Construction Vehicles: Crane Truck, Forklift, Dump Truck, and Handover Ambulance
    const drawConstructionVehicles = (
      width: number,
      height: number,
      gwX: number,
      gwY: number,
      mastX: number,
      mastY: number,
      snap: SimulationSnapshot,
      tElapsed: number,
    ) => {
      if (snap.stage.id === 'handover') {
        // Handover Night Scene: Animated Ambulance arriving along lower hospital road
        const ambCycle = (tElapsed * 0.085) % 1;
        const ambX = width * 0.14 + Math.sin(ambCycle * Math.PI * 2) * (width * 0.14) + width * 0.14;
        const ambY = height * 0.775;
        ctx.save();
        ctx.translate(ambX, ambY);
        ctx.scale(1.32, 1.32);
        ctx.translate(-ambX, -ambY);
        // Headlight beam
        const beamGrad = ctx.createLinearGradient(ambX + 38, ambY + 4, ambX + 74, ambY + 4);
        beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.38)');
        beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(ambX + 38, ambY + 2);
        ctx.lineTo(ambX + 74, ambY - 7);
        ctx.lineTo(ambX + 74, ambY + 13);
        ctx.closePath();
        ctx.fill();

        // Body
        drawRoundedRect(ambX, ambY - 4, 38, 15, 3);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // Red medical stripe & cross
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(ambX + 2, ambY + 4, 34, 3);
        ctx.fillRect(ambX + 10, ambY - 1, 5, 2);
        ctx.fillRect(ambX + 11.5, ambY - 2.5, 2, 5);
        // Windshield
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(ambX + 28, ambY - 2, 8, 6);
        // Flashing red/blue siren beacon
        const sirenBlue = Math.sin(tElapsed * 14) > 0;
        ctx.beginPath();
        ctx.arc(ambX + 26, ambY - 6, 3, 0, Math.PI * 2);
        ctx.fillStyle = sirenBlue ? '#38BDF8' : '#EF4444';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ambX + 26, ambY - 6, 8, 0, Math.PI * 2);
        ctx.fillStyle = sirenBlue
          ? 'rgba(56, 189, 248, 0.25)'
          : 'rgba(239, 68, 68, 0.25)';
        ctx.fill();

        const wheelRot = ambX * 0.28;
        drawSpinningWheel(ambX + 8, ambY + 12, 3.8, wheelRot);
        drawSpinningWheel(ambX + 30, ambY + 12, 3.8, wheelRot);
        ctx.restore();

        drawTextPill(
          snap.fibreCutActive
            ? snap.dynamic5gActive
              ? 'Emergency Dispatch · 5G SLA LIVE'
              : 'Emergency Dispatch · 5G BEST-EFFORT'
            : 'Emergency Dispatch · 5G',
          ambX + 25,
          ambY + 41,
          '700 14px "DM Sans", sans-serif',
          snap.fibreCutActive
            ? snap.dynamic5gActive
              ? '#6EE7B7'
              : '#FDE68A'
            : '#BAE6FD',
          'center',
        );
        return;
      }

      // 1. Crane Truck (patrols access lane with articulated boom + swinging steel girder hoist)
      const ctDrift = Math.sin(tElapsed * 0.48) * 16;
      const ctX = width * 0.148 + ctDrift;
      const ctY = height * 0.505;
      ctx.save();
      ctx.translate(ctX, ctY);
      ctx.scale(1.28, 1.28);
      ctx.translate(-ctX, -ctY);
      // Chassis & flatbed
      drawRoundedRect(ctX, ctY, 44, 12, 2.5);
      ctx.fillStyle = '#1E3A8A';
      ctx.fill();
      ctx.strokeStyle = '#56C2FA';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // Outrigger stabiliser feet pulsing gently
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ctX + 4, ctY + 11);
      ctx.lineTo(ctX + 1, ctY + 15);
      ctx.moveTo(ctX + 28, ctY + 11);
      ctx.lineTo(ctX + 28, ctY + 15);
      ctx.stroke();
      // Cab
      drawRoundedRect(ctX + 31, ctY - 9, 14, 11, 2);
      ctx.fillStyle = '#F25B43';
      ctx.fill();
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(ctX + 36, ctY - 7, 7, 5);

      // Flashing amber cab safety strobe
      if (Math.sin(tElapsed * 8) > -0.1) {
        ctx.beginPath();
        ctx.arc(ctX + 36, ctY - 11, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = '#FACC15';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ctX + 36, ctY - 11, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
        ctx.fill();
      }

      // Articulated telescopic hydraulic crane boom raising/sweeping smoothly
      const boomLift = Math.sin(tElapsed * 1.15) * 6;
      const boomReach = Math.cos(tElapsed * 0.85) * 4;
      const knuckleX = ctX + 12 + boomReach * 0.4;
      const knuckleY = ctY - 23 - boomLift;
      const tipX = ctX - 8 + boomReach;
      const tipY = ctY - 15 - boomLift * 0.6;

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ctX + 24, ctY);
      ctx.lineTo(knuckleX, knuckleY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Telescoping hoist cable + suspended steel beam load
      const cableDrop = 10 + (Math.sin(tElapsed * 1.6) + 1) * 4.5;
      const swayX = Math.sin(tElapsed * 2.1) * 2.2;
      const hookX = tipX + swayX;
      const hookY = tipY + cableDrop;
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(hookX, hookY);
      ctx.stroke();
      ctx.fillStyle = '#56C2FA';
      ctx.fillRect(hookX - 6, hookY, 12, 3.5);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1;
      ctx.strokeRect(hookX - 6, hookY, 12, 3.5);

      // Spinning wheels synced to truck motion
      const ctWheelAngle = ctDrift * 0.25;
      [ctX + 8, ctX + 20, ctX + 37].forEach((wx) => {
        drawSpinningWheel(wx, ctY + 13, 4, ctWheelAngle);
      });
      ctx.restore();
      drawTextPill(
        'Crane Truck',
        ctX + 25,
        ctY + 41,
        '700 14.5px "DM Sans", sans-serif',
        '#E2E8F0',
        'center',
      );

      // 2. Forklift (laydown yard gliding horizontally near Site Office with lifting forks & flashing beacon)
      const flDrift = Math.sin(tElapsed * 1.25) * 16;
      const flX = width * 0.195 + flDrift;
      const flY = height * 0.735;
      ctx.save();
      ctx.translate(flX, flY);
      ctx.scale(1.28, 1.28);
      ctx.translate(-flX, -flY);
      drawRoundedRect(flX, flY, 22, 12, 3);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(flX + 4, flY - 9, 10, 9);
      // Flashing amber strobe on roll cage
      if (Math.cos(tElapsed * 9) > 0) {
        ctx.beginPath();
        ctx.arc(flX + 9, flY - 10.5, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#FACC15';
        ctx.fill();
      }
      // Mast & lifting forks
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(flX + 23, flY + 11);
      ctx.lineTo(flX + 23, flY - 12);
      ctx.stroke();
      const forkLiftY = flY + 6 - Math.abs(Math.sin(tElapsed * 1.45)) * 8;
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(flX + 23, forkLiftY);
      ctx.lineTo(flX + 33, forkLiftY);
      ctx.stroke();
      // Pallet crate
      ctx.fillStyle = '#F6B092';
      ctx.fillRect(flX + 25, forkLiftY - 6, 7, 5);
      const flWheelAngle = flDrift * 0.28;
      [flX + 5, flX + 17].forEach((wx) => {
        drawSpinningWheel(wx, flY + 13, 3.6, flWheelAngle);
      });
      ctx.restore();
      drawTextPill(
        'Forklift',
        flX + 17,
        flY + 41,
        '700 14.5px "DM Sans", sans-serif',
        '#E2E8F0',
        'center',
      );

      // 3. Dump Truck (earthworks safety zone — reversing radar arcs + emergency stop pulse when halted!)
      const dtDrift = snap.excavatorStopped ? 0 : Math.sin(tElapsed * 1.75) * 12;
      const dtX = width * 0.475 + dtDrift;
      const dtY = height * 0.78;
      ctx.save();
      ctx.translate(dtX, dtY);
      ctx.scale(1.28, 1.28);
      ctx.translate(-dtX, -dtY);
      // Tilted dump bed
      const tilt = snap.excavatorStopped ? 0 : Math.max(0, Math.sin(tElapsed * 1.25)) * 0.18;
      ctx.save();
      ctx.translate(dtX + 6, dtY + 4);
      ctx.rotate(-tilt);
      drawRoundedRect(-2, -11, 24, 12, 2);
      ctx.fillStyle = '#F25B43';
      ctx.fill();
      ctx.strokeStyle = '#F6B092';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();

      // Cab
      drawRoundedRect(dtX + 28, dtY - 4, 13, 12, 2);
      ctx.fillStyle = '#0064D2';
      ctx.fill();
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(dtX + 33, dtY - 2, 6, 5);

      // Reversing radar / safety alert arcs behind dump truck toward nearby worker
      const radarOriginX = dtX - 2;
      const radarOriginY = dtY + 2;
      for (let arc = 0; arc < 2; arc++) {
        const phase = (tElapsed * 1.8 + arc * 0.5) % 1;
        ctx.beginPath();
        ctx.arc(
          radarOriginX,
          radarOriginY,
          7 + phase * 14,
          Math.PI * 0.72,
          Math.PI * 1.28,
        );
        ctx.strokeStyle = snap.excavatorStopped
          ? `rgba(110, 231, 183, ${(1 - phase) * 0.85})`
          : `rgba(242, 91, 67, ${(1 - phase) * 0.9})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Brake-engaged emerald ring when safety steering stops the plant
      if (snap.excavatorStopped) {
        const lockPulse = (tElapsed * 1.4) % 1;
        ctx.beginPath();
        ctx.ellipse(
          dtX + 20,
          dtY + 5,
          28 + lockPulse * 8,
          17 + lockPulse * 5,
          0,
          0,
          Math.PI * 2,
        );
        ctx.strokeStyle = `rgba(110, 231, 183, ${(1 - lockPulse) * 0.7})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      const dtWheelAngle = dtDrift * 0.25;
      [dtX + 9, dtX + 20, dtX + 35].forEach((wx) => {
        drawSpinningWheel(wx, dtY + 10, 4, dtWheelAngle, '#CBD5E1');
      });

      // Cab 5G V2X antenna dot on Dump Truck
      ctx.beginPath();
      ctx.arc(dtX + 35, dtY - 8, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = snap.excavatorStopped ? '#6EE7B7' : '#F25B43';
      ctx.fill();
      ctx.restore();

      drawTextPill(
        snap.excavatorStopped ? 'STOPPED' : 'DUMP TRUCK',
        dtX + 26,
        dtY + 37,
        '700 14px "IBM Plex Mono", monospace',
        snap.excavatorStopped ? '#6EE7B7' : '#FDE68A',
        'center',
      );

      // Machinery wireless telemetry connections (Crane Truck & Forklift -> Cradlepoint; Dump Truck -> Mobile Tower)
      const gwTargetX = gwX - 44;
      const gwTargetY = gwY;
      const towerTargetX = mastX - 12;
      const towerTargetY = mastY - 58;
      const dotPhase = (tElapsed * 0.55) % 1;

      const drawMachineryLink = (
        sx: number,
        sy: number,
        tx: number,
        ty: number,
        ctrlX: number,
        ctrlY: number,
        color: string,
        dashed: boolean,
        dotColor: string,
      ) => {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(ctrlX, ctrlY, tx, ty);
        if (dashed) {
          ctx.setLineDash([4, 4]);
          ctx.lineDashOffset = -tElapsed * 20;
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.setLineDash([]);

        const t = dotPhase;
        const bx = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * ctrlX + t * t * tx;
        const by = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * ctrlY + t * t * ty;
        ctx.beginPath();
        ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = dotColor;
        ctx.fill();
        ctx.restore();
      };

      // Crane Truck -> Cradlepoint (Site Fixed Wireless)
      drawMachineryLink(
        ctX + 41,
        ctY - 8,
        gwTargetX,
        gwTargetY - 4,
        (ctX + 41 + gwTargetX) * 0.5,
        ctY - 22,
        'rgba(86, 194, 250, 0.45)',
        false,
        '#56C2FA',
      );

      // Forklift -> Cradlepoint (Site Fixed Wireless)
      drawMachineryLink(
        flX + 14,
        flY - 9,
        gwTargetX,
        gwTargetY + 10,
        (flX + gwTargetX) * 0.52,
        flY - 24,
        'rgba(86, 194, 250, 0.45)',
        false,
        '#56C2FA',
      );

      // Dump Truck -> Telstra 5G SA Tower (Direct 5G V2X Safety Link)
      drawMachineryLink(
        dtX + 36,
        dtY - 8,
        towerTargetX,
        towerTargetY,
        (dtX + towerTargetX) * 0.58,
        height * 0.84,
        snap.excavatorStopped
          ? 'rgba(110, 231, 183, 0.72)'
          : 'rgba(246, 176, 146, 0.48)',
        true,
        snap.excavatorStopped ? '#6EE7B7' : '#F6B092',
      );
    };

    const drawTokenIcon = (
      tokenId: SiteTokenId,
      cx: number,
      cy: number,
      color: string,
      isProtected: boolean,
      isDirectUe: boolean,
      tElapsed: number,
    ) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fillStyle = isProtected
        ? 'rgba(0, 100, 210, 0.96)'
        : isDirectUe
          ? 'rgba(34, 22, 54, 0.94)'
          : 'rgba(13, 40, 83, 0.95)';
      ctx.fill();
      ctx.strokeStyle = isProtected
        ? '#F25B43'
        : isDirectUe
          ? '#F6B092'
          : color;
      ctx.lineWidth = isProtected ? 3 : 2.1;
      ctx.stroke();

      ctx.translate(cx, cy);
      ctx.scale(1.42, 1.42);
      ctx.translate(-cx, -cy);

      ctx.strokeStyle = '#FFFFFF';
      ctx.fillStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      switch (tokenId) {
        case 'drone': {
          // Animated downward 4K aerial survey scan cone
          const scanSweepX = Math.sin(tElapsed * 2.2) * 5;
          ctx.beginPath();
          ctx.moveTo(cx, cy + 4);
          ctx.lineTo(cx - 12 + scanSweepX, cy + 28);
          ctx.lineTo(cx + 12 + scanSweepX, cy + 28);
          ctx.closePath();
          ctx.fillStyle = isProtected
            ? 'rgba(86, 194, 250, 0.24)'
            : 'rgba(245, 158, 11, 0.22)';
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(cx - 7, cy - 5);
          ctx.lineTo(cx + 7, cy + 5);
          ctx.moveTo(cx + 7, cy - 5);
          ctx.lineTo(cx - 7, cy + 5);
          ctx.stroke();
          const rotorR = 2.6 + Math.sin(tElapsed * 18) * 0.6;
          [
            [-7, -5],
            [7, -5],
            [-7, 5],
            [7, 5],
          ].forEach(([dx, dy]) => {
            ctx.beginPath();
            ctx.arc(cx + dx, cy + dy, rotorR, 0, Math.PI * 2);
            ctx.strokeStyle = '#F6B092';
            ctx.stroke();
          });
          ctx.beginPath();
          ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          break;
        }
        case 'ai_camera': {
          // Animated sweeping CCTV field of view cone
          const scanSweep = Math.sin(tElapsed * 1.9) * 3;
          ctx.beginPath();
          ctx.moveTo(cx + 6, cy - 1);
          ctx.lineTo(cx + 25, cy - 10 + scanSweep);
          ctx.lineTo(cx + 25, cy + 8 + scanSweep);
          ctx.closePath();
          ctx.fillStyle = isProtected
            ? 'rgba(86, 194, 250, 0.34)'
            : 'rgba(242, 91, 67, 0.28)';
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          drawRoundedRect(cx - 7, cy - 4.5, 10, 8, 1.5);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(cx + 3, cy - 2);
          ctx.lineTo(cx + 7.5, cy - 4);
          ctx.lineTo(cx + 7.5, cy + 3.5);
          ctx.lineTo(cx + 3, cy + 1.5);
          ctx.closePath();
          ctx.fill();
          break;
        }
        case 'ar_bim': {
          ctx.beginPath();
          ctx.moveTo(cx, cy - 7);
          ctx.lineTo(cx + 6.5, cy - 3.5);
          ctx.lineTo(cx + 6.5, cy + 3.5);
          ctx.lineTo(cx, cy + 7);
          ctx.lineTo(cx - 6.5, cy + 3.5);
          ctx.lineTo(cx - 6.5, cy - 3.5);
          ctx.closePath();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx - 6.5, cy - 3.5);
          ctx.lineTo(cx, cy);
          ctx.lineTo(cx + 6.5, cy - 3.5);
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, cy + 7);
          ctx.stroke();
          break;
        }
        case 'wearables': {
          // Smartphone + signal arc icon for BYOD worker mobiles
          drawRoundedRect(cx - 4, cy - 6.5, 8, 13, 1.8);
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
          ctx.fillStyle = '#F25B43';
          ctx.fillRect(cx - 2.3, cy - 4, 4.6, 7.5);
          ctx.beginPath();
          ctx.arc(cx + 5, cy - 4, 4, -Math.PI * 0.45, Math.PI * 0.2);
          ctx.strokeStyle = '#F6B092';
          ctx.stroke();
          break;
        }
        case 'teams_video': {
          drawRoundedRect(cx - 7, cy - 5, 14, 10, 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy - 1.5, 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx, cy + 4, 3.5, Math.PI, 0);
          ctx.stroke();
          break;
        }
        case 'iot_sensors': {
          ctx.beginPath();
          ctx.arc(cx, cy + 1, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx, cy + 1, 5.5, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy + 1, 8.5, Math.PI * 1.2, Math.PI * 1.8);
          ctx.stroke();
          break;
        }
        case 'site_office': {
          ctx.beginPath();
          ctx.arc(cx, cy + 4, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx, cy + 4, 5.2, Math.PI * 1.2, Math.PI * 1.8);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy + 4, 8.5, Math.PI * 1.18, Math.PI * 1.82);
          ctx.stroke();
          break;
        }
        case 'autonomous_crane': {
          // Autonomous tower crane jib + 5G telemetry beacon
          ctx.beginPath();
          ctx.moveTo(cx - 5, cy + 7);
          ctx.lineTo(cx - 5, cy - 6);
          ctx.lineTo(cx + 8, cy - 6);
          ctx.moveTo(cx - 5, cy - 2);
          ctx.lineTo(cx, cy - 6);
          ctx.moveTo(cx + 5, cy - 6);
          ctx.lineTo(cx + 5, cy + 1);
          ctx.stroke();
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(cx + 3, cy + 1, 4, 3.5);
          ctx.beginPath();
          ctx.arc(cx - 5, cy - 7, 3.2, Math.PI * 1.15, Math.PI * 1.85);
          ctx.strokeStyle = '#56C2FA';
          ctx.stroke();
          break;
        }
      }
      ctx.restore();
    };

    // Text-free Telstra 5G Core Icon + Brand Logo Emblem
    const drawTelstraCoreLogoNode = (
      coreX: number,
      coreY: number,
      isProtected: boolean,
      isStorm: boolean,
      tElapsed: number,
    ) => {
      ctx.save();

      // Animated concentric energy rings around the Core emblem
      for (let ring = 0; ring < 2; ring++) {
        const phase = (tElapsed * 0.75 + ring * 0.5) % 1;
        const r = 38 + phase * 18;
        ctx.beginPath();
        ctx.arc(coreX, coreY, r, 0, Math.PI * 2);
        ctx.strokeStyle = isProtected
          ? `rgba(242, 91, 67, ${(1 - phase) * 0.55})`
          : isStorm
            ? `rgba(245, 158, 11, ${(1 - phase) * 0.38})`
            : `rgba(86, 194, 250, ${(1 - phase) * 0.42})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      // Outer Core Shield Card (No text, bold readable footprint for right corridor)
      drawRoundedRect(coreX - 42, coreY - 54, 84, 108, 18);
      const coreGrad = ctx.createLinearGradient(
        coreX - 42,
        coreY - 54,
        coreX + 42,
        coreY + 54,
      );
      coreGrad.addColorStop(0, isProtected ? '#0064D2' : '#0D2853');
      coreGrad.addColorStop(1, isProtected ? '#0A2250' : '#091836');
      ctx.fillStyle = coreGrad;
      ctx.fill();
      ctx.strokeStyle = isProtected ? '#F25B43' : '#56C2FA';
      ctx.lineWidth = isProtected ? 3 : 2.1;
      ctx.stroke();

      // Small server/core status dots at top of Core icon
      [-12, 0, 12].forEach((dx, i) => {
        ctx.beginPath();
        ctx.arc(coreX + dx, coreY - 39, 3, 0, Math.PI * 2);
        ctx.fillStyle = isProtected
          ? i === 1
            ? '#F25B43'
            : '#56C2FA'
          : isStorm && i === 0
            ? '#F25B43'
            : '#56C2FA';
        ctx.fill();
      });

      // Circular Telstra Dynamic 5G Logo Image (no text)
      const imgRadius = 28;
      const imgY = coreY + 5;
      ctx.save();
      ctx.beginPath();
      ctx.arc(coreX, imgY, imgRadius, 0, Math.PI * 2);
      ctx.clip();

      const logoImg = logoImgRef.current;
      if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
        ctx.drawImage(
          logoImg,
          coreX - imgRadius,
          imgY - imgRadius,
          imgRadius * 2,
          imgRadius * 2,
        );
      } else {
        // Fallback crisp Coral + Blue vector tower mark
        ctx.fillStyle = '#F25B43';
        ctx.fillRect(
          coreX - imgRadius,
          imgY - imgRadius,
          imgRadius * 2,
          imgRadius * 2,
        );
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(coreX - 10, imgY + 15);
        ctx.lineTo(coreX, imgY - 14);
        ctx.lineTo(coreX + 10, imgY + 15);
        ctx.stroke();
      }
      ctx.restore();

      // Crisp border ring around circular logo
      ctx.beginPath();
      ctx.arc(coreX, imgY, imgRadius + 1.2, 0, Math.PI * 2);
      ctx.strokeStyle = isProtected ? '#F6B092' : '#56C2FA';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.restore();
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!prefersReducedMotion) {
        elapsed += dt;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      ctx.save();
      ctx.scale(dpr, dpr);

      const snap = snapshotRef.current;
      const isNightHandover = snap.stage.id === 'handover';
      const isStorm = snap.isStormOverloaded && !snap.dynamic5gActive;
      const isProtected = snap.dynamic5gActive;
      const isFibreCutBestEffort =
        isNightHandover && snap.fibreCutActive && !snap.dynamic5gActive;
      const isFibreCutFailover =
        isNightHandover && snap.fibreCutActive && snap.dynamic5gActive;

      const targetBuildProgress = getStageProgress(snap.stage.id);
      if (prefersReducedMotion) {
        visualBuildProgress = targetBuildProgress;
      } else {
        visualBuildProgress +=
          (targetBuildProgress - visualBuildProgress) * Math.min(1, dt * 3.8);
        if (Math.abs(targetBuildProgress - visualBuildProgress) < 0.002) {
          visualBuildProgress = targetBuildProgress;
        }
      }

      // 1. Rich Telstra Brand Theme Background (Deep Navy -> Telstra Cobalt Blue + Coral Glow)
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      if (isNightHandover) {
        bgGrad.addColorStop(0, '#071738');
        bgGrad.addColorStop(0.55, '#0D2853');
        bgGrad.addColorStop(1, '#003F8C');
      } else {
        bgGrad.addColorStop(0, '#081D45');
        bgGrad.addColorStop(0.52, '#0D2B63');
        bgGrad.addColorStop(1, '#0050AD');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Warm Telstra Bourke St Terracotta & Coral radial wash on the right horizon
      const coralGlow = ctx.createRadialGradient(
        width * 0.91,
        height * 0.22,
        12,
        width * 0.91,
        height * 0.22,
        width * 0.4,
      );
      coralGlow.addColorStop(0, 'rgba(242, 91, 67, 0.34)');
      coralGlow.addColorStop(0.45, 'rgba(200, 82, 46, 0.14)');
      coralGlow.addColorStop(1, 'rgba(242, 91, 67, 0)');
      ctx.fillStyle = coralGlow;
      ctx.fillRect(0, 0, width, height);

      // Subtle Telstra Sky-Blue atmospheric glow behind tower
      const skyGlow = ctx.createRadialGradient(
        width * 0.815,
        height * 0.52,
        10,
        width * 0.815,
        height * 0.52,
        width * 0.22,
      );
      skyGlow.addColorStop(0, 'rgba(86, 194, 250, 0.2)');
      skyGlow.addColorStop(1, 'rgba(86, 194, 250, 0)');
      ctx.fillStyle = skyGlow;
      ctx.fillRect(0, 0, width, height);

      // Architectural blueprint grid
      ctx.strokeStyle = 'rgba(148, 200, 255, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < width; gx += 42) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = 0; gy < height; gy += 42) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      const protectedIds = snap.workloads
        .filter((w) => w.isProtected)
        .map((w) => w.tokenId);

      // Primary topology anchors: Construction area takes ~71% width vs compact Tower + Core (~25%)
      const gwX = width * 0.655;
      const gwY = height * 0.56;
      const mastX = width * 0.815;
      const mastY = height * 0.52;
      const mastTopY = mastY - 76;
      const coreX = width * 0.935;
      const coreY = height * 0.51;

      // 2. Construction Site Pad (Expanded Construction Footprint)
      const padX = width * 0.018;
      const padY = height * 0.075;
      const padW = width * 0.708;
      const padH = height * 0.815;
      drawRoundedRect(padX, padY, padW, padH, 14);
      ctx.fillStyle = isNightHandover
        ? 'rgba(9, 25, 58, 0.9)'
        : 'rgba(11, 31, 70, 0.86)';
      ctx.fill();

      // Thermal Network Traffic Heatmap inside site boundary
      drawSiteTrafficHeatmap(
        padX,
        padY,
        padW,
        padH,
        width,
        height,
        snap,
        protectedIds,
        elapsed,
      );

      drawRoundedRect(padX, padY, padW, padH, 14);
      ctx.strokeStyle = 'rgba(86, 194, 250, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Updated Site Crest Icon + Enlarged Site Pad Title
      drawSiteCrestIcon(padX + 14, padY + 10);
      ctx.fillStyle = '#E0F2FE';
      ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        isNightHandover
          ? 'NORTHSIDE HOSPITAL · ASSET'
          : `NORTHSIDE HOSPITAL · ${snap.stage.timelineLabel.toUpperCase()}`,
        padX + 56,
        padY + 32,
      );

      // Compact Heatmap Color Scale Legend inside Top-Right of Site Pad
      const hmW = 204;
      const hmH = 34;
      const hmX = padX + padW - hmW - 14;
      const hmY = padY + 10;
      drawRoundedRect(hmX, hmY, hmW, hmH, 8);
      ctx.fillStyle = 'rgba(7, 19, 44, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 13.5px "DM Sans", sans-serif';
      ctx.fillText('Traffic Heat', hmX + 10, hmY + 21.5);

      const barX = hmX + 102;
      const barY = hmY + 12;
      const barW = 88;
      const barH = 10;
      const hmGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      hmGrad.addColorStop(0, '#0EA5E9');
      hmGrad.addColorStop(0.35, '#22C55E');
      hmGrad.addColorStop(0.68, '#FACC15');
      hmGrad.addColorStop(1, '#EF4444');
      drawRoundedRect(barX, barY, barW, barH, 5);
      ctx.fillStyle = hmGrad;
      ctx.fill();

      // Site Office (Updated modular architectural Site Office with animated Wi-Fi waves)
      const officeX = width * 0.038;
      const officeY = height * 0.63;
      const officeW = 88;
      const officeH = 46;
      // Rooftop antenna mast + animated Wi-Fi pulse rings
      ctx.strokeStyle = '#56C2FA';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(officeX + 60, officeY - 12);
      ctx.lineTo(officeX + 60, officeY);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(officeX + 60, officeY - 13, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#F25B43';
      ctx.fill();

      for (let w = 0; w < 2; w++) {
        const wPulse = (elapsed * 1.4 + w * 0.5) % 1;
        ctx.beginPath();
        ctx.arc(
          officeX + 60,
          officeY - 13,
          5 + wPulse * 11,
          Math.PI * 1.15,
          Math.PI * 1.85,
        );
        ctx.strokeStyle = `rgba(86, 194, 250, ${(1 - wPulse) * 0.65})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Main office body
      drawRoundedRect(officeX, officeY, officeW, officeH, 5);
      ctx.fillStyle = '#143266';
      ctx.fill();
      ctx.strokeStyle = '#56C2FA';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Roof fascia trim
      drawRoundedRect(officeX - 3, officeY - 4, officeW + 6, 7, 3);
      ctx.fillStyle = '#0064D2';
      ctx.fill();
      ctx.fillStyle = '#F25B43';
      ctx.fillRect(officeX - 2, officeY + 1, officeW + 4, 2);

      // Office door + panoramic lit windows (keeps running on 5G failover, with amber contention flicker when unprioritised)
      const officeLit = true;
      ctx.fillStyle = '#0B1E42';
      drawRoundedRect(officeX + 7, officeY + 14, 13, 25, 2);
      ctx.fill();
      ctx.strokeStyle = '#93C5FD';
      ctx.lineWidth = 1;
      ctx.stroke();
      for (let wx = 0; wx < 3; wx++) {
        const windowShimmer = isFibreCutBestEffort
          ? Math.sin(elapsed * 14 + wx * 1.9) > 0.35
            ? 0.45
            : 0.85
          : officeLit && snap.activeTokens.includes('teams_video')
            ? 0.8 + Math.sin(elapsed * 4.5 + wx * 1.4) * 0.2
            : 1;
        ctx.fillStyle = officeLit
          ? `rgba(246, 176, 146, ${windowShimmer})`
          : '#334155';
        ctx.fillRect(officeX + 27 + wx * 18, officeY + 13, 13, 15);
      }

      drawTextPill(
        'Site Office',
        officeX + officeW / 2,
        officeY + 69,
        '700 16px "DM Sans", sans-serif',
        '#F8FAFC',
        'center',
      );

      // Northside Hospital Complex: grows vertically from excavated foundation -> steel core -> completed multi-wing hospital
      const bldgX = width * 0.238;
      const bldgW = 192;
      const wingW = 30;
      const groundY = height * 0.548;
      const maxTowerH = 154;
      const floorH = 24;
      const hospitalCenterX = bldgX + bldgW / 2;

      const flickerDim =
        isFibreCutBestEffort
          ? Math.sin(elapsed * 14) > 0.45
            ? 0.56
            : 0.88
          : 1;

      // Ground concrete plinth & paved hospital forecourt
      drawRoundedRect(bldgX - wingW - 8, groundY - 4, bldgW + wingW * 2 + 16, 14, 5);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(86, 194, 250, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (visualBuildProgress < 0.08) {
        // STAGE 1 (Day 1 - Set Up Site): Excavated concrete slab + emerging steel rebar + vertical holographic hospital blueprint
        drawRoundedRect(bldgX - 4, groundY - 22, bldgW + 8, 22, 4);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        ctx.strokeStyle = '#56C2FA';
        ctx.setLineDash([5, 3]);
        ctx.lineDashOffset = -elapsed * 14;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;

        // Vertical starter rebar columns rising out of foundation slab
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2;
        for (let rb = 0; rb < 7; rb++) {
          const rx = bldgX + 16 + rb * 26;
          const rebarH = 14 + (rb % 2) * 6;
          ctx.beginPath();
          ctx.moveTo(rx, groundY - 20);
          ctx.lineTo(rx, groundY - 20 - rebarH);
          ctx.stroke();
        }

        // Orange safety cones on foundation corners
        [bldgX - 10, bldgX + bldgW + 10].forEach((cx) => {
          ctx.fillStyle = '#F25B43';
          ctx.beginPath();
          ctx.moveTo(cx - 4, groundY - 4);
          ctx.lineTo(cx, groundY - 14);
          ctx.lineTo(cx + 4, groundY - 4);
          ctx.closePath();
          ctx.fill();
        });

        // Rising Vertical Holographic Wireframe Silhouette of the future 6-storey Hospital
        const holoTopY = groundY - maxTowerH * 0.88;
        ctx.save();
        ctx.strokeStyle = 'rgba(86, 194, 250, 0.34)';
        ctx.setLineDash([4, 4]);
        ctx.lineDashOffset = -elapsed * 10;
        ctx.lineWidth = 1.3;
        // Main tower blueprint outline + side wing outlines
        ctx.strokeRect(bldgX, holoTopY, bldgW, groundY - holoTopY - 22);
        ctx.strokeRect(bldgX - wingW + 4, groundY - 94, wingW - 4, 72);
        ctx.strokeRect(bldgX + bldgW, groundY - 94, wingW - 4, 72);
        // Blueprint storey grid lines (Floors 1..5)
        ctx.strokeStyle = 'rgba(86, 194, 250, 0.16)';
        for (let fl = 1; fl <= 5; fl++) {
          const fy = groundY - 22 - fl * 20;
          ctx.beginPath();
          ctx.moveTo(bldgX + 4, fy);
          ctx.lineTo(bldgX + bldgW - 4, fy);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;

        // Vertically ascending glowing holographic scan beam showing vertical growth vision
        const holoScanT = (elapsed * 0.38) % 1;
        const holoScanY = groundY - 24 - holoScanT * (groundY - holoTopY - 28);
        const holoGrad = ctx.createLinearGradient(0, holoScanY + 18, 0, holoScanY - 2);
        holoGrad.addColorStop(0, 'rgba(86, 194, 250, 0)');
        holoGrad.addColorStop(1, 'rgba(86, 194, 250, 0.38)');
        ctx.fillStyle = holoGrad;
        ctx.fillRect(bldgX + 2, holoScanY, bldgW - 4, Math.min(20, groundY - 24 - holoScanY));
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.82)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bldgX - 2, holoScanY);
        ctx.lineTo(bldgX + bldgW + 2, holoScanY);
        ctx.stroke();

        // Translucent medical cross watermark inside blueprint tower
        ctx.globalAlpha = 0.55;
        drawHospitalCrossBadge(hospitalCenterX, holoTopY + 34, 15, false);
        ctx.restore();

        drawTextPill(
          'Hospital Foundation',
          hospitalCenterX,
          groundY - 5,
          '700 15.5px "Plus Jakarta Sans", sans-serif',
          '#E2E8F0',
          'center',
        );
      } else {
        // RISING & COMPLETED HOSPITAL COMPLEX (Week 10 -> Week 30 -> Week 70+ Handover)
        const totalBuildH = Math.max(44, visualBuildProgress * maxTowerH);
        const totalTopY = groundY - totalBuildH;
        const isCompletedTower = visualBuildProgress >= 0.97;
        const cladRatio = isCompletedTower ? 1 : visualBuildProgress >= 0.8 ? 0.78 : 0.62;
        const cladH = totalBuildH * cladRatio;
        const cladTopY = groundY - cladH;
        const sideDepth = 11;

        // 1. Symmetrical East & West Recessed Hospital Wings (rise smoothly with build progress)
        const wingH = Math.min(cladH * 0.74, 98);
        if (wingH > 22) {
          const wingTopY = groundY - wingH;
          // Left (West) clinical wing
          drawRoundedRect(bldgX - wingW, wingTopY, wingW + 4, wingH, 4);
          ctx.fillStyle = `rgba(17, 42, 86, ${0.94 * flickerDim})`;
          ctx.fill();
          ctx.strokeStyle = 'rgba(96, 165, 250, 0.6)';
          ctx.lineWidth = 1.3;
          ctx.stroke();

          // Right (East) clinical wing + 2.5D depth side
          drawRoundedRect(bldgX + bldgW - 4, wingTopY, wingW + 4, wingH, 4);
          ctx.fillStyle = `rgba(17, 42, 86, ${0.94 * flickerDim})`;
          ctx.fill();
          ctx.stroke();

          // Wing illuminated windows
          const wingFloors = Math.max(1, Math.floor((wingH - 12) / floorH));
          for (let wf = 0; wf < wingFloors; wf++) {
            const wy = groundY - 18 - wf * floorH;
            if (wy < wingTopY + 6) continue;
            const winLit = flickerDim > 0.45 && (wf + (isCompletedTower ? 1 : 0)) % 2 === 0;
            ctx.fillStyle =
              flickerDim < 0.4
                ? 'rgba(100, 116, 139, 0.35)'
                : isCompletedTower || wf === 0 || winLit
                  ? `rgba(246, 176, 146, ${0.88 * flickerDim})`
                  : 'rgba(56, 189, 248, 0.32)';
            ctx.fillRect(bldgX - wingW + 7, wy, 14, 11);
            ctx.fillRect(bldgX + bldgW + 9, wy, 14, 11);
          }
        }

        // 2. 2.5D Architectural Perspective Depth Wall on right edge of central tower
        ctx.fillStyle = `rgba(11, 28, 62, ${0.96 * flickerDim})`;
        ctx.beginPath();
        ctx.moveTo(bldgX + bldgW, cladTopY + 3);
        ctx.lineTo(bldgX + bldgW + sideDepth, cladTopY + 10);
        ctx.lineTo(bldgX + bldgW + sideDepth, groundY);
        ctx.lineTo(bldgX + bldgW, groundY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // 3. Central Multi-Storey Hospital Clad Body
        drawRoundedRect(bldgX, cladTopY, bldgW, cladH, 6);
        const towerGrad = ctx.createLinearGradient(bldgX, cladTopY, bldgX, groundY);
        towerGrad.addColorStop(0, `rgba(26, 62, 122, ${0.97 * flickerDim})`);
        towerGrad.addColorStop(1, `rgba(15, 39, 82, ${0.98 * flickerDim})`);
        ctx.fillStyle = towerGrad;
        ctx.fill();
        ctx.strokeStyle = isCompletedTower
          ? snap.fibreCutActive
            ? snap.dynamic5gActive
              ? '#56C2FA'
              : '#F25B43'
            : '#60A5FA'
          : snap.activeTokens.includes('ar_bim')
            ? '#D666BA'
            : '#56C2FA';
        ctx.lineWidth = isCompletedTower ? 2.2 : 1.7;
        ctx.stroke();

        // 4. Individual Storeys: Precast Horizontal Spandrels + Clinical Curtain-Wall Windows
        const numCladFloors = Math.max(1, Math.floor((cladH - 6) / floorH));
        for (let fl = 0; fl < numCladFloors; fl++) {
          const flBottomY = groundY - fl * floorH;
          const flTopY = flBottomY - floorH;
          if (flTopY < cladTopY + 2) break;

          // Architectural floor band
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(bldgX + 2, flTopY);
          ctx.lineTo(bldgX + bldgW - 2, flTopY);
          ctx.stroke();

          // Left & right clinical room windows flanking central elevator atrium
          const winOffsets = [12, 36, 60, 114, 138, 162];
          winOffsets.forEach((ox, colIdx) => {
            // Skip ground floor middle slots for ER portico canopy
            if (fl === 0 && (colIdx === 2 || colIdx === 3)) return;
            const roomLit =
              isCompletedTower ||
              fl < numCladFloors - 1 ||
              (colIdx + fl) % 2 === 0;
            if (flickerDim < 0.4) {
              ctx.fillStyle = 'rgba(100, 116, 139, 0.36)';
            } else if (roomLit) {
              const roomPulse = isCompletedTower
                ? 0.82 + Math.sin(elapsed * 2 + fl * 1.1 + colIdx * 0.7) * 0.14
                : 0.78;
              ctx.fillStyle = `rgba(246, 176, 146, ${roomPulse * flickerDim})`;
            } else {
              ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
            }
            ctx.fillRect(bldgX + ox, flTopY + 6, 18, 13);
          });
        }

        // 5. Central Vertical Glass Elevator Atrium Shaft + Animated Vertical Lift / Construction Hoist
        const shaftW = 24;
        const shaftX = hospitalCenterX - shaftW / 2;
        const shaftTopY = cladTopY + 12;
        const shaftBottomY = groundY - 18;
        if (shaftBottomY > shaftTopY + 14) {
          ctx.fillStyle = 'rgba(8, 22, 52, 0.88)';
          ctx.fillRect(shaftX, shaftTopY, shaftW, shaftBottomY - shaftTopY);
          ctx.strokeStyle = 'rgba(86, 194, 250, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(shaftX, shaftTopY, shaftW, shaftBottomY - shaftTopY);

          // Vertical elevator guide rails
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(hospitalCenterX - 5, shaftTopY + 2);
          ctx.lineTo(hospitalCenterX - 5, shaftBottomY - 2);
          ctx.moveTo(hospitalCenterX + 5, shaftTopY + 2);
          ctx.lineTo(hospitalCenterX + 5, shaftBottomY - 2);
          ctx.stroke();

          // Smooth vertical oscillation (slower on best-effort contended 5G failover; crisp smooth lift on primary/Dynamic 5G)
          const travelRange = Math.max(8, shaftBottomY - shaftTopY - 16);
          const elevCycle =
            (Math.sin(
              elapsed *
                (isFibreCutBestEffort ? 0.45 : isCompletedTower ? 0.95 : 1.25) -
                Math.PI / 2,
            ) +
              1) *
            0.5;
          const elevY = shaftBottomY - 13 - elevCycle * travelRange;

          // Elevator suspension cable from top of shaft
          ctx.strokeStyle = isCompletedTower ? 'rgba(186, 230, 253, 0.65)' : '#CBD5E1';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(hospitalCenterX, shaftTopY + 1);
          ctx.lineTo(hospitalCenterX, elevY);
          ctx.stroke();

          if (isCompletedTower) {
            // Panoramic illuminated glass hospital elevator car
            drawRoundedRect(shaftX + 4, elevY, shaftW - 8, 11, 2.5);
            ctx.fillStyle = isFibreCutBestEffort
              ? 'rgba(251, 191, 36, 0.8)'
              : flickerDim < 0.4
                ? 'rgba(100, 116, 139, 0.5)'
                : 'rgba(125, 211, 252, 0.92)';
            ctx.fill();
            ctx.fillStyle = `rgba(254, 240, 138, ${0.88 * flickerDim})`;
            ctx.fillRect(shaftX + 6, elevY + 2.5, shaftW - 12, 6);
          } else {
            // Exterior industrial construction hoist / material lift cage
            drawRoundedRect(shaftX + 3, elevY, shaftW - 6, 12, 2);
            ctx.fillStyle = '#FACC15';
            ctx.fill();
            ctx.strokeStyle = '#F25B43';
            ctx.lineWidth = 1.3;
            ctx.stroke();
            // Hoist beacon on cage roof
            if (Math.sin(elapsed * 7) > 0) {
              ctx.beginPath();
              ctx.arc(hospitalCenterX, elevY - 1.5, 2.2, 0, Math.PI * 2);
              ctx.fillStyle = '#F25B43';
              ctx.fill();
            }
          }
        }

        // 6. Ground-Floor Emergency Entrance Portico ("ER" Canopy + Ambulance Bay)
        const erW = 54;
        const erX = hospitalCenterX - erW / 2;
        drawRoundedRect(erX, groundY - 19, erW, 19, 3);
        ctx.fillStyle = `rgba(12, 34, 72, ${0.95 * flickerDim})`;
        ctx.fill();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        // Portico canopy roof overhang
        drawRoundedRect(erX - 5, groundY - 22, erW + 10, 5, 2);
        ctx.fillStyle = '#0064D2';
        ctx.fill();
        ctx.fillStyle = flickerDim > 0.45 ? '#EF4444' : '#64748B';
        ctx.fillRect(erX - 3, groundY - 18, erW + 6, 2);
        // Illuminated double glass lobby doors
        ctx.fillStyle =
          flickerDim < 0.4 ? '#334155' : `rgba(254, 240, 138, ${0.85 * flickerDim})`;
        ctx.fillRect(hospitalCenterX - 11, groundY - 14, 10, 13);
        ctx.fillRect(hospitalCenterX + 1, groundY - 14, 10, 13);
        if (visualBuildProgress >= 0.75) {
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 10px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('ER', hospitalCenterX - 19, groundY - 6);
          ctx.textAlign = 'left';
        }

        // 7. Exposed Rising Upper Structural Steel Frame + Welding Sparks (when under construction)
        if (!isCompletedTower && totalTopY < cladTopY - 4) {
          const steelH = cladTopY - totalTopY;
          const steelCols = [bldgX + 6, bldgX + 52, hospitalCenterX, bldgX + bldgW - 52, bldgX + bldgW - 6];
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 2;
          steelCols.forEach((sx) => {
            ctx.beginPath();
            ctx.moveTo(sx, cladTopY);
            ctx.lineTo(sx, totalTopY);
            ctx.stroke();
          });

          // Horizontal steel I-beams & diagonal cross-bracing per upper level
          ctx.lineWidth = 1.6;
          for (let sy = cladTopY - 18; sy >= totalTopY; sy -= 18) {
            ctx.strokeStyle = '#CBD5E1';
            ctx.beginPath();
            ctx.moveTo(bldgX + 4, sy);
            ctx.lineTo(bldgX + bldgW - 4, sy);
            ctx.stroke();

            // Diagonal structural truss lines
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(bldgX + 6, sy + 18);
            ctx.lineTo(bldgX + 52, sy);
            ctx.moveTo(bldgX + bldgW - 52, sy + 18);
            ctx.lineTo(bldgX + bldgW - 6, sy);
            ctx.stroke();
            ctx.lineWidth = 1.6;
          }

          // High-visibility safety netting strip on active deck
          ctx.fillStyle = 'rgba(242, 91, 67, 0.25)';
          ctx.fillRect(bldgX + 4, Math.max(totalTopY, cladTopY - Math.min(14, steelH)), bldgW - 8, Math.min(12, steelH));

          // Animated Structural Welding Sparks on rising steel deck
          const sparkFlash = Math.sin(elapsed * 23);
          if (sparkFlash > 0.25) {
            const weldX = bldgX + 34 + (Math.floor(elapsed * 0.55) % 4) * 38;
            const weldY = totalTopY + 6;
            ctx.fillStyle = '#FACC15';
            ctx.beginPath();
            ctx.arc(weldX, weldY, 2.5, 0, Math.PI * 2);
            ctx.fill();
            for (let sp = 0; sp < 5; sp++) {
              const ang = sp * 1.25 + elapsed * 13;
              ctx.strokeStyle = '#F6B092';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(weldX, weldY);
              ctx.lineTo(weldX + Math.cos(ang) * 6.5, weldY + Math.sin(ang) * 6.5);
              ctx.stroke();
            }
          }
        }

        // 8. Vertical AR / BIM Hologram Scan Sweep when ar_bim is active
        if (!isCompletedTower && snap.activeTokens.includes('ar_bim')) {
          const scanT = (elapsed * 0.45) % 1;
          const scanY = groundY - 8 - scanT * (totalBuildH - 12);
          const scanGrad = ctx.createLinearGradient(0, scanY + 18, 0, scanY - 2);
          scanGrad.addColorStop(0, 'rgba(214, 102, 186, 0)');
          scanGrad.addColorStop(1, 'rgba(86, 194, 250, 0.34)');
          ctx.fillStyle = scanGrad;
          ctx.fillRect(bldgX + 2, scanY, bldgW - 4, Math.min(18, groundY - 8 - scanY));
          ctx.strokeStyle = 'rgba(86, 194, 250, 0.9)';
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(bldgX - 3, scanY);
          ctx.lineTo(bldgX + bldgW + 3, scanY);
          ctx.stroke();
        }

        // 9. Penthouse Architectural Crown + Prominent Pulsing Red/White Hospital Medical Cross Crest
        if (isCompletedTower) {
          // Architectural stepped mechanical penthouse on roof
          drawRoundedRect(bldgX + 24, cladTopY - 14, bldgW - 48, 14, 4);
          ctx.fillStyle = `rgba(15, 39, 82, ${0.98 * flickerDim})`;
          ctx.fill();
          ctx.strokeStyle = '#56C2FA';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Parapet red aircraft warning lights
          if (Math.sin(elapsed * 4.5) > 0) {
            [bldgX + 6, bldgX + bldgW - 6].forEach((bx) => {
              ctx.beginPath();
              ctx.arc(bx, cladTopY - 2, 2.5, 0, Math.PI * 2);
              ctx.fillStyle = '#EF4444';
              ctx.fill();
            });
          }

          // Vertical Cross Shield Emblem mounted prominently above central atrium
          const crossY = cladTopY + 10;
          if (flickerDim > 0.5) {
            const crossGlow = (elapsed * 1.1) % 1;
            ctx.beginPath();
            ctx.arc(hospitalCenterX, crossY, 17 + crossGlow * 9, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(239, 68, 68, ${(1 - crossGlow) * 0.45})`;
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }
          drawHospitalCrossBadge(hospitalCenterX, crossY, 17.5, true);

          // Rooftop Helipad ("H") with vertically ascending beacon rings
          const heliX = bldgX + bldgW - 26;
          const heliY = cladTopY - 16;
          if (flickerDim > 0.5) {
            for (let hr = 0; hr < 2; hr++) {
              const heliPulse = (elapsed * 0.95 + hr * 0.5) % 1;
              const ringY = heliY - 2 - heliPulse * 26;
              ctx.beginPath();
              ctx.ellipse(heliX, ringY, 11 + heliPulse * 9, 4 + heliPulse * 3, 0, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(250, 204, 21, ${(1 - heliPulse) * 0.72})`;
              ctx.lineWidth = 1.6;
              ctx.stroke();
            }
          }
          ctx.fillStyle = '#0F172A';
          drawRoundedRect(heliX - 15, heliY - 7, 30, 14, 4);
          ctx.fill();
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#FACC15';
          ctx.font = '700 11.5px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('H', heliX, heliY + 4);
          ctx.textAlign = 'left';

          // Protective Dynamic 5G SLA failover aura OR amber contended best-effort warning ripple + Hospital -> Cradlepoint Failover Link
          if (isFibreCutFailover || isFibreCutBestEffort) {
            const hospOutX = bldgX + bldgW + wingW;
            const hospOutY = groundY - 26;
            const failCtrlX = (hospOutX + (gwX - 44)) * 0.5;
            const failCtrlY = hospOutY + 26;

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(hospOutX, hospOutY);
            ctx.quadraticCurveTo(failCtrlX, failCtrlY, gwX - 44, gwY - 6);
            ctx.strokeStyle = isFibreCutFailover
              ? 'rgba(52, 211, 153, 0.28)'
              : 'rgba(245, 158, 11, 0.24)';
            ctx.lineWidth = isFibreCutFailover ? 9 : 7;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(hospOutX, hospOutY);
            ctx.quadraticCurveTo(failCtrlX, failCtrlY, gwX - 44, gwY - 6);
            ctx.strokeStyle = isFibreCutFailover ? '#34D399' : '#F59E0B';
            ctx.lineWidth = isFibreCutFailover ? 2.4 : 2;
            ctx.setLineDash([6, 4]);
            ctx.lineDashOffset = -elapsed * (isFibreCutFailover ? 32 : 16);
            ctx.stroke();
            ctx.setLineDash([]);

            const hospDotCount = isFibreCutFailover ? 3 : 2;
            for (let hd = 0; hd < hospDotCount; hd++) {
              const t = (elapsed * (isFibreCutFailover ? 0.85 : 0.44) + hd / hospDotCount) % 1;
              const hx =
                (1 - t) * (1 - t) * hospOutX +
                2 * (1 - t) * t * failCtrlX +
                t * t * (gwX - 44);
              const hy =
                (1 - t) * (1 - t) * hospOutY +
                2 * (1 - t) * t * failCtrlY +
                t * t * (gwY - 6);
              ctx.beginPath();
              ctx.arc(hx, hy, isFibreCutFailover ? 4 : 3.3, 0, Math.PI * 2);
              ctx.fillStyle = isFibreCutFailover ? '#6EE7B7' : '#FBBF24';
              ctx.fill();
            }
            ctx.restore();
          }

          if (isFibreCutFailover) {
            const shieldPulse = (elapsed * 0.85) % 1;
            drawRoundedRect(
              bldgX - wingW - 6 - shieldPulse * 8,
              cladTopY - 18 - shieldPulse * 6,
              bldgW + wingW * 2 + 12 + shieldPulse * 16,
              groundY - cladTopY + 24 + shieldPulse * 10,
              12,
            );
            ctx.strokeStyle = `rgba(52, 211, 153, ${(1 - shieldPulse) * 0.65})`;
            ctx.lineWidth = 2.2;
            ctx.stroke();
          } else if (isFibreCutBestEffort) {
            for (let wr = 0; wr < 2; wr++) {
              const outPulse = (elapsed * 1.15 + wr * 0.5) % 1;
              ctx.beginPath();
              ctx.arc(
                hospitalCenterX,
                cladTopY + maxTowerH * 0.42,
                55 + outPulse * 54,
                0,
                Math.PI * 2,
              );
              ctx.strokeStyle = `rgba(245, 158, 11, ${(1 - outPulse) * 0.52})`;
              ctx.lineWidth = 2.1;
              ctx.stroke();
            }
          }

          drawTextPill(
            isFibreCutBestEffort
              ? 'NORTHSIDE HOSPITAL · 5G BEST-EFFORT'
              : isFibreCutFailover
                ? 'NORTHSIDE HOSPITAL · DYNAMIC 5G HOLDING'
                : 'NORTHSIDE HOSPITAL',
            hospitalCenterX - (isFibreCutFailover || isFibreCutBestEffort ? 0 : 18),
            cladTopY - 24,
            '700 15.5px "Plus Jakarta Sans", sans-serif',
            isFibreCutBestEffort
              ? '#FDE68A'
              : isFibreCutFailover
                ? '#6EE7B7'
                : '#7DD3FC',
            'center',
          );
        } else {
          // Hospital Medical Cross Emblem mounted visibly on rising core
          drawHospitalCrossBadge(
            hospitalCenterX,
            Math.max(cladTopY + 18, groundY - cladH * 0.55),
            15,
            false,
          );

          // Articulated Lattice Tower Crane lifting pre-fab Hospital Module vertically
          const cranePivotX = bldgX + bldgW - 14;
          const cranePivotY = totalTopY + 4;
          const mastTopCraneY = cranePivotY - 38;
          const jibTilt = Math.sin(elapsed * 0.7) * 3;
          const jibLeftX = cranePivotX - 104;
          const jibRightX = cranePivotX + 28;

          // Lattice mast columns + cross-bracing anchored into tower core
          ctx.strokeStyle = '#F25B43';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(cranePivotX - 3.5, Math.min(groundY - 6, cranePivotY + 48));
          ctx.lineTo(cranePivotX - 2, mastTopCraneY);
          ctx.moveTo(cranePivotX + 3.5, Math.min(groundY - 6, cranePivotY + 48));
          ctx.lineTo(cranePivotX + 2, mastTopCraneY);
          ctx.stroke();
          ctx.lineWidth = 1.2;
          for (let cy = mastTopCraneY + 8; cy < Math.min(groundY - 10, cranePivotY + 46); cy += 10) {
            ctx.beginPath();
            ctx.moveTo(cranePivotX - 2.5, cy);
            ctx.lineTo(cranePivotX + 2.5, cy + 7);
            ctx.stroke();
          }

          // Main jib + counterweight jib + ballast block
          ctx.strokeStyle = '#F25B43';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(jibLeftX, mastTopCraneY + jibTilt);
          ctx.lineTo(jibRightX, mastTopCraneY - jibTilt * 0.3);
          ctx.stroke();
          ctx.fillStyle = '#CBD5E1';
          ctx.fillRect(jibRightX - 12, mastTopCraneY + 1 - jibTilt * 0.3, 11, 7);

          // Crane apex + pendant tension cables
          ctx.strokeStyle = '#F6B092';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(cranePivotX, mastTopCraneY - 13);
          ctx.lineTo(jibLeftX + 10, mastTopCraneY + jibTilt);
          ctx.moveTo(cranePivotX, mastTopCraneY - 13);
          ctx.lineTo(jibRightX - 4, mastTopCraneY - jibTilt * 0.3);
          ctx.stroke();

          // Operator cab at mast junction
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(cranePivotX - 8, mastTopCraneY + 3, 6.5, 7);

          // Sliding trolley moving smoothly along the main jib
          const trolleyRatio = 0.25 + (Math.sin(elapsed * 0.72) + 1) * 0.32;
          const trolleyX = cranePivotX - trolleyRatio * 96;
          const trolleyY = mastTopCraneY + jibTilt * trolleyRatio;
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(trolleyX - 4, trolleyY + 1, 8, 4.5);

          // Vertically lifting & lowering hoist cable carrying pre-fab Hospital Ward Module
          const hoistLen = 14 + (Math.cos(elapsed * 1.15) + 1) * 11;
          const loadSway = Math.sin(elapsed * 1.8) * 1.5;
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(trolleyX, trolleyY + 5);
          ctx.lineTo(trolleyX + loadSway, trolleyY + 5 + hoistLen);
          ctx.stroke();

          // Suspended Pre-Fab Hospital Ward Module (with mini medical cross!)
          const modX = trolleyX + loadSway - 11;
          const modY = trolleyY + 5 + hoistLen;
          ctx.fillStyle = '#1E3A8A';
          ctx.fillRect(modX, modY, 22, 11);
          ctx.strokeStyle = '#56C2FA';
          ctx.lineWidth = 1.1;
          ctx.strokeRect(modX, modY, 22, 11);
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(modX + 9.5, modY + 2, 3, 7);
          ctx.fillRect(modX + 7.5, modY + 4, 7, 3);

          // Blinking coral aviation beacon at tower crane apex
          if (Math.sin(elapsed * 5.5) > 0) {
            ctx.beginPath();
            ctx.arc(cranePivotX, mastTopCraneY - 14, 3.3, 0, Math.PI * 2);
            ctx.fillStyle = '#F25B43';
            ctx.fill();
          }

          // Sweeping 5G LiDAR / anti-collision cone when autonomous_crane is active
          if (snap.activeTokens.includes('autonomous_crane')) {
            const cranePulse = (elapsed * 1.3) % 1;
            ctx.beginPath();
            ctx.arc(cranePivotX, mastTopCraneY - 13, 6 + cranePulse * 12, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - cranePulse) * 0.78})`;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(trolleyX, trolleyY + 6);
            ctx.lineTo(trolleyX - 18, trolleyY + 34);
            ctx.lineTo(trolleyX + 18, trolleyY + 34);
            ctx.closePath();
            ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
            ctx.fill();
          }
        }
      }

      // 3. Construction Vehicles (Crane Truck, Forklift, Dump Truck) + Telemetry Links
      drawConstructionVehicles(width, height, gwX, gwY, mastX, mastY, snap, elapsed);

      // 4. Individual Workers with their Own Mobile Devices (5G UEs)
      const workerCountVisible =
        snap.stage.id === 'setup'
          ? 2
          : snap.stage.id === 'handover'
            ? 2
            : WORKER_UE_SPOTS.length;
      const wearablesActive = snap.activeTokens.includes('wearables');
      const isAlertHazard =
        snap.safetyAlertStatus === 'delayed' ||
        snap.safetyAlertStatus === 'degraded_tradeoff';

      WORKER_UE_SPOTS.slice(0, workerCountVisible).forEach((w, idx) => {
        drawWorkerWithMobileUe(
          width * w.xRatio,
          height * w.yRatio,
          w.vest,
          w.hat,
          wearablesActive || idx === 0,
          isAlertHazard && idx === 3,
          elapsed,
          idx,
        );
      });

      // 5. Permanent Fibre Trench / Handover Cut & 5G Failover Redirect Animation
      const fibreY = height * 0.935;
      const sparkX = width * 0.39;

      if (isNightHandover && snap.fibreCutActive) {
        // Left severed fibre segment (faint dead/fault red)
        ctx.beginPath();
        ctx.moveTo(padX + 12, fibreY);
        ctx.lineTo(sparkX - 16, fibreY);
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Right dead downstream fibre segment (darkened broken dashed line)
        ctx.beginPath();
        ctx.moveTo(sparkX + 16, fibreY);
        ctx.lineTo(mastX, fibreY);
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.36)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated jagged severed arc sparks at fibre break
        const sparkR = 8 + Math.sin(elapsed * 18) * 3;
        ctx.beginPath();
        ctx.arc(sparkX, fibreY, sparkR + 6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sparkX, fibreY, sparkR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(242, 91, 67, 0.92)';
        ctx.fill();

        for (let sp = 0; sp < 6; sp++) {
          const spAng = sp * (Math.PI / 3) + elapsed * 9;
          const spLen = 10 + ((elapsed * 22 + sp * 4) % 9);
          ctx.beginPath();
          ctx.moveTo(sparkX, fibreY);
          ctx.lineTo(sparkX + Math.cos(spAng) * spLen, fibreY + Math.sin(spAng) * spLen);
          ctx.strokeStyle = sp % 2 === 0 ? '#FACC15' : '#FCA5A5';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        // Street fibre remains severed offline at the trench (only site devices & services connect to Cradlepoint)
        ctx.save();
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(sparkX - 7, fibreY - 7);
        ctx.lineTo(sparkX + 7, fibreY + 7);
        ctx.moveTo(sparkX + 7, fibreY - 7);
        ctx.lineTo(sparkX - 7, fibreY + 7);
        ctx.stroke();
        ctx.restore();

        drawTextPill(
          isFibreCutFailover
            ? 'STREET FIBRE SEVERED · DEVICES FAILING OVER VIA DYNAMIC 5G'
            : 'STREET FIBRE SEVERED · DEVICES FAILING OVER VIA 5G BEST-EFFORT',
          sparkX + 18,
          fibreY + 6,
          '700 13.5px "IBM Plex Mono", monospace',
          '#FCA5A5',
          'left',
        );
      } else {
        ctx.beginPath();
        ctx.moveTo(padX + 12, fibreY);
        ctx.lineTo(mastX, fibreY);
        ctx.strokeStyle = isNightHandover
          ? '#22C55E'
          : 'rgba(148, 187, 255, 0.36)';
        ctx.setLineDash(isNightHandover ? [] : [6, 5]);
        ctx.lineWidth = isNightHandover ? 2.8 : 1.5;
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated green optical light pulses traveling through active Primary Fibre during Handover
        if (isNightHandover) {
          for (let op = 0; op < 4; op++) {
            const optT = (elapsed * 0.55 + op / 4) % 1;
            const optX = padX + 16 + optT * (mastX - padX - 24);
            ctx.beginPath();
            ctx.arc(optX, fibreY, 3.6, 0, Math.PI * 2);
            ctx.fillStyle = '#86EFAC';
            ctx.fill();
          }
        }

        ctx.fillStyle = 'rgba(226, 232, 240, 0.94)';
        ctx.font = '600 15px "DM Sans", sans-serif';
        ctx.fillText(
          isNightHandover
            ? 'Permanent Fibre (Primary Online)'
            : 'Permanent Fibre Trench (8+ weeks away)',
          padX + 16,
          fibreY - 9,
        );
      }

      // 6. Cradlepoint 5G Fixed Wireless Gateway (Positioned inside Site Perimeter's Strong 5G Reception Zone)
      const padPulse = (elapsed * (isFibreCutFailover ? 1.45 : isFibreCutBestEffort ? 1.15 : 0.9)) % 1;
      drawRoundedRect(
        gwX - 64 - padPulse * (isFibreCutFailover ? 8 : 4),
        gwY - 82 - padPulse * (isFibreCutFailover ? 8 : 4),
        128 + padPulse * (isFibreCutFailover ? 16 : 8),
        180 + padPulse * (isFibreCutFailover ? 16 : 8),
        16,
      );
      ctx.strokeStyle = isFibreCutFailover
        ? `rgba(86, 194, 250, ${(1 - padPulse) * 0.78})`
        : isFibreCutBestEffort
          ? `rgba(245, 158, 11, ${(1 - padPulse) * 0.55})`
          : `rgba(52, 211, 153, ${(1 - padPulse) * 0.38})`;
      ctx.lineWidth = isFibreCutFailover ? 2.4 : 1.4;
      ctx.stroke();

      drawRoundedRect(gwX - 64, gwY - 82, 128, 180, 14);
      ctx.fillStyle = isFibreCutBestEffort
        ? 'rgba(245, 158, 11, 0.14)'
        : isFibreCutFailover
          ? 'rgba(16, 185, 129, 0.2)'
          : 'rgba(16, 185, 129, 0.1)';
      ctx.fill();
      ctx.strokeStyle = isFibreCutBestEffort
        ? 'rgba(245, 158, 11, 0.78)'
        : isFibreCutFailover
          ? 'rgba(86, 194, 250, 0.85)'
          : 'rgba(52, 211, 153, 0.55)';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = isFibreCutFailover ? 2.1 : 1.6;
      ctx.stroke();
      ctx.setLineDash([]);

      // Animated signal reception bars + dBm badge at top of Cradlepoint zone
      for (let bar = 0; bar < 4; bar++) {
        const barHighlight = Math.floor(elapsed * 4) % 4 === bar;
        ctx.fillStyle = isFibreCutBestEffort
          ? barHighlight
            ? '#FDE68A'
            : '#F59E0B'
          : barHighlight
            ? '#6EE7B7'
            : '#34D399';
        ctx.fillRect(gwX - 50 + bar * 6.5, gwY - 56 - bar * 4, 4.2, 5 + bar * 4);
      }
      ctx.fillStyle = isFibreCutBestEffort ? '#FDE68A' : '#6EE7B7';
      ctx.font = '700 13px "IBM Plex Mono", monospace';
      ctx.fillText('-78 dBm', gwX - 18, gwY - 56);

      ctx.strokeStyle = isFibreCutBestEffort ? '#FBBF24' : '#56C2FA';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(gwX - 24, gwY - 21);
      ctx.lineTo(gwX - 29, gwY - 46);
      ctx.moveTo(gwX + 24, gwY - 21);
      ctx.lineTo(gwX + 29, gwY - 46);
      ctx.stroke();

      // Dual animated antenna ripples on Cradlepoint
      for (let r = 0; r < 2; r++) {
        const gwPulse = (elapsed * (isFibreCutFailover ? 2.1 : 1.6) + r * 0.5) % 1;
        ctx.beginPath();
        ctx.arc(gwX, gwY - 46, 8 + gwPulse * 15, Math.PI * 1.15, Math.PI * 1.85);
        ctx.strokeStyle = isFibreCutFailover
          ? `rgba(86, 194, 250, ${(1 - gwPulse) * 0.92})`
          : isFibreCutBestEffort
            ? `rgba(245, 158, 11, ${(1 - gwPulse) * 0.8})`
            : `rgba(52, 211, 153, ${(1 - gwPulse) * 0.75})`;
        ctx.lineWidth = isFibreCutFailover ? 2.2 : 1.8;
        ctx.stroke();
      }

      // Intra-device Cradlepoint contention OR Failover shield ring
      if (snap.intraDeviceContention || isFibreCutBestEffort) {
        const ringPulse = (elapsed * 2.2) % 1;
        drawRoundedRect(
          gwX - 52 - ringPulse * 3,
          gwY - 31 - ringPulse * 3,
          104 + ringPulse * 6,
          62 + ringPulse * 6,
          11,
        );
        ctx.strokeStyle = isFibreCutBestEffort
          ? `rgba(245, 158, 11, ${0.88 - ringPulse * 0.45})`
          : `rgba(242, 91, 67, ${0.88 - ringPulse * 0.45})`;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      } else if (isFibreCutFailover) {
        const shieldRing = (elapsed * 1.6) % 1;
        drawRoundedRect(
          gwX - 52 - shieldRing * 4,
          gwY - 31 - shieldRing * 4,
          104 + shieldRing * 8,
          62 + shieldRing * 8,
          11,
        );
        ctx.strokeStyle = `rgba(52, 211, 153, ${0.9 - shieldRing * 0.55})`;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }

      drawRoundedRect(gwX - 44, gwY - 23, 88, 46, 8);
      ctx.fillStyle = '#091A3C';
      ctx.fill();
      ctx.strokeStyle = snap.intraDeviceContention
        ? '#F25B43'
        : isFibreCutBestEffort
          ? '#F59E0B'
          : isFibreCutFailover
            ? '#34D399'
            : isProtected
              ? '#56C2FA'
              : '#34D399';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Blinking router activity LEDs synced to live packet flow
      const ledA = Math.sin(elapsed * 12) > 0;
      const ledB = Math.cos(elapsed * 15) > 0;
      ctx.fillStyle = isFibreCutBestEffort
        ? ledA
          ? '#F59E0B'
          : '#F25B43'
        : isStorm
          ? ledA
            ? '#F25B43'
            : '#F59E0B'
          : ledA
            ? '#22C55E'
            : '#34D399';
      ctx.beginPath();
      ctx.arc(gwX - 24, gwY - 3, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isFibreCutBestEffort
        ? ledB
          ? '#FDE68A'
          : '#D97706'
        : ledB
          ? '#6EE7B7'
          : '#059669';
      ctx.beginPath();
      ctx.arc(gwX - 9, gwY - 3, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isProtected ? '#F6B092' : '#56C2FA';
      ctx.beginPath();
      ctx.arc(gwX + 6, gwY - 3, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Cradlepoint', gwX, gwY + 44);
      ctx.fillStyle = snap.intraDeviceContention
        ? '#FECACA'
        : isFibreCutBestEffort
          ? '#FDE68A'
          : isFibreCutFailover
            ? '#6EE7B7'
            : '#93C5FD';
      ctx.font = '600 12.5px "IBM Plex Mono", monospace';
      ctx.fillText(
        isFibreCutBestEffort
          ? '5G FAILOVER · 1 PDU'
          : isFibreCutFailover
            ? 'DYNAMIC 5G · SLA'
            : snap.intraDeviceContention
              ? '1 PDU: CCTV↔TEAMS'
              : snap.dynamic5gActive
                ? snap.sliceArchitecture === 'multi_slice'
                  ? 'MULTI-PDU SLICES'
                  : 'SLICE + DEFAULT PDU'
                : '1 SHARED PDU',
        gwX,
        gwY + 63,
      );
      ctx.fillStyle = snap.intraDeviceContention
        ? '#F25B43'
        : isFibreCutBestEffort
          ? '#FBBF24'
          : '#6EE7B7';
      ctx.font = '700 12.5px "DM Sans", sans-serif';
      ctx.fillText(
        isFibreCutBestEffort
          ? 'Failover Contended'
          : isFibreCutFailover
            ? 'Failover Holding'
            : snap.intraDeviceContention
              ? 'Intra-Device Queue'
              : 'Peak Reception Zone',
        gwX,
        gwY + 82,
      );
      ctx.textAlign = 'left';

      if (isFibreCutBestEffort || isFibreCutFailover) {
        drawTextPill(
          isFibreCutFailover
            ? 'DEVICES & SERVICES → 5G SLA'
            : 'DEVICES & SERVICES → 5G PDU',
          gwX,
          gwY - 98,
          '700 12.5px "IBM Plex Mono", monospace',
          isFibreCutFailover ? '#6EE7B7' : '#FDE68A',
          'center',
        );
      }

      // 7. Telstra 5G Standalone Macro Cell Tower (Compact right corridor, radiates on both sides)
      ctx.strokeStyle = '#93C5FD';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(mastX - 18, mastY + 84);
      ctx.lineTo(mastX, mastTopY);
      ctx.lineTo(mastX + 18, mastY + 84);
      ctx.stroke();

      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.58)';
      ctx.beginPath();
      ctx.moveTo(mastX - 9, mastY + 28);
      ctx.lineTo(mastX + 9, mastY + 28);
      ctx.moveTo(mastX - 14, mastY + 56);
      ctx.lineTo(mastX + 14, mastY + 56);
      ctx.stroke();

      // Glowing antenna beacon at tower peak
      ctx.beginPath();
      ctx.arc(mastX, mastTopY, 5.6, 0, Math.PI * 2);
      ctx.fillStyle = isProtected ? '#F25B43' : '#56C2FA';
      ctx.fill();

      // Bi-directional Radio Wave Arcs (LEFT AND RIGHT of tower head!)
      for (let r = 1; r <= 3; r++) {
        const waveR = 14 + r * 11 + ((elapsed * 14) % 10);
        const alpha = Math.max(0.14, 0.65 - r * 0.14);
        ctx.strokeStyle =
          r === 2
            ? `rgba(242, 91, 67, ${alpha})`
            : `rgba(86, 194, 250, ${alpha})`;
        ctx.lineWidth = 2.2;

        // Left-side radiation arc
        ctx.beginPath();
        ctx.arc(mastX, mastTopY, waveR, Math.PI * 0.72, Math.PI * 1.28);
        ctx.stroke();

        // Right-side radiation arc
        ctx.beginPath();
        ctx.arc(mastX, mastTopY, waveR, -Math.PI * 0.28, Math.PI * 0.28);
        ctx.stroke();
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Telstra 5G SA Tower', mastX, mastY + 108);
      ctx.textAlign = 'left';

      // 8. Text-Free Telstra 5G SA Core Icon + Logo Emblem
      drawTelstraCoreLogoNode(coreX, coreY, isProtected, isStorm, elapsed);

      // 9. Dual Radio Paths & Core Lanes (1 Shared PDU vs Single Slice vs Multi-Slice S-NSSAI)
      const isMultiSlice = isProtected && snap.sliceArchitecture === 'multi_slice';
      const isIsolationOnly = isProtected && snap.slaMode === 'isolation_only';
      const multiLaneY: Record<string, number> = {
        safety_slice: height * 0.24,
        collaboration_slice: height * 0.34,
        digital_slice: height * 0.44,
        best_effort_pdu: mastY + 12,
      };
      const singleSliceLaneY = height * 0.31;
      const defaultPduStartY = isProtected ? mastY + 8 : mastY - 10;
      const defaultPduEndY = isProtected ? coreY + 34 : coreY + 18;

      if (isMultiSlice) {
        const lanes = [
          { y: multiLaneY.safety_slice, color: '#F25B43', glow: 'rgba(242, 91, 67, 0.26)', label: '01 SAFETY' },
          { y: multiLaneY.collaboration_slice, color: '#56C2FA', glow: 'rgba(86, 194, 250, 0.26)', label: '02 TEAMS' },
          { y: multiLaneY.digital_slice, color: '#A855F7', glow: 'rgba(168, 85, 247, 0.26)', label: '03 DIGITAL' },
        ];
        const laneStartX = mastX + 14;
        const laneEndX = coreX - 45;

        lanes.forEach((lane, lIdx) => {
          ctx.beginPath();
          ctx.moveTo(laneStartX, lane.y);
          ctx.lineTo(laneEndX, lane.y);
          ctx.strokeStyle = lane.glow;
          ctx.lineWidth = 16;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(laneStartX, lane.y);
          ctx.lineTo(laneEndX, lane.y);
          ctx.strokeStyle = lane.color;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.lineDashOffset = -elapsed * (28 - lIdx * 3);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineDashOffset = 0;

          const prog = (elapsed * 0.9 + lIdx * 0.33) % 1;
          const cx = laneStartX + 8 + prog * Math.max(18, laneEndX - laneStartX - 16);
          ctx.beginPath();
          ctx.moveTo(cx - 3.5, lane.y - 3.5);
          ctx.lineTo(cx + 2, lane.y);
          ctx.lineTo(cx - 3.5, lane.y + 3.5);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.fillStyle = lane.color;
          ctx.font = '700 12.5px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(lane.label, (laneStartX + laneEndX) * 0.5, lane.y - 12);
        });
        ctx.textAlign = 'left';
      } else if (isProtected) {
        const laneStartX = mastX + 12;
        const laneEndX = coreX - 45;
        ctx.beginPath();
        ctx.moveTo(laneStartX, singleSliceLaneY);
        ctx.lineTo(laneEndX, singleSliceLaneY);
        ctx.strokeStyle = isIsolationOnly
          ? 'rgba(86, 194, 250, 0.25)'
          : 'rgba(242, 91, 67, 0.28)';
        ctx.lineWidth = 26;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(laneStartX, singleSliceLaneY);
        ctx.lineTo(laneEndX, singleSliceLaneY);
        ctx.strokeStyle = isIsolationOnly ? '#56C2FA' : '#F25B43';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([7, 4]);
        ctx.lineDashOffset = -elapsed * 28;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;

        // Express directional chevrons gliding along the protected slice lane
        for (let c = 0; c < 3; c++) {
          const prog = (elapsed * 0.85 + c / 3) % 1;
          const cx = laneStartX + 8 + prog * Math.max(20, laneEndX - laneStartX - 16);
          ctx.beginPath();
          ctx.moveTo(cx - 4, singleSliceLaneY - 4);
          ctx.lineTo(cx + 2, singleSliceLaneY);
          ctx.lineTo(cx - 4, singleSliceLaneY + 4);
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.9 - Math.abs(prog - 0.5)})`;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }

        ctx.fillStyle = isIsolationOnly ? '#BAE6FD' : '#F6B092';
        ctx.font = '700 13.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          isIsolationOnly ? 'SLICE 01 · ISOLATED (NO SLA)' : 'SLICE 01 · SLA FLOOR',
          (mastX + coreX) * 0.5,
          singleSliceLaneY - 21,
        );
        ctx.textAlign = 'left';
      }

      // Draw feeder paths for active Site Tokens
      snap.activeTokens.forEach((tokenId) => {
        const anchor = TOKEN_SOURCE_ANCHORS[tokenId];
        const tokenMeta = SITE_TOKENS.find((t) => t.id === tokenId);
        if (!anchor || !tokenMeta) return;

        const sx = width * anchor.xRatio;
        const sy = height * anchor.yRatio;
        const tokenIsProtected = protectedIds.includes(tokenId);
        const isDirectUe = tokenMeta.connectionPath === 'direct_ue';

        if (isDirectUe && tokenId === 'wearables') {
          // Draw direct UE links from each visible worker holding a mobile device
          WORKER_UE_SPOTS.slice(0, workerCountVisible).forEach((w, idx) => {
            const wx = width * w.xRatio + 7;
            const wy = height * w.yRatio - 3;
            const targetX = mastX - 10;
            const targetY = mastTopY + 16;
            const ctrlX = (wx + targetX) * 0.54;
            const isLowerWorker = idx === 0 || idx === 3;
            const ctrlY = isLowerWorker
              ? height * 0.87
              : Math.min(wy, targetY) - height * 0.05;

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(wx, wy);
            ctx.quadraticCurveTo(ctrlX, ctrlY, targetX, targetY);
            ctx.setLineDash([5, 5]);
            ctx.lineDashOffset = -elapsed * 22;
            ctx.strokeStyle = isStorm
              ? 'rgba(242, 91, 67, 0.52)'
              : tokenIsProtected
                ? 'rgba(242, 91, 67, 0.88)'
                : 'rgba(246, 176, 146, 0.45)';
            ctx.lineWidth = tokenIsProtected ? 2.1 : 1.3;
            ctx.stroke();
            ctx.restore();
          });
          return;
        }

        ctx.save();
        ctx.beginPath();
        if (isDirectUe) {
          const targetX = mastX - 10;
          const targetY = mastTopY + 12;
          const ctrlX = (sx + targetX) * 0.52;
          const ctrlY = Math.min(sy, targetY) - height * 0.08;
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(ctrlX, ctrlY, targetX, targetY);
          ctx.setLineDash([5, 5]);
          ctx.lineDashOffset = -elapsed * 24;
          ctx.strokeStyle = isStorm
            ? 'rgba(242, 91, 67, 0.55)'
            : tokenIsProtected
              ? isMultiSlice && tokenId === 'ar_bim'
                ? 'rgba(168, 85, 247, 0.9)'
                : 'rgba(242, 91, 67, 0.9)'
              : 'rgba(246, 176, 146, 0.48)';
          ctx.lineWidth = tokenIsProtected ? 2.3 : 1.5;
        } else {
          const ctrlX = (sx + gwX) * 0.52;
          const ctrlY = sy * 0.78 + gwY * 0.22;
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(ctrlX, ctrlY, gwX - 44, gwY);
          if (isFibreCutFailover || isFibreCutBestEffort) {
            ctx.strokeStyle = isFibreCutFailover
              ? 'rgba(52, 211, 153, 0.26)'
              : 'rgba(245, 158, 11, 0.22)';
            ctx.lineWidth = isFibreCutFailover ? 7 : 5.5;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(ctrlX, ctrlY, gwX - 44, gwY);
            ctx.strokeStyle = isFibreCutFailover ? '#34D399' : '#F59E0B';
            ctx.lineWidth = isFibreCutFailover ? 2.6 : 2.1;
          } else {
            ctx.strokeStyle = isStorm
              ? 'rgba(242, 91, 67, 0.45)'
              : tokenIsProtected
                ? isMultiSlice && tokenId === 'ai_camera'
                  ? 'rgba(242, 91, 67, 0.86)'
                  : isMultiSlice && tokenId === 'iot_sensors'
                    ? 'rgba(168, 85, 247, 0.82)'
                    : 'rgba(86, 194, 250, 0.82)'
                : 'rgba(86, 194, 250, 0.36)';
            ctx.lineWidth = tokenIsProtected ? 2.4 : 1.6;
          }
        }
        ctx.stroke();
        ctx.restore();
      });

      // Wireless uplink: Cradlepoint Gateway -> Telstra 5G SA Tower
      if (isFibreCutBestEffort) {
        // Standard 5G Best-Effort Failover link (active, contended amber glow + slower chevrons)
        ctx.beginPath();
        ctx.moveTo(gwX + 44, gwY - 7);
        ctx.lineTo(mastX - 8, mastY - 22);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.setLineDash([6, 4]);
        ctx.lineDashOffset = -elapsed * 18;
        ctx.moveTo(gwX + 44, gwY - 7);
        ctx.lineTo(mastX - 8, mastY - 22);
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.8;
        ctx.stroke();
        ctx.setLineDash([]);

        for (let ch = 0; ch < 2; ch++) {
          const p = (elapsed * 0.52 + ch / 2) % 1;
          const cx = gwX + 48 + p * (mastX - 16 - (gwX + 48));
          const cy = gwY - 7 + p * (mastY - 22 - (gwY - 7));
          ctx.beginPath();
          ctx.moveTo(cx - 3.5, cy - 3.5);
          ctx.lineTo(cx + 2.5, cy);
          ctx.lineTo(cx - 3.5, cy + 3.5);
          ctx.strokeStyle = '#FDE68A';
          ctx.lineWidth = 1.7;
          ctx.stroke();
        }
      } else if (isFibreCutFailover) {
        // Active High-Visibility Dynamic 5G SLA Failover Expressway Bridge
        ctx.beginPath();
        ctx.moveTo(gwX + 44, gwY - 10);
        ctx.lineTo(mastX - 8, mastY - 26);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.34)';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(gwX + 44, gwY - 10);
        ctx.lineTo(mastX - 8, mastY - 26);
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Express directional chevrons surging across wireless failover link
        for (let ch = 0; ch < 3; ch++) {
          const p = (elapsed * 1.15 + ch / 3) % 1;
          const cx = gwX + 48 + p * (mastX - 16 - (gwX + 48));
          const cy = gwY - 10 + p * (mastY - 26 - (gwY - 10));
          ctx.beginPath();
          ctx.moveTo(cx - 4, cy - 4);
          ctx.lineTo(cx + 3, cy);
          ctx.lineTo(cx - 4, cy + 4);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.9;
          ctx.stroke();
        }
      } else if (isProtected) {
        // Upper dedicated PDU session path from Cradlepoint
        ctx.beginPath();
        ctx.moveTo(gwX + 44, gwY - 12);
        ctx.lineTo(mastX - 8, mastY - 30);
        ctx.strokeStyle = isMultiSlice ? 'rgba(242, 91, 67, 0.78)' : 'rgba(86, 194, 250, 0.85)';
        ctx.lineWidth = 2.8;
        ctx.stroke();

        // Second parallel Cradlepoint PDU path (isolated Teams / Office lane)
        ctx.beginPath();
        ctx.moveTo(gwX + 44, gwY - 1);
        ctx.lineTo(mastX - 8, mastY - 13);
        ctx.strokeStyle = 'rgba(86, 194, 250, 0.72)';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(gwX + 44, gwY - 7);
        ctx.lineTo(mastX - 8, mastY - 22);
        ctx.strokeStyle = isStorm
          ? 'rgba(242, 91, 67, 0.78)'
          : 'rgba(86, 194, 250, 0.65)';
        ctx.lineWidth = 3.6;
        ctx.stroke();
      }

      // Tower -> Core Standard Best-Effort / Default PDU Lane
      ctx.beginPath();
      ctx.moveTo(mastX + 10, defaultPduStartY);
      ctx.lineTo(coreX - 45, defaultPduEndY);
      ctx.strokeStyle = isFibreCutBestEffort
        ? 'rgba(245, 158, 11, 0.82)'
        : isStorm
          ? 'rgba(242, 91, 67, 0.65)'
          : isProtected
            ? 'rgba(245, 158, 11, 0.55)'
            : 'rgba(148, 163, 184, 0.44)';
      ctx.setLineDash(isProtected || isFibreCutBestEffort ? [5, 4] : []);
      ctx.lineWidth = isProtected ? 2.2 : 3.4;
      ctx.stroke();
      ctx.setLineDash([]);

      if (isProtected || isFibreCutBestEffort) {
        ctx.fillStyle = 'rgba(253, 230, 138, 0.96)';
        ctx.font = '700 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          isFibreCutBestEffort ? 'BEST-EFFORT 5G PDU' : 'DEFAULT PDU',
          (mastX + coreX - 28) * 0.5,
          (defaultPduStartY + defaultPduEndY) * 0.5 + 24,
        );
        ctx.textAlign = 'left';
      }

      // 10. Animated Network Traffic Packets
      packetsRef.current.forEach((pkt) => {
        if (!snap.activeTokens.includes(pkt.tokenId)) return;
        const anchor = TOKEN_SOURCE_ANCHORS[pkt.tokenId];
        const tokenMeta = SITE_TOKENS.find((t) => t.id === pkt.tokenId);
        if (!anchor || !tokenMeta) return;

        const workloadItem = snap.workloads.find((w) => w.tokenId === pkt.tokenId);
        const tokenSliceId = workloadItem?.sliceLaneId ?? 'best_effort_pdu';
        const tokenIsProtected = protectedIds.includes(pkt.tokenId);
        const isDirectUe = tokenMeta.connectionPath === 'direct_ue';
        const isAdjustedDrone =
          isProtected && !tokenIsProtected && pkt.tokenId === 'drone';

        const speedMultiplier = isFibreCutBestEffort
          ? 0.48
          : isFibreCutFailover
            ? 1.65
            : isStorm
              ? 0.36
              : tokenIsProtected
                ? 1.5
                : isAdjustedDrone
                  ? 0.65
                  : 1.05;

        if (!prefersReducedMotion) {
          pkt.progress = (pkt.progress + dt * pkt.speed * speedMultiplier) % 1;
        }

        const workerSpot =
          WORKER_UE_SPOTS[pkt.workerIndex % workerCountVisible];
        const sx =
          pkt.tokenId === 'wearables'
            ? width * workerSpot.xRatio + 7
            : width * anchor.xRatio;
        const sy =
          pkt.tokenId === 'wearables'
            ? height * workerSpot.yRatio - 3
            : height * anchor.yRatio;

        const targetLaneY = !isProtected
          ? defaultPduStartY
          : isMultiSlice
            ? tokenIsProtected
              ? multiLaneY[tokenSliceId] ?? singleSliceLaneY
              : defaultPduStartY
            : tokenIsProtected
              ? singleSliceLaneY
              : defaultPduStartY;
        const targetLaneEndY = !isProtected
          ? defaultPduEndY
          : isMultiSlice && tokenIsProtected
            ? multiLaneY[tokenSliceId] ?? singleSliceLaneY
            : !tokenIsProtected
              ? defaultPduEndY
              : singleSliceLaneY;

        let px = 0;
        let py = 0;

        if (isDirectUe) {
          const targetX = mastX - 10;
          const targetY =
            pkt.tokenId === 'wearables' ? mastTopY + 16 : mastTopY + 12;
          if (pkt.progress < 0.64) {
            const t = pkt.progress / 0.64;
            const ctrlX = (sx + targetX) * 0.54;
            const isLowerWorker =
              pkt.workerIndex === 0 || pkt.workerIndex === 3;
            const ctrlY =
              pkt.tokenId === 'wearables'
                ? isLowerWorker
                  ? height * 0.87
                  : Math.min(sy, targetY) - height * 0.05
                : Math.min(sy, targetY) - height * 0.08;
            px =
              (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * ctrlX + t * t * targetX;
            py =
              (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * ctrlY + t * t * targetY;
          } else {
            const t = (pkt.progress - 0.64) / 0.36;
            px = mastX + 10 + (coreX - 45 - (mastX + 10)) * t;
            py = targetLaneY + (targetLaneEndY - targetLaneY) * t;
          }
        } else {
          if (pkt.progress < 0.44) {
            const t = pkt.progress / 0.44;
            const ctrlX = (sx + gwX) * 0.52;
            const ctrlY = sy * 0.78 + gwY * 0.22;
            px =
              (1 - t) * (1 - t) * sx +
              2 * (1 - t) * t * ctrlX +
              t * t * (gwX - 44);
            py = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * ctrlY + t * t * gwY;
          } else if (pkt.progress < 0.68) {
            const t = (pkt.progress - 0.44) / 0.24;
            const uplinkStartY = isFibreCutFailover
              ? gwY - 10
              : isProtected && tokenSliceId === 'collaboration_slice'
                ? gwY - 1
                : isProtected
                  ? gwY - 12
                  : gwY - 7;
            const uplinkEndY = isFibreCutFailover
              ? mastY - 26
              : isProtected && tokenSliceId === 'collaboration_slice'
                ? mastY - 13
                : isProtected
                  ? mastY - 30
                  : mastY - 22;
            px = gwX + 44 + (mastX - 8 - (gwX + 44)) * t;
            py = uplinkStartY + (uplinkEndY - uplinkStartY) * t;
          } else {
            const t = (pkt.progress - 0.68) / 0.32;
            px = mastX + 10 + (coreX - 45 - (mastX + 10)) * t;
            py = targetLaneY + (targetLaneEndY - targetLaneY) * t;
          }
        }

        if (isStorm || isFibreCutBestEffort) {
          px += Math.sin(elapsed * 14 + pkt.jitterSeed) * 3.8;
          py += Math.cos(elapsed * 17 + pkt.jitterSeed) * 4.6;
        } else {
          py += pkt.laneOffset * (isMultiSlice ? 0.16 : 0.28);
        }

        ctx.beginPath();
        ctx.arc(px, py, isFibreCutFailover ? 4.8 : tokenIsProtected ? 4.4 : 3.4, 0, Math.PI * 2);
        ctx.fillStyle = isFibreCutBestEffort
          ? pkt.jitterSeed % 2 === 0
            ? '#F59E0B'
            : '#F25B43'
          : isFibreCutFailover && !isDirectUe
            ? '#34D399'
            : isStorm
              ? pkt.jitterSeed % 2 === 0
                ? '#F25B43'
                : '#F59E0B'
              : isMultiSlice && tokenIsProtected
                ? tokenSliceId === 'safety_slice'
                  ? '#F25B43'
                  : tokenSliceId === 'collaboration_slice'
                    ? '#56C2FA'
                    : '#C084FC'
                : tokenIsProtected
                  ? isIsolationOnly
                    ? '#56C2FA'
                    : '#F25B43'
                  : isDirectUe
                    ? '#F6B092'
                    : isAdjustedDrone
                      ? '#FBBF24'
                      : '#56C2FA';
        ctx.fill();
      });

      // 11. Draw Rich Technology Icons & Non-Overlapping Labels
      snap.activeTokens.forEach((tokenId) => {
        const anchor = TOKEN_SOURCE_ANCHORS[tokenId];
        const tokenMeta = SITE_TOKENS.find((t) => t.id === tokenId);
        if (!anchor || !tokenMeta) return;

        const sx = width * anchor.xRatio;
        const sy = height * anchor.yRatio;
        const tokenIsProtected = protectedIds.includes(tokenId);
        const isDirectUe = tokenMeta.connectionPath === 'direct_ue';
        const drawX =
          tokenId === 'drone' ? sx + Math.sin(elapsed * 1.8) * 10 : sx;
        const drawY =
          tokenId === 'drone' ? sy + Math.cos(elapsed * 2.4) * 4 : sy;

        drawTokenIcon(
          tokenId,
          drawX,
          drawY,
          tokenMeta.colorHex,
          tokenIsProtected,
          isDirectUe,
          elapsed,
        );

        const labelColor = tokenIsProtected
          ? '#F6B092'
          : isDirectUe
            ? '#FDE8E2'
            : '#F8FAFC';
        const labelFont = '700 16px "Plus Jakarta Sans", sans-serif';

        if (anchor.labelPlacement === 'top') {
          drawTextPill(
            anchor.shortTag,
            drawX,
            drawY - 30,
            labelFont,
            labelColor,
            'center',
          );
        } else if (anchor.labelPlacement === 'bottom') {
          drawTextPill(
            anchor.shortTag,
            drawX,
            drawY + 43,
            labelFont,
            labelColor,
            'center',
          );
        } else {
          drawTextPill(
            anchor.shortTag,
            drawX + 29,
            drawY + 6,
            labelFont,
            labelColor,
            'left',
          );
        }
      });

      // 12. Top-Right Status (PDU & Slice Topology + Speed Summary) & Bottom-Right Radio Path Legend
      ctx.font = '700 15.5px "IBM Plex Mono", monospace';
      const speedSummary = `↑${snap.totalUploadMbps} ↓${snap.totalDownloadMbps}M`;
      const modePrefix = isFibreCutBestEffort
        ? '5G FAILOVER · CONTENDED'
        : isFibreCutFailover
          ? '5G BACKUP HOLDING'
          : !snap.dynamic5gActive
            ? snap.intraDeviceContention
              ? '1 PDU · CONGESTED'
              : snap.safetyAlertStatus === 'delayed'
                ? '1 PDU · DELAYED'
                : '1 SHARED PDU'
            : snap.sliceArchitecture === 'multi_slice'
              ? snap.slaMode === 'sla_backed'
                ? 'MULTI-SLICE · SLA'
                : 'MULTI-SLICE · ISOLATED'
              : snap.slaMode === 'sla_backed'
                ? 'DYNAMIC 5G · SLA'
                : 'SLICE · NO SLA';
      const statusText = `${modePrefix} · ${speedSummary}`;
      const pillW = Math.max(320, Math.ceil(ctx.measureText(statusText).width) + 34);
      const pillH = 46;
      const pillX = width - pillW - 14;
      const pillY = 12;
      drawRoundedRect(pillX, pillY, pillW, pillH, 10);
      ctx.fillStyle = 'rgba(7, 20, 43, 0.94)';
      ctx.fill();
      ctx.strokeStyle =
        isFibreCutBestEffort
          ? '#F59E0B'
          : snap.safetyAlertStatus === 'delayed' ||
              snap.safetyAlertStatus === 'degraded_tradeoff'
            ? '#F25B43'
            : isFibreCutFailover
              ? '#34D399'
              : snap.safetyAlertStatus === 'protected'
                ? '#56C2FA'
                : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle =
        isFibreCutBestEffort
          ? '#FDE68A'
          : snap.safetyAlertStatus === 'delayed' ||
              snap.safetyAlertStatus === 'degraded_tradeoff'
            ? '#F6B092'
            : isFibreCutFailover
              ? '#6EE7B7'
              : snap.safetyAlertStatus === 'protected'
                ? '#56C2FA'
                : '#F1F5F9';
      ctx.fillText(statusText, pillX + 17, pillY + 28.5);

      const keyW = 398;
      const keyH = 72;
      const keyX = width - keyW - 14;
      const keyY = height - keyH - 12;
      drawRoundedRect(keyX, keyY, keyW, keyH, 10);
      ctx.fillStyle = 'rgba(7, 20, 43, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(keyX + 16, keyY + 24);
      ctx.lineTo(keyX + 44, keyY + 24);
      ctx.strokeStyle = '#56C2FA';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.fillStyle = '#F1F5F9';
      ctx.font = '600 15px "DM Sans", sans-serif';
      ctx.fillText('Via Cradlepoint 5G Fixed Wireless', keyX + 54, keyY + 29);

      ctx.beginPath();
      ctx.setLineDash([6, 3]);
      ctx.moveTo(keyX + 16, keyY + 50);
      ctx.lineTo(keyX + 44, keyY + 50);
      ctx.strokeStyle = '#F6B092';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#FDE8E2';
      ctx.fillText('Direct 5G UE (Workers / Drone) → Tower', keyX + 54, keyY + 55);

      ctx.restore();

      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(renderFrame);
      }
    };

    renderOnceRef.current = () => {
      if (prefersReducedMotion) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = requestAnimationFrame(renderFrame);
      }
    };

    animationFrameId = requestAnimationFrame(renderFrame);

    return () => {
      renderOnceRef.current = null;
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="relative overflow-hidden rounded-xl border-2 border-[#D4C9B6] bg-[#071636] shadow-sm">
      <canvas
        ref={canvasRef}
        data-testid="site-traffic-canvas"
        data-heatmap="active"
        data-upload-mbps={snapshot.totalUploadMbps}
        data-download-mbps={snapshot.totalDownloadMbps}
        aria-label="Animated construction site network traffic heatmap showing Site Office, Hospital build, construction vehicles, Cradlepoint 5G Fixed Wireless, and worker mobile UEs connecting to Telstra 5G"
        className="block h-[460px] w-full sm:h-[580px] lg:h-[680px] xl:h-[750px]"
      />
    </div>
  );
}
