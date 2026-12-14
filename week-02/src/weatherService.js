const FIXTURE_PATHS = {
  hyderabad: "./fixtures/hyderabad.json",
  bengaluru: "./fixtures/bengaluru.json",
  malformed: "./fixtures/malformed.json",
  missing: "./fixtures/does-not-exist.json",
};

// Approved public weather service (Open-Meteo) — requires zero API keys in the browser
const LIVE_COORDS = {
  hyderabad: {
    name: "Hyderabad (Live Open-Meteo)",
    lat: 17.385,
    lon: 78.4867,
  },
};

function mapWmoCodeToCondition(code) {
  if (code === 0) return "Clear Sky";
  if ([1, 2, 3].includes(code)) return "Partly Cloudy";
  if ([45, 48].includes(code)) return "Foggy";
  if ([51, 53, 55, 61, 63, 65].includes(code)) return "Rain Showers";
  if ([80, 81, 82, 95].includes(code)) return "Thunderstorm / Heavy Rain";
  return "Mild Weather";
}

function buildStudyAdvice(tempC) {
  if (tempC >= 32) return "Warm weather — stay hydrated and keep study sessions indoors.";
  if (tempC <= 22) return "Cool and pleasant — great time for a 50-minute deep-work block.";
  return "Comfortable conditions — stick to your standard Pomodoro schedule.";
}

/**
 * Fetches weather either from local JSON fixtures or Open-Meteo (keyless public API).
 */
export async function fetchWeather(selectionKey, fetchImpl = fetch) {
  const [mode, key] = selectionKey.split(":");

  if (mode === "fixture") {
    const url = FIXTURE_PATHS[key];
    if (!url) throw new Error(`Unknown fixture key: ${key}`);

    const response = await fetchImpl(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: Fixture file not found (${url})`);
    }

    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error(`Malformed JSON detected in fixture (${url})`);
    }

    if (!data || typeof data.city !== "string" || typeof data.tempC !== "number") {
      throw new Error(`Invalid weather schema in fixture (${url})`);
    }

    return {
      city: data.city,
      tempC: data.tempC,
      condition: data.condition || "Unknown",
      humidity: `${data.humidity ?? "—"}%`,
      advice: data.advice || buildStudyAdvice(data.tempC),
      source: `Local Fixture (${url})`,
    };
  }

  if (mode === "live") {
    const loc = LIVE_COORDS[key] || LIVE_COORDS.hyderabad;
    const apiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,relative_humidity_2m,weather_code`;

    const response = await fetchImpl(apiUrl);
    if (!response.ok) {
      throw new Error(`Public API error: HTTP ${response.status}`);
    }

    const payload = await response.json();
    const current = payload?.current;
    if (!current || typeof current.temperature_2m !== "number") {
      throw new Error("Unexpected response shape from Open-Meteo.");
    }

    return {
      city: loc.name,
      tempC: current.temperature_2m,
      condition: mapWmoCodeToCondition(current.weather_code),
      humidity: `${current.relative_humidity_2m}%`,
      advice: buildStudyAdvice(current.temperature_2m),
      source: "Open-Meteo Public API (No Secret Key)",
    };
  }

  throw new Error(`Unsupported weather mode: ${mode}`);
}
