import React, { useEffect, useMemo, useState } from 'react';
import {
  Snowflake,
  Thermometer,
  Droplets,
  Wind,
  ShieldCheck,
  Sprout,
  ChevronDown,
  ArrowRight,
  ArrowDown,
  ArrowLeft,
  Bell,
  CloudSun,
  Sparkles,
  CheckCircle2,
  MapPin,
  LayoutDashboard,
  BookOpen,
  MessageSquare,
  BarChart3,
  User,
  Settings as SettingsIcon,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Download,
  Send,
  Eye,
  EyeOff,
  ExternalLink,
  Check,
  Sliders,
  Globe,
  Database,
  Globe2,
  X,
} from 'lucide-react';
import {
  api,
  API_ON,
  ApiError,
  clearSession,
  loadSession,
  saveSession,
  type ApiUser,
  type Forecast as ApiForecast,
  type Overview,
  type ReportData,
} from './api';
import { STATES, listDistricts, thresholdFor } from '@shared/catalog';


type ViewMode = 'home' | 'login' | 'signup' | 'dashboard';
type DashboardTab =
  | 'overview'
  | 'weather'
  | 'frost'
  | 'crops'
  | 'advisory'
  | 'assistant'
  | 'reports'
  | 'notifications'
  | 'profile'
  | 'settings';

interface CropRecord {
  id: string;
  name: string;
  stage: string;
  sownDate: string;
}

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  unread: boolean;
}

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
}

const FORECAST_DAYS = [
  { day: 'Sun', high: 15, low: 2, histHigh: 18, histLow: 7 },
  { day: 'Mon', high: 14, low: 1, histHigh: 17, histLow: 6 },
  { day: 'Tue', high: 16, low: 3, histHigh: 18, histLow: 6 },
  { day: 'Wed', high: 17, low: 5, histHigh: 16, histLow: 5 },
  { day: 'Thu', high: 18, low: 6, histHigh: 15, histLow: 4 },
  { day: 'Fri', high: 19, low: 7, histHigh: 15, histLow: 2 },
  { day: 'Sat', high: 18, low: 5, histHigh: 16, histLow: 3 },
];

type DayRow = { day: string; high: number; low: number; histHigh: number; histLow: number };

const FROST_RECORDS = [
  { date: 'Sat, 19 Dec', low: '3°C', level: 'MEDIUM' },
  { date: 'Fri, 18 Dec', low: '2°C', level: 'HIGH' },
  { date: 'Thu, 17 Dec', low: '4°C', level: 'MEDIUM' },
  { date: 'Wed, 16 Dec', low: '5°C', level: 'MEDIUM' },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Select Location',
    description: "Choose your state and district for weather that's relevant to your fields.",
    icon: MapPin,
  },
  {
    step: '02',
    title: 'Add Your Crop',
    description: 'Record your crop, sowing date and growth stage in your farm workspace.',
    icon: Sprout,
  },
  {
    step: '03',
    title: 'Detect Frost Risk',
    description: 'See when cold nights and low temperatures could put your crops at risk.',
    icon: Thermometer,
  },
  {
    step: '04',
    title: 'Get Protection Guidance',
    description: 'Find the next steps to take and know when to check official advice.',
    icon: ShieldCheck,
  },
];

const INSIDE_FEATURES = [
  {
    title: 'Weather Monitoring',
    description: 'Current conditions and a seven-day outlook for your district.',
    icon: CloudSun,
    badgeBg: 'bg-[#EEF6F0] text-[#14532D]',
    tab: 'weather' as DashboardTab,
  },
  {
    title: 'Frost Detection',
    description: "Clear risk levels and an explanation of what's behind them.",
    icon: Snowflake,
    badgeBg: 'bg-[#EEF5FC] text-[#1E3A5F]',
    tab: 'frost' as DashboardTab,
  },
  {
    title: 'Crop Management',
    description: 'Keep sowing dates, growth stages and crops in one place.',
    icon: Sprout,
    badgeBg: 'bg-[#FEF9E7] text-[#92400E]',
    tab: 'crops' as DashboardTab,
  },
  {
    title: 'Crop Advisory',
    description: 'Practical winter and irrigation checks for the crops you grow.',
    icon: BookOpen,
    badgeBg: 'bg-[#EEF6F0] text-[#14532D]',
    tab: 'advisory' as DashboardTab,
  },
  {
    title: 'AI Farming Assistant',
    description: 'Ask winter crop-care questions in English, Hindi or Punjabi.',
    icon: MessageSquare,
    badgeBg: 'bg-[#EEF5FC] text-[#1E3A5F]',
    tab: 'assistant' as DashboardTab,
  },
  {
    title: 'Reports & Analytics',
    description: 'Explore weather and frost patterns and download a CSV.',
    icon: BarChart3,
    badgeBg: 'bg-[#FEF9E7] text-[#92400E]',
    tab: 'reports' as DashboardTab,
  },
];

const WHY_CHOOSE = [
  { label: 'Location-based warnings', icon: MapPin },
  { label: 'Early frost detection', icon: Snowflake },
  { label: 'Recommendations for your crops', icon: Sprout },
  { label: 'English, Hindi and Punjabi assistant', icon: LanguagesIcon },
  { label: 'Automatic in-app reminders', icon: Bell },
];

function LanguagesIcon({ className }: { className?: string }) {
  return <Globe2 className={className} />;
}

const FAQS = [
  {
    q: 'What is KisanFrost?',
    a: 'KisanFrost brings district weather, frost-risk estimates and a crop journal together so farmers can plan ahead for cold nights.',
  },
  {
    q: 'Are the weather readings live?',
    a: 'The demo workspace uses illustrative sample data for Ludhiana, Punjab; connecting a live weather endpoint enables real-time district readings.',
  },
  {
    q: 'Does KisanFrost guarantee that frost will occur?',
    a: 'No. Frost indicators estimate risk from forecast lows and conditions; always verify severe cold-wave updates with official IMD bulletins.',
  },
  {
    q: 'Which crops and languages are supported?',
    a: 'You can track wheat, mustard, potatoes, and other winter crops, with English, Hindi, and Punjabi options in the workspace.',
  },
  {
    q: 'Who can see my farm information?',
    a: 'Your crop journal and profile notes stay private to your workspace; the mock demo resets locally and does not share real account data.',
  },
];

// All 36 states and union territories; district lists come from the shared catalog used by the backend.
const STATE_DISTRICTS: Record<string, string[]> = Object.fromEntries(
  [...STATES]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((st) => [st.name, listDistricts(st.code).map((d) => d.name)])
);

function createSnowflakes(count = 42) {
  return Array.from({ length: count }, (_, idx) => {
    const seed = (idx * 9301 + 49297) % 233280;
    const ratio = seed / 233280;
    return {
      id: idx,
      left: `${((idx * 19 + ratio * 17) % 100).toFixed(2)}%`,
      size: 2.5 + (idx % 4) * 1.4,
      opacity: 0.25 + (idx % 5) * 0.12,
      duration: 9 + (idx % 7) * 2.2,
      delay: -((idx * 1.7) % 12),
      drift: (idx % 2 === 0 ? 1 : -1) * (12 + (idx % 4) * 8),
    };
  });
}

function ForecastLineChart({
  title,
  mode = 'forecast',
  days = FORECAST_DAYS,
}: {
  title: string;
  mode?: 'forecast' | 'historical';
  days?: DayRow[];
}) {
  const [showValues, setShowValues] = useState(false);

  const width = 560;
  const height = 190;
  const padLeft = 40;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allT = days.flatMap((d) => (mode === 'forecast' ? [d.high, d.low] : [d.histHigh, d.histLow]));
  const lo = Math.floor(Math.min(...allT, 0) / 5) * 5;
  const hi = Math.max(20, Math.ceil(Math.max(...allT) / 5) * 5);
  const ticks = Array.from({ length: (hi - lo) / 5 + 1 }, (_, i) => lo + i * 5);
  const toY = (val: number) => padTop + plotH - ((Math.max(lo, Math.min(hi, val)) - lo) / (hi - lo)) * plotH;
  const toX = (i: number) => padLeft + (i / (days.length - 1)) * plotW;

  const highs = days.map((d) => (mode === 'forecast' ? d.high : d.histHigh));
  const lows = days.map((d) => (mode === 'forecast' ? d.low : d.histLow));

  const highPath = highs.map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i)} ${toY(v)}`).join(' ');
  const lowPath = lows.map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i)} ${toY(v)}`).join(' ');

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-serif text-xl font-bold text-[#111827]">{title}</h3>
        <div className="flex items-center gap-4 text-xs font-medium text-[#4B5563]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#14532D]" />
            High
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#3B6E9C]" />
            Low
          </span>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[440px]">
          {ticks.map((tick) => {
            const y = toY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E5E7EB"
                  strokeWidth="1"
                />
                <text x={padLeft - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#6B7280">
                  {tick}°
                </text>
              </g>
            );
          })}

          <path d={highPath} fill="none" stroke="#14532D" strokeWidth="2.2" />
          <path d={lowPath} fill="none" stroke="#3B6E9C" strokeWidth="2.2" />

          {days.map((d, i) => {
            const x = toX(i);
            const hy = toY(highs[i]);
            const ly = toY(lows[i]);
            return (
              <g key={d.day}>
                <circle cx={x} cy={hy} r="3.2" fill="#14532D" />
                <circle cx={x} cy={ly} r="3.2" fill="#3B6E9C" />
                <text x={x} y={height - 8} textAnchor="middle" fontSize="10.5" fill="#4B5563">
                  {d.day}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2">
        <button
          type="button"
          onClick={() => setShowValues((prev) => !prev)}
          className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
        >
          {showValues ? 'Hide forecast values' : 'View forecast values'}
        </button>
        {showValues && (
          <div className="mt-3 grid grid-cols-7 gap-1.5 rounded-xl bg-[#F9FAFB] p-2.5 text-center text-xs">
            {days.map((d, i) => (
              <div key={d.day} className="rounded-lg bg-white p-1.5 border border-[#E5E7EB]">
                <div className="font-semibold text-[#111827]">{d.day}</div>
                <div className="text-[#14532D]">H: {highs[i]}°C</div>
                <div className="text-[#3B6E9C]">L: {lows[i]}°C</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<ViewMode>('home');
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [lang, setLang] = useState<'en' | 'pa'>('en');
  const [snowEnabled, setSnowEnabled] = useState(true);
  const [selectedCrop, setSelectedCrop] = useState<'Wheat' | 'Mustard' | 'Potato'>('Wheat');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [toast, setToast] = useState<string | null>(null);

  // Farmer account & profile state
  const [farmerName, setFarmerName] = useState('Harpreet');
  const [fullName, setFullName] = useState(API_ON ? '' : 'Harpreet Singh');
  const [mobile, setMobile] = useState(API_ON ? '' : '9876543210');
  const [email, setEmail] = useState(API_ON ? '' : 'harpreet.singh@example.com');
  const [stateName, setStateName] = useState('Punjab');
  const [district, setDistrict] = useState('Ludhiana');
  const [village, setVillage] = useState(API_ON ? '' : 'Sahnewal');

  // Auth form states
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Crops journal state
  const [crops, setCrops] = useState<CropRecord[]>([
    { id: '1', name: 'Wheat', stage: 'Vegetative', sownDate: '2026-11-02' },
    { id: '2', name: 'Mustard', stage: 'Flowering', sownDate: '2026-10-16' },
  ]);
  const [showCropModal, setShowCropModal] = useState(false);
  const [editingCropId, setEditingCropId] = useState<string | null>(null);
  const [cropNameInput, setCropNameInput] = useState('Wheat');
  const [cropStageInput, setCropStageInput] = useState('Vegetative');
  const [cropDateInput, setCropDateInput] = useState('2026-11-10');

  // Notifications state
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'n1',
      title: 'Sample · High frost potential',
      body: 'The estimated district low is 2°C. Check official updates and exposed parts of your field.',
      unread: true,
    },
    {
      id: 'n2',
      title: 'Sample · Cold spell watch',
      body: 'At least two of the next three days have lows at or below 5°C. This is not an official cold-wave warning.',
      unread: true,
    },
    {
      id: 'n3',
      title: 'Crop-care reminder',
      body: 'Check soil moisture and consider the stage of your crops before deciding when to irrigate.',
      unread: true,
    },
  ]);

  // AI Assistant state
  const [chatLang, setChatLang] = useState<'English' | 'Punjabi' | 'Hindi'>('English');
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm0',
      sender: 'assistant',
      text: 'Hello! I can help you interpret your frost outlook, check what matters before irrigating, or prepare a winter crop inspection.',
    },
  ]);

  // Settings tabs state
  const [settingsTab, setSettingsTab] = useState<'general' | 'alerts' | 'language' | 'data'>(
    'general'
  );
  const [frostThreshold, setFrostThreshold] = useState('3°C');
  const [morningBriefing, setMorningBriefing] = useState(true);
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');
  const [windUnit, setWindUnit] = useState<'km/h' | 'm/s'>('km/h');
  const [backendMode, setBackendMode] = useState<'mock' | 'api'>(API_ON ? 'api' : 'mock');

  // ---- Live backend state (empty when VITE_API_URL is not set: the app then runs on sample data) ----
  const [token, setToken] = useState<string | null>(() => (API_ON ? loadSession() : null));
  const [overview, setOverview] = useState<Overview | null>(null);
  const [report, setReport] = useState<ReportData | null>(null);
  const [heroData, setHeroData] = useState<ApiForecast | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const live = !!token && backendMode === 'api';

  const signOut = () => {
    clearSession();
    setToken(null);
    setOverview(null);
    setReport(null);
    setPassword('');
    setView('home');
  };

  const applyUser = (u: ApiUser) => {
    setFullName(u.fullName);
    setFarmerName(u.fullName.trim().split(' ')[0] || u.fullName);
    setEmail(u.email);
    setMobile(u.mobile);
    setVillage(u.village);
    setStateName(u.state.name);
    setDistrict(u.district.name);
    setFrostThreshold(u.settings.frostThreshold);
    setMorningBriefing(u.settings.emailAlerts);
    setTempUnit(u.settings.tempUnit);
    setWindUnit(u.settings.windUnit);
    if (u.settings.language === 'pa') setLang('pa');
    else if (u.settings.language === 'en') setLang('en');
  };

  const loadAll = async (t: string) => {
    const [o, n, c, r] = await Promise.allSettled([api.overview(t), api.notifs(t), api.crops(t), api.reports(t)]);
    const unauthorized = [o, n, c, r].some(
      (x) => x.status === 'rejected' && x.reason instanceof ApiError && x.reason.status === 401
    );
    if (unauthorized) {
      signOut();
      return;
    }
    if (c.status === 'fulfilled') setCrops(c.value);
    if (n.status === 'fulfilled')
      setNotifications(n.value.map((x) => ({ id: x.id, title: x.title, body: x.body, unread: x.unread })));
    if (r.status === 'fulfilled') setReport(r.value);
    if (o.status === 'fulfilled') {
      setOverview(o.value);
      setDataError(null);
    } else {
      setOverview(null);
      setDataError(o.reason instanceof Error ? o.reason.message : 'Could not load the forecast.');
    }
  };

  useEffect(() => {
    if (!token) return;
    let off = false;
    api
      .me(token)
      .then((u) => {
        if (off) return;
        applyUser(u);
        setView((v) => (v === 'home' || v === 'login' || v === 'signup' ? 'dashboard' : v));
        loadAll(token);
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) signOut();
        else setDataError(e instanceof Error ? e.message : 'Could not reach the server.');
      });
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (!API_ON || view !== 'home') return;
    let off = false;
    api
      .forecast(stateName, district, selectedCrop)
      .then((f) => !off && setHeroData(f))
      .catch(() => !off && setHeroData(null));
    return () => {
      off = true;
    };
  }, [view, stateName, district, selectedCrop]);

  const markReadRemote = (id: string) => {
    if (token && backendMode === 'api') api.readNotifs(token, { id }).catch(() => {});
  };
  const markAllReadRemote = () => {
    if (token && backendMode === 'api') api.readNotifs(token, { all: true }).catch(() => {});
  };

  const snowflakes = useMemo(() => createSnowflakes(42), []);
  const unreadCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  );

  const initials = useMemo(() => {
    const parts = (fullName || farmerName || 'HS').trim().split(/\s+/);
    return ((parts[0]?.[0] || 'H') + (parts[1]?.[0] || 'S')).toUpperCase();
  }, [fullName, farmerName]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(t);
  }, [toast]);

  const cropRiskMap = {
    Wheat: {
      stage: 'Vegetative',
      low: '2°C',
      tip: 'Inspect exposed outer rows & drainage channels.',
    },
    Mustard: {
      stage: 'Flowering',
      low: '2°C',
      tip: 'Check tender buds and avoid late-evening standing water.',
    },
    Potato: {
      stage: 'Tuber Bulking',
      low: '4°C',
      tip: 'Verify ridge cover and monitor sheltered hollows.',
    },
  } as const;

  const activeCrop = cropRiskMap[selectedCrop];

  // ---- Values shown in the dashboard: live when signed in with the API, sample otherwise ----
  const fmtT = (c: number) => (tempUnit === 'C' ? `${Math.round(c)}°C` : `${Math.round((c * 9) / 5 + 32)}°F`);
  const fmtW = (k: number) => (windUnit === 'km/h' ? `${Math.round(k)} km/h` : `${(k / 3.6).toFixed(1)} m/s`);
  const dewPoint = (t: number, rh: number) => {
    const g = Math.log(Math.max(rh, 1) / 100) + (17.62 * t) / (243.12 + t);
    return Math.round((243.12 * g) / (17.62 - g));
  };
  const levelOf = (low: number) => {
    const { t } = thresholdFor('wheat');
    return low <= t.highRiskBelowC ? 'HIGH' : low <= t.mediumRiskBelowC ? 'MEDIUM' : 'LOW';
  };
  const badgeCls = (l: string) =>
    l === 'HIGH' ? 'bg-red-100 text-red-700' : l === 'MEDIUM' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800';
  const fmtDate = (d: string) =>
    new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  const cur = overview?.current ?? null;
  const toRows = (ds: { day: string; high: number; low: number }[]): DayRow[] =>
    ds.map((d) => ({ day: d.day, high: d.high, low: d.low, histHigh: d.high, histLow: d.low }));
  const aheadLive = overview ? overview.daily.filter((d) => !d.past).slice(0, 7) : [];
  const pastLive = overview ? overview.daily.filter((d) => d.past).slice(-7) : [];
  const chartAhead: DayRow[] = live && aheadLive.length > 1 ? toRows(aheadLive) : FORECAST_DAYS;
  const chartPast: DayRow[] = live && pastLive.length > 1 ? toRows(pastLive) : FORECAST_DAYS;
  const todayRow = overview?.daily.find((d) => !d.past);
  const ORDER = { LOW: 0, MEDIUM: 1, HIGH: 2 } as const;
  const lead =
    (overview?.crops ?? [])
      .map((c) => c.outlook)
      .filter((o): o is NonNullable<typeof o> => !!o)
      .sort((a, b) => ORDER[b.risk] - ORDER[a.risk])[0] ?? null;
  const dayLow = live && todayRow ? todayRow.low : 2;
  const frostLevel: string = live ? (lead?.risk ?? levelOf(dayLow)) : 'HIGH';
  const frostMin = live ? (lead?.minTempC ?? dayLow) : 2;
  const tHigh = lead?.thresholds.high ?? thresholdFor('wheat').t.highRiskBelowC;
  const tMed = lead?.thresholds.medium ?? thresholdFor('wheat').t.mediumRiskBelowC;
  const dataLabel = live ? (overview ? 'Live district forecast' : 'Loading live data…') : 'Illustrative sample data';
  const records =
    live && report && report.records.length
      ? report.records.slice(0, 7).map((r) => ({ date: fmtDate(r.date), low: `${r.low}°C`, level: r.level as string }))
      : FROST_RECORDS;
  const heroOutlook = heroData?.crops[0]?.outlook ?? null;
  const heroToday = heroData?.daily.find((d) => !d.past) ?? null;
  const heroLevel: string = heroOutlook?.risk ?? (heroToday ? levelOf(heroToday.low) : 'HIGH');
  const heroLow = heroOutlook ? `${Math.round(heroOutlook.minTempC)}°C` : heroToday ? `${heroToday.low}°C` : activeCrop.low;

  const tabLabels: Record<DashboardTab, string> = {
    overview: 'Dashboard',
    weather: 'Weather Monitoring',
    frost: 'Frost Risk Detection',
    crops: 'My Crops',
    advisory: 'Crop Advisory',
    assistant: 'AI Farming Assistant',
    reports: 'Reports & Analytics',
    notifications: 'Notifications',
    profile: 'My Profile',
    settings: 'Settings',
  };

  const navItems: {
    id: DashboardTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'weather', label: 'Weather Monitoring', icon: CloudSun },
    { id: 'frost', label: 'Frost Risk Detection', icon: Snowflake },
    { id: 'crops', label: 'My Crops', icon: Sprout },
    { id: 'advisory', label: 'Crop Advisory', icon: BookOpen },
    { id: 'assistant', label: 'AI Farming Assistant', icon: MessageSquare },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  const openMockFarmer = () => {
    setFarmerName('Harpreet');
    setFullName('Harpreet Singh');
    setDistrict('Ludhiana');
    setStateName('Punjab');
    setVillage('Sahnewal');
    setEmail('harpreet.singh@example.com');
    setMobile('9876543210');
    setActiveTab('overview');
    setView('dashboard');
    setToast('Opened sample farmer workspace.');
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!fullName.trim()) {
      setAuthError('Please enter your full name.');
      return;
    }
    if (password.length < 8) {
      setAuthError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthError(null);
    if (!API_ON) {
      setFarmerName(fullName.trim().split(' ')[0]);
      setActiveTab('overview');
      setView('dashboard');
      setToast(`Welcome, ${fullName.trim().split(' ')[0]}! (Preview mode: no server connected, nothing is saved.)`);
      return;
    }
    setBusy(true);
    try {
      const r = await api.signup({
        fullName: fullName.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        password,
        state: stateName,
        district,
        village: '',
      });
      saveSession(r.token);
      applyUser(r.user);
      setBackendMode('api');
      setToken(r.token);
      setPassword('');
      setConfirmPassword('');
      setActiveTab('overview');
      setView('dashboard');
      setToast(`Welcome, ${r.user.fullName.trim().split(' ')[0]}! Account created.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not create the account.');
    }
    setBusy(false);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!email.trim() || !password.trim()) {
      setAuthError('Please enter your email and password.');
      return;
    }
    setAuthError(null);
    if (!API_ON) {
      setActiveTab('overview');
      setView('dashboard');
      setToast('Preview mode: no server connected, so this is the sample workspace.');
      return;
    }
    setBusy(true);
    try {
      const r = await api.login(email.trim(), password);
      saveSession(r.token);
      applyUser(r.user);
      setBackendMode('api');
      setToken(r.token);
      setPassword('');
      setActiveTab('overview');
      setView('dashboard');
      setToast('Signed in to your KisanFrost workspace.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not sign in.');
    }
    setBusy(false);
  };

  const openAddCrop = () => {
    setEditingCropId(null);
    setCropNameInput('Wheat');
    setCropStageInput('Vegetative');
    setCropDateInput('2026-11-15');
    setShowCropModal(true);
  };

  const openEditCrop = (crop: CropRecord) => {
    setEditingCropId(crop.id);
    setCropNameInput(crop.name);
    setCropStageInput(crop.stage);
    setCropDateInput(crop.sownDate);
    setShowCropModal(true);
  };

  const saveCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cropNameInput.trim()) return;
    if (token && backendMode === 'api') {
      try {
        const body = { name: cropNameInput.trim(), stage: cropStageInput, sownDate: cropDateInput };
        if (editingCropId) await api.editCrop(token, editingCropId, body);
        else await api.addCrop(token, body);
        setToast(editingCropId ? 'Crop record updated.' : 'New crop added to your journal.');
        setShowCropModal(false);
        loadAll(token);
      } catch (err) {
        setToast(err instanceof Error ? err.message : 'Could not save the crop.');
      }
      return;
    }
    if (editingCropId) {
      setCrops((prev) =>
        prev.map((c) =>
          c.id === editingCropId
            ? { ...c, name: cropNameInput.trim(), stage: cropStageInput, sownDate: cropDateInput }
            : c
        )
      );
      setToast('Crop record updated.');
    } else {
      setCrops((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          name: cropNameInput.trim(),
          stage: cropStageInput,
          sownDate: cropDateInput,
        },
      ]);
      setToast('New crop added to your journal.');
    }
    setShowCropModal(false);
  };

  const removeCrop = async (id: string) => {
    if (token && backendMode === 'api') {
      try {
        await api.delCrop(token, id);
        setToast('Crop removed from journal.');
        loadAll(token);
      } catch (err) {
        setToast(err instanceof Error ? err.message : 'Could not remove the crop.');
      }
      return;
    }
    setCrops((prev) => prev.filter((c) => c.id !== id));
    setToast('Crop removed from journal.');
  };

  const sendAssistantMessage = (promptText?: string) => {
    const query = (promptText ?? chatInput).trim();
    if (!query) return;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, sender: 'user', text: query };

    if (token && backendMode === 'api') {
      setMessages((prev) => [...prev, userMsg]);
      if (!promptText) setChatInput('');
      const code = chatLang === 'Punjabi' ? 'pa' : chatLang === 'Hindi' ? 'hi' : 'en';
      api
        .assistant(token, query, code)
        .then((r) => setMessages((prev) => [...prev, { id: `a-${Date.now()}`, sender: 'assistant', text: r.reply }]))
        .catch((err) =>
          setMessages((prev) => [
            ...prev,
            { id: `a-${Date.now()}`, sender: 'assistant', text: err instanceof Error ? err.message : 'Sorry, I could not answer that.' },
          ])
        );
      return;
    }

    let reply =
      'For calm winter nights near 2°C, inspect low-lying hollows first, verify soil moisture before irrigating, and check official IMD district updates.';
    if (query.toLowerCase().includes('frost')) {
      reply =
        'Frost risk is currently HIGH in Ludhiana with a 2°C estimated overnight low. Exposed outer rows and flowering mustard need early-morning checks.';
    } else if (query.toLowerCase().includes('irrigat')) {
      reply =
        'Before irrigating, check top-soil drainage and crop growth stage. Avoid standing water in low pockets if calm radiative cooling is expected.';
    } else if (query.toLowerCase().includes('inspect')) {
      reply =
        'Between 06:00 and 08:30 IST, check leaf tips for water-soaked dark patches, brittle edges, or curled buds, and note affected coordinates.';
    }

    const botMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      sender: 'assistant',
      text: reply,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    if (!promptText) setChatInput('');
  };

  const downloadCsv = () => {
    const rows = [
      ['Date', 'Estimated Low', 'Frost Risk'],
      ...records.map((r) => [r.date, r.low, r.level]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kisanfrost-${district.toLowerCase()}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToast('Downloaded CSV report.');
  };

  const renderMockBanner = () =>
    token ? (
      dataError ? (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm text-amber-900">
          {dataError}
        </div>
      ) : null
    ) : (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE8F5] bg-[#EEF5FC] px-4 py-2.5 text-xs sm:text-sm text-[#1E3A5F]">
      <span>
        <strong>Mock farmer workspace.</strong> Sample data only; changes reset on refresh.
      </span>
      <button
        type="button"
        onClick={() => {
          setAuthError(null);
          setView('signup');
        }}
        className="font-semibold text-[#14532D] underline underline-offset-2 cursor-pointer"
      >
        Create a real account
      </button>
    </div>
  );

  return (
    <div className="relative min-h-screen bg-[#F7F8F4] text-[#111827] selection:bg-[#14532D] selection:text-white">
      <style>{`
        @keyframes kfSnowFall {
          0% { transform: translate3d(0, -12vh, 0) rotate(0deg); }
          50% { transform: translate3d(var(--kf-drift, 16px), 52vh, 0) rotate(180deg); }
          100% { transform: translate3d(calc(var(--kf-drift, 16px) * -0.4), 108vh, 0) rotate(360deg); }
        }
        .kf-snowflake {
          position: fixed;
          top: -10vh;
          border-radius: 9999px;
          pointer-events: none;
          z-index: 50;
          background: radial-gradient(circle at 30% 30%, #ffffff, #dbeafe 70%, rgba(255,255,255,0));
          box-shadow: 0 0 8px rgba(255, 255, 255, 0.75);
          animation-name: kfSnowFall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
      `}</style>

      {/* Full-page snow animation across entire app */}
      {snowEnabled && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
          {snowflakes.map((flake) => (
            <span
              key={flake.id}
              className="kf-snowflake"
              style={
                {
                  left: flake.left,
                  width: `${flake.size}px`,
                  height: `${flake.size}px`,
                  opacity: flake.opacity,
                  animationDuration: `${flake.duration}s`,
                  animationDelay: `${flake.delay}s`,
                  '--kf-drift': `${flake.drift}px`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Toast message */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#0F2A1D] px-4 py-3 text-sm font-medium text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          <span>{toast}</span>
        </div>
      )}

      {/* ==================== HOME VIEW ==================== */}
      {view === 'home' && (
        <div className="relative overflow-x-hidden bg-white">
          {/* Header */}
          <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
              <a href="#top" className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#14532D] text-white">
                  <Snowflake className="h-5 w-5" />
                </span>
                <span className="font-serif text-2xl font-bold tracking-tight text-[#14532D]">
                  KisanFrost
                </span>
              </a>

              <nav className="hidden items-center gap-7 text-sm font-medium text-[#374151] md:flex">
                <a href="#top" className="border-b-2 border-[#14532D] pb-0.5 text-[#14532D]">
                  Home
                </a>
                <a href="#how-it-works" className="hover:text-[#14532D]">
                  How It Works
                </a>
                <a href="#features" className="hover:text-[#14532D]">
                  Features
                </a>
                <a href="#about" className="hover:text-[#14532D]">
                  About
                </a>
                <a href="#faq" className="hover:text-[#14532D]">
                  FAQs
                </a>
              </nav>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setLang((l) => (l === 'en' ? 'pa' : 'en'))}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#374151] hover:bg-stone-100 cursor-pointer sm:text-sm"
                >
                  <Globe className="h-4 w-4 text-[#6B7280]" />
                  <span>{lang === 'en' ? 'English' : 'ਪੰਜਾਬੀ'}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthError(null);
                    setView('login');
                  }}
                  className="rounded-lg border border-[#D1D5DB] bg-white px-4 py-1.5 text-sm font-semibold text-[#111827] hover:bg-stone-50 cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthError(null);
                    setView('signup');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-sm font-bold text-white hover:bg-[#0F3F22] cursor-pointer"
                >
                  <span>Sign Up</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </header>

          {/* Full-bleed Winter Field Hero */}
          <section id="top" className="relative overflow-hidden border-b border-[#E5E7EB]">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage:
                  "url('/winter-field.jpg'), linear-gradient(120deg, #E8EFEA 0%, #CFDAD2 52%, #7D8E84 100%)",
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#F5F7F4]/95 via-[#F5F7F4]/72 to-transparent"
            />

            <div className="relative mx-auto flex min-h-[520px] max-w-7xl flex-col justify-center gap-8 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8 lg:py-16">
              <div className="max-w-xl space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#D5E2D9] bg-white/90 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#14532D]">
                  <Snowflake className="h-3.5 w-3.5" />
                  <span>Winter Crop Protection Assistant</span>
                </div>

                <h1 className="font-serif text-5xl font-bold leading-[1.05] tracking-tight text-[#111827] sm:text-6xl">
                  Protect Your Crops.
                  <span className="block italic text-[#14532D]">Prepare for Winter.</span>
                </h1>
                <p className="text-base leading-relaxed text-[#374151] sm:text-lg">
                  Get ahead of cold nights with local weather insights, early frost warnings, and
                  crop-specific guidance in one farmer-friendly workspace.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setView('signup');
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#EAB308] px-5 py-3 text-sm font-bold text-[#111827] hover:bg-[#CA8A04] cursor-pointer"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <a
                    href="#how-it-works"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#D1D5DB] bg-white/95 px-5 py-3 text-sm font-semibold text-[#111827] hover:bg-white"
                  >
                    <span>Explore How It Works</span>
                    <ArrowDown className="h-4 w-4" />
                  </a>
                </div>
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#374151]">
                  <CheckCircle2 className="h-4 w-4 text-[#14532D]" />
                  <span>Built for farmers across northern India</span>
                </p>
              </div>

              {/* Live Preview Card aligned beside the hero heading */}
              <div className="flex w-full justify-start lg:w-auto lg:flex-1 lg:justify-end">
                <div className="w-full max-w-[460px] rounded-3xl border border-emerald-900/20 bg-gradient-to-br from-[#0B1A12]/95 via-[#112A1C]/95 to-[#14532D]/95 p-6 text-white shadow-2xl backdrop-blur-md">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-200">
                      <Snowflake className="h-4 w-4 text-sky-300" />
                      <span>Overnight Frost Monitor</span>
                    </span>
                    <span className="rounded bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-100">
                      Live Preview
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 text-xs text-emerald-100/80">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {district}, {stateName}
                    </span>
                    <span className="rounded bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                      {heroLevel} RISK · {heroLow}
                    </span>
                  </div>

                  <div className="mt-4 flex gap-2">
                    {(['Wheat', 'Mustard', 'Potato'] as const).map((crop) => (
                      <button
                        key={crop}
                        type="button"
                        onClick={() => setSelectedCrop(crop)}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          selectedCrop === crop
                            ? 'bg-emerald-400 text-[#0B1A12]'
                            : 'bg-white/10 text-emerald-100 hover:bg-white/20'
                        }`}
                      >
                        {crop}
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-2xl bg-black/25 p-3.5 text-center">
                    <div>
                      <p className="text-[11px] text-emerald-200/70">Stage</p>
                      <p className="mt-0.5 text-sm font-bold text-white">{activeCrop.stage}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-emerald-200/70">Dew Pt</p>
                      <p className="mt-0.5 text-sm font-bold text-sky-200">{heroData?.current ? `${dewPoint(heroData.current.tempC, heroData.current.humidity)}°C` : '7°C'}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-emerald-200/70">Wind</p>
                      <p className="mt-0.5 text-sm font-bold text-emerald-200">{heroData?.current ? `${Math.round(heroData.current.windKph)} km/h` : '8 km/h'}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <p className="text-xs text-emerald-100/90">{activeCrop.tip}</p>
                    <button
                      type="button"
                      onClick={openMockFarmer}
                      className="shrink-0 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#14532D] hover:bg-emerald-50 cursor-pointer"
                    >
                      Open →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* How KisanFrost Works (4 steps) */}
          <section id="how-it-works" className="bg-[#FAF9F5] py-16 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="text-center">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#14532D]">
                  <Sprout className="h-3.5 w-3.5" />
                  <span>From Forecast to Field</span>
                </p>
                <h2 className="mt-2 font-serif text-4xl font-bold text-[#111827] sm:text-5xl">
                  How KisanFrost Works
                </h2>
                <p className="mt-2 text-sm text-[#4B5563]">
                  Four simple steps to make better decisions before temperatures drop.
                </p>
              </div>

              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {HOW_IT_WORKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF6F0] text-[#14532D]">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#6B7280]">
                          {item.step}
                        </span>
                      </div>
                      <h3 className="mt-6 font-serif text-xl font-bold text-[#111827]">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
                        {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* What's Inside KisanFrost (6 feature cards) */}
          <section id="features" className="bg-[#EEF4EF] py-16 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="text-center">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#14532D]">
                  <Sprout className="h-3.5 w-3.5" />
                  <span>The Farmer Workspace</span>
                </p>
                <h2 className="mt-2 font-serif text-4xl font-bold text-[#111827] sm:text-5xl">
                  What&apos;s Inside KisanFrost
                </h2>
                <p className="mx-auto mt-2 max-w-lg text-sm text-[#4B5563]">
                  Everything you need to keep an eye on the weather and plan the next step for your
                  crops.
                </p>
              </div>

              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {INSIDE_FEATURES.map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <div
                      key={feat.title}
                      className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xs"
                    >
                      <div>
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl ${feat.badgeBg}`}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <h3 className="mt-5 font-serif text-xl font-bold text-[#111827]">
                          {feat.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
                          {feat.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab(feat.tab);
                          setView('dashboard');
                        }}
                        className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-[#14532D] hover:underline cursor-pointer"
                      >
                        <span>Explore feature</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Why Choose KisanFrost? (About) */}
          <section id="about" className="bg-[#FAF9F5] py-16 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid items-center gap-10 lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <div className="relative overflow-hidden rounded-3xl border border-[#1E3A5F] bg-gradient-to-br from-[#071120] via-[#0B1E3B] to-[#122D54] p-7 text-white shadow-xl min-h-[340px] flex flex-col justify-between">
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-cover bg-center opacity-45"
                      style={{ backgroundImage: "url('/field-dawn.jpg')" }}
                    />
                    <div className="relative z-10 flex items-center justify-between">
                      <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-sky-100 backdrop-blur-xs">
                        02:00 – 06:00 IST
                      </span>
                      <Snowflake className="h-5 w-5 text-sky-200" />
                    </div>

                    <div className="relative z-10 my-4 rounded-2xl border border-white/15 bg-[#071120]/80 p-4 backdrop-blur-xs">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sky-200">
                        Night Frost Protocol
                      </p>
                      <div className="mt-2.5 grid grid-cols-2 gap-2.5 text-xs">
                        <div className="rounded-xl bg-white/10 p-2.5">
                          <p className="text-sky-200/80">Canopy Watch</p>
                          <p className="mt-0.5 font-bold text-white">04:30 IST Check</p>
                        </div>
                        <div className="rounded-xl bg-white/10 p-2.5">
                          <p className="text-sky-200/80">Soil Moisture</p>
                          <p className="mt-0.5 font-bold text-emerald-200">Drainage Clear</p>
                        </div>
                      </div>
                    </div>

                    <div className="relative z-10">
                      <span className="inline-flex items-center gap-2 rounded-lg bg-[#0B1911]/90 px-3.5 py-2 text-xs font-semibold text-emerald-100 ring-1 ring-white/15">
                        <Sprout className="h-3.5 w-3.5 text-emerald-300" />
                        <span>Made with the winter field in mind</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 lg:col-span-6">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#14532D]">
                    Made for the way you farm
                  </p>
                  <h2 className="font-serif text-4xl font-bold text-[#111827] sm:text-5xl">
                    Why Choose KisanFrost?
                  </h2>
                  <p className="max-w-md text-sm leading-relaxed text-[#4B5563]">
                    One place to find out what&apos;s happening, understand what it means for your
                    crops, and decide what to check next.
                  </p>

                  <ul className="space-y-3 pt-2">
                    {WHY_CHOOSE.map((item) => {
                      const Icon = item.icon;
                      return (
                        <li
                          key={item.label}
                          className="flex items-center gap-3 text-sm font-medium text-[#111827]"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF6F0] text-[#14532D]">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span>{item.label}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* Frequently Asked Questions */}
          <section id="faq" className="bg-white py-16 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid gap-10 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#14532D]">
                    Good to know
                  </p>
                  <h2 className="mt-2 font-serif text-4xl font-bold leading-tight text-[#111827]">
                    Frequently Asked Questions
                  </h2>
                  <p className="mt-2 text-sm text-[#4B5563]">
                    What to expect from your winter crop protection assistant.
                  </p>
                </div>

                <div className="space-y-3 lg:col-span-8">
                  {FAQS.map((item, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div
                        key={item.q}
                        className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#FAF9F5]"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaq(isOpen ? null : idx)}
                          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-[#111827] hover:bg-stone-100/70 cursor-pointer"
                        >
                          <span>{item.q}</span>
                          {isOpen ? (
                            <X className="h-4 w-4 shrink-0 text-[#14532D]" />
                          ) : (
                            <Plus className="h-4 w-4 shrink-0 text-[#14532D]" />
                          )}
                        </button>
                        {isOpen && (
                          <div className="border-t border-[#E5E7EB] bg-white px-5 py-3.5 text-sm leading-relaxed text-[#4B5563]">
                            {item.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* CTA Banner */}
          <section className="relative overflow-hidden bg-gradient-to-r from-[#0B1911] via-[#143A24] to-[#0B1911] py-16 text-center text-white">
            <div className="mx-auto max-w-3xl px-4">
              <Sparkles className="mx-auto h-5 w-5 text-emerald-200/80" />
              <h2 className="mt-3 font-serif text-4xl font-bold leading-tight sm:text-5xl">
                Don&apos;t Let Winter Catch Your Crops Off Guard.
              </h2>
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setView('signup');
                }}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#EAB308] px-6 py-3 text-sm font-bold text-[#111827] hover:bg-[#CA8A04] cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>

          {/* Footer */}
          <footer className="border-t border-[#E5E7EB] bg-white">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-[#4B5563] sm:px-6 lg:px-8">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#14532D] text-white">
                  <Snowflake className="h-4 w-4" />
                </span>
                <span className="font-serif text-lg font-bold text-[#14532D]">KisanFrost</span>
              </div>
              <div className="flex flex-wrap items-center gap-5 font-medium">
                <a href="#about" className="hover:text-[#14532D]">
                  About
                </a>
                <a href="#faq" className="hover:text-[#14532D]">
                  Contact
                </a>
                <a href="#features" className="hover:text-[#14532D]">
                  Features
                </a>
                <a href="#faq" className="hover:text-[#14532D]">
                  Privacy Policy
                </a>
                <a href="#faq" className="hover:text-[#14532D]">
                  Terms
                </a>
              </div>
              <span>KisanFrost · Winter crop protection</span>
            </div>
          </footer>
        </div>
      )}

      {/* ==================== SIGNUP VIEW ==================== */}
      {view === 'signup' && (
        <div className="grid min-h-screen lg:grid-cols-12">
          <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B1A12] via-[#122D1E] to-[#14532D] p-8 text-white lg:col-span-5 lg:p-12">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15">
                <Snowflake className="h-5 w-5 text-emerald-200" />
              </span>
              <span className="font-serif text-2xl font-bold">KisanFrost</span>
            </div>

            <div className="my-12 space-y-4">
              <Snowflake className="h-6 w-6 text-emerald-200/80" />
              <h1 className="font-serif text-4xl font-bold leading-tight sm:text-5xl">
                A little preparation for every cold night.
              </h1>
              <p className="max-w-sm text-base text-emerald-100/85">
                Your local forecast, your crops, and clearer next steps.
              </p>
            </div>

            <p className="text-xs text-emerald-200/70">
              Winter frost decision-support workspace · India
            </p>
          </div>

          <div className="flex items-center justify-center bg-[#FAF9F5] p-6 sm:p-10 lg:col-span-7">
            <div className="w-full max-w-xl">
              <button
                type="button"
                onClick={() => setView('home')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5563] hover:text-[#14532D] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to homepage</span>
              </button>

              <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-[#14532D]">
                Step 1 of 2 · Farmer Account
              </p>
              <h2 className="mt-1 font-serif text-4xl font-bold text-[#111827]">
                Create your account
              </h2>
              <p className="mt-1.5 text-sm text-[#4B5563]">
                Start with your details, then set up your first crop.
              </p>

              {authError && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
                  {authError}
                </div>
              )}

              <form onSubmit={handleSignupSubmit} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#111827]">Full name</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Harpreet Singh"
                      className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#14532D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#111827]">
                      Mobile number
                    </label>
                    <input
                      type="tel"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="10-digit Indian mobile"
                      className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#14532D]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111827]">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#14532D]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#111827]">Password</label>
                    <div className="relative mt-1.5">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-[#14532D]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] cursor-pointer"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#111827]">
                      Confirm password
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat your password"
                      className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#14532D]"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#111827]">State</label>
                    <select
                      value={stateName}
                      onChange={(e) => {
                        const nextState = e.target.value;
                        setStateName(nextState);
                        setDistrict(STATE_DISTRICTS[nextState]?.[0] ?? '');
                      }}
                      className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#14532D]"
                    >
                      {Object.keys(STATE_DISTRICTS).map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#111827]">District</label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#14532D]"
                    >
                      {(STATE_DISTRICTS[stateName] ?? ['Ludhiana']).map((dist) => (
                        <option key={dist} value={dist}>
                          {dist}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111827]">
                    Preferred language
                  </label>
                  <select
                    value={lang === 'pa' ? 'Punjabi' : 'English'}
                    onChange={(e) => setLang(e.target.value === 'Punjabi' ? 'pa' : 'en')}
                    className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#14532D]"
                  >
                    <option value="English">English</option>
                    <option value="Punjabi">Punjabi</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#14532D] px-4 py-3 text-sm font-bold text-white hover:bg-[#0F3F22] cursor-pointer"
                >
                  <span>Create account</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-5 rounded-2xl border border-[#DCE8F5] bg-[#EEF5FC] p-4">
                <p className="text-sm font-bold text-[#111827]">Just want to explore?</p>
                <p className="mt-0.5 text-xs text-[#4B5563]">
                  Open a sample farm without signing up. Changes are temporary and won&apos;t affect
                  any real account.
                </p>
                <button
                  type="button"
                  onClick={openMockFarmer}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-stone-50 cursor-pointer"
                >
                  <Sprout className="h-3.5 w-3.5 text-[#14532D]" />
                  <span>Try with a mock farmer →</span>
                </button>
              </div>

              <p className="mt-5 text-center text-xs text-[#4B5563]">
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthError(null);
                    setView('login');
                  }}
                  className="font-semibold text-[#14532D] underline cursor-pointer"
                >
                  Login
                </button>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ==================== LOGIN VIEW ==================== */}
      {view === 'login' && (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF9F5] p-6">
          <div className="w-full max-w-md rounded-3xl border border-[#E5E7EB] bg-white p-8 shadow-sm">
            <button
              type="button"
              onClick={() => setView('home')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B5563] hover:text-[#14532D] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to homepage</span>
            </button>
            <h1 className="mt-5 font-serif text-3xl font-bold text-[#0F2A1D]">Welcome back</h1>
            <p className="mt-1 text-sm text-[#4B5563]">
              Sign in to review your frost outlook and crop journal.
            </p>

            {authError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
                {authError}
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3.5 py-2.5 text-sm outline-none focus:border-[#14532D]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3.5 py-2.5 text-sm outline-none focus:border-[#14532D]"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-[#14532D] py-3 text-sm font-bold text-white hover:bg-[#0F3F22] cursor-pointer"
              >
                Sign in
              </button>
            </form>

            <div className="mt-5 flex items-center justify-between text-xs text-[#4B5563]">
              <button
                type="button"
                onClick={openMockFarmer}
                className="font-semibold text-[#14532D] hover:underline cursor-pointer"
              >
                Try mock farmer
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setView('signup');
                }}
                className="font-semibold text-[#111827] underline cursor-pointer"
              >
                Create account
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== DASHBOARD WORKSPACE ==================== */}
      {view === 'dashboard' && (
        <div className="flex min-h-screen">
          {/* Dark-green Sidebar */}
          <aside className="flex w-64 shrink-0 flex-col justify-between bg-[#0B1911] text-white">
            <div>
              <div className="flex items-center gap-2.5 border-b border-white/10 px-5 py-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
                  <Snowflake className="h-4 w-4" />
                </span>
                <span className="font-serif text-xl font-bold tracking-tight text-emerald-50">
                  KisanFrost
                </span>
              </div>

              <div className="px-3 py-4">
                <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200/60">
                  Farmer Workspace
                </p>
                <nav className="mt-2 space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition cursor-pointer sm:text-sm ${
                          active
                            ? 'bg-[#255A3B] text-white'
                            : 'text-emerald-100/80 hover:bg-white/10'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        {typeof item.badge === 'number' && item.badge > 0 && (
                          <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-[#111827]">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            <div className="border-t border-white/10 p-3">
              <button
                type="button"
                onClick={signOut}
                className="flex w-full items-center gap-2.5 rounded-lg border border-white/15 px-3 py-2.5 text-xs font-semibold text-emerald-100 hover:bg-white/10 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>{token ? 'Sign out' : 'Exit demo'}</span>
              </button>
            </div>
          </aside>

          {/* Main Workspace Area */}
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E5E7EB] bg-white px-6 py-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-[#6B7280]">Workspace</span>
                <span className="text-[#9CA3AF]">&gt;</span>
                <span className="font-semibold text-[#111827]">{tabLabels[activeTab]}</span>
              </div>

              <div className="flex items-center gap-3">
                <span className="hidden items-center gap-1.5 text-xs text-[#4B5563] sm:inline-flex">
                  <MapPin className="h-3.5 w-3.5 text-[#6B7280]" />
                  <span>
                    {district}, {stateName}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={() => setActiveTab('notifications')}
                  aria-label="Notifications"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] bg-[#F9FAFB] text-[#111827] hover:bg-stone-100 cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                </button>

                {/* Circular Profile Avatar in top-right */}
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  aria-label="Open My Profile"
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition cursor-pointer ${
                    activeTab === 'profile'
                      ? 'bg-[#14532D] text-white ring-2 ring-[#14532D]/30'
                      : 'bg-[#E6F1EA] text-[#14532D] hover:bg-[#D5E8DC]'
                  }`}
                >
                  {initials}
                </button>
              </div>
            </header>

            <main className="mx-auto w-full max-w-6xl flex-1 p-6">
              {renderMockBanner()}

              {/* 1. OVERVIEW / DASHBOARD */}
              {activeTab === 'overview' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#123A24] to-[#1A4B30] px-7 py-7 text-white shadow-sm">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-200/80">
                        Your Winter Field Briefing
                      </p>
                      <h1 className="mt-1 font-serif text-4xl font-bold">
                        Welcome, {farmerName}
                      </h1>
                      <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-emerald-100/90">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>
                          {village ? `${village}, ` : ''}{district} · {stateName}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('weather')}
                      className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#14532D] hover:bg-emerald-50 cursor-pointer"
                    >
                      {live ? 'Open weather →' : 'Unlock live weather →'}
                    </button>
                  </div>

                  <span className="inline-block rounded-full bg-[#E6EFFA] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1E3A5F]">
                    {dataLabel}
                  </span>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#4B5563]">Temperature</span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                          <Thermometer className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-3 font-serif text-3xl font-bold text-[#111827]">
                        {live && cur ? fmtT(cur.tempC) : tempUnit === 'C' ? '12°C' : '54°F'}
                      </p>
                      <p className="mt-1 text-xs text-[#6B7280]">{live && cur ? 'Current hour' : 'Fog or mist'}</p>
                    </div>

                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#4B5563]">Humidity</span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                          <Droplets className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-3 font-serif text-3xl font-bold text-[#111827]">{live && cur ? `${Math.round(cur.humidity)}%` : '74%'}</p>
                      <p className="mt-1 text-xs text-[#6B7280]">Relative humidity</p>
                    </div>

                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#4B5563]">Wind speed</span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                          <Wind className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-3 font-serif text-3xl font-bold text-[#111827]">
                        {live && cur ? fmtW(cur.windKph) : windUnit === 'km/h' ? '8 km/h' : '2.2 m/s'}
                      </p>
                      <p className="mt-1 text-xs text-[#6B7280]">At 10 m above ground</p>
                    </div>

                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#4B5563]">Frost risk</span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                          <Snowflake className="h-4 w-4" />
                        </span>
                      </div>
                      <span className={`mt-3 inline-block rounded px-2 py-0.5 text-[10px] font-bold ${badgeCls(frostLevel)}`}>
                        {frostLevel}
                      </span>
                      <p className="mt-1.5 text-xs text-[#6B7280]">
                        {live ? `${fmtT(dayLow)} daily low` : tempUnit === 'C' ? '2°C daily low' : '36°F daily low'}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-5 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                      <ForecastLineChart title="Weekly forecast" mode="forecast" days={chartAhead} />
                    </div>

                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 lg:col-span-5">
                      <h3 className="font-serif text-xl font-bold text-[#111827]">
                        Recommended actions
                      </h3>
                      <p className="mt-0.5 text-xs text-[#6B7280]">
                        Confirm conditions near your fields before acting.
                      </p>

                      <div className="mt-4 space-y-3">
                        <div className="rounded-xl bg-[#EEF5FC] p-4">
                          <p className="text-sm font-bold text-[#111827]">
                            Review the lowest temperatures
                          </p>
                          <p className="mt-1 text-xs text-[#4B5563]">
                            Check frost potential and compare it with local warnings.
                          </p>
                          <button
                            type="button"
                            onClick={() => setActiveTab('frost')}
                            className="mt-2.5 text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                          >
                            See frost outlook →
                          </button>
                        </div>

                        <div className="rounded-xl bg-[#EEF6F0] p-4">
                          <p className="text-sm font-bold text-[#111827]">Check before irrigating</p>
                          <p className="mt-1 text-xs text-[#4B5563]">
                            Review soil moisture, drainage and crop stage.
                          </p>
                          <button
                            type="button"
                            onClick={() => setActiveTab('advisory')}
                            className="mt-2.5 text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                          >
                            View crop guidance →
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-5 lg:grid-cols-2">
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif text-xl font-bold text-[#111827]">
                          My crops ({crops.length})
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('crops')}
                          className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                        >
                          Manage crops →
                        </button>
                      </div>
                      <div className="mt-4 divide-y divide-[#F3F4F6]">
                        {crops.map((c) => (
                          <div key={c.id} className="py-3">
                            <p className="text-sm font-bold text-[#111827]">{c.name}</p>
                            <p className="text-xs text-[#6B7280]">
                              {c.stage} · Sown {c.sownDate}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif text-xl font-bold text-[#111827]">
                          Recent notifications
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('notifications')}
                          className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                        >
                          View all →
                        </button>
                      </div>
                      <div className="mt-4 divide-y divide-[#F3F4F6]">
                        {notifications.map((n) => (
                          <div key={n.id} className="py-2.5">
                            <p className="text-sm font-bold text-[#111827]">{n.title}</p>
                            <p className="text-xs text-[#6B7280]">{n.body}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. WEATHER MONITORING */}
              {activeTab === 'weather' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-serif text-4xl font-bold text-[#111827]">
                        Weather monitoring
                      </h1>
                      <p className="mt-1 text-sm text-[#4B5563]">
                        District weather for {district}, {stateName}.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        live && token
                          ? (loadAll(token), setToast('Forecast refreshed.'))
                          : setToast('Sign in to see live weather for your district.')
                      }
                      className="rounded-xl border border-[#D1D5DB] bg-white px-4 py-2.5 text-sm font-semibold text-[#111827] hover:bg-stone-50 cursor-pointer"
                    >
                      {live ? 'Refresh forecast ↻' : 'Unlock live weather →'}
                    </button>
                  </div>

                  <span className="inline-block rounded-full bg-[#E6EFFA] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1E3A5F]">
                    {dataLabel}
                  </span>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                      <p className="text-xs text-[#4B5563]">Temperature</p>
                      <p className="mt-3 font-serif text-3xl font-bold">{live && cur ? fmtT(cur.tempC) : '12°C'}</p>
                      <p className="mt-1 text-xs text-[#6B7280]">{live && cur ? 'Current hour' : 'Fog or mist'}</p>
                    </div>
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                      <p className="text-xs text-[#4B5563]">Humidity</p>
                      <p className="mt-3 font-serif text-3xl font-bold">{live && cur ? `${Math.round(cur.humidity)}%` : '74%'}</p>
                      <p className="mt-1 text-xs text-[#6B7280]">Relative humidity</p>
                    </div>
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                      <p className="text-xs text-[#4B5563]">Wind speed</p>
                      <p className="mt-3 font-serif text-3xl font-bold">{live && cur ? fmtW(cur.windKph) : '8 km/h'}</p>
                      <p className="mt-1 text-xs text-[#6B7280]">At 10 m above ground</p>
                    </div>
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                      <p className="text-xs text-[#4B5563]">Dew point</p>
                      <p className="mt-3 font-serif text-3xl font-bold">{live && cur ? fmtT(dewPoint(cur.tempC, cur.humidity)) : '7°C'}</p>
                      <p className="mt-1 text-xs text-[#6B7280]">At 2 m above ground</p>
                    </div>
                  </div>

                  <ForecastLineChart title="Seven-day temperature forecast" mode="forecast" days={chartAhead} />
                </div>
              )}

              {/* 3. FROST RISK DETECTION */}
              {activeTab === 'frost' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-serif text-4xl font-bold text-[#111827]">
                        Frost risk detection
                      </h1>
                      <p className="mt-1 text-sm text-[#4B5563]">
                        Understand cold conditions and what they could mean for your field.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('weather')}
                      className="rounded-xl border border-[#D1D5DB] bg-white px-4 py-2.5 text-sm font-semibold text-[#111827] hover:bg-stone-50 cursor-pointer"
                    >
                      {live ? 'Open weather →' : 'Unlock live weather →'}
                    </button>
                  </div>

                  <span className="inline-block rounded-full bg-[#E6EFFA] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1E3A5F]">
                    {dataLabel}
                  </span>

                  <div className="grid gap-5 lg:grid-cols-12">
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-7">
                      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#4B5563]">
                        Today&apos;s district estimate
                      </p>
                      <div className="mt-3 flex items-center gap-3">
                        <Snowflake className="h-7 w-7 text-sky-700" />
                        <span className="font-serif text-4xl font-bold">{live ? fmtT(frostMin) : '2°C'}</span>
                        <span className={`rounded px-2.5 py-0.5 text-xs font-bold ${badgeCls(frostLevel)}`}>{frostLevel}</span>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-[#4B5563]">
                        The daily minimum air temperature is {live ? fmtT(frostMin) : '2°C'}. Leaves and low-lying areas can be
                        colder than the forecast, so use the indicator to decide when to check
                        conditions on your farm.
                      </p>
                      <div className="mt-5 grid grid-cols-3 gap-3">
                        <div className="rounded-xl border border-[#E5E7EB] p-3">
                          <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            LOW
                          </span>
                          <p className="mt-2 text-xs text-[#4B5563]">{live ? `Above ${tMed}°C` : 'Above 5°C'}</p>
                        </div>
                        <div className="rounded-xl border border-[#E5E7EB] p-3">
                          <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            MEDIUM
                          </span>
                          <p className="mt-2 text-xs text-[#4B5563]">{live ? `Above ${tHigh}°C to ${tMed}°C` : 'Above 2°C to 5°C'}</p>
                        </div>
                        <div className="rounded-xl border border-[#14532D] bg-[#F2F7F4] p-3">
                          <span className="rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
                            HIGH
                          </span>
                          <p className="mt-2 text-xs text-[#111827]">{live ? `${tHigh}°C or below` : '2°C or below'}</p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-5">
                      <h2 className="font-serif text-2xl font-bold text-[#111827]">
                        Potentially affected crops
                      </h2>
                      <div className="mt-4 divide-y divide-[#F3F4F6]">
                        {crops.map((c) => (
                          <div key={c.id} className="py-3">
                            <p className="text-sm font-bold text-[#111827]">
                              {c.name}{' '}
                              <span className="font-normal text-[#6B7280]">· {c.stage}</span>
                            </p>
                          </div>
                        ))}
                      </div>
                      <p className="mt-3 text-xs text-[#6B7280]">
                        These are crops to monitor, not a prediction that a specific crop will be
                        damaged.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('crops')}
                        className="mt-4 text-sm font-semibold text-[#14532D] hover:underline cursor-pointer"
                      >
                        Manage crops →
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
                    <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-[#111827]">
                      <ShieldCheck className="h-5 w-5 text-[#14532D]" />
                      <span>Preventive checks</span>
                    </h2>
                    <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#374151]">
                      <li>Check local IMD and district agrometeorology bulletins.</li>
                      <li>
                        Visit exposed and low-lying sections first. Check temperatures at crop
                        height if you have a field thermometer.
                      </li>
                      <li>
                        Consult your local agricultural adviser before changing irrigation timing or
                        choosing a crop cover.
                      </li>
                    </ul>
                    <button
                      type="button"
                      onClick={() => setActiveTab('advisory')}
                      className="mt-4 text-sm font-semibold text-[#14532D] hover:underline cursor-pointer"
                    >
                      Read crop guidance →
                    </button>
                  </div>
                </div>
              )}

              {/* 4. MY CROPS */}
              {activeTab === 'crops' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-serif text-4xl font-bold text-[#111827]">My crops</h1>
                      <p className="mt-1 text-sm text-[#4B5563]">
                        Keep a private record of what you grow and how it&apos;s progressing.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openAddCrop}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#14532D] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0F3F22] cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add crop</span>
                    </button>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {crops.map((crop) => (
                      <div
                        key={crop.id}
                        className="rounded-2xl border border-[#E5E7EB] bg-white p-6"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF6F0] text-[#14532D]">
                          <Sprout className="h-5 w-5" />
                        </div>
                        <h3 className="mt-4 font-serif text-2xl font-bold text-[#111827]">
                          {crop.name}
                        </h3>
                        <p className="mt-1 text-sm text-[#4B5563]">Sown {crop.sownDate}</p>
                        <p className="mt-0.5 text-sm text-[#4B5563]">
                          Growth stage:{' '}
                          <span className="font-semibold text-[#14532D]">{crop.stage}</span>
                        </p>
                        <div className="mt-5 flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => openEditCrop(crop)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-semibold text-[#111827] hover:bg-stone-50 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCrop(crop.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-semibold text-[#111827] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. CROP ADVISORY */}
              {activeTab === 'advisory' && (
                <div className="space-y-5">
                  <div>
                    <h1 className="font-serif text-4xl font-bold text-[#111827]">Crop advisory</h1>
                    <p className="mt-1 text-sm text-[#4B5563]">
                      Seasonal observation checklists for the crops in your journal.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF5FC] text-[#1E3A5F]">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <h2 className="mt-4 font-serif text-2xl font-bold text-[#111827]">
                      Verify field actions with a local bulletin
                    </h2>
                    <p className="mt-1.5 text-sm text-[#4B5563]">
                      These general checklists don&apos;t replace district-specific guidance from an
                      agriculture extension team. Check official agrometeorological advisories before
                      making irrigation or crop-protection decisions.
                    </p>
                    <a
                      href="https://mausam.imd.gov.in/"
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#14532D] hover:underline"
                    >
                      <span>IMD Agromet advisories</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF6F0] text-[#14532D]">
                        <Droplets className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 font-serif text-2xl font-bold text-[#111827]">
                        Before irrigating
                      </h3>
                      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#374151]">
                        <li>Check soil moisture and drainage where you plan to water.</li>
                        <li>Note the crop&apos;s current growth stage and the local overnight outlook.</li>
                        <li>
                          Confirm irrigation timing with a district advisory or a local agriculture
                          adviser.
                        </li>
                      </ul>
                    </div>

                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF6F0] text-[#14532D]">
                        <Sprout className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 font-serif text-2xl font-bold text-[#111827]">
                        Your winter crop checks
                      </h3>
                      <div className="mt-3 divide-y divide-[#F3F4F6]">
                        <div className="py-2.5">
                          <p className="text-sm font-bold text-[#111827]">Wheat</p>
                          <p className="mt-0.5 text-xs text-[#4B5563]">
                            Inspect young wheat in exposed rows after a cold night. Check leaves for
                            changes and record patches where frost tends to collect.
                          </p>
                        </div>
                        <div className="py-2.5">
                          <p className="text-sm font-bold text-[#111827]">Mustard</p>
                          <p className="mt-0.5 text-xs text-[#4B5563]">
                            Pay close attention to flowering mustard and young pods. Check them after
                            cold nights and flag changes for your local adviser.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 6. AI FARMING ASSISTANT */}
              {activeTab === 'assistant' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <h1 className="font-serif text-4xl font-bold text-[#111827]">
                        AI farming assistant
                      </h1>
                      <p className="mt-1 text-sm text-[#4B5563]">
                        A multilingual chat for common winter crop-care questions.
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#111827]">
                        Chat language
                      </label>
                      <select
                        value={chatLang}
                        onChange={(e) =>
                          setChatLang(e.target.value as 'English' | 'Punjabi' | 'Hindi')
                        }
                        className="mt-1 rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm outline-none"
                      >
                        <option value="English">English</option>
                        <option value="Punjabi">Punjabi</option>
                        <option value="Hindi">Hindi</option>
                      </select>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
                    <div className="flex items-center gap-3 border-b border-[#F3F4F6] pb-4">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF6F0] text-[#14532D]">
                        <Sparkles className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="font-serif text-xl font-bold text-[#111827]">
                          KisanFrost guide
                        </h2>
                        <p className="text-xs text-[#6B7280]">
                          Guided preview · answers common questions from a built-in knowledge base,
                          not a live AI model.
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <p className="text-xs font-medium text-[#6B7280]">Try a question</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {[
                          'Is frost likely?',
                          'What should I check before irrigating?',
                          'How do I inspect for cold damage?',
                        ].map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => sendAssistantMessage(q)}
                            className="rounded-full border border-[#D1D5DB] bg-white px-3.5 py-1.5 text-xs font-medium text-[#111827] hover:bg-stone-50 cursor-pointer"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 min-h-[220px] space-y-3 rounded-xl bg-[#F3F4F2] p-4">
                      {messages.map((m) => (
                        <div
                          key={m.id}
                          className={`max-w-xl rounded-xl border px-4 py-3 text-sm ${
                            m.sender === 'assistant'
                              ? 'border-[#E5E7EB] bg-white text-[#111827]'
                              : 'ml-auto border-[#14532D] bg-[#14532D] text-white'
                          }`}
                        >
                          {m.text}
                        </div>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendAssistantMessage();
                      }}
                      className="mt-4 flex gap-3"
                    >
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Ask about frost, irrigation or winter crop care"
                        className="flex-1 rounded-xl border border-[#D1D5DB] px-4 py-2.5 text-sm outline-none focus:border-[#14532D]"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-2 rounded-xl bg-[#4E7A5F] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#14532D] cursor-pointer"
                      >
                        <Send className="h-4 w-4" />
                        <span>Send</span>
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* 7. REPORTS & ANALYTICS */}
              {activeTab === 'reports' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-serif text-4xl font-bold text-[#111827]">
                        Reports &amp; analytics
                      </h1>
                      <p className="mt-1 text-sm text-[#4B5563]">
                        Review historical temperature, frost estimates and crop summaries.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={downloadCsv}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#14532D] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0F3F22] cursor-pointer"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download CSV</span>
                    </button>
                  </div>

                  <span className="inline-block rounded-full bg-[#E6EFFA] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1E3A5F]">
                    {dataLabel}
                  </span>

                  <ForecastLineChart title="Past seven days" mode="historical" days={chartPast} />

                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
                      <h2 className="font-serif text-2xl font-bold text-[#111827]">
                        Frost-risk records
                      </h2>
                      <p className="mt-0.5 text-xs text-[#6B7280]">
                        Estimated from historical daily lows, not measured frost events.
                      </p>
                      <div className="mt-4 divide-y divide-[#F3F4F6]">
                        {records.map((r) => (
                          <div key={r.date} className="flex items-center justify-between py-3 text-sm">
                            <span className="font-medium text-[#111827]">{r.date}</span>
                            <span className="text-[#4B5563]">{r.low}</span>
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold ${badgeCls(r.level)}`}
                            >
                              {r.level}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
                      <h2 className="font-serif text-2xl font-bold text-[#111827]">
                        Crop-risk summary
                      </h2>
                      <p className="mt-0.5 text-xs text-[#6B7280]">
                        Current district estimate for your crop journal.
                      </p>
                      <div className="mt-4 divide-y divide-[#F3F4F6]">
                        {crops.map((c) => (
                          <div key={c.id} className="flex items-center justify-between py-3 text-sm">
                            <span className="font-medium text-[#111827]">
                              {c.name} · <span className="font-normal text-[#6B7280]">{c.stage}</span>
                            </span>
                            {(() => {
                              const r = live ? (overview?.crops.find((x) => x.id === c.id)?.outlook?.risk ?? null) : 'HIGH';
                              return (
                                <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${r ? badgeCls(r) : 'bg-stone-100 text-stone-600'}`}>
                                  {r ?? 'Not rated'}
                                </span>
                              );
                            })()}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 8. NOTIFICATIONS */}
              {activeTab === 'notifications' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-serif text-4xl font-bold text-[#111827]">
                        Notifications
                      </h1>
                      <p className="mt-1 text-sm text-[#4B5563]">
                        In-app frost estimates, cold spell watches and care reminders.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        markAllReadRemote();
                        setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
                        setToast('All notifications marked as read.');
                      }}
                      className="rounded-xl border border-[#D1D5DB] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-stone-50 cursor-pointer"
                    >
                      Mark all as read
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setNotifFilter('all')}
                      className={`rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer ${
                        notifFilter === 'all'
                          ? 'bg-[#14532D] text-white'
                          : 'border border-[#D1D5DB] bg-white text-[#111827]'
                      }`}
                    >
                      All notifications
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotifFilter('unread')}
                      className={`rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer ${
                        notifFilter === 'unread'
                          ? 'bg-[#14532D] text-white'
                          : 'border border-[#D1D5DB] bg-white text-[#111827]'
                      }`}
                    >
                      Unread ({unreadCount})
                    </button>
                  </div>

                  <div className="space-y-3">
                    {notifications
                      .filter((n) => (notifFilter === 'unread' ? n.unread : true))
                      .map((n) => (
                        <div
                          key={n.id}
                          className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5"
                        >
                          <div className="flex items-start gap-3.5">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF6F0] text-[#14532D]">
                              <Bell className="h-4 w-4" />
                            </span>
                            <div>
                              <h3 className="font-serif text-lg font-bold text-[#111827]">
                                {n.title}
                              </h3>
                              <p className="mt-0.5 text-sm text-[#4B5563]">{n.body}</p>
                              <button
                                type="button"
                                onClick={() => setActiveTab('frost')}
                                className="mt-2 text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                              >
                                View details →
                              </button>
                            </div>
                          </div>
                          {n.unread && (
                            <button
                              type="button"
                              onClick={() => {
                                markReadRemote(n.id);
                                setNotifications((prev) =>
                                  prev.map((item) => (item.id === n.id ? { ...item, unread: false } : item))
                                );
                              }}
                              className="rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-semibold text-[#111827] hover:bg-stone-50 cursor-pointer"
                            >
                              Mark as read
                            </button>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* 9. MY PROFILE */}
              {activeTab === 'profile' && (
                <div className="space-y-5">
                  <div>
                    <h1 className="font-serif text-4xl font-bold text-[#111827]">My profile</h1>
                    <p className="mt-1 text-sm text-[#4B5563]">
                      Farmer identity, village location, and contact preferences.
                    </p>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (token && backendMode === 'api') {
                        api
                          .updateMe(token, { fullName, mobile, village, state: stateName, district })
                          .then((u) => {
                            applyUser(u);
                            setToast('Farmer profile saved.');
                            loadAll(token);
                          })
                          .catch((err) => setToast(err instanceof Error ? err.message : 'Could not save your profile.'));
                        return;
                      }
                      setFarmerName(fullName.trim().split(' ')[0] || 'Harpreet');
                      setToast('Farmer profile saved.');
                    }}
                    className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4"
                  >
                    <div className="flex items-center gap-4 pb-2">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#14532D] text-lg font-bold text-white">
                        {initials}
                      </div>
                      <div>
                        <h2 className="font-serif text-2xl font-bold text-[#111827]">
                          {fullName}
                        </h2>
                        <p className="text-xs text-[#6B7280]">
                          {village ? `${village}, ` : ''}{district}, {stateName}
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-[#111827]">
                          Full name
                        </label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#111827]">
                          Mobile number
                        </label>
                        <input
                          type="tel"
                          value={mobile}
                          onChange={(e) => setMobile(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#111827]">
                          Village / Town
                        </label>
                        <input
                          type="text"
                          value={village}
                          onChange={(e) => setVillage(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#111827]">Email</label>
                        <input
                          type="email"
                          value={email}
                          readOnly={!!token}
                          onChange={(e) => setEmail(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#14532D] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0F3F22] cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                      <span>Save profile</span>
                    </button>
                  </form>
                </div>
              )}

              {/* 10. SETTINGS WITH APPROPRIATE TABS */}
              {activeTab === 'settings' && (
                <div className="space-y-5">
                  <div>
                    <h1 className="font-serif text-4xl font-bold text-[#111827]">Settings</h1>
                    <p className="mt-1 text-sm text-[#4B5563]">
                      Configure workspace defaults, frost thresholds, units, and data source.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 border-b border-[#E5E7EB] pb-3">
                    {(
                      [
                        { id: 'general', label: 'General', icon: Sliders },
                        { id: 'alerts', label: 'Alerts & Frost', icon: Bell },
                        { id: 'language', label: 'Language & Units', icon: Globe },
                        { id: 'data', label: 'Data & Backend', icon: Database },
                      ] as const
                    ).map((t) => {
                      const Icon = t.icon;
                      const active = settingsTab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSettingsTab(t.id)}
                          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer sm:text-sm ${
                            active
                              ? 'bg-[#14532D] text-white'
                              : 'border border-[#D1D5DB] bg-white text-[#374151] hover:bg-stone-50'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {settingsTab === 'general' && (
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4">
                      <h2 className="font-serif text-xl font-bold text-[#111827]">
                        General workspace
                      </h2>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-[#111827]">
                            State
                          </label>
                          <select
                            value={stateName}
                            onChange={(e) => setStateName(e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                          >
                            {Object.keys(STATE_DISTRICTS).map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#111827]">
                            Default District
                          </label>
                          <input
                            type="text"
                            value={district}
                            onChange={(e) => setDistrict(e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                          />
                        </div>
                      </div>
                      <label className="flex items-center gap-2.5 text-sm text-[#374151]">
                        <input
                          type="checkbox"
                          checked={snowEnabled}
                          onChange={(e) => setSnowEnabled(e.target.checked)}
                          className="h-4 w-4 accent-[#14532D]"
                        />
                        <span>Show full-page winter snow animation</span>
                      </label>
                    </div>
                  )}

                  {settingsTab === 'alerts' && (
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4">
                      <h2 className="font-serif text-xl font-bold text-[#111827]">
                        Alerts &amp; frost thresholds
                      </h2>
                      <div>
                        <label className="block text-xs font-semibold text-[#111827]">
                          Overnight frost watch threshold
                        </label>
                        <select
                          value={frostThreshold}
                          onChange={(e) => setFrostThreshold(e.target.value)}
                          className="mt-1.5 w-full max-w-xs rounded-lg border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                        >
                          <option value="5°C">5°C (Cold spell watch)</option>
                          <option value="3°C">3°C (Early frost check)</option>
                          <option value="2°C">2°C (High frost alert)</option>
                        </select>
                      </div>
                      <label className="flex items-center gap-2.5 text-sm text-[#374151]">
                        <input
                          type="checkbox"
                          checked={morningBriefing}
                          onChange={(e) => setMorningBriefing(e.target.checked)}
                          className="h-4 w-4 accent-[#14532D]"
                        />
                        <span>Email me frost alerts when my crops are at risk</span>
                      </label>
                    </div>
                  )}

                  {settingsTab === 'language' && (
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4">
                      <h2 className="font-serif text-xl font-bold text-[#111827]">
                        Language &amp; units
                      </h2>
                      <div className="grid gap-4 sm:grid-cols-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#111827]">
                            Interface language
                          </label>
                          <select
                            value={lang}
                            onChange={(e) => setLang(e.target.value as 'en' | 'pa')}
                            className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                          >
                            <option value="en">English</option>
                            <option value="pa">ਪੰਜਾਬੀ (Punjabi)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#111827]">
                            Temperature unit
                          </label>
                          <select
                            value={tempUnit}
                            onChange={(e) => setTempUnit(e.target.value as 'C' | 'F')}
                            className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                          >
                            <option value="C">Celsius (°C)</option>
                            <option value="F">Fahrenheit (°F)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#111827]">
                            Wind speed unit
                          </label>
                          <select
                            value={windUnit}
                            onChange={(e) => setWindUnit(e.target.value as 'km/h' | 'm/s')}
                            className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                          >
                            <option value="km/h">km/h</option>
                            <option value="m/s">m/s</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {settingsTab === 'data' && (
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4">
                      <h2 className="font-serif text-xl font-bold text-[#111827]">
                        Data &amp; backend
                      </h2>
                      <p className="text-sm text-[#4B5563]">
                        Choose whether this preview uses illustrative sample data or a connected
                        weather endpoint.
                      </p>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => setBackendMode('mock')}
                          className={`rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
                            backendMode === 'mock'
                              ? 'bg-[#14532D] text-white'
                              : 'border border-[#D1D5DB] bg-white text-[#111827]'
                          }`}
                        >
                          Mock sample dataset
                        </button>
                        <button
                          type="button"
                          onClick={() => (API_ON ? setBackendMode('api') : setToast('No server is connected. Set VITE_API_URL to enable live mode.'))}
                          className={`rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
                            backendMode === 'api'
                              ? 'bg-[#14532D] text-white'
                              : 'border border-[#D1D5DB] bg-white text-[#111827]'
                          }`}
                        >
                          Live weather API mode
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={downloadCsv}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#D1D5DB] px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-stone-50 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Export frost records CSV</span>
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (token && backendMode === 'api') {
                        api
                          .updateMe(token, {
                            settings: { frostThreshold, morningBriefing, emailAlerts: morningBriefing, tempUnit, windUnit, language: lang },
                          })
                          .then(() => {
                            setToast('Settings saved to your account.');
                            loadAll(token);
                          })
                          .catch((err) => setToast(err instanceof Error ? err.message : 'Could not save settings.'));
                      } else setToast('Settings saved for this session.');
                    }}
                    className="rounded-xl bg-[#14532D] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0F3F22] cursor-pointer"
                  >
                    Save settings
                  </button>
                </div>
              )}
            </main>
          </div>
        </div>
      )}

      {/* Add / Edit Crop Modal */}
      {showCropModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={saveCrop}
            className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xl space-y-4"
          >
            <h2 className="font-serif text-2xl font-bold text-[#111827]">
              {editingCropId ? 'Edit crop' : 'Add crop'}
            </h2>
            <div>
              <label className="block text-xs font-semibold text-[#111827]">Crop name</label>
              <input
                type="text"
                value={cropNameInput}
                onChange={(e) => setCropNameInput(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827]">Growth stage</label>
              <select
                value={cropStageInput}
                onChange={(e) => setCropStageInput(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3.5 py-2 text-sm"
              >
                <option value="Germination">Germination</option>
                <option value="Vegetative">Vegetative</option>
                <option value="Flowering">Flowering</option>
                <option value="Grain / Pod Fill">Grain / Pod Fill</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827]">Sown date</label>
              <input
                type="date"
                value={cropDateInput}
                onChange={(e) => setCropDateInput(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCropModal(false)}
                className="rounded-lg border border-[#D1D5DB] px-4 py-2 text-xs font-semibold text-[#374151] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#14532D] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Save crop
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}