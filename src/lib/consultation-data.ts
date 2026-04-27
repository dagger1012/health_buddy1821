import { supabase } from "@/integrations/supabase/client";
import type { MedicalReportData } from "@/components/MedicalReport";

export interface HeartRateContext {
  latestBpm: number | null;
  averageBpm: number | null;
}

export interface EmergencyAssistance {
  userLocation: { lat: number; lon: number };
  facilityName: string;
  facilityLocation: { lat: number; lon: number };
  directionsUrl: string;
}

const db = supabase as any;

const DEVICE_ID_KEY = "aura.device_id";

export const getDeviceId = (): string => {
  if (typeof window === "undefined") return "server";
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = (crypto.randomUUID?.() ?? `dev-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
};

// No-op kept for API compatibility — auth is disabled
export const ensureProfileExists = async () => {};

export const fetchHeartRateContext = async (): Promise<HeartRateContext> => {
  const deviceId = getDeviceId();

  const { data } = await db
    .from("vitals_samples")
    .select("bpm, recorded_at")
    .eq("device_id", deviceId)
    .order("recorded_at", { ascending: false })
    .limit(20);

  const samples = (data ?? []) as Array<{ bpm: number }>;
  if (!samples.length) return { latestBpm: null, averageBpm: null };

  const latestBpm = samples[0].bpm;
  const averageBpm = Math.round(samples.reduce((acc, sample) => acc + sample.bpm, 0) / samples.length);
  return { latestBpm, averageBpm };
};

export const saveConsultation = async (
  report: MedicalReportData,
  transcript: Array<{ speaker: "user" | "ai"; text: string; timestamp: Date }>,
) => {
  const deviceId = getDeviceId();
  const summary = `${report.complaints.slice(0, 2).join(", ")} (${report.duration})`;

  const { error } = await db.from("consultations").insert({
    device_id: deviceId,
    transcript,
    complaints: report.complaints,
    duration: report.duration,
    severity: report.severity,
    recommendations: report.recommendations,
    suggested_specialists: report.suggestedSpecialists,
    notes: report.notes,
    summary,
    heart_rate_latest: report.heartRateLatest,
    heart_rate_avg: report.heartRateAvg,
    emergency_assistance: report.emergencyAssistance ?? null,
  });
  if (error) console.error("Failed to save consultation:", error);
};

export const findEmergencyAssistance = async (): Promise<EmergencyAssistance | null> => {
  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 0,
    });
  });

  const lat = position.coords.latitude;
  const lon = position.coords.longitude;

  const overpassQuery = `[out:json];(node["amenity"~"hospital|clinic|doctors"](around:7000,${lat},${lon}););out body 1;`;
  const response = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`);
  if (!response.ok) return null;

  const result = await response.json();
  const facility = result?.elements?.[0];
  if (!facility?.lat || !facility?.lon) return null;

  const destinationLat = facility.lat;
  const destinationLon = facility.lon;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${lat},${lon}&destination=${destinationLat},${destinationLon}&travelmode=driving`;

  return {
    userLocation: { lat, lon },
    facilityName: facility.tags?.name || "Nearest medical facility",
    facilityLocation: { lat: destinationLat, lon: destinationLon },
    directionsUrl,
  };
};
