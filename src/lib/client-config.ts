// Cấu hình client của module Network — host cấp qua NetworkProvider (phương án D, 2026-12-13).
import type { NetworkLocale } from "./i18n";
import type { MapViewMode } from "./map-view";

export type { MapViewMode } from "./map-view";

export type DataTier = "guest" | "lead" | "account";

export interface NetworkConfig {
  /** Tiền tố BFF phía host (mặc định "/api/data"). */
  apiBasePath: string;
  /** Tiền tố asset tĩnh (mặc định "" = gốc site: /data/vietnam-provinces.json, /transport-icons.svg). */
  assetBasePath: string;
  /** Ngôn ngữ giao diện module. */
  locale: NetworkLocale;
  /** Host cấp tầng hiện tại; không cấp = guest/lead theo lead token localStorage. */
  getTier?: () => Promise<DataTier>;
  /** Host mở form lead khi bấm nội dung khóa; không cấp = không phản ứng. */
  onLockedAction?: (source: string) => void;
  /** Khóa localStorage giữ lead token (mặc định "awing_lead_token"). */
  leadTokenStorageKey: string;
  /** Tên sự kiện window báo đổi đăng nhập để đọc lại tier (vd "awing-auth-change"). */
  authChangeEvent?: string;
  /** Đường dẫn mount trang Network phía host (mặc định `/${locale}/network`). */
  basePath?: string;
  /** Chế độ render bản đồ mặc định: "2d" Mercator (mặc định) hoặc "3d" globe. */
  defaultMapViewMode: MapViewMode;
}

export const DEFAULT_NETWORK_CONFIG: NetworkConfig = {
  apiBasePath: "/api/data",
  assetBasePath: "",
  locale: "vi",
  leadTokenStorageKey: "awing_lead_token",
  defaultMapViewMode: "2d",
};

// Config module-level để data-api (hàm thuần, không hook) đọc được; NetworkProvider ghi đồng bộ lúc render.
let current: NetworkConfig = { ...DEFAULT_NETWORK_CONFIG };

/** Ghi config hiện tại (service call nội bộ từ NetworkProvider). */
export function setNetworkClientConfig(config: NetworkConfig): void {
  current = config;
}

/** Đọc config hiện tại (service call nội bộ cho data-api/component). */
export function getNetworkClientConfig(): NetworkConfig {
  return current;
}
