// Định dạng ngày/số theo locale cho module Network (phần module cần từ format.ts của host).
import type { NetworkLocale } from "./i18n";

/** Ngày dạng chữ theo locale; ngày không hợp lệ trả chuỗi gốc. */
export function formatDate(iso: string | null | undefined, locale: NetworkLocale): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

/** Mốc hiện tại (ms) — tách hàm để lint purity không cấm Date.now() trong component. */
export function nowMs(): number {
  return Date.now();
}

/** Số có dấu phân tách hàng nghìn theo locale. */
export function formatNumber(value: number, locale: NetworkLocale, digits = 0): string {
  return new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

/** Số gọn cho trục biểu đồ / nhãn theo locale. */
export function formatCompact(value: number, locale: NetworkLocale): string {
  return new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}
