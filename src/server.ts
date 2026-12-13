// BFF factory cho Data API v1 — host tạo route handler 3 dòng re-export (phương án D, 2026-12-13).
import { cookies } from "next/headers";

export interface DataProxyOptions {
  /** Địa chỉ BE Data API phía server (env BACKEND_URL của host, không lộ browser). */
  backendUrl: string;
  /** Tên cookie phiên httpOnly của host (vd "awing_session"); bỏ qua nếu guest-only. */
  sessionCookie?: string;
  /** Số hop proxy tin cậy khi lấy IP client từ XFF (mặc định đọc env TRUSTED_PROXY_HOPS, fallback 1). */
  trustedProxyHops?: number;
}

const ALLOWED_RESOURCES = new Set([
  "meta",
  "snapshot",
  "timeseries",
  "breakdown",
  "etl",
  "partners",
  "provinces",
  "culture-points",
  "transport-points",
]);
// Mỗi segment chỉ chữ/số/-/_ — Next đã decode params nên chặn path traversal thoát allowlist.
const SAFE_SEGMENT = /^[A-Za-z0-9_-]+$/;

/** IP client từ XFF theo hop tin cậy — không chuyển XFF client tự khai (service call nội bộ). */
function forwardedClientIp(request: Request, hops: number): string | null {
  if (hops === 0) return null;
  const xff = request.headers.get("x-forwarded-for");
  if (!xff) return null;
  const chain = xff
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (chain.length === 0) return null;
  const ip = chain[Math.max(0, chain.length - hops)];
  return /^[0-9a-fA-F:.]{2,45}$/.test(ip) ? ip : null;
}

/**
 * Tạo GET handler proxy /v1/* sang BE: allowlist resource, gắn Bearer từ
 * Authorization client gửi (lead token) hoặc cookie phiên phía server,
 * ghi đè XFF, no-store. Hành vi giữ nguyên route /api/data của host gốc.
 */
export function createDataProxyHandler(options: DataProxyOptions) {
  const backendUrl = options.backendUrl?.replace(/\/$/, "") ?? "";
  const hops =
    options.trustedProxyHops ??
    (() => {
      const n = Number.parseInt(process.env.TRUSTED_PROXY_HOPS ?? "1", 10);
      return Number.isFinite(n) && n >= 0 ? n : 1;
    })();

  return async function GET(
    request: Request,
    context: { params: Promise<{ path: string[] }> },
  ): Promise<Response> {
    if (!backendUrl) {
      return new Response(
        JSON.stringify({
          error: { code: "backend_unconfigured", message: "Backend chưa cấu hình" },
        }),
        { status: 503, headers: { "content-type": "application/json" } },
      );
    }
    const { path } = await context.params;
    if (
      path.length < 2 ||
      path.length > 3 ||
      path[0] !== "v1" ||
      !ALLOWED_RESOURCES.has(path[1]) ||
      !path.every((seg) => SAFE_SEGMENT.test(seg))
    ) {
      return new Response(
        JSON.stringify({
          error: { code: "not_found", message: "Không tìm thấy" },
        }),
        { status: 404, headers: { "content-type": "application/json" } },
      );
    }
    const url = new URL(request.url);
    const target = `${backendUrl}/${path.map((seg) => encodeURIComponent(seg)).join("/")}${url.search}`;
    const headers = new Headers();
    headers.set("accept", "application/json");
    // Lead token client gửi thắng cookie phiên (client chỉ gửi khi không có session hợp lệ).
    const auth = request.headers.get("authorization");
    if (auth) {
      headers.set("authorization", auth);
    } else if (options.sessionCookie) {
      const store = await cookies();
      const token = store.get(options.sessionCookie)?.value;
      if (token) headers.set("authorization", `Bearer ${token}`);
    }
    const clientIp = forwardedClientIp(request, hops);
    if (clientIp) headers.set("x-forwarded-for", clientIp);
    let res: Response;
    try {
      res = await fetch(target, { headers, cache: "no-store" });
    } catch {
      return new Response(
        JSON.stringify({
          error: { code: "backend_unavailable", message: "Không kết nối được backend" },
        }),
        { status: 502, headers: { "content-type": "application/json" } },
      );
    }
    const body = await res.text();
    return new Response(body, {
      status: res.status,
      headers: {
        "content-type": res.headers.get("content-type") ?? "application/json",
        "cache-control": "no-store",
      },
    });
  };
}
