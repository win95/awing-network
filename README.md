# @awing/network

Trang Network (Radar) của AWING đóng gói thành package **source TypeScript/TSX**:
host Next.js tự biên dịch qua `transpilePackages`, không có bước build riêng.
Phân phối bằng git dependency theo tag.

## Yêu cầu phía host

- Next.js App Router **≥ 15** (khuyến nghị khớp 16.x), React **19.x**, Tailwind CSS **4.x**.
- Env server-side `BACKEND_URL` trỏ BE AWING Data API (không lộ ra browser).
- CSP: thêm `https://tiles.openfreemap.org` vào `connect-src` **và** `img-src`
  (nền bản đồ OpenFreeMap); MapLibre cần `worker-src 'self' blob:` + `child-src blob:`.

## Cài đặt

```jsonc
// package.json của host
"dependencies": {
  "@awing/network": "github:win95/awing-network#v0.1.0"
}
```

```ts
// next.config.ts
const nextConfig = {
  transpilePackages: ["@awing/network"],
};
```

```css
/* globals.css — sau @import "tailwindcss" */
@import "@awing/network/styles.css";
@source "../node_modules/@awing/network/src";
```

Đường dẫn `@source` chỉnh theo vị trí `globals.css` so với `node_modules` của host
(Tailwind 4 cần quét class trong source của package).

## Asset tĩnh

Copy 2 asset trong package (`assets/`) vào `public/` của host, giữ cấu trúc:

```
public/data/vietnam-provinces.json
public/transport-icons.svg
```

Muốn để dưới tiền tố riêng (vd `public/awing-network/data/...` +
`public/awing-network/transport-icons.svg`) thì truyền `assetBasePath="/awing-network"`.

## Mount trang

```tsx
// app/[locale]/network/page.tsx (hoặc path bất kỳ)
import { Suspense } from "react";
import { NetworkDashboard, NetworkProvider } from "@awing/network";

export default function Page() {
  return (
    <Suspense fallback={<div>Loading…</div>}>
      <NetworkProvider
        locale="vi"                 // "vi" | "en", mặc định "vi"
        apiBasePath="/api/data"     // mặc định "/api/data"
        assetBasePath=""            // mặc định "" (gốc site)
        defaultMapViewMode="2d"     // "2d" Mercator (mặc định) | "3d" globe
        getTier={async () => "guest"}        // tùy chọn, xem mục Tier
        onLockedAction={(source) => openLeadForm(source)} // tùy chọn
      >
        <NetworkDashboard />
      </NetworkProvider>
    </Suspense>
  );
}
```

Trang tỉnh: `NetworkRegionDetail` nhận prop `slug`, bọc cùng `NetworkProvider` + `Suspense`.
Deep link URL (`?province=`, `?culture=`, `?transport=`, `?view=`, `?days=`) module tự lo
qua `useSearchParams` — host chỉ cần bọc `Suspense`.

Link nội bộ module mặc định trỏ `/{locale}/network` (+ `/regions/{slug}`, `/embed`);
host mount ở path khác thì truyền `basePath="/duong-dan-cua-host"`.

Bản đồ có nút gạt **2D/3D**: 2D là Mercator như cũ, 3D là globe projection
(MapLibre 5, cùng style/layer dữ liệu) kèm chip bay tới Việt Nam / Indonesia /
Malaysia / Nhật Bản. URL `?map=3d` mở thẳng chế độ 3D để share link.
Lưu ý: lớp dữ liệu (tô tỉnh, KPI, văn hóa/giao thông) hiện chỉ có Việt Nam —
bay sang nước khác chỉ xem được bản đồ nền.

## BFF proxy (route handler 3 dòng)

```ts
// app/api/data/[...path]/route.ts
import { createDataProxyHandler } from "@awing/network/server";

export const GET = createDataProxyHandler({
  backendUrl: process.env.BACKEND_URL!,
  sessionCookie: "awing_session", // bỏ qua nếu guest-only
});
```

Handler giữ nguyên hành vi route gốc: chỉ GET `/v1/{meta,snapshot,timeseries,
breakdown,etl/*,partners/*,provinces/*,culture-points,transport-points}`,
gắn Bearer từ `Authorization` client gửi (lead token) hoặc cookie phiên phía
server, ghi đè `x-forwarded-for` theo hop proxy tin cậy
(`TRUSTED_PROXY_HOPS`, mặc định 1), response `no-store`.

## Tier + lead form

- Không cấp `getTier`: module tự suy `lead` nếu có lead token trong
  localStorage (khóa mặc định `awing_lead_token`, đổi bằng `leadTokenStorageKey`),
  còn lại `guest`. Guest mở D7/D30, khóa D90/D365; lead mở tới 90 ngày,
  account 365 ngày. Server vẫn enforce — FE chỉ ẩn/hiện, nội dung khóa không fetch.
- Host có đăng nhập riêng: cấp `getTier: () => Promise<"guest"|"lead"|"account">`.
  Muốn module đọc lại tier khi đăng nhập/đăng xuất giữa phiên, cấp thêm
  `authChangeEvent: "<ten-su-kien-window>"` và dispatch sự kiện đó khi đổi phiên.
- `onLockedAction(source)`: host mở form lead của mình khi người dùng bấm nội
  dung khóa (selector D90/D365, LockedCard). Không cấp thì nút khóa không phản ứng.

## Dùng data-api ngoài trang Network

```ts
import { fetchSnapshot, getDataTier, type SnapshotResponse } from "@awing/network/data-api";
import { LockedCard, ChartCard } from "@awing/network/ui";
import { translateNetwork } from "@awing/network/i18n";
```

`data-api` đọc config từ `NetworkProvider` gần nhất; ngoài provider dùng mặc
định (`/api/data`, guest/lead theo lead token) — đủ cho dải số liệu trang chủ.

## Exports

| Entry | Nội dung |
|---|---|
| `@awing/network` | `NetworkProvider`, `NetworkDashboard`, `NetworkRegionDetail`, type config, `translateNetwork` |
| `@awing/network/server` | `createDataProxyHandler` |
| `@awing/network/data-api` | client Data API v1 + type response + `getDataTier` |
| `@awing/network/ui` | `LockedCard`, charts, `DataFilters` + helper filter |
| `@awing/network/i18n` | dict `data.*` vi/en + `translateNetwork` |
| `@awing/network/styles.css` | token CSS scope `.awing-network` |
| `@awing/network/assets/*` | GeoJSON tỉnh + atlas icon giao thông |
