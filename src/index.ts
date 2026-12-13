// Entry chính @awing/network — component trang Network + NetworkProvider (phương án D, 2026-12-13).
export { NetworkProvider, useLocale, useNetworkBasePath, useNetworkConfig, useOpenLead } from "./context";
export type { DataTier, NetworkConfig, NetworkConfigProps, NetworkLocale } from "./context";
export { default as NetworkDashboard } from "./components/DataDashboard";
export { default as NetworkRegionDetail } from "./components/RegionDetail";
export { translateNetwork } from "./lib/i18n";
export type { NetworkDictKey } from "./lib/i18n";
