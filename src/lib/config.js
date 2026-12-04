// Static domain configuration: sources, hazards, metrics, default thresholds, locations.

export const SOURCES = {
  weather: { id: 'weather', label: 'Weather Stations', short: 'WX', reliability: 0.85, color: '#38bdf8' },
  river: { id: 'river', label: 'River Gauges', short: 'RG', reliability: 0.9, color: '#22d3ee' },
  seismic: { id: 'seismic', label: 'Seismic Sensors', short: 'SE', reliability: 0.95, color: '#a78bfa' },
  satellite: { id: 'satellite', label: 'Satellite', short: 'SAT', reliability: 0.8, color: '#f472b6' },
  chemical: { id: 'chemical', label: 'Chemical/Industrial Sensors', short: 'CHM', reliability: 0.9, color: '#facc15' },
  citizen: { id: 'citizen', label: 'Citizen Reports', short: 'CIT', reliability: 0.4, color: '#4ade80' },
}
export const SOURCE_IDS = Object.keys(SOURCES)

export const HAZARDS = {
  flood: { id: 'flood', label: 'Flood', emoji: '🌊' },
  earthquake: { id: 'earthquake', label: 'Earthquake', emoji: '🌍' },
  storm: { id: 'storm', label: 'Storm / Cyclone', emoji: '🌀' },
  chemical: { id: 'chemical', label: 'Chemical Leak', emoji: '☣️' },
  landslide: { id: 'landslide', label: 'Landslide', emoji: '⛰️' },
}
export const HAZARD_IDS = Object.keys(HAZARDS)

// Every reading is expressed in one of these metrics; thresholds are editable per metric.
// range = plausible generator range [min, max].
export const METRICS = {
  riverLevel: { label: 'River level', unit: 'm', step: 0.1, range: [2, 10], desc: 'River gauge water level above datum' },
  rainfall: { label: 'Rainfall intensity', unit: 'mm/h', step: 1, range: [2, 100], desc: 'Weather station rain rate' },
  inundation: { label: 'Inundated area', unit: '%', step: 1, range: [0, 70], desc: 'Satellite water-extent of the grid cell' },
  magnitude: { label: 'Earthquake magnitude', unit: 'M', step: 0.1, range: [2, 7.2], desc: 'Seismic sensor local magnitude' },
  windSpeed: { label: 'Wind speed', unit: 'km/h', step: 1, range: [30, 170], desc: 'Sustained wind (station / satellite est.)' },
  gas: { label: 'Toxic gas concentration', unit: 'ppm', step: 1, range: [5, 180], desc: 'Industrial sensor (NH₃/Cl₂ eq.)' },
  displacement: { label: 'Ground displacement', unit: 'mm', step: 1, range: [1, 80], desc: 'Slope / InSAR ground movement' },
  citizenSeverity: { label: 'Citizen-rated severity', unit: '/5', step: 0.5, range: [1, 5], desc: 'Self-reported impact (1 minor – 5 catastrophic)' },
}

export const DEFAULT_THRESHOLDS = {
  riverLevel: { yellow: 4, orange: 6, red: 8 },
  rainfall: { yellow: 15, orange: 35, red: 65 },
  inundation: { yellow: 10, orange: 25, red: 45 },
  magnitude: { yellow: 3.5, orange: 5, red: 6 },
  windSpeed: { yellow: 60, orange: 90, red: 120 },
  gas: { yellow: 25, orange: 50, red: 100 },
  displacement: { yellow: 10, orange: 25, red: 50 },
  citizenSeverity: { yellow: 2, orange: 3, red: 4 },
}

// Which sources can observe which hazard, and with what metric.
export const SOURCE_HAZARD_METRIC = {
  flood: { river: 'riverLevel', weather: 'rainfall', satellite: 'inundation', citizen: 'citizenSeverity' },
  earthquake: { seismic: 'magnitude', citizen: 'citizenSeverity' },
  storm: { weather: 'windSpeed', satellite: 'windSpeed', citizen: 'citizenSeverity' },
  chemical: { chemical: 'gas', citizen: 'citizenSeverity' },
  landslide: { seismic: 'displacement', weather: 'rainfall', satellite: 'displacement', citizen: 'citizenSeverity' },
}

export const LEVELS = {
  green: { id: 'green', label: 'Green', min: 0, color: '#22c55e', bg: 'bg-green-500/15', text: 'text-green-400', ring: 'ring-green-500/40', meaning: 'Normal / monitor' },
  yellow: { id: 'yellow', label: 'Yellow', min: 30, color: '#eab308', bg: 'bg-yellow-500/15', text: 'text-yellow-300', ring: 'ring-yellow-500/40', meaning: 'Be aware' },
  orange: { id: 'orange', label: 'Orange', min: 55, color: '#f97316', bg: 'bg-orange-500/15', text: 'text-orange-400', ring: 'ring-orange-500/40', meaning: 'Be prepared' },
  red: { id: 'red', label: 'Red', min: 75, color: '#ef4444', bg: 'bg-red-500/15', text: 'text-red-400', ring: 'ring-red-500/50', meaning: 'Take action now' },
}
export const LEVEL_IDS = ['green', 'yellow', 'orange', 'red']

export const STATUSES = {
  new: { label: 'New', cls: 'bg-sky-500/15 text-sky-300' },
  acknowledged: { label: 'Acknowledged', cls: 'bg-indigo-500/15 text-indigo-300' },
  dispatched: { label: 'Team Dispatched', cls: 'bg-fuchsia-500/15 text-fuchsia-300' },
  resolved: { label: 'Resolved', cls: 'bg-emerald-500/15 text-emerald-300' },
  false_alarm: { label: 'False Alarm', cls: 'bg-slate-500/20 text-slate-300' },
}
export const CLOSED_STATUSES = ['resolved', 'false_alarm']

export const TEAMS = ['NDRF Battalion 1', 'NDRF Battalion 7', 'SDRF Rapid Unit', 'HazMat Response Team', 'Fire & Rescue Unit 4', 'Medical Response Team']

// Monitored hotspots (India) with plausible hazards and sub-localities.
export const HOTSPOTS = [
  { name: 'Guwahati, Assam', lat: 26.1445, lng: 91.7362, hazards: ['flood', 'landslide'], subs: ['Pandu Ghat', 'Fancy Bazar', 'Maligaon', 'Uzan Bazar'] },
  { name: 'Dibrugarh, Assam', lat: 27.4728, lng: 94.912, hazards: ['flood'], subs: ['Brahmaputra Embankment', 'Chowkidinghee', 'Lahowal'] },
  { name: 'Uttarkashi, Uttarakhand', lat: 30.7268, lng: 78.4354, hazards: ['earthquake', 'landslide'], subs: ['Maneri', 'Gangori', 'Bhatwari'] },
  { name: 'Joshimath, Uttarakhand', lat: 30.555, lng: 79.5643, hazards: ['landslide', 'earthquake'], subs: ['Sunil Village', 'Marwari', 'Auli Road'] },
  { name: 'Puri, Odisha', lat: 19.8135, lng: 85.8312, hazards: ['storm', 'flood'], subs: ['Swargadwar Beach', 'Penthakata', 'Chandanpur'] },
  { name: 'Vadodara, Gujarat', lat: 22.3072, lng: 73.1812, hazards: ['chemical', 'flood'], subs: ['Nandesari GIDC', 'Makarpura GIDC', 'Vishwamitri Bank'] },
  { name: 'Visakhapatnam, AP', lat: 17.6868, lng: 83.2185, hazards: ['chemical', 'storm'], subs: ['RR Venkatapuram', 'Gajuwaka Industrial', 'Port Area'] },
  { name: 'Mumbai, Maharashtra', lat: 19.076, lng: 72.8777, hazards: ['flood', 'storm'], subs: ['Andheri Subway', 'Kurla', 'Sion', 'Mithi River'] },
  { name: 'Kochi, Kerala', lat: 9.9312, lng: 76.2673, hazards: ['flood', 'landslide'], subs: ['Aluva', 'Kalamassery', 'Periyar Bank'] },
  { name: 'Bhuj, Gujarat', lat: 23.242, lng: 69.6669, hazards: ['earthquake'], subs: ['Madhapar', 'Anjar Road', 'Bhujodi'] },
  { name: 'Patna, Bihar', lat: 25.5941, lng: 85.1376, hazards: ['flood'], subs: ['Gandhi Ghat', 'Danapur', 'Digha'] },
  { name: 'Shimla, Himachal', lat: 31.1048, lng: 77.1734, hazards: ['landslide'], subs: ['Summer Hill', 'Krishna Nagar', 'Dhalli'] },
]

export const MAP_CENTER = [22.5, 80.5]
