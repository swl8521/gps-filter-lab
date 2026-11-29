import type { GpsPoint } from "../../types/gps";

export function createGpsPoint(
  overrides: Partial<GpsPoint> = {}
): GpsPoint {
  const init: GpsPoint = {
    runId: "test-run",
    sequence: 0,
    recordedAt: 1000,
    rawLatitude: 0,
    rawLongitude: 0,
    filteredLatitude: 0,
    filteredLongitude: 0,
    accuracy: 5,
    altitude: null,
  };

  return {
    ...init,
    ...overrides
  };
}