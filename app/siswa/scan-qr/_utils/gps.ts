/** Liga TopSkor — fallback used by coach camera check-in. */
export const LIGA_TOPSKOR_COORDS = {
  latitude: -3.31669,
  longitude: 114.59011,
} as const;

export const BINNA_BANUA_COORDS = LIGA_TOPSKOR_COORDS;

export async function getStudentCheckInGps(): Promise<{
  latitude: number;
  longitude: number;
  fromDevice: boolean;
}> {
  if (typeof window === "undefined" || !("geolocation" in navigator)) {
    return { ...BINNA_BANUA_COORDS, fromDevice: false };
  }

  try {
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 0,
      });
    });

    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      fromDevice: true,
    };
  } catch {
    return { ...BINNA_BANUA_COORDS, fromDevice: false };
  }
}
