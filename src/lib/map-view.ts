// Chế độ render bản đồ Radar: 2D Mercator (mặc định) / 3D globe (2026-12-22).
// Cả hai dùng cùng MapLibre map + layer deck.gl, chỉ đổi projection.

export type MapViewMode = "2d" | "3d";

export interface CountryPreset {
  code: string;
  /** Khóa i18n nhãn quốc gia (dict module). */
  labelKey: string;
  longitude: number;
  latitude: number;
  /** Zoom khi bay tới ở chế độ 3D globe. */
  zoom: number;
}

/** Preset bay tới quốc gia ở chế độ 3D — chỉ góc nhìn bản đồ, dữ liệu lớp phủ hiện chỉ có Việt Nam. */
export const COUNTRY_PRESETS: CountryPreset[] = [
  { code: "VN", labelKey: "data.radar.countryVN", longitude: 106.7, latitude: 14.5, zoom: 3.9 },
  { code: "ID", labelKey: "data.radar.countryID", longitude: 118, latitude: -2.5, zoom: 3.7 },
  { code: "MY", labelKey: "data.radar.countryMY", longitude: 102, latitude: 4.2, zoom: 4.7 },
  { code: "JP", labelKey: "data.radar.countryJP", longitude: 138.25, latitude: 37.5, zoom: 4.5 },
];

/** Góc nhìn mở đầu khi bật 3D: quả cầu chiếm ~3/4 khung, tâm Đông Nam Á thấy đủ VN/ID/MY/JP. */
export const GLOBE_VIEW = {
  longitude: 115,
  latitude: 16,
  zoom: 2.25,
} as const;
