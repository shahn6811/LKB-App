import { Platform } from "react-native";
export const base =
  Platform.OS === "web" ? "" : process.env.EXPO_PUBLIC_STORE_URL;
export async function api(path, data) {
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(base + "/api/" + path, {
      credentials: "include",
      method: data ? "POST" : "GET",
      headers: {
        ...(data ? { "Content-Type": "application/json" } : {}),
        ...(base ? { Origin: base } : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
      signal: controller.signal,
    });
    const value = await response.json().catch(() => {
      throw Error(
        response.status === 404
          ? "Check your order ID."
          : "Store unavailable. Check Tailscale and the Windows preview.",
      );
    });
    if (!response.ok || value.error)
      throw Error(value.error || "Request failed");
    return value;
  } finally {
    clearTimeout(timer);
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
  delivered: "Delivered",
  "cod-due": "Cash on delivery",
  "test-paid": "Test order placed",
  packed: "Packed",
  shipped: "Shipped",
  cancelled: "Cancelled",
  "test-refunded": "Refunded",
  paid: "Paid",
};
