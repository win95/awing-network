// Entry chính @awing/network — component trang Network + NetworkProvider (phương án D, 2026-12-13).
export { NetworkProvider, useLocale, useNetworkBasePath, useNetworkConfig, useOpenLead } from "./context";
export type { DataTier, MapViewMode, NetworkConfig, NetworkConfigProps, NetworkLocale } from "./context";
export { COUNTRY_PRESETS, GLOBE_VIEW, type CountryPreset } from "./lib/map-view";
export { default as NetworkDashboard } from "./components/DataDashboard";
export { default as NetworkRegionDetail } from "./components/RegionDetail";
export { translateNetwork } from "./lib/i18n";
export type { NetworkDictKey } from "./lib/i18n";
