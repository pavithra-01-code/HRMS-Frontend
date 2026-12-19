export type PunchLocation = {
  latitude: number | null;
  longitude: number | null;
  locationLabel: string | null;
};

const empty: PunchLocation = { latitude: null, longitude: null, locationLabel: null };

/** Best-effort browser GPS, same contract as old Daily Attendance punch. */
export async function capturePunchLocation(): Promise<PunchLocation> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return empty;
  return Promise.race([
    new Promise<PunchLocation>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) =>
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            locationLabel: null,
          }),
        () => resolve(empty),
        { enableHighAccuracy: false, timeout: 2500, maximumAge: 60_000 },
      );
    }),
    new Promise<PunchLocation>((resolve) => {
      window.setTimeout(() => resolve(empty), 1500);
    }),
  ]);
}
