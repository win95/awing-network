// Bộ lọc chung cho trang Data (FE 56): thời gian / khu vực / loại địa
// điểm / tỉnh — đồng bộ URL (router.replace), copy URL mở lại đúng view.
// Danh sách lựa chọn lấy từ /v1/meta (DỮ LIỆU, không hardcode); kỳ
// tháng lịch 1/3/12 theo tầng (guest tối đa 3, lead/account 12) —
// server clamp nếu URL vượt tầng, trang hiện note clamped.

"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { DataTier, MetaResponse } from "../lib/data-api";
import {
  CULTURE_TYPES,
  isCultureType,
  isTransportType,
  TRANSPORT_TYPES,
  TIER_MAX_MONTHS,
} from "../lib/data-api";
import { useOpenLead } from "../context";
import { useLocale } from "../context";
import { LockIcon } from "./LockedCard";

export interface DataFilterValues {
  /** Kỳ tháng lịch: 1 | 3 | 12 (mặc định 1). */
  months: number;
  region: string;
  venue_type: string;
  province: string;
  /** Loại hình văn hóa (Wikidata) — taxonomy riêng, KHÔNG dùng
      venue_type. Mở cho mọi tầng, kể cả guest. */
  culture_type: string;
  /** Loại hình giao thông (OSM) — taxonomy riêng, mở cho mọi tầng. */
  transport_type: string;
}

const MONTH_OPTIONS = [1, 3, 12];

/** Nhãn i18n cho 5 slug loại hình văn hóa (dùng chung TopBar, Map,
    DetailPanel — một chỗ duy nhất map slug → key dịch). `as const` để
    giá trị là literal key, gán được cho DictKey của t(). */
export const CULTURE_TYPE_LABEL_KEYS = {
  heritage: "data.cultureType.heritage",
  museum: "data.cultureType.museum",
  craft_village: "data.cultureType.craft_village",
  festival: "data.cultureType.festival",
  community: "data.cultureType.community",
} as const;
/** Nhãn i18n cho 5 slug loại hình giao thông (dùng chung Sidebar, Map, DetailPanel). */
export const TRANSPORT_TYPE_LABEL_KEYS = {
  airport: "data.transportType.airport",
  port: "data.transportType.port",
  railway_station: "data.transportType.railway_station",
  metro_station: "data.transportType.metro_station",
  bus_rest: "data.transportType.bus_rest",
} as const;
const MONTH_LABEL_KEYS = {
  1: "data.filterMonths1",
  3: "data.filterMonths3",
  12: "data.filterMonths12",
} as const;

/** Selector kỳ 1/3/12 tháng lịch; mốc vượt tier hiện khóa, bấm mở form lead. */
export function MonthWindowSelector({
  tier,
  months,
  onChange,
  dark,
}: {
  tier: DataTier;
  months: number;
  onChange: (months: number) => void;
  dark?: boolean;
}) {
  const { t } = useLocale();
  const openLead = useOpenLead();
  const maxMonths = TIER_MAX_MONTHS[tier];
  return (
    <div
      role="group"
      aria-label={t("data.filterTime")}
      className={`inline-flex overflow-hidden rounded-md border ${
        dark ? "border-neutral-700 bg-neutral-900" : "border-gray-300 bg-white"
      }`}
    >
      {MONTH_OPTIONS.map((m) => {
        const locked = m > maxMonths;
        const active = months === m && !locked;
        const label = t(MONTH_LABEL_KEYS[m as keyof typeof MONTH_LABEL_KEYS]);
        const description = `${label}${locked ? ` (${t("data.locked")})` : ""}`;
        return (
          <button
            key={m}
            type="button"
            aria-pressed={active}
            aria-label={description}
            title={locked ? `${description}. ${t("data.unlockCta")}` : description}
            onClick={() =>
              locked ? openLead(`data-months-${m}`) : onChange(m)
            }
            className={`flex items-center gap-1 px-2 py-1.5 text-xs whitespace-nowrap ${
              active
                ? dark
                  ? "bg-neutral-700 font-semibold text-neutral-100"
                  : "bg-gray-900 font-semibold text-white"
                : locked
                  ? dark
                    ? "border-dashed text-neutral-500 hover:bg-neutral-800 hover:text-neutral-300"
                    : "text-gray-400 hover:bg-gray-50 hover:text-gray-600"
                  : dark
                    ? "text-neutral-300 hover:bg-neutral-800"
                    : "text-gray-700 hover:bg-gray-50"
            }`}
          >
            {locked ? <LockIcon className="h-3 w-3" /> : null}
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function parseFilterValues(
  search: URLSearchParams,
  tier: DataTier,
): DataFilterValues {
  const maxMonths = TIER_MAX_MONTHS[tier];
  const rawMonths = Number(search.get("months") ?? "");
  const months =
    MONTH_OPTIONS.includes(rawMonths) && rawMonths <= maxMonths
      ? rawMonths
      : 1;
  return {
    months,
    region: search.get("region") ?? "",
    // Lọc theo loại địa điểm cùng quyền với breakdown by=venue_type (lead
    // trở lên) — BE trả 403 cho khách, nên khách bỏ qua ?venue_type=.
    venue_type: tier === "guest" ? "" : (search.get("venue_type") ?? ""),
    province: search.get("province") ?? "",
    // Loại hình văn hóa mở cho mọi tầng (kể cả guest); slug lạ → bỏ.
    culture_type: isCultureType(search.get("culture_type") ?? "")
      ? (search.get("culture_type") as string)
      : "",
    // Loại hình giao thông mở cho mọi tầng; slug lạ -> bỏ.
    transport_type: isTransportType(search.get("transport_type") ?? "")
      ? (search.get("transport_type") as string)
      : "",
  };
}

/** Query string đồng bộ URL /data và /data/embed (?months=&region=&venue_type=&province=&culture_type=&transport_type=; months=1 là mặc định nên bỏ qua). */
export function filterSearchParams(values: DataFilterValues): string {
  const next = new URLSearchParams();
  if (values.months !== 1) next.set("months", String(values.months));
  if (values.region) next.set("region", values.region);
  if (values.venue_type) next.set("venue_type", values.venue_type);
  if (values.province) next.set("province", values.province);
  if (values.culture_type) next.set("culture_type", values.culture_type);
  if (values.transport_type) next.set("transport_type", values.transport_type);
  return next.toString();
}

/** Khoảng ngày của kỳ tháng lịch: from = ngày 1 của tháng cách đây
    months-1 tháng, to = hôm nay (UTC, khớp cách cắt ISO hiện tại). */
export function filterQuery(values: DataFilterValues): {
  from: string;
  to: string;
} {
  const now = new Date();
  const to = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const from = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (values.months - 1), 1),
  );
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { from: iso(from), to: iso(to) };
}

export default function DataFilters({
  meta,
  tier,
  values,
}: {
  meta: MetaResponse | null;
  tier: DataTier;
  values: DataFilterValues;
}) {
  const { t } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const set = (patch: Partial<DataFilterValues>) => {
    const next = new URLSearchParams(searchParams.toString());
    const merged: DataFilterValues = { ...values, ...patch };
    // Một param duy nhất: province=<mã> cho tỉnh, culture=<QID> cho
    // văn hóa. Link cũ selected= được gộp tại đây và không ghi lại.
    const legacyRaw = next.get("selected");
    const legacyDash = legacyRaw?.indexOf("-") ?? -1;
    const legacyKind =
      legacyRaw && legacyDash > 0 ? legacyRaw.slice(0, legacyDash) : "";
    const legacyId =
      legacyRaw && legacyDash > 0 ? legacyRaw.slice(legacyDash + 1) : "";
    if (legacyKind === "province" && legacyId && !("province" in patch)) {
      merged.province = legacyId;
      next.delete("culture");
    } else if (legacyKind === "culture" && legacyId) {
      next.set("culture", legacyId);
    } else if (legacyRaw && !("province" in patch)) {
      merged.province = "";
    }
    next.delete("selected");
    // Đổi miền mà không đổi tỉnh thì bỏ phạm vi tỉnh cũ (component này
    // không biết tỉnh thuộc miền nào); dashboard chính giữ tỉnh nếu
    // biết chắc thuộc miền mới.
    if (
      "region" in patch &&
      !("province" in patch) &&
      patch.region !== values.region &&
      merged.province
    ) {
      merged.province = "";
    }
    next.delete("days");
    if (merged.months !== 1) next.set("months", String(merged.months));
    else next.delete("months");
    if (merged.region) next.set("region", merged.region);
    else next.delete("region");
    if (merged.venue_type) next.set("venue_type", merged.venue_type);
    else next.delete("venue_type");
    if (merged.province) {
      next.set("province", merged.province);
      if ("province" in patch) {
        next.delete("culture");
        next.delete("transport");
      }
    } else {
      next.delete("province");
    }
    if (merged.culture_type) next.set("culture_type", merged.culture_type);
    else next.delete("culture_type");
    if (merged.transport_type) next.set("transport_type", merged.transport_type);
    else next.delete("transport_type");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const selectClass =
    "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900";
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex flex-col gap-1 text-xs font-medium text-gray-600">
        {t("data.filterTime")}
        <MonthWindowSelector
          tier={tier}
          months={values.months}
          onChange={(months) => set({ months })}
        />
      </div>
      <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
        {t("data.filterRegion")}
        <select
          value={values.region}
          onChange={(e) => set({ region: e.target.value })}
          className={selectClass}
          aria-label={t("data.filterRegion")}
        >
          <option value="">{t("data.filterAllRegions")}</option>
          {(meta?.dimensions.regions ?? []).map((r) => (
            <option key={r.code} value={r.code}>
              {r.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
        {t("data.filterVenueType")}
        <select
          value={values.venue_type}
          onChange={(e) => set({ venue_type: e.target.value })}
          className={selectClass}
          aria-label={t("data.filterVenueType")}
        >
          <option value="">{t("data.filterAllVenueTypes")}</option>
          {(meta?.dimensions.venue_types ?? []).map((v) => (
            <option key={v.code} value={v.code}>
              {v.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
        {t("data.filterProvince")}
        <select
          value={values.province}
          onChange={(e) => set({ province: e.target.value })}
          className={selectClass}
          aria-label={t("data.filterProvince")}
        >
          <option value="">{t("data.filterAllProvinces")}</option>
          {(meta?.dimensions.provinces ?? []).map((p) => (
            <option key={p.code} value={p.code}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
        {t("data.filterCultureType")}
        <select
          value={values.culture_type}
          onChange={(e) => set({ culture_type: e.target.value })}
          className={selectClass}
          aria-label={t("data.filterCultureType")}
        >
          <option value="">{t("data.filterAllCultureTypes")}</option>
          {CULTURE_TYPES.map((ct) => (
            <option key={ct} value={ct}>
              {t(CULTURE_TYPE_LABEL_KEYS[ct])}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
        {t("data.filterTransportType")}
        <select
          value={values.transport_type}
          onChange={(e) => set({ transport_type: e.target.value })}
          className={selectClass}
          aria-label={t("data.filterTransportType")}
        >
          <option value="">{t("data.filterAllTransportTypes")}</option>
          {TRANSPORT_TYPES.map((tt) => (
            <option key={tt} value={tt}>
              {t(TRANSPORT_TYPE_LABEL_KEYS[tt])}
            </option>
          ))}
        </select>
      </label>
      {(values.region || values.venue_type || values.province || values.culture_type || values.transport_type || values.months !== 1) && (
        <button
          type="button"
          onClick={() => set({ months: 1, region: "", venue_type: "", province: "", culture_type: "", transport_type: "" })}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
        >
          {t("data.filterReset")}
        </button>
      )}
    </div>
  );
}
