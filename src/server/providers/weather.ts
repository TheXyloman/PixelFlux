import type {
  PixelFluxSettings,
  WeatherLocationResult,
  WeatherState
} from "../../shared/types.js";

interface OpenMeteoGeocodeResponse {
  results?: Array<{
    name: string;
    country: string;
    latitude: number;
    longitude: number;
  }>;
}

interface OpenMeteoWeatherResponse {
  current?: {
    temperature_2m: number;
    weather_code: number;
    is_day: number;
  };
}

export async function searchLocations(query: string): Promise<WeatherLocationResult[]> {
  if (!query.trim()) {
    return [];
  }

  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", query);
  url.searchParams.set("count", "5");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Location lookup failed with ${response.status}.`);
  }

  const payload = (await response.json()) as OpenMeteoGeocodeResponse;
  return (payload.results ?? []).map((result) => ({
    name: result.name,
    country: result.country,
    latitude: result.latitude,
    longitude: result.longitude
  }));
}

export async function fetchWeatherState(
  settings: PixelFluxSettings
): Promise<WeatherState> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(settings.weather.latitude));
  url.searchParams.set("longitude", String(settings.weather.longitude));
  url.searchParams.set("current", "temperature_2m,weather_code,is_day");
  url.searchParams.set("temperature_unit", settings.weather.units);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Weather request failed with ${response.status}.`);
  }

  const payload = (await response.json()) as OpenMeteoWeatherResponse;
  if (!payload.current) {
    throw new Error("Weather response did not include current conditions.");
  }

  return {
    kind: "weather",
    temperature: payload.current.temperature_2m,
    units: settings.weather.units,
    weatherCode: payload.current.weather_code,
    isDay: Boolean(payload.current.is_day),
    fetchedAt: new Date().toISOString()
  };
}
