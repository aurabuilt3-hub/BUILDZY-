/**
 * Buildzy Worker Privacy-First Location Tracking Contract
 *
 * Implements strict Indian digital privacy and labour standards:
 * 1. Explicit Worker Consent: Location cannot be tracked without explicit worker activation.
 * 2. Active Shift Boundary: Location is NEVER tracked outside active shift hours.
 * 3. Immediate Stop Control: Worker can terminate location sharing at any second.
 * 4. Transparent Customer View: Customer sees milestone-based progress with live status clearly labeled.
 * 5. Data Retention: Geo-traces automatically expire and purge after 7 days.
 */

export interface WorkerTrackingConsent {
  workerId: string;
  hasGivenExplicitConsent: boolean;
  consentTimestamp: string;
  activeShiftId: string | null;
  isSharingActive: boolean;
}

export interface WorkerLocationPing {
  workerId: string;
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  timestamp: string;
  status: 'at_site' | 'in_transit' | 'off_duty' | 'simulated_demo';
  speedKmH?: number;
}

export interface TrackingPolicy {
  transitUpdateIntervalSeconds: 300; // 5 minutes during transit
  siteStationaryIntervalSeconds: 1800; // 30 minutes when stationary at site
  maxRetentionDays: 7;
  requireBackgroundPermission: boolean;
  batteryOptimized: boolean;
}

export const DEFAULT_TRACKING_POLICY: TrackingPolicy = {
  transitUpdateIntervalSeconds: 300,
  siteStationaryIntervalSeconds: 1800,
  maxRetentionDays: 7,
  requireBackgroundPermission: true,
  batteryOptimized: true,
};

/**
 * Validates whether location ping transmission is legally and ethically permitted
 */
export function canBroadcastWorkerLocation(consent: WorkerTrackingConsent): boolean {
  if (!consent.hasGivenExplicitConsent) return false;
  if (!consent.activeShiftId) return false;
  if (!consent.isSharingActive) return false;
  return true;
}
