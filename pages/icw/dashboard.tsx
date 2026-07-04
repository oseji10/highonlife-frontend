"use client";

import React, { useEffect, useRef, useState } from "react";
import Layout from "../containers/Layout";
import {
  CalendarDays,
  MapPin,
  Users,
  UserCheck,
  HelpCircle,
  Sparkles,
  Footprints,
  Ticket,
  ShieldCheck,
  Mail,
} from "lucide-react";
import api from "@/lib/api";

// ─── Brand color ────────────────────────────────────────────────────────────
const BRAND = "#8892E7";

// ─── Types ────────────────────────────────────────────────────────────────────

type BreakdownItem = { label: string; count: number };

type RecentRegistration = {
  referenceNumber: string;
  fullName: string;
  email: string;
  attending: string;
  createdAt: string;
};

type EventSummaryBase = {
  totalRegistrations: number;
  capacity: number;
  attendingYes: number;
  attendingMaybe: number;
  ageRangeBreakdown: BreakdownItem[];
  recentRegistrations: RecentRegistration[];
};

type LivingRoomSummary = EventSummaryBase & {
  genderBreakdown: BreakdownItem[];
  descriptionBreakdown: BreakdownItem[];
  hearAboutBreakdown: BreakdownItem[];
  photoConsentBreakdown: BreakdownItem[];
};

type AwarenessWalkSummary = EventSummaryBase & {
  registeringAsBreakdown: BreakdownItem[];
  tshirtSizeBreakdown: BreakdownItem[];
};

type DashboardPayload = {
  livingRoom: LivingRoomSummary;
  awarenessWalk: AwarenessWalkSummary;
};

type ApiResponse = {
  data?: DashboardPayload;
} & Partial<DashboardPayload>;

// ─── Empty fallbacks ────────────────────────────────────────────────────────

const EMPTY_LIVING_ROOM: LivingRoomSummary = {
  totalRegistrations: 0,
  capacity: 50,
  attendingYes: 0,
  attendingMaybe: 0,
  ageRangeBreakdown: [],
  genderBreakdown: [],
  descriptionBreakdown: [],
  hearAboutBreakdown: [],
  photoConsentBreakdown: [],
  recentRegistrations: [],
};

const EMPTY_AWARENESS_WALK: AwarenessWalkSummary = {
  totalRegistrations: 0,
  capacity: 100,
  attendingYes: 0,
  attendingMaybe: 0,
  ageRangeBreakdown: [],
  registeringAsBreakdown: [],
  tshirtSizeBreakdown: [],
  recentRegistrations: [],
};

// ─── Chart helpers (Chart.js via CDN, same pattern used elsewhere) ─────────

function useChart(ref: React.RefObject<HTMLCanvasElement>, config: object, deps: any[]) {
  const chartRef = useRef<any>(null);
  useEffect(() => {
    if (!ref.current) return;
    const Chart = (window as any).Chart;
    if (!Chart) return;
    if (chartRef.current) chartRef.current.destroy();
    chartRef.current = new Chart(ref.current, config);
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

function ChartScriptLoader({ onLoad }: { onLoad: () => void }) {
  useEffect(() => {
    if ((window as any).Chart) {
      onLoad();
      return;
    }
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js";
    s.onload = onLoad;
    document.head.appendChild(s);
  }, []);
  return null;
}

const BAR_PALETTE = ["#8892E7", "#a7afef", "#5b66d9", "#c7ccf5", "#4b53b0", "#e0e3fb", "#333d9e", "#f0f1fd"];

function barConfig(items: BreakdownItem[], horizontal = false, tickColor = "#6b7280", gridColor = "rgba(0,0,0,.06)") {
  return {
    type: "bar",
    data: {
      labels: items.map((i) => i.label),
      datasets: [
        {
          data: items.map((i) => i.count),
          backgroundColor: items.map((_, idx) => BAR_PALETTE[idx % BAR_PALETTE.length]),
          borderRadius: 4,
          barPercentage: 0.6,
        },
      ],
    },
    options: {
      indexAxis: horizontal ? "y" : "x",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: {
          ticks: { color: tickColor, font: { size: 10 } },
          grid: { display: !horizontal, color: gridColor },
          border: { display: false },
        },
        y: {
          ticks: { color: tickColor, font: { size: 10 } },
          grid: { display: horizontal, color: gridColor },
          border: { display: false },
        },
      },
    },
  };
}

function donutConfig(yes: number, maybe: number) {
  return {
    type: "doughnut",
    data: {
      labels: ["Yes", "Maybe"],
      datasets: [
        {
          data: [yes, maybe],
          backgroundColor: [BRAND, "#d7dafa"],
          borderWidth: 0,
          hoverOffset: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "68%",
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (ctx: any) => ` ${ctx.label}: ${ctx.raw}` } },
      },
    },
  };
}

// ─── Sub-components ────────────────────────────────────────────────────────

function SmallInfoCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-white/20 bg-white/90 dark:bg-white/10 shadow-sm p-3 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${BRAND}26`, color: BRAND }}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-white/50">{label}</p>
          <p className="text-xs font-semibold text-gray-900 dark:text-white truncate">{value}</p>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  note,
  icon,
}: {
  label: string;
  value: string | number;
  note?: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm p-5">
      <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: BRAND }} />
      <div className="flex items-start justify-between gap-3">
        <div className="pl-2">
          <p className="text-xs uppercase tracking-wide font-medium text-gray-500 dark:text-gray-400 mb-2">
            {label}
          </p>
          <h3 className="text-3xl font-bold text-gray-900 dark:text-white leading-none">{value}</h3>
          {note && <p className="mt-1.5 text-xs text-gray-400 dark:text-gray-500">{note}</p>}
        </div>
        <div
          className="shrink-0 w-11 h-11 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: `${BRAND}20`, color: BRAND }}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function CapacityCard({ label, filled, capacity }: { label: string; filled: number; capacity: number }) {
  const pct = capacity > 0 ? Math.min(100, Math.round((filled / capacity) * 100)) : 0;
  const isFull = filled >= capacity;

  return (
    <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm p-5">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs uppercase tracking-wide font-medium text-gray-500 dark:text-gray-400">{label}</p>
        <span
          className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
          style={
            isFull
              ? { backgroundColor: "#fee2e2", color: "#b91c1c" }
              : { backgroundColor: `${BRAND}20`, color: BRAND }
          }
        >
          {isFull ? "Full" : `${pct}% filled`}
        </span>
      </div>
      <div className="flex items-end justify-between mb-3">
        <h3 className="text-3xl font-bold text-gray-900 dark:text-white leading-none">
          {filled}
          <span className="text-base font-medium text-gray-400 dark:text-gray-500"> / {capacity}</span>
        </h3>
      </div>
      <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, backgroundColor: isFull ? "#ef4444" : BRAND }}
        />
      </div>
    </div>
  );
}

function ChartCard({
  title,
  subtitle,
  canvasRef,
  ariaLabel,
  empty,
  legend,
}: {
  title: string;
  subtitle?: string;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  ariaLabel: string;
  empty: boolean;
  legend?: { color: string; label: string }[];
}) {
  return (
    <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm p-5">
      <h3 className="text-sm font-medium text-gray-900 dark:text-white">{title}</h3>
      {subtitle && <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">{subtitle}</p>}
      {empty ? (
        <div className="h-44 flex items-center justify-center text-xs text-gray-400 dark:text-gray-500">
          No data yet.
        </div>
      ) : (
        <div className="relative h-44">
          <canvas ref={canvasRef} role="img" aria-label={ariaLabel} />
        </div>
      )}
      {legend && !empty && (
        <div className="mt-3 flex flex-wrap justify-center gap-4 text-xs text-gray-500 dark:text-gray-400">
          {legend.map((item) => (
            <span key={item.label} className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: item.color }} />
              {item.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function RecentRegistrationsTable({ rows }: { rows: RecentRegistration[] }) {
  if (rows.length === 0) {
    return <p className="text-xs text-gray-400 dark:text-gray-500 py-8 text-center">No registrations yet.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-gray-400 dark:text-gray-500 uppercase tracking-wide">
            <th className="pb-2 pr-4 font-medium">Reference</th>
            <th className="pb-2 pr-4 font-medium">Name</th>
            <th className="pb-2 pr-4 font-medium">Email</th>
            <th className="pb-2 pr-4 font-medium">Attending</th>
            <th className="pb-2 font-medium">Registered</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.referenceNumber} className="border-t border-gray-100 dark:border-gray-700">
              <td className="py-2 pr-4 font-mono text-gray-700 dark:text-gray-300">{row.referenceNumber}</td>
              <td className="py-2 pr-4 text-gray-900 dark:text-white font-medium">{row.fullName}</td>
              <td className="py-2 pr-4 text-gray-500 dark:text-gray-400 truncate max-w-[160px]">{row.email}</td>
              <td className="py-2 pr-4">
                <span
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                  style={
                    row.attending === "Yes"
                      ? { backgroundColor: `${BRAND}20`, color: BRAND }
                      : { backgroundColor: "#fef3c7", color: "#92400e" }
                  }
                >
                  {row.attending}
                </span>
              </td>
              <td className="py-2 text-gray-500 dark:text-gray-400">{row.createdAt}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [chartReady, setChartReady] = useState(false);
  const [livingRoom, setLivingRoom] = useState<LivingRoomSummary>(EMPTY_LIVING_ROOM);
  const [awarenessWalk, setAwarenessWalk] = useState<AwarenessWalkSummary>(EMPTY_AWARENESS_WALK);

  // Living Room chart refs
  const lrAttendingRef = useRef<HTMLCanvasElement>(null);
  const lrAgeRef = useRef<HTMLCanvasElement>(null);
  const lrGenderRef = useRef<HTMLCanvasElement>(null);
  const lrDescriptionRef = useRef<HTMLCanvasElement>(null);
  const lrHearAboutRef = useRef<HTMLCanvasElement>(null);
  const lrConsentRef = useRef<HTMLCanvasElement>(null);

  // Awareness Walk chart refs
  const awAttendingRef = useRef<HTMLCanvasElement>(null);
  const awAgeRef = useRef<HTMLCanvasElement>(null);
  const awRegisteringAsRef = useRef<HTMLCanvasElement>(null);
  const awTshirtRef = useRef<HTMLCanvasElement>(null);

  const normalizePayload = (raw: ApiResponse): DashboardPayload => {
    const payload = raw?.data ?? raw;
    return {
      livingRoom: { ...EMPTY_LIVING_ROOM, ...(payload?.livingRoom ?? {}) },
      awarenessWalk: { ...EMPTY_AWARENESS_WALK, ...(payload?.awarenessWalk ?? {}) },
    };
  };

  const fetchDashboard = async (isRefresh = false) => {
    try {
      isRefresh ? setRefreshing(true) : setLoading(true);
      setError("");
      const response = await api.get<ApiResponse>("dashboard/high-on-life");
      const payload = normalizePayload(response.data);
      setLivingRoom(payload.livingRoom);
      setAwarenessWalk(payload.awarenessWalk);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isDark = typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const tickColor = isDark ? "#9ca3af" : "#6b7280";
  const gridColor = isDark ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.06)";

  // ── Combined overview (derived) ──────────────────────────────────────────

  const totalRegistrations = livingRoom.totalRegistrations + awarenessWalk.totalRegistrations;
  const totalCapacity = livingRoom.capacity + awarenessWalk.capacity;
  const totalSpotsRemaining = Math.max(0, totalCapacity - totalRegistrations);
  const totalAttendingYes = livingRoom.attendingYes + awarenessWalk.attendingYes;

  // ── Living Room charts ───────────────────────────────────────────────────

  useChart(
    lrAttendingRef,
    donutConfig(livingRoom.attendingYes, livingRoom.attendingMaybe),
    [livingRoom.attendingYes, livingRoom.attendingMaybe, chartReady]
  );
  useChart(lrAgeRef, barConfig(livingRoom.ageRangeBreakdown, false, tickColor, gridColor), [
    livingRoom.ageRangeBreakdown,
    chartReady,
  ]);
  useChart(lrGenderRef, barConfig(livingRoom.genderBreakdown, false, tickColor, gridColor), [
    livingRoom.genderBreakdown,
    chartReady,
  ]);
  useChart(lrDescriptionRef, barConfig(livingRoom.descriptionBreakdown, true, tickColor, gridColor), [
    livingRoom.descriptionBreakdown,
    chartReady,
  ]);
  useChart(lrHearAboutRef, barConfig(livingRoom.hearAboutBreakdown, false, tickColor, gridColor), [
    livingRoom.hearAboutBreakdown,
    chartReady,
  ]);
  useChart(lrConsentRef, barConfig(livingRoom.photoConsentBreakdown, false, tickColor, gridColor), [
    livingRoom.photoConsentBreakdown,
    chartReady,
  ]);

  // ── Awareness Walk charts ────────────────────────────────────────────────

  useChart(
    awAttendingRef,
    donutConfig(awarenessWalk.attendingYes, awarenessWalk.attendingMaybe),
    [awarenessWalk.attendingYes, awarenessWalk.attendingMaybe, chartReady]
  );
  useChart(awAgeRef, barConfig(awarenessWalk.ageRangeBreakdown, false, tickColor, gridColor), [
    awarenessWalk.ageRangeBreakdown,
    chartReady,
  ]);
  useChart(awRegisteringAsRef, barConfig(awarenessWalk.registeringAsBreakdown, true, tickColor, gridColor), [
    awarenessWalk.registeringAsBreakdown,
    chartReady,
  ]);
  useChart(awTshirtRef, barConfig(awarenessWalk.tshirtSizeBreakdown, false, tickColor, gridColor), [
    awarenessWalk.tshirtSizeBreakdown,
    chartReady,
  ]);

  // ── Loading state ────────────────────────────────────────────────────────

  if (loading) {
    return (
      <Layout>
        <div className="py-16 text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading dashboard data...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <ChartScriptLoader onLoad={() => setChartReady(true)} />

      {/* Header banner */}
      <div className="rounded-3xl text-white shadow-xl p-5 sm:p-7 mb-6" style={{ backgroundColor: BRAND }}>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center px-3 py-1 text-[10px] font-semibold tracking-widest uppercase rounded-full bg-white/15 mb-3">
              Campaign registrations overview
            </span>
            <h1 className="text-xl sm:text-2xl font-bold leading-tight">High on Life, Not on Drugs</h1>
            <p className="mt-2 text-sm text-white/80">
              Registration activity across The Living Room Conversation and the Awareness Walk.
            </p>
            {error && (
              <p className="mt-3 text-sm text-red-100 bg-red-500/20 border border-red-200/20 rounded-xl px-3 py-2 inline-block">
                {error}
              </p>
            )}
            <div className="mt-4">
              <button
                type="button"
                onClick={() => fetchDashboard(true)}
                disabled={refreshing}
                className="rounded-xl bg-white font-semibold text-sm px-5 py-2 hover:opacity-90 transition disabled:opacity-60"
                style={{ color: BRAND }}
              >
                {refreshing ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full xl:w-[460px]">
            <SmallInfoCard label="Living Room" value="Sat, 11 Jul · 1PM" icon={<Sparkles className="w-4 h-4" />} />
            <SmallInfoCard label="Awareness Walk" value="Sat, 18 Jul · 9AM" icon={<Footprints className="w-4 h-4" />} />
            <SmallInfoCard label="Living Room Venue" value="The Nest Gardens, Guzape" icon={<MapPin className="w-4 h-4" />} />
            <SmallInfoCard label="Walk Venue" value="NDLEA Head Office" icon={<MapPin className="w-4 h-4" />} />
          </div>
        </div>
      </div>

      {/* Combined overview KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <KpiCard
          label="Total registrations"
          value={totalRegistrations}
          note="Across both events"
          icon={<Users className="w-5 h-5" style={{ color: BRAND }} />}
        />
        <KpiCard
          label="Spots remaining"
          value={totalSpotsRemaining}
          note={`Of ${totalCapacity} combined capacity`}
          icon={<Ticket className="w-5 h-5" style={{ color: BRAND }} />}
        />
        <KpiCard
          label="Confirmed attending"
          value={totalAttendingYes}
          note='Answered "Yes"'
          icon={<UserCheck className="w-5 h-5" style={{ color: BRAND }} />}
        />
        <KpiCard
          label="Maybe attending"
          value={livingRoom.attendingMaybe + awarenessWalk.attendingMaybe}
          note='Answered "Maybe"'
          icon={<HelpCircle className="w-5 h-5" style={{ color: BRAND }} />}
        />
      </div>

      {/* ── Living Room Conversation section ───────────────────────────────── */}
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-5 h-5" style={{ color: BRAND }} />
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">The Living Room Conversation</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <CapacityCard label="Registrations" filled={livingRoom.totalRegistrations} capacity={livingRoom.capacity} />
        <KpiCard
          label="Attending: Yes"
          value={livingRoom.attendingYes}
          icon={<UserCheck className="w-5 h-5" style={{ color: BRAND }} />}
        />
        <KpiCard
          label="Attending: Maybe"
          value={livingRoom.attendingMaybe}
          icon={<HelpCircle className="w-5 h-5" style={{ color: BRAND }} />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <ChartCard
          title="Attending"
          subtitle="Yes vs maybe"
          canvasRef={lrAttendingRef}
          ariaLabel="Attending breakdown"
          empty={livingRoom.attendingYes + livingRoom.attendingMaybe === 0}
          legend={[
            { color: BRAND, label: "Yes" },
            { color: "#d7dafa", label: "Maybe" },
          ]}
        />
        <ChartCard
          title="Age range"
          subtitle="Registrants by age"
          canvasRef={lrAgeRef}
          ariaLabel="Age range breakdown"
          empty={livingRoom.ageRangeBreakdown.length === 0}
        />
        <ChartCard
          title="Gender"
          subtitle="Registrants by gender"
          canvasRef={lrGenderRef}
          ariaLabel="Gender breakdown"
          empty={livingRoom.genderBreakdown.length === 0}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <div className="lg:col-span-1">
          <ChartCard
            title="What best describes you?"
            subtitle="By category"
            canvasRef={lrDescriptionRef}
            ariaLabel="Category breakdown"
            empty={livingRoom.descriptionBreakdown.length === 0}
          />
        </div>
        <ChartCard
          title="How they heard about it"
          subtitle="Referral source"
          canvasRef={lrHearAboutRef}
          ariaLabel="Referral source breakdown"
          empty={livingRoom.hearAboutBreakdown.length === 0}
        />
        <ChartCard
          title="Photo/video consent"
          subtitle="Yes vs no"
          canvasRef={lrConsentRef}
          ariaLabel="Photo consent breakdown"
          empty={livingRoom.photoConsentBreakdown.length === 0}
        />
      </div>

      <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm p-5 mb-10">
        <div className="flex items-center gap-2 mb-1">
          <Mail className="w-4 h-4 text-gray-400" />
          <h3 className="text-sm font-medium text-gray-900 dark:text-white">Recent registrations</h3>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Most recent Living Room Conversation sign-ups</p>
        <RecentRegistrationsTable rows={livingRoom.recentRegistrations} />
      </div>

      {/* ── Awareness Walk section ─────────────────────────────────────────── */}
      <div className="flex items-center gap-2 mb-4">
        <Footprints className="w-5 h-5" style={{ color: BRAND }} />
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Awareness Walk</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <CapacityCard label="Registrations" filled={awarenessWalk.totalRegistrations} capacity={awarenessWalk.capacity} />
        <KpiCard
          label="Attending: Yes"
          value={awarenessWalk.attendingYes}
          icon={<UserCheck className="w-5 h-5" style={{ color: BRAND }} />}
        />
        <KpiCard
          label="Attending: Maybe"
          value={awarenessWalk.attendingMaybe}
          icon={<HelpCircle className="w-5 h-5" style={{ color: BRAND }} />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <ChartCard
          title="Attending"
          subtitle="Yes vs maybe"
          canvasRef={awAttendingRef}
          ariaLabel="Attending breakdown"
          empty={awarenessWalk.attendingYes + awarenessWalk.attendingMaybe === 0}
          legend={[
            { color: BRAND, label: "Yes" },
            { color: "#d7dafa", label: "Maybe" },
          ]}
        />
        <ChartCard
          title="Age range"
          subtitle="Registrants by age"
          canvasRef={awAgeRef}
          ariaLabel="Age range breakdown"
          empty={awarenessWalk.ageRangeBreakdown.length === 0}
        />
        <ChartCard
          title="Registering as"
          subtitle="Individual, school, group, etc."
          canvasRef={awRegisteringAsRef}
          ariaLabel="Registering-as breakdown"
          empty={awarenessWalk.registeringAsBreakdown.length === 0}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <ChartCard
          title="T-shirt sizes"
          subtitle="For provisioning"
          canvasRef={awTshirtRef}
          ariaLabel="T-shirt size breakdown"
          empty={awarenessWalk.tshirtSizeBreakdown.length === 0}
        />
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm p-5 flex items-center gap-4">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${BRAND}20`, color: BRAND }}
          >
            <ShieldCheck className="w-5 h-5" />
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
            Emergency contact details and medical conditions are collected per registrant but
            aren't summarized here for privacy reasons — view individual registration records for
            that information if needed on the day of the walk.
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm p-5 mb-8">
        <div className="flex items-center gap-2 mb-1">
          <Mail className="w-4 h-4 text-gray-400" />
          <h3 className="text-sm font-medium text-gray-900 dark:text-white">Recent registrations</h3>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Most recent Awareness Walk sign-ups</p>
        <RecentRegistrationsTable rows={awarenessWalk.recentRegistrations} />
      </div>
    </Layout>
  );
}