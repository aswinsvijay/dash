import { useEffect, useMemo, useState } from "react";
import { Button, Input } from "@fluentui/react-components";
import { Location20Regular, Search20Regular } from "@fluentui/react-icons";

interface SavedLocation {
  name: string;
  latitude: number;
  longitude: number;
}

interface WeatherResponse {
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weather_code: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
  };
  timezone: string;
  utc_offset_seconds: number;
}

const DEFAULT_LOCATION: SavedLocation = {
  name: "Seattle, WA",
  latitude: 47.6062,
  longitude: -122.3321,
};

function describeWmo(code: number): { label: string; emoji: string } {
  if (code === 0) return { label: "Clear Sky", emoji: "☀️" };
  if (code <= 3) return { label: "Partly Cloudy", emoji: "⛅" };
  if (code <= 48) return { label: "Foggy", emoji: "🌫️" };
  if (code <= 67) return { label: "Rain", emoji: "🌧️" };
  if (code <= 77) return { label: "Snow", emoji: "❄️" };
  if (code <= 82) return { label: "Rain Showers", emoji: "🌦️" };
  return { label: "Thunderstorm", emoji: "⛈️" };
}

export function WeatherView() {
  const [location, setLocation] = useState<SavedLocation>(DEFAULT_LOCATION);
  const [query, setQuery] = useState("");
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchWeather = async (loc: SavedLocation) => {
    setLoading(true);
    try {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}` +
        `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code` +
        `&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
        `&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto`;
      const res = await fetch(url);
      const data = (await res.json()) as WeatherResponse;
      setWeather(data);
    } catch (err) {
      console.error("Weather fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather(location);
    const timer = setInterval(() => fetchWeather(location), 15 * 60 * 1000);
    return () => clearInterval(timer);
  }, [location]);

  const searchCity = async () => {
    if (!query.trim()) return;
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          query.trim(),
        )}&count=1`,
      );
      const json = await res.json();
      const first = json?.results?.[0];
      if (first) {
        setLocation({
          name: `${first.name}${first.admin1 ? `, ${first.admin1}` : ""}`,
          latitude: first.latitude,
          longitude: first.longitude,
        });
        setQuery("");
      }
    } catch (err) {
      console.error("Geocoding error:", err);
    }
  };

  const currentInfo = weather
    ? describeWmo(weather.current.weather_code)
    : { label: "Loading...", emoji: "🌤️" };

  const hourlyCount = 12;
  const hourlyStartIndex = useMemo(() => {
    if (!weather) {
      return null;
    }

    const tzOffsetMinutes = Math.abs(weather.utc_offset_seconds / 60);
    const sign = weather.utc_offset_seconds < 0 ? "-" : "+";
    const [hh, mm] = [
      `${Math.floor(tzOffsetMinutes / 60)}`,
      `${tzOffsetMinutes % 60}`,
    ];
    const tzSuffix = `${sign}${hh.padStart(2, "0")}:${mm.padStart(2, "0")}`;

    const index = weather.hourly.time.findIndex(
      (iso) => new Date(`${iso}${tzSuffix}`) > new Date(),
    );

    return Math.max(index, 0);
  }, [weather]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Location Search Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Location20Regular style={{ color: "var(--accent)" }} />
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>
            {location.name}
          </h2>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Input
            placeholder="Search city..."
            value={query}
            onChange={(_, d) => setQuery(d.value)}
            onKeyDown={(e) => e.key === "Enter" && searchCity()}
          />
          <Button
            appearance="primary"
            icon={<Search20Regular />}
            onClick={searchCity}
          >
            Set City
          </Button>
        </div>
      </div>

      {weather ? (
        <>
          {/* Current Conditions Hero */}
          <div
            className="card"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 20,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <span style={{ fontSize: 52 }}>{currentInfo.emoji}</span>
              <div>
                <p
                  className="tabular-nums"
                  style={{ fontSize: 44, fontWeight: 600 }}
                >
                  {Math.round(weather.current.temperature_2m)}°F
                </p>
                <div style={{ fontSize: 15, color: "var(--subtle-text)" }}>
                  {currentInfo.label} • Feels like{" "}
                  {Math.round(weather.current.apparent_temperature)}°F
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 28 }}>
              <div>
                <div style={{ fontSize: 12, color: "var(--subtle-text)" }}>
                  Humidity
                </div>
                <div
                  className="tabular-nums"
                  style={{ fontSize: 20, fontWeight: 600 }}
                >
                  {weather.current.relative_humidity_2m}%
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: "var(--subtle-text)" }}>
                  Wind
                </div>
                <div
                  className="tabular-nums"
                  style={{ fontSize: 20, fontWeight: 600 }}
                >
                  {Math.round(weather.current.wind_speed_10m)} mph
                </div>
              </div>
            </div>
          </div>

          {/* Next 12 Hours */}
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>
              12-Hour Forecast
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(72px, 1fr))",
                gap: 8,
                textAlign: "center",
                overflowX: "auto",
              }}
            >
              {Array.from({ length: hourlyCount }).map((_, idx) => {
                const i = idx + (hourlyStartIndex ?? 0);
                const iso = weather.hourly.time[i];

                const hour = new Date(iso).toLocaleTimeString([], {
                  hour: "numeric",
                });
                const info = describeWmo(weather.hourly.weather_code[i]);
                return (
                  <div
                    key={iso}
                    style={{
                      padding: "10px 6px",
                      borderRadius: 6,
                      background: "rgba(128, 128, 128, 0.08)",
                    }}
                  >
                    <div style={{ fontSize: 11 }}>{hour}</div>
                    <div style={{ fontSize: 20, margin: "6px 0" }}>
                      {info.emoji}
                    </div>
                    <div
                      className="tabular-nums"
                      style={{ fontSize: 14, fontWeight: 600 }}
                    >
                      {Math.round(weather.hourly.temperature_2m[i])}°
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 7-Day Forecast */}
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>
              7-Day Outlook
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {weather.daily.time.map((dateStr, i) => {
                const dayLabel = new Date(
                  dateStr + "T12:00:00",
                ).toLocaleDateString([], {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                });
                const info = describeWmo(weather.daily.weather_code[i]);
                return (
                  <div
                    key={dateStr}
                    className="tabular-nums"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "140px 1fr 90px 100px",
                      alignItems: "center",
                      padding: "8px 10px",
                      borderRadius: 6,
                      background: "rgba(128, 128, 128, 0.07)",
                      fontSize: 13,
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>{dayLabel}</span>
                    <span>
                      {info.emoji} {info.label}
                    </span>
                    <span style={{ color: "var(--accent)" }}>
                      💧 {weather.daily.precipitation_probability_max[i] ?? 0}%
                    </span>
                    <span style={{ textAlign: "right" }}>
                      <strong>
                        {Math.round(weather.daily.temperature_2m_max[i])}°
                      </strong>{" "}
                      /{" "}
                      <span style={{ color: "var(--subtle-text)" }}>
                        {Math.round(weather.daily.temperature_2m_min[i])}°
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <div style={{ color: "var(--subtle-text)" }}>
          {loading ? "Fetching weather data..." : "Unable to load weather."}
        </div>
      )}
    </div>
  );
}
