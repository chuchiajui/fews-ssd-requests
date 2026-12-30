import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { SsdWebserviceProvider } from "../../src/ssdWebserviceProvider";

const baseUrl = "https://example.com/rest";
const capabilitiesUrl = baseUrl + "/ssd?request=GetCapabilities&format=application/json";

describe("getCapabilities", function () {
  const fetchMock = vi.fn<(request: Request) => Promise<Response>>();
  const lastRequest = () => fetchMock.mock.lastCall![0];

  beforeEach(() => {
    fetchMock.mockReset().mockImplementation(async () =>
      Response.json({
        displayGroups: [{ name: "keep" }, { name: "exclude" }],
      })
    );
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("preserves the default request without a filter", async function () {
    const provider = new SsdWebserviceProvider(baseUrl);
    const result = await provider.getCapabilities();
    expect(lastRequest().url).toBe(capabilitiesUrl);
    expect(result.displayGroups.map((group) => group.name)).toEqual(["keep", "exclude"]);
  });

  it("preserves the existing group-exclusion argument", async function () {
    const provider = new SsdWebserviceProvider(baseUrl);
    const result = await provider.getCapabilities({ displayGroups: [{ name: "exclude" }] });
    expect(lastRequest().url).toBe(capabilitiesUrl);
    expect(result.displayGroups.map((group) => group.name)).toEqual(["keep"]);
  });

  it("requests capabilities for a single named SSD panel", async function () {
    const provider = new SsdWebserviceProvider(baseUrl);
    await provider.getCapabilities(undefined, { ssd: "panel" });
    expect(lastRequest().url).toBe(capabilitiesUrl + "&ssd=panel");
  });

  it("encodes panel names as one query parameter", async function () {
    const provider = new SsdWebserviceProvider(baseUrl);
    const ssd = "Panel & + / # 台灣";
    await provider.getCapabilities(undefined, { ssd });
    const params = new URL(lastRequest().url).searchParams;
    expect(params.getAll("ssd")).toEqual([ssd]);
    expect([...params.keys()]).toEqual(["request", "format", "ssd"]);
  });

  it("combines the server-side panel filter with client-side group exclusion", async function () {
    const provider = new SsdWebserviceProvider(baseUrl);
    const result = await provider.getCapabilities(
      { displayGroups: [{ name: "exclude" }] },
      { ssd: "panel" }
    );
    expect(lastRequest().url).toBe(capabilitiesUrl + "&ssd=panel");
    expect(result.displayGroups.map((group) => group.name)).toEqual(["keep"]);
  });

  it("omits an empty SSD filter", async function () {
    const provider = new SsdWebserviceProvider(baseUrl);
    await provider.getCapabilities(undefined, { ssd: "" });
    expect(lastRequest().url).toBe(capabilitiesUrl);
  });
});
