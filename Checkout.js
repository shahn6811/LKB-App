import React, { useState } from "react";
import { View, Image, ScrollView, Pressable } from "react-native";
import { T, B, Field, s, clay } from "./ui";
import { money, base, units, inStock, nameOf, api } from "./store";
export function Checkout({ ctx }) {
  const {
    bag,
    adjust,
    products,
    t,
    hi,
    c,
    go,
    screen,
    user,
    account,
    busy,
    run,
    finish,
  } = ctx;
  const [address, edit] = useState({}),
    [cod, select] = useState(false),
    [quote, setQuote] = useState(""),
    [confirm, review] = useState(false),
    [offer, apply] = useState(null),
    [code, enter] = useState("");
  const lines = bag.map((l) => ({
    ...l,
    p: products.find((p) => p.id === l.id),
  }));
  const invalid = lines.some(
    (l) =>
      !l.p ||
      !l.p.options.includes(l.option) ||
      !Number.isInteger(l.qty) ||
      l.qty < 1 ||
      l.qty > 99 ||
      !inStock(
        l.p,
        l.option,
        bag.map((x) =>
          x.id === l.id && x.option === l.option ? { ...x, qty: x.qty - 1 } : x,
        ),
      ),
  );
  const subtotal = lines.reduce(
    (v, l) => v + (l.p ? l.qty * units(l.p, l.option) * l.p.price : 0),
    0,
  );
  const deal =
    offer?.subtotal === subtotal && (offer.redeem || c.features.coupons)
      ? offer
      : null;
  const total = subtotal + c.shipping - (deal?.discount || 0);
  const current = JSON.stringify([
    c.version,
    lines.map((l) => [l.id, l.option, l.qty, l.p?.price]),
    total,
  ]);
  const delivery = screen === "Checkout",
    eligible =
      c.fulfilment.limit >= total &&
      c.fulfilment.limit > 0 &&
      (!c.fulfilment.pins.length || c.fulfilment.pins.includes(address.pin));
  const ready =
    address.name?.trim() &&
    address.address?.trim() &&
    /^[6-9]\d{9}$/.test(address.phone) &&
    /^[1-9]\d{5}$/.test(address.pin) &&
    (!c.pins.length || c.pins.includes(address.pin));
  if (!bag.length)
    return (
      <View style={s.center}>
        <T style={s.heading}>{t("Your bag is empty", "आपका बैग खाली है")}</T>
        <B onPress={() => go("Shop")}>{t("Start shopping", "खरीदारी करें")}</B>
      </View>
    );
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={s.section}
        keyboardShouldPersistTaps="handled"
      >
        <T style={s.title}>
          {delivery
            ? confirm
              ? t("Review order", "ऑर्डर जाँचें")
              : t("Delivery", "डिलीवरी")
            : t("Your bag", "आपका बैग")}
        </T>
        {delivery && (
          <View style={s.card}>
            <T style={s.link}>
              {t(
                "Use fictional details. No payment or shipment.",
                "काल्पनिक जानकारी दें। भुगतान या डिलीवरी नहीं होगी।",
              )}
            </T>
            {confirm ? (
              <>
                <T>
                  {address.name} · {address.phone}
                </T>
                <T>
                  {address.address} · {address.pin}
                </T>
                <B alt onPress={() => review(false)}>
                  {t("Edit delivery", "पता बदलें")}
                </B>
                {eligible && (
                  <B alt={!cod} onPress={() => select(!cod)}>
                    {(cod ? "✓ " : "") +
                      t("Cash on delivery · test", "कैश ऑन डिलीवरी · परीक्षण")}
                  </B>
                )}
                {!cod && <T>{t("Simulated prepaid order", "परीक्षण भुगतान")}</T>}
              </>
            ) : (
              <>
                {account?.addresses?.map((a) => (
                  <B
                    alt
                    key={a.id}
                    onPress={() =>
                      edit({
                        ...a,
                        address: [a.address, a.city, a.state]
                          .filter(Boolean)
                          .join(", "),
                      })
                    }
                  >
                    {a.name + " · " + a.pin}
                  </B>
                ))}
                {[
                  ["name", t("Full name", "नाम")],
                  ["phone", t("Mobile number", "मोबाइल नंबर")],
                  ["address", t("Street, city and state", "पता, शहर और राज्य")],
                  ["pin", t("PIN code", "पिन कोड")],
                ].map(([key, label]) => (
                  <Field
                    key={key}
                    title={label}
                    value={address[key] || ""}
                    maxLength={key === "pin" ? 6 : key === "phone" ? 10 : 150}
                    keyboardType={
                      ["pin", "phone"].includes(key) ? "number-pad" : "default"
                    }
                    onChangeText={(v) => edit({ ...address, [key]: v })}
                  />
                ))}
                {!!address.pin && address.pin.length === 6 && (
                  <T style={s.small}>
                    {!c.pins.length
                      ? t("Format check only in preview", "केवल प्रारूप जाँच")
                      : c.pins.includes(address.pin)
                        ? t("In delivery area", "सेवा उपलब्ध")
                        : t("Outside delivery area", "सेवा उपलब्ध नहीं")}
                  </T>
                )}
              </>
            )}
          </View>
        )}
        {lines.map((l) => (
          <View key={l.id + "-" + l.option} style={s.row}>
            {l.p && (
              <Image
                source={{ uri: base + l.p.image }}
                style={[s.img, { width: 76, height: 98 }]}
              />
            )}
            <View style={{ flex: 1, gap: 3 }}>
              <T style={s.price}>{l.p ? nameOf(l.p, hi) : l.id}</T>
              <T>
                {l.option}
                {l.p?.fabric ? " m" : ""} × {l.qty} ·{" "}
                {l.p ? money(l.qty * units(l.p, l.option) * l.p.price) : "—"}
              </T>
              {!delivery && (
                <View style={s.row}>
                  <B alt label="Decrease" onPress={() => adjust(l, -1)}>
                    −
                  </B>
                  <B
                    alt
                    label="Increase"
                    disabled={!inStock(l.p, l.option, bag) || l.qty >= 99}
                    onPress={() => adjust(l, 1)}
                  >
                    ＋
                  </B>
                </View>
              )}
            </View>
          </View>
        ))}
        {!delivery && c.features.coupons && !deal && (
          <>
            <Field
              title={t("Coupon", "कूपन")}
              value={code}
              onChangeText={enter}
            />
            <B
              alt
              disabled={busy}
              onPress={() =>
                run(async () =>
                  apply({
                    ...(await api("coupon", { code, subtotal })),
                    subtotal,
                    code,
                  }),
                )
              }
            >
              {t("Apply", "लागू करें")}
            </B>
          </>
        )}
        {!delivery && !deal && account?.points > 0 && subtotal > 1 && (
          <B
            alt
            onPress={() =>
              apply({
                subtotal,
                redeem: true,
                discount: Math.min(account.points, Math.floor(subtotal - 1)),
              })
            }
          >
            {t("Use reward points", "अंक इस्तेमाल करें")}
          </B>
        )}
        {deal && (
          <B alt onPress={() => apply(null)}>
            {t("Remove discount", "छूट हटाएँ") + " · −" + money(deal.discount)}
          </B>
        )}
        <View style={s.between}>
          <T>{t("Delivery", "डिलीवरी")}</T>
          <T>{money(c.shipping)}</T>
        </View>
        {(invalid || c.paused || (confirm && quote !== current)) && (
          <T style={s.link}>
            {t(
              "Checkout paused or items changed. Check your bag.",
              "बैग जाँचें। ऑर्डर अभी उपलब्ध नहीं है।",
            )}
          </T>
        )}
      </ScrollView>
      <View style={s.bar}>
        <View style={s.between}>
          <T style={s.price}>{t("Total", "कुल")}</T>
          <T style={s.price}>{money(total)}</T>
        </View>
        <B
          testID="checkout"
          disabled={
            busy ||
            invalid ||
            c.paused ||
            (delivery && (!ready || (confirm && quote !== current)))
          }
          onPress={() => {
            if (!delivery)
              return go(
                !user && !c.features.guestCheckout ? "Account" : "Checkout",
              );
            if (!confirm) {
              setQuote(current);
              return review(true);
            }
            run(async () => {
              const result = await api("orders", {
                name: address.name.trim(),
                address: address.address.trim(),
                phone: address.phone,
                pin: address.pin,
                items: lines.map(({ id, option, qty, p }) => ({
                  id,
                  option,
                  qty,
                  price: p.price,
                })),
                coupon: deal?.code || "",
                discount: deal?.discount || 0,
                redeem: !!deal?.redeem,
                accountId: user?.id || null,
                lang: hi ? "hi" : "en",
                shipping: c.shipping,
                result: cod && eligible ? "cod" : "success",
                fromCart: true,
              });
              await finish(result);
            });
          }}
        >
          {!delivery
            ? t("Checkout", "चेकआउट")
            : confirm
              ? t("Place test order", "टेस्ट ऑर्डर करें")
              : t("Continue to review", "आगे बढ़ें")}
        </B>
      </View>
    </View>
  );
}
