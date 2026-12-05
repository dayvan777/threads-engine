import { APP_CACHE_FOLDERS, isCacheFile, isGeneratedMediaName } from "~/lib/cacheFiles";

describe("isCacheFile", () => {
  const cache = "file:///var/mobile/Containers/Data/Application/X/Library/Caches/";
  it("only accepts files inside the app cache directory", () => {
    expect(isCacheFile(`${cache}ImageManipulator/a.jpg`, cache)).toBe(true);
    expect(isCacheFile("file:///var/mobile/Media/DCIM/a.jpg", cache)).toBe(false);
    expect(isCacheFile(`${cache}../Documents/a.jpg`, cache)).toBe(false);
    expect(isCacheFile(`${cache}a.jpg`, null)).toBe(false);
    expect(isCacheFile(cache, cache)).toBe(false);
  });
});

describe("APP_CACHE_FOLDERS", () => {
  it("names the cache folders the native modules write to (from their iOS sources)", () => {
    expect(APP_CACHE_FOLDERS).toEqual(["Camera", "ImagePicker", "ImageManipulator", "VideoThumbnails", "Print"]);
  });
});

describe("isGeneratedMediaName", () => {
  it("matches UUID-named media files that expo-image-picker can leave in the cache root", () => {
    expect(isGeneratedMediaName("3F2504E0-4F89-11D3-9A0C-0305E82C3301.jpg")).toBe(true);
    expect(isGeneratedMediaName("3f2504e0-4f89-11d3-9a0c-0305e82c3301.HEIC")).toBe(true);
    expect(isGeneratedMediaName("3F2504E0-4F89-11D3-9A0C-0305E82C3301.mov")).toBe(true);
  });

  it("leaves everything else alone", () => {
    expect(isGeneratedMediaName("ExponentAsset-abc123.ttf")).toBe(false);
    expect(isGeneratedMediaName("3F2504E0-4F89-11D3-9A0C-0305E82C3301.json")).toBe(false);
    expect(isGeneratedMediaName("photo.jpg")).toBe(false);
    expect(isGeneratedMediaName("ImagePicker")).toBe(false);
  });
});
