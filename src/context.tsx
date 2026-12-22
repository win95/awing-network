// NetworkProvider — host cấp config cho module Network (phương án D, 2026-12-13).
"use client";

import { createContext, useContext, useMemo, useRef, type ReactNode } from "react";
import {
  DEFAULT_NETWORK_CONFIG,
  setNetworkClientConfig,
  type NetworkConfig,
} from "./lib/client-config";
import {
  translateNetwork,
  type NetworkDictKey,
  type NetworkLocale,
} from "./lib/i18n";

export type { DataTier, MapViewMode, NetworkConfig } from "./lib/client-config";
export type { NetworkLocale } from "./lib/i18n";

export type NetworkConfigProps = Partial<NetworkConfig>;

const NetworkContext = createContext<NetworkConfig>(DEFAULT_NETWORK_CONFIG);

/** Bọc trang Network phía host; mọi prop đều tùy chọn (mặc định guest, /api/data). */
export function NetworkProvider({
  children,
  ...props
}: NetworkConfigProps & { children: ReactNode }) {
  // Callback host có thể tạo mới mỗi render: giữ bản mới nhất trong ref, config ổn định theo prop nguyên thủy.
  const callbacks = useRef(props);
  callbacks.current = props;
  const { apiBasePath, assetBasePath, locale, leadTokenStorageKey, authChangeEvent, basePath, defaultMapViewMode } = props;
  const config = useMemo<NetworkConfig>(
    () => ({
      ...DEFAULT_NETWORK_CONFIG,
      ...(apiBasePath !== undefined ? { apiBasePath } : {}),
      ...(assetBasePath !== undefined ? { assetBasePath } : {}),
      ...(locale !== undefined ? { locale } : {}),
      ...(leadTokenStorageKey !== undefined ? { leadTokenStorageKey } : {}),
      ...(authChangeEvent !== undefined ? { authChangeEvent } : {}),
      ...(basePath !== undefined ? { basePath } : {}),
      ...(defaultMapViewMode !== undefined ? { defaultMapViewMode } : {}),
      getTier: props.getTier
        ? () => callbacks.current.getTier!()
        : undefined,
      onLockedAction: props.onLockedAction
        ? (source) => callbacks.current.onLockedAction!(source)
        : undefined,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [apiBasePath, assetBasePath, locale, leadTokenStorageKey, authChangeEvent, basePath, defaultMapViewMode],
  );
  // Ghi đồng bộ trước khi con render/fetch để data-api đọc đúng apiBasePath/getTier.
  setNetworkClientConfig(config);
  return (
    <NetworkContext.Provider value={config}>{children}</NetworkContext.Provider>
  );
}

/** Đọc config module (hook nội bộ cho component). */
export function useNetworkConfig(): NetworkConfig {
  return useContext(NetworkContext);
}

/** Locale + hàm dịch dict riêng của module (thay useLocale của host). */
export function useLocale(): {
  locale: NetworkLocale;
  t: (key: NetworkDictKey, vars?: Record<string, string>) => string;
} {
  const { locale } = useContext(NetworkContext);
  return { locale, t: (key, vars) => translateNetwork(locale, key, vars) };
}

/** Mở form lead của host khi bấm nội dung khóa (thay LeadContext của host). */
export function useOpenLead(): (source: string) => void {
  const { onLockedAction } = useContext(NetworkContext);
  return onLockedAction ?? (() => {});
}

/** Đường dẫn gốc trang Network phía host (mặc định /{locale}/network). */
export function useNetworkBasePath(): string {
  const config = useContext(NetworkContext);
  return config.basePath ?? `/${config.locale}/network`;
}
