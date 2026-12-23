import { Platform } from "react-native";
export const base =
  Platform.OS === "web"
    ? ""
    : (process.env.EXPO_PUBLIC_STORE_URL || "").replace(/\/+$/, "");
export async function api(path, data, extraHeaders = {}) {
  if (Platform.OS !== "web" && !base) {
    throw Error("Missing EXPO_PUBLIC_STORE_URL in this build.");
  }
  const isPost = data !== undefined;
  const maxAttempts = isPost ? 1 : 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 75000);
    try {
      const response = await fetch(base + "/api/" + path, {
        credentials: "include",
        method: isPost ? "POST" : "GET",
        headers: {
          ...(isPost ? { "Content-Type": "application/json" } : {}),
          ...(isPost && base ? { Origin: base } : {}),
          ...extraHeaders,
        },
        body: isPost ? JSON.stringify(data) : undefined,
        signal: controller.signal,
      });
      const reqId = response.headers.get("x-request-id");
      const ref = reqId ? ` (ref: ${reqId.slice(0, 8)})` : "";
      if (response.status === 401)
        throw Object.assign(Error("Sign in again."), { expired: true });
      if (!isPost && [502, 503].includes(response.status) && attempt < maxAttempts) {
        clearTimeout(timer);
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }
      const value = await response.json().catch((e) => {
        if (controller.signal.aborted) throw e;
        throw Error(
          response.status === 404
            ? "Check your order ID."
            : `Store unavailable (HTTP ${response.status})${ref}. Check your connection or try again in a moment.`,
        );
      });
      if (!response.ok || value.error)
        throw Error(
          (value.error || `Request failed (HTTP ${response.status})`) +
            (response.status >= 500 ? ref : ""),
        );
      return value;
    } catch (error) {
      if (controller.signal.aborted) {
        throw Error(
          "Request timed out. The server may still be waking up—try again.",
        );
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
}
export const money = (v) =>
  "₹" + Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const units = (p, o) => (p.fabric ? Number(o) : 1);
export const inStock = (p, o, bag = []) =>
  p?.options?.includes(o) &&
  p.stock[p.fabric ? "roll" : o] >=
    units(p, o) +
      bag
        .filter((l) => l.id === p.id && (p.fabric || l.option === o))
        .reduce((sum, l) => sum + l.qty * units(p, l.option), 0);
export const nameOf = (p, hi) =>
  hi && p.hindi?.name
    ? p.hindi.name
    : p.id === "LKB2013" && p.fabric && p.name === "Linen Kurta White"
      ? hi
        ? "सफेद लिनन कपड़ा"
        : "White linen fabric"
      : p.name;
export const status = {
  pending: "Awaiting payment",
  failed: "Payment failed",
  expired: "Expired",
  submitting: "Booking shipment",
  delivered: "Delivered",
  "cod-due": "Cash on delivery",
  "cod-review": "COD under review",
  "test-paid": "Test order placed",
  packed: "Packed",
  shipped: "Shipped",
  cancelled: "Cancelled",
  refunding: "Refunding",
  refunded: "Refunded",
  "test-refunded": "Refunded",
  "refund-review": "Refund review",
  "refund-failed": "Refund failed",
  paid: "Paid",
};
