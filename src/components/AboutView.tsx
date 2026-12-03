import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  HeartPulse,
  MapPin,
  Pickaxe,
  Router,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Store,
  Truck,
  Video,
  XCircle,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import cradlepointGatewayImg from '../assets/images/about_cradlepoint_gateway_1794567396393.jpg';
import heroSlicingImg from '../assets/images/about_hero_slicing_1794567399379.jpg';
import payPerformanceImg from '../assets/images/about_pay_performance_1794567396949.jpg';
import videoCallingImg from '../assets/images/about_video_calling_1794567396019.jpg';
import industryEventsImg from '../assets/images/industry_events_5g_1794902879907.jpg';
import industryHealthcareImg from '../assets/images/industry_healthcare_5g_1794902882530.jpg';
import industryLogisticsImg from '../assets/images/industry_logistics_5g_1794902881405.jpg';
import industryMiningImg from '../assets/images/industry_mining_5g_1794902878278.jpg';
import industryRetailImg from '../assets/images/industry_retail_5g_1794902880432.jpg';
import industryUtilitiesImg from '../assets/images/industry_utilities_5g_1794902880774.jpg';
import {
  HOURLY_PROOF_BASELINE,
  INDUSTRY_BRIDGES,
  PRODUCT_TRUTH_LAYERS,
} from '../data/constructionData';
import { computePayForPerformanceSummary } from '../logic/networkSimulation';

interface AboutViewProps {
  onOpenLivingSite: () => void;
  onOpenCoverageMap: () => void;
}

function IndustryIcon({
  id,
  className,
}: {
  id: string;
  className?: string;
}) {
  switch (id) {
    case 'mining':
      return <Pickaxe className={className} aria-hidden="true" />;
    case 'events':
      return <Compass className={className} aria-hidden="true" />;
    case 'retail':
      return <Store className={className} aria-hidden="true" />;
    case 'utilities':
      return <Zap className={className} aria-hidden="true" />;
    case 'logistics':
      return <Truck className={className} aria-hidden="true" />;
    default:
      return <HeartPulse className={className} aria-hidden="true" />;
  }
}

const INDUSTRY_IMAGES: Record<string, { src: string; alt: string }> = {
  mining: {
    src: industryMiningImg,
    alt: 'Mining and Resources site with autonomous haul trucks and operations camp connected via Telstra 5G Standalone and Cradlepoint',
  },
  events: {
    src: industryEventsImg,
    alt: 'Events and Venues stadium perimeter with ticketing kiosks and broadcast uplinks on dedicated 5G express lanes',
  },
  retail: {
    src: industryRetailImg,
    alt: 'Retail and Pop-Ups boutique store connected with Cradlepoint 5G Fixed Wireless and Telstra 5G Standalone antenna',
  },
  utilities: {
    src: industryUtilitiesImg,
    alt: 'Utilities and Infrastructure substation and water treatment plant connected via Telstra 5G Standalone slices',
  },
  logistics: {
    src: industryLogisticsImg,
    alt: 'Logistics and Ports container terminal and automated warehouse connected via Telstra 5G Standalone and Cradlepoint',
  },
  healthcare: {
    src: industryHealthcareImg,
    alt: 'Healthcare and Property hospital wing with rooftop Cradlepoint 5G wireless failover connected to a Telstra 5G tower',
  },
};

export function AboutView({
  onOpenLivingSite,
  onOpenCoverageMap,
}: AboutViewProps) {
  const [selectedIndustryId, setSelectedIndustryId] = useState(
    INDUSTRY_BRIDGES[0].id,
  );
  const selectedIndustry =
    INDUSTRY_BRIDGES.find((item) => item.id === selectedIndustryId) ??
    INDUSTRY_BRIDGES[0];
  const selectedIndustryImage =
    INDUSTRY_IMAGES[selectedIndustry.id] ?? INDUSTRY_IMAGES.mining;
  const summary = computePayForPerformanceSummary(HOURLY_PROOF_BASELINE);

  return (
    <section
      aria-label="About Telstra Dynamic 5G"
      className="mx-auto w-full max-w-[1780px] px-4 py-6 sm:px-6 lg:px-8 space-y-7"
    >
      {/* 1. Visual Split Product Hero with Generated Infographic Artwork */}
      <div className="overflow-hidden rounded-2xl border border-[#DED5C5] bg-white shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-6 telstra-hero-gradient p-6 sm:p-8 lg:p-10 text-white flex flex-col justify-between">
            <div>
              <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F6B092]">
                Telstra Dynamic 5G · Product Visual Guide
              </p>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.5rem] text-balance">
                Dedicated 5G Standalone slicing, built for demanding sites.
              </h1>
              <p className="mt-3 text-base sm:text-lg lg:text-[19px] text-blue-100 leading-relaxed">
                Virtual express lanes over Telstra’s 5G Standalone network—so
                business-critical traffic stays predictable even when public
                demand spikes.
              </p>

              {/* Visual Key Numbers Strip */}
              <div className="mt-6 grid grid-cols-3 gap-4 border-t border-white/15 pt-5">
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#F6B092] tabular-nums">
                    2–3 days
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm text-blue-100">
                    Fixed Wireless setup
                  </p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#56C2FA]">
                    5G SA
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm text-blue-100">
                    Dedicated S-NSSAI slice
                  </p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                    Pay-per-hr
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm text-blue-100">
                    Only billed when met
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenLivingSite}
                className="inline-flex items-center gap-2 rounded-xl bg-[#C8522E] px-5 py-3 text-sm sm:text-base font-bold text-white hover:bg-[#A63E1E] transition-colors whitespace-nowrap"
              >
                Explore Living Site Demo
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenCoverageMap}
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-sm sm:text-base font-semibold text-white hover:bg-white/20 transition-colors whitespace-nowrap"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                Check Coverage Map
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#FAF4ED] flex items-center justify-center">
            <img
              src={heroSlicingImg}
              alt="Telstra 5G Standalone tower beaming blue and orange network slices over a construction site"
              referrerPolicy="no-referrer"
              className="h-64 w-full object-cover sm:h-80 lg:h-full"
            />
          </div>
        </div>
      </div>

      {/* 2. Visual Infographic: How 5G Standalone Slicing Works */}
      <div className="rounded-2xl border border-[#DED5C5] bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-[#EAE2D3] pb-4">
          <div>
            <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#C8522E]">
              Visual Architecture · How It Works
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-[1.75rem] font-bold text-[#0D2853]">
              Standard Shared 5G vs. Telstra Dynamic 5G Slice
            </h2>
          </div>
          <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-[#5C554B]">
            Cradlepoint 5G CPE + Direct UEs · S-NSSAI · T-Connect
          </span>
        </div>

        {/* Visual Pipe Diagram */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left Visual: 1 Shared PDU Session (Intra-device contention) */}
          <div className="rounded-xl border border-[#DED5C5] bg-[#FAF7F2] p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-base sm:text-lg font-bold text-[#1C1917]">
                1 Shared PDU Session (No Slice)
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#C8522E]">
                Intra-device &amp; cell contention
              </span>
            </div>

            <svg
              viewBox="0 0 520 155"
              role="img"
              aria-label="Single shared PDU session intra-device contention diagram"
              className="mt-4 w-full h-auto"
            >
              <rect
                x="6"
                y="18"
                width="124"
                height="118"
                rx="10"
                fill="#FFFFFF"
                stroke="#D4C9B6"
                strokeWidth="1.5"
              />
              <text
                x="68"
                y="42"
                textAnchor="middle"
                fill="#0D2853"
                fontSize="11"
                fontWeight="700"
              >
                Cradlepoint + UEs
              </text>
              <text
                x="68"
                y="62"
                textAnchor="middle"
                fill="#D8432B"
                fontSize="10"
                fontWeight="600"
              >
                CCTV (30M UL)
              </text>
              <text
                x="68"
                y="80"
                textAnchor="middle"
                fill="#475569"
                fontSize="10"
              >
                ↔ Teams · Office
              </text>
              <text
                x="68"
                y="100"
                textAnchor="middle"
                fill="#64748B"
                fontSize="9.5"
              >
                4K Drone Bursts
              </text>
              <text
                x="68"
                y="120"
                textAnchor="middle"
                fill="#D8432B"
                fontSize="9"
                fontWeight="700"
              >
                1 Shared Pathway
              </text>

              {/* Single Congested PDU Pipe */}
              <rect
                x="146"
                y="54"
                width="240"
                height="44"
                rx="22"
                fill="#FEE2E2"
                stroke="#F25B43"
                strokeWidth="2"
              />
              <circle cx="178" cy="76" r="7" fill="#F25B43" />
              <circle cx="200" cy="68" r="8" fill="#F59E0B" />
              <circle cx="222" cy="82" r="7" fill="#64748B" />
              <circle cx="246" cy="72" r="9" fill="#F25B43" />
              <circle cx="272" cy="79" r="7" fill="#94A3B8" />
              <circle cx="298" cy="71" r="8" fill="#F59E0B" />
              <circle cx="326" cy="78" r="7" fill="#F25B43" />
              <text
                x="266"
                y="42"
                textAnchor="middle"
                fill="#6B1D12"
                fontSize="10"
                fontWeight="700"
              >
                INTRA-DEVICE QUEUEING (SINGLE PDU)
              </text>
              <text
                x="266"
                y="118"
                textAnchor="middle"
                fill="#D8432B"
                fontSize="10.5"
                fontWeight="700"
              >
                CCTV starves Teams inside the same CPE session
              </text>

              <rect
                x="404"
                y="34"
                width="110"
                height="86"
                rx="10"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="1.5"
              />
              <text
                x="459"
                y="70"
                textAnchor="middle"
                fill="#0D2853"
                fontSize="11"
                fontWeight="700"
              >
                Public Radio
              </text>
              <text
                x="459"
                y="89"
                textAnchor="middle"
                fill="#D8432B"
                fontSize="10"
                fontWeight="600"
              >
                Contended
              </text>
            </svg>
          </div>

          {/* Right Visual: Multi-Slice 5G Standalone Dedicated Lanes */}
          <div className="rounded-xl border border-[#B8CBE3] bg-[#F2F6FC] p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-base sm:text-lg font-bold text-[#0D2853]">
                Multi-Slice 5G Standalone Site (S-NSSAI)
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#0064D2]">
                Isolated traffic lanes
              </span>
            </div>

            <svg
              viewBox="0 0 520 155"
              role="img"
              aria-label="Telstra Dynamic 5G multi-slice isolated S-NSSAI lanes diagram"
              className="mt-4 w-full h-auto"
            >
              {/* Site Gateway & Direct UEs */}
              <rect
                x="6"
                y="14"
                width="124"
                height="58"
                rx="9"
                fill="#0D2853"
              />
              <text
                x="68"
                y="36"
                textAnchor="middle"
                fill="#56C2FA"
                fontSize="10.5"
                fontWeight="700"
              >
                Cradlepoint 5G
              </text>
              <text
                x="68"
                y="52"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="9.5"
              >
                Multi-PDU Separation
              </text>

              <rect
                x="6"
                y="84"
                width="124"
                height="56"
                rx="9"
                fill="#FFF1ED"
                stroke="#F25B43"
                strokeWidth="1.5"
              />
              <text
                x="68"
                y="108"
                textAnchor="middle"
                fill="#D8432B"
                fontSize="10.5"
                fontWeight="700"
              >
                Direct 5G UEs
              </text>
              <text
                x="68"
                y="124"
                textAnchor="middle"
                fill="#475569"
                fontSize="9.5"
              >
                AR Tablets · Drone
              </text>

              {/* Slice 01: Safety / CCTV */}
              <rect
                x="146"
                y="14"
                width="238"
                height="30"
                rx="15"
                fill="#D8432B"
              />
              <circle cx="176" cy="29" r="4.5" fill="#FDE8E2" />
              <circle cx="222" cy="29" r="4.5" fill="#FFFFFF" />
              <circle cx="268" cy="29" r="4.5" fill="#FDE8E2" />
              <text
                x="328"
                y="33"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="9.5"
                fontWeight="700"
              >
                01 · SAFETY
              </text>

              {/* Slice 02: Teams Video */}
              <rect
                x="146"
                y="52"
                width="238"
                height="30"
                rx="15"
                fill="#0064D2"
              />
              <circle cx="188" cy="67" r="4.5" fill="#56C2FA" />
              <circle cx="236" cy="67" r="4.5" fill="#FFFFFF" />
              <circle cx="282" cy="67" r="4.5" fill="#56C2FA" />
              <text
                x="332"
                y="71"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="9.5"
                fontWeight="700"
              >
                02 · TEAMS
              </text>

              {/* Slice 03 / Default PDU: Digital & Drone */}
              <rect
                x="146"
                y="90"
                width="238"
                height="26"
                rx="13"
                fill="#7C3AED"
              />
              <circle cx="195" cy="103" r="4" fill="#DDD6FE" />
              <circle cx="255" cy="103" r="4" fill="#FFFFFF" />
              <text
                x="326"
                y="107"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="9"
                fontWeight="700"
              >
                03 · AR / BIM
              </text>

              <rect
                x="146"
                y="122"
                width="238"
                height="22"
                rx="11"
                fill="#E2E8F0"
              />
              <text
                x="265"
                y="137"
                textAnchor="middle"
                fill="#475569"
                fontSize="9.5"
                fontWeight="600"
              >
                Default PDU · Bulk 4K Drone Transfers
              </text>

              {/* 5G SA Core + Isolation + Optional T-Connect */}
              <rect
                x="400"
                y="14"
                width="114"
                height="130"
                rx="10"
                fill="#0D2853"
              />
              <text
                x="457"
                y="42"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="11"
                fontWeight="700"
              >
                5G SA Core
              </text>
              <text
                x="457"
                y="64"
                textAnchor="middle"
                fill="#56C2FA"
                fontSize="9.5"
                fontWeight="700"
              >
                PDU Isolation
              </text>
              <text
                x="457"
                y="84"
                textAnchor="middle"
                fill="#F6B092"
                fontSize="9.5"
                fontWeight="600"
              >
                No Intra-Device Clash
              </text>
              <text
                x="457"
                y="108"
                textAnchor="middle"
                fill="#CBD5E1"
                fontSize="9"
              >
                + Optional T-Connect
              </text>
              <text
                x="457"
                y="122"
                textAnchor="middle"
                fill="#CBD5E1"
                fontSize="9"
              >
                Hourly SLA Proof
              </text>
            </svg>
          </div>
        </div>

        {/* Two-card Architectural Clarification: Isolation Without SLA vs SLA-Backed Floor */}
        <div
          data-testid="about-isolation-vs-sla"
          className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          <div className="rounded-xl border border-[#DED5C5] bg-[#FAF7F2] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0D2853]">
                1. Slice Isolation (Works Even Without an SLA)
              </h3>
              <span className="text-xs font-bold text-[#0064D2] whitespace-nowrap">
                Available today
              </span>
            </div>
            <p className="mt-1.5 text-sm sm:text-[15px] text-[#4A433B] leading-relaxed">
              Without a slice, all site traffic funnels through one PDU session—so
              heavy CCTV uplinks contend with Microsoft Teams{' '}
              <em>inside Cradlepoint</em> before even reaching the macro cell.
              Putting workloads on separate S-NSSAI slices eliminates that
              intra-device bottleneck even without a guaranteed Mbps SLA.
            </p>
          </div>

          <div className="rounded-xl border border-[#B8CBE3] bg-[#F2F6FC] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0D2853]">
                2. Multi-Slice Site + Optional Committed SLA Floor
              </h3>
              <span className="text-xs font-bold text-[#C8522E] whitespace-nowrap">
                Vision · Multi-slice orchestration
              </span>
            </div>
            <p className="mt-1.5 text-sm sm:text-[15px] text-[#4A433B] leading-relaxed">
              One site can run multiple slices concurrently—such as{' '}
              <strong>01-SAFETY</strong> (cameras &amp; plant),{' '}
              <strong>02-VIDEO-OPS</strong> (Teams), and{' '}
              <strong>03-DIGITAL</strong> (AR/BIM)—while leaving bulk drone
              transfers on the default PDU. Add a{' '}
              <strong>T-Connect SLA floor</strong> whenever strict throughput
              guarantees and hourly receipts are needed.
            </p>
          </div>
        </div>
      </div>

      {/* 3. Visual Product Showcase Cards: Cradlepoint Fixed Wireless & Video Calling Slice */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-stretch">
        {/* Card A: Fixed Wireless via Cradlepoint + All Traffic Slice */}
        <div className="overflow-hidden rounded-2xl border border-[#DED5C5] bg-white flex flex-col justify-between shadow-xs">
          <div>
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#FAF7F2] border-b border-[#EAE2D3]">
              <img
                src={cradlepointGatewayImg}
                alt="Isometric illustration of a Cradlepoint 5G Fixed Wireless gateway connecting site cameras and offices to a Telstra 5G tower"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0064D2]">
                <Router className="h-4 w-4" aria-hidden="true" />
                <span>All Traffic Slice · Cradlepoint 5G CPE</span>
              </div>
              <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-[#0D2853]">
                Fixed Wireless in days, not months
              </h2>
              <p className="mt-2 text-sm sm:text-base lg:text-[17px] text-[#4A433B]">
                Compatible enterprise Cradlepoint 5G gateways deliver a
                committed throughput floor for site compounds before fibre
                arrives—and convert cleanly to wireless failover at handover.
              </p>
            </div>
          </div>

          {/* Visual Lead-Time Comparison Bar */}
          <div className="px-6 pb-6 pt-2 space-y-2.5">
            <div>
              <div className="flex justify-between text-xs sm:text-sm font-semibold text-[#5C554B]">
                <span>Traditional Fibre Trenching</span>
                <span className="tabular-nums">8–14 weeks</span>
              </div>
              <div className="mt-1 h-2.5 w-full rounded-full bg-[#EDE5D6] overflow-hidden">
                <div className="h-full w-4/5 rounded-full bg-[#B8AE9E]" />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs sm:text-sm font-bold text-[#0D2853]">
                <span>Dynamic 5G (Cradlepoint Fixed Wireless)</span>
                <span className="tabular-nums text-[#C8522E]">2–3 days</span>
              </div>
              <div className="mt-1 h-2.5 w-full rounded-full bg-[#FCEBE4] overflow-hidden">
                <div className="h-full w-1/5 rounded-full bg-[#F25B43]" />
              </div>
            </div>
          </div>
        </div>

        {/* Card B: Dynamic 5G for Video Calling (Microsoft Teams) */}
        <div className="overflow-hidden rounded-2xl border border-[#DED5C5] bg-white flex flex-col justify-between shadow-xs">
          <div>
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#FAF7F2] border-b border-[#EAE2D3]">
              <img
                src={videoCallingImg}
                alt="Illustration of construction engineers on a Microsoft Teams video call inside a dedicated 5G express lane"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#C8522E]">
                <Video className="h-4 w-4" aria-hidden="true" />
                <span>Application Slice · Available Today</span>
              </div>
              <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-[#0D2853]">
                Dynamic 5G for Video Calling (Teams)
              </h2>
              <p className="mt-2 text-sm sm:text-base lg:text-[17px] text-[#4A433B]">
                Prioritises Microsoft Teams voice, video, and screen sharing over
                5G Standalone so remote engineers and site supervisors stay
                clear during peak site demand.
              </p>
            </div>
          </div>

          <div className="px-6 pb-6 pt-2 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-[#DED5C5] bg-[#FAF7F2] p-3">
              <Zap
                className="mx-auto h-4 w-4 text-[#F25B43]"
                aria-hidden="true"
              />
              <p className="mt-1 text-xs sm:text-sm font-bold text-[#0D2853]">Low Jitter</p>
            </div>
            <div className="rounded-xl border border-[#DED5C5] bg-[#FAF7F2] p-3">
              <Smartphone
                className="mx-auto h-4 w-4 text-[#0064D2]"
                aria-hidden="true"
              />
              <p className="mt-1 text-xs sm:text-sm font-bold text-[#0D2853]">
                Field Ready
              </p>
            </div>
            <div className="rounded-xl border border-[#DED5C5] bg-[#FAF7F2] p-3">
              <SlidersHorizontal
                className="mx-auto h-4 w-4 text-[#0064D2]"
                aria-hidden="true"
              />
              <p className="mt-1 text-xs sm:text-sm font-bold text-[#0D2853]">
                5G SA Priority
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Visual Pay-for-Performance Shift Chart + Artwork */}
      <div className="rounded-2xl border border-[#DED5C5] bg-white p-6 sm:p-8 shadow-xs">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <img
              src={payPerformanceImg}
              alt="Telstra Pay-for-Performance hourly commitment gauge and T-Connect verification illustration"
              referrerPolicy="no-referrer"
              className="w-full rounded-xl border border-[#EAE2D3] object-cover"
            />
          </div>

          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0064D2]">
                  T-Connect Proof of Performance
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-[1.75rem] font-bold text-[#0D2853]">
                  Pay only when committed throughput is delivered
                </h2>
              </div>
              <div className="flex items-center gap-5 shrink-0">
                <div>
                  <p className="text-xs sm:text-sm text-[#5C554B]">Hours Met</p>
                  <p className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-[#0064D2]">
                    {summary.hoursMet} / {summary.totalHours}
                  </p>
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-[#5C554B]">Not Charged</p>
                  <p className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-[#C8522E]">
                    {summary.hoursMissed} hr
                  </p>
                </div>
              </div>
            </div>

            {/* Visual 8-Hour Throughput Bar Chart */}
            <div className="mt-6 rounded-xl border border-[#DED5C5] bg-[#FAF7F2] p-4 sm:p-5">
              <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-[#5C554B] mb-3">
                <span>Delivered Mbps per Hour (Illustrative 8h Shift)</span>
                <span className="text-[#C8522E]">
                  Committed Floor: 100 Mbps
                </span>
              </div>

              <div className="relative grid grid-cols-8 gap-2 pt-4 items-end h-44 border-b border-[#D4C9B6]">
                {/* 100 Mbps Committed Threshold Line */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-[#F25B43]"
                  style={{ bottom: '74%' }}
                />

                {HOURLY_PROOF_BASELINE.map((block) => {
                  const heightPct = Math.min(
                    100,
                    Math.round((block.deliveredMbps / 130) * 100),
                  );
                  return (
                    <div
                      key={block.hourLabel}
                      className="flex flex-col items-center justify-end h-full gap-1.5"
                    >
                      <span
                        className={`font-mono-tabular text-[11px] font-bold ${
                          block.met ? 'text-[#0D2853]' : 'text-[#C8522E]'
                        }`}
                      >
                        {block.deliveredMbps}
                      </span>
                      <div
                        className={`w-full max-w-[34px] rounded-t-md transition-all ${
                          block.met ? 'bg-[#0064D2]' : 'bg-[#F25B43]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                        title={`${block.hourLabel}: ${block.deliveredMbps} Mbps (${block.met ? 'Billed' : 'Not charged'})`}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="mt-2 grid grid-cols-8 gap-2 text-center">
                {HOURLY_PROOF_BASELINE.map((block) => (
                  <div key={block.hourLabel} className="space-y-0.5">
                    <p className="font-mono-tabular text-[11px] font-semibold text-[#3D3730]">
                      {block.hourLabel}
                    </p>
                    <p className="flex justify-center">
                      {block.met ? (
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-[#0064D2]"
                          aria-label="Met and billed"
                        />
                      ) : (
                        <XCircle
                          className="h-3.5 w-3.5 text-[#C8522E]"
                          aria-label="Missed and not charged"
                        />
                      )}
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs sm:text-sm text-[#4A433B]">
                Orange bar (12:00 · 91 Mbps): commitment missed —{' '}
                <strong className="text-[#C8522E]">
                  slice usage not charged
                </strong>{' '}
                under T-Connect reporting.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Concise Visual Product-Truth Progression (Bourke St Vitrine & Terracotta Zones) */}
      <div className="rounded-2xl border border-[#DED5C5] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck
            className="h-5 w-5 text-[#0064D2]"
            aria-hidden="true"
          />
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0D2853]">
            Product Capability Horizon
          </h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {PRODUCT_TRUTH_LAYERS.map((layer, index) => (
            <div
              key={layer.id}
              className={`rounded-xl border p-5 ${
                index === 0
                  ? 'border-[#B8CBE3] bg-[#F2F6FC]'
                  : index === 1
                    ? 'border-[#DED5C5] bg-[#FAF7F2]'
                    : 'border-[#E6BFB0] bg-[#FDF2ED]'
              }`}
            >
              <span
                className={`text-xs sm:text-sm font-bold uppercase tracking-wider ${
                  index === 0
                    ? 'text-[#0064D2]'
                    : index === 1
                      ? 'text-[#355C96]'
                      : 'text-[#C8522E]'
                }`}
              >
                0{index + 1}. {layer.badgeLabel}
              </span>
              <h3 className="mt-1 font-display text-lg sm:text-xl font-bold text-[#0D2853]">
                {layer.title}
              </h3>
              <ul className="mt-3 space-y-2 text-sm sm:text-[15px] text-[#3D3730] leading-snug">
                {layer.items.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${
                        index === 0
                          ? 'bg-[#0064D2]'
                          : index === 1
                            ? 'bg-[#355C96]'
                            : 'bg-[#F25B43]'
                      }`}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* 6. "Your Industry" Bridge: Beyond Construction */}
      <div
        data-testid="your-industry-bridge"
        className="rounded-2xl border border-[#DED5C5] bg-white p-4 sm:p-6 shadow-xs"
      >
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between border-b border-[#EAE2D3] pb-3">
          <div>
            <p className="text-sm sm:text-base font-bold uppercase tracking-wider text-[#C8522E]">
              Your Industry · Dynamic Site Equivalence
            </p>
            <h2 className="mt-0.5 font-display text-2xl sm:text-[1.95rem] font-bold text-[#0D2853] flex items-center gap-2">
              <Building2 className="h-6 w-6 text-[#0064D2]" aria-hidden="true" />
              Not in construction? See your site equivalent
            </h2>
          </div>
          <span className="text-base sm:text-[17px] text-[#5C554B]">
            Select a sector to preview its Dynamic 5G footprint
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
          {/* Sector Selector Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {INDUSTRY_BRIDGES.map((item) => {
              const isSelected = item.id === selectedIndustry.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedIndustryId(item.id)}
                  aria-pressed={isSelected}
                  className={`flex items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2] ${
                    isSelected
                      ? 'border-[#0D2853] bg-[#0D2853] text-white shadow-sm'
                      : 'border-[#DED5C5] bg-[#FAF7F2] text-[#1C1917] hover:border-[#355C96]'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                      isSelected
                        ? 'bg-[#C8522E] text-white'
                        : 'bg-white text-[#0064D2] border border-[#DED5C5]'
                    }`}
                  >
                    <IndustryIcon id={item.id} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-lg sm:text-[19px] font-bold leading-snug">
                      {item.industry}
                    </p>
                    <p
                      className={`mt-0.5 text-sm sm:text-[15px] leading-snug ${
                        isSelected ? 'text-blue-100' : 'text-[#5C554B]'
                      }`}
                    >
                      {item.siteEquivalent}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Sector Visual Showcase: fills full right column cleanly with 4:3 ratio preserving full 5G tower */}
          <div className="lg:col-span-5 flex items-center">
            <div className="w-full aspect-[4/3] overflow-hidden rounded-xl border border-[#DED5C5] bg-[#FAF7F2]">
              <img
                key={selectedIndustry.id}
                data-testid="industry-preview-image"
                src={selectedIndustryImage.src}
                alt={selectedIndustryImage.alt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
