// One icon set (lucide-react) for sources and hazards, used everywhere for consistency.
import { CloudRain, Gauge, AudioWaveform, Satellite, FlaskConical, Users, Waves, Activity, Wind, Biohazard, Mountain } from 'lucide-react'

export const SOURCE_ICON = { weather: CloudRain, river: Gauge, seismic: AudioWaveform, satellite: Satellite, chemical: FlaskConical, citizen: Users }
export const HAZARD_ICON = { flood: Waves, earthquake: Activity, storm: Wind, chemical: Biohazard, landslide: Mountain }
export const ICON_STROKE = 1.75
