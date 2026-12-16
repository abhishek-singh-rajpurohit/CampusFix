import { afterEach, describe, expect, it, vi } from "vitest";
import {
  geocodeCampusQuery,
  getConfiguredGeocodingProvider,
} from "@/lib/maps/geocoding";
import { fetchWithRetry } from "@/lib/utils/fetchWithRetry";

describe("Configurable Geocoding Provider", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it("returns null when no external geocoding key is configured", async () => {
    process.env.GEOCODING_API_PROVIDER = "maptiler";
    process.env.GEOCODING_API_KEY = "your-geocoding-api-key";
    expect(getConfiguredGeocodingProvider()).toBeNull();
    await expect(geocodeCampusQuery("Academic Block")).rejects.toThrow(
      "NO_EXTERNAL_PROVIDER_CONFIGURED"
    );
  });

  it("uses MapTiler provider when valid credentials are configured", async () => {
    process.env.GEOCODING_API_PROVIDER = "maptiler";
    process.env.GEOCODING_API_KEY = "test_real_key_value";

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        features: [{ place_name: "Bhopal Campus", center: [77.4085, 23.2156] }],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const provider = getConfiguredGeocodingProvider();
    expect(provider?.name).toBe("maptiler");

    const res = await geocodeCampusQuery("Bhopal");
    expect(res.provider).toBe("maptiler");
    expect(res.results[0]).toEqual({
      label: "Bhopal Campus",
      latitude: 23.2156,
      longitude: 77.4085,
      provider: "maptiler",
    });
  });
});

describe("fetchWithRetry", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("retries transient 5xx failures and returns successful response", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ status: 503, ok: false })
      .mockResolvedValueOnce({ status: 200, ok: true });
    vi.stubGlobal("fetch", fetchMock);

    const res = await fetchWithRetry("/api/test", undefined, {
      retries: 2,
      baseDelayMs: 5,
    });
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
