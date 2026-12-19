// All demo data — clearly labelled as SAMPLE DATA

export const DEMO_USER = {
  name: 'Gurpreet Singh',
  email: 'gurpreet@example.com',
  location: 'Ludhiana, Punjab',
  state: 'PB',
  district: 'LDH',
}

export interface HourlyForecast { time: string; temp: number; humidity: number; wind: number }
export interface DayForecast { day: string; date: string; high: number; low: number; condition: string; icon: string }
export interface CropItem { id: string; name: string; nameHi: string; namePa: string; stage: string; sowDate: string; threshold: number; emoji: string }
export interface Advisory { id: string; crop: string; title: string; body: string; source: string; urgent: boolean }
export interface Alert { id: string; type: 'frost' | 'cold' | 'info'; title: string; body: string; time: string; read: boolean }

export const CURRENT_WEATHER = {
  temp: 8.4,
  feelsLike: 5.9,
  humidity: 72,
  wind: 14,
  condition: 'Clear night',
  frostRisk: 'HIGH' as 'HIGH' | 'MEDIUM' | 'LOW',
  updatedAt: '9:00 PM IST',
  location: 'Ludhiana, Punjab',
}

export const HOURLY: HourlyForecast[] = [
  { time: '6 PM', temp: 14, humidity: 60, wind: 10 },
  { time: '7 PM', temp: 12, humidity: 63, wind: 11 },
  { time: '8 PM', temp: 10, humidity: 66, wind: 12 },
  { time: '9 PM', temp: 8.4, humidity: 72, wind: 14 },
  { time: '10 PM', temp: 7, humidity: 75, wind: 13 },
  { time: '11 PM', temp: 6, humidity: 78, wind: 12 },
  { time: '12 AM', temp: 4.5, humidity: 82, wind: 10 },
  { time: '1 AM', temp: 3.2, humidity: 85, wind: 9 },
  { time: '2 AM', temp: 2.4, humidity: 88, wind: 8 },
  { time: '3 AM', temp: 1.8, humidity: 90, wind: 7 },
  { time: '4 AM', temp: 1.2, humidity: 92, wind: 6 },
  { time: '5 AM', temp: 1.5, humidity: 91, wind: 7 },
  { time: '6 AM', temp: 2.8, humidity: 88, wind: 9 },
  { time: '7 AM', temp: 5, humidity: 82, wind: 11 },
]

export const FORECAST_7DAY: DayForecast[] = [
  { day: 'Today',   date: 'Dec 19', high: 16, low: 1,  condition: 'Clear', icon: '🌙' },
  { day: 'Fri',     date: 'Dec 20', high: 17, low: 2,  condition: 'Partly cloudy', icon: '⛅' },
  { day: 'Sat',     date: 'Dec 21', high: 15, low: 3,  condition: 'Foggy morning', icon: '🌫️' },
  { day: 'Sun',     date: 'Dec 22', high: 14, low: 4,  condition: 'Overcast', icon: '☁️' },
  { day: 'Mon',     date: 'Dec 23', high: 13, low: 2,  condition: 'Cold wave', icon: '🥶' },
  { day: 'Tue',     date: 'Dec 24', high: 12, low: 1,  condition: 'Frost risk', icon: '❄️' },
  { day: 'Wed',     date: 'Dec 25', high: 14, low: 3,  condition: 'Partly cloudy', icon: '⛅' },
]

export const MY_CROPS: CropItem[] = [
  { id: 'wheat',   name: 'Wheat',   nameHi: 'गेहूं',  namePa: 'ਕਣਕ',  stage: 'Tillering',      sowDate: 'Nov 15', threshold: 0,  emoji: '🌾' },
  { id: 'potato',  name: 'Potato',  nameHi: 'आलू',    namePa: 'ਆਲੂ',  stage: 'Tuber formation',sowDate: 'Oct 20', threshold: 2,  emoji: '🥔' },
  { id: 'mustard', name: 'Mustard', nameHi: 'सरसों',  namePa: 'ਸਰ੍ਹੋਂ', stage: 'Flowering',      sowDate: 'Oct 25', threshold: 1,  emoji: '🌻' },
]

export const ADVISORIES: Advisory[] = [
  {
    id: '1', crop: 'Potato', urgent: true,
    title: 'Irrigate before 8 PM tonight',
    body: 'Tonight\'s low of 1.2°C is below the 2°C frost threshold for potato. Light irrigation before 8 PM raises soil temperature and significantly reduces frost injury to tubers.',
    source: 'PAU Ludhiana Advisory, 2023',
  },
  {
    id: '2', crop: 'Potato', urgent: true,
    title: 'Cover young plants with straw',
    body: 'Apply 3–5 cm of dry straw or dry leaves around potato plants as insulation. This can keep soil temperature 2–4°C warmer than ambient air.',
    source: 'ICAR Frost Management Guide',
  },
  {
    id: '3', crop: 'Wheat', urgent: false,
    title: 'No action needed for wheat tonight',
    body: 'Tonight\'s low is above the 0°C frost threshold for wheat at tillering stage. Continue normal care routine. Monitor over the coming week.',
    source: 'PAU Ludhiana Advisory',
  },
  {
    id: '4', crop: 'Mustard', urgent: true,
    title: 'Watch mustard for frost damage signs',
    body: 'Mustard at flowering stage is frost-sensitive. Check leaves for water-soaked patches in the morning. If found, do not irrigate immediately — allow slow thawing.',
    source: 'CAZRI Jodhpur Advisory',
  },
]

export const ALERTS: Alert[] = [
  { id: '1', type: 'frost',  title: 'Frost alert tonight',      body: 'Temperature expected to drop to 1.2°C at 4 AM. High frost risk for potato and mustard.',  time: '2 hours ago', read: false },
  { id: '2', type: 'cold',   title: 'Cold wave: 3-day outlook', body: 'A cold wave is forecast for Dec 23–24. Minimum temperatures may drop to 0–1°C.',          time: '5 hours ago', read: false },
  { id: '3', type: 'info',   title: 'Irrigation reminder',      body: 'Evening irrigation recommended for potato fields before 8 PM to protect against frost.',    time: '1 day ago',   read: true  },
]

export const ALL_CROPS = [
  { id: 'wheat',    name: 'Wheat',    nameHi: 'गेहूं',    namePa: 'ਕਣਕ',   emoji: '🌾', commonIn: ['Punjab', 'Haryana', 'UP'] },
  { id: 'potato',   name: 'Potato',   nameHi: 'आलू',     namePa: 'ਆਲੂ',   emoji: '🥔', commonIn: ['Punjab', 'UP', 'Himachal'] },
  { id: 'mustard',  name: 'Mustard',  nameHi: 'सरसों',   namePa: 'ਸਰ੍ਹੋਂ',  emoji: '🌻', commonIn: ['Rajasthan', 'Punjab', 'Haryana'] },
  { id: 'tomato',   name: 'Tomato',   nameHi: 'टमाटर',   namePa: 'ਟਮਾਟਰ', emoji: '🍅', commonIn: ['UP', 'Maharashtra'] },
  { id: 'rice',     name: 'Rice',     nameHi: 'धान',     namePa: 'ਝੋਨਾ',  emoji: '🌾', commonIn: ['Punjab', 'Assam', 'Kerala'] },
  { id: 'tea',      name: 'Tea',      nameHi: 'चाय',     namePa: 'ਚਾਹ',   emoji: '🍃', commonIn: ['Assam', 'Kerala', 'Himachal'] },
]

export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi',   native: 'हिन्दी' },
  { code: 'pa', label: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
]
