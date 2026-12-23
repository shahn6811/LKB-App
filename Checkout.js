import React, { useState } from "react";
import { View, Image, ScrollView, Pressable, Switch } from "react-native";
import { randomUUID } from "expo-crypto";
import { T, B, Badge, EmptyState, Field, s, green, clay, line, muted, okBg } from "./ui";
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
  const [address, edit] = useState(() => ({
      name: user?.name || "",
      phone: user?.phone || "",
      email: user?.email || "",
    })),
    [cod, select] = useState(false),
    [pickup, setPickup] = useState(false),
    [note, setNote] = useState(""),
    [waOptIn, setWaOptIn] = useState(true),
    [quote, setQuote] = useState(""),
    [confirm, review] = useState(false),
    [accepted, setAccepted] = useState(false),
    [requestId, setRequestId] = useState(""),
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
  const ship = pickup ? 0 : c.shipping;
  const total = subtotal + ship - (deal?.discount || 0);
  const current = JSON.stringify([
    c.version,
    pickup,
    lines.map((l) => [l.id, l.option, l.qty, l.p?.price]),
    total,
  ]);
  const online = c.mode !== "demo",
    delivery = screen === "Checkout",
    eligible =
      c.fulfilment.limit >= total &&
      c.fulfilment.limit > 0 &&
      (pickup ||
        !c.fulfilment.pins.length ||
        c.fulfilment.pins.includes(address.pin)) &&
      (!online || !!user?.email || !!user?.phone);
  const ready =
    address.name?.trim() &&
    /^[6-9]\d{9}$/.test(address.phone) &&
    (pickup ||
      (address.address?.trim() &&
        /^[1-9]\d{5}$/.test(address.pin) &&
        (!c.pins.length || c.pins.includes(address.pin)))) &&
    (!online ||
      (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email?.trim() || "") &&
        (pickup || (address.city?.trim() && address.state?.trim()))));
  if (!bag.length)
    return (
      <View style={[s.center, { alignItems: "stretch" }]}>
        <EmptyState
          icon="Bag"
          title={t("Your bag is empty", "आपका बैग खाली है")}
          body={t(
            "Explore our unstitched fabrics and ready-made linen pieces.",
            "हमारे लिनन कपड़े और रेडीमेड परिधान देखें।",
          )}
          action={t("Start shopping", "खरीदारी करें")}
          onAction={() => go("Shop")}
        />
      </View>
    );
  const stepIndex = !delivery ? 0 : !confirm ? 1 : 2;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={s.section}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[s.row, { gap: 6 }]}>
          {[t("Bag", "बैग"), t("Delivery", "डिलीवरी"), t("Review", "जाँचें")].map(
            (label, i) => (
              <View key={label} style={{ flex: 1, gap: 5 }}>
                <View
                  style={{
                    height: 3,
                    borderRadius: 2,
                    backgroundColor: i <= stepIndex ? green : line,
                  }}
                />
                <T
                  style={{
                    fontFamily: i === stepIndex ? "Bold" : "Sans",
                    fontSize: 12,
                    color: i <= stepIndex ? green : muted,
                  }}
                >
                  {i + 1} · {label}
                </T>
              </View>
            ),
          )}
        </View>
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
              {online
                ? c.mode === "test"
                  ? t(
                      "Test payment mode · Use Razorpay test details.",
                      "टेस्ट भुगतान मोड · परीक्षण विवरण का उपयोग करें।",
                    )
                  : t(
                      "Review your delivery details before payment.",
                      "भुगतान से पहले डिलीवरी विवरण जाँचें।",
                    )
                : t(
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
                  {pickup
                    ? t("Store pickup", "दुकान से लें") +
                      (c.location ? " — " + c.location : "")
                    : [address.address, address.city, address.state, address.pin]
                        .filter(Boolean)
                        .join(", ")}
                </T>
                {!!note.trim() && (
                  <T style={s.small}>
                    {t("Note: ", "नोट: ")}
                    {note.trim()}
                  </T>
                )}
                {online && !!address.email && <T>{address.email}</T>}
                <B
                  alt
                  onPress={() => {
                    review(false);
                    setAccepted(false);
                    setRequestId("");
                  }}
                >
                  {t("Edit delivery", "पता बदलें")}
                </B>
                <View style={{ gap: 8 }}>
                  <T style={s.fieldLabel}>
                    {t("Payment method", "भुगतान का तरीका")}
                  </T>
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: !cod }}
                    onPress={() => select(false)}
                    style={[
                      s.card,
                      {
                        padding: 13,
                        gap: 4,
                        borderColor: !cod ? green : line,
                        borderWidth: !cod ? 1.5 : 1,
                        backgroundColor: !cod ? okBg : "#fffefa",
                      },
                    ]}
                  >
                    <View style={s.between}>
                      <T style={s.price}>
                        {online
                          ? t("Pay online (UPI / Card)", "ऑनलाइन भुगतान (UPI / कार्ड)")
                          : t("Simulated prepaid order", "परीक्षण भुगतान")}
                      </T>
                      <Badge tone="ok">{t("Recommended", "सर्वोत्तम")}</Badge>
                    </View>
                    <T style={s.small}>
                      {online
                        ? t(
                            "Fastest dispatch · Secured by Razorpay",
                            "सबसे तेज़ डिस्पैच · रेज़रपे द्वारा सुरक्षित",
                          )
                        : t("No real payment is charged.", "कोई असली भुगतान नहीं।")}
                    </T>
                  </Pressable>
                  {eligible && (
                    <Pressable
                      accessibilityRole="radio"
                      accessibilityState={{ checked: cod }}
                      onPress={() => select(true)}
                      style={[
                        s.card,
                        {
                          padding: 13,
                          gap: 4,
                          borderColor: cod ? green : line,
                          borderWidth: cod ? 1.5 : 1,
                          backgroundColor: cod ? okBg : "#fffefa",
                        },
                      ]}
                    >
                      <T style={s.price}>
                        {pickup
                          ? online
                            ? t("Pay at shop counter", "दुकान पर भुगतान")
                            : t("Pay at counter · test", "दुकान पर भुगतान · परीक्षण")
                          : online
                            ? t("Cash on delivery", "कैश ऑन डिलीवरी")
                            : t("Cash on delivery · test", "कैश ऑन डिलीवरी · परीक्षण")}
                      </T>
                      <T style={s.small}>
                        {pickup
                          ? t(
                              "Pay cash or UPI when you pick up your order.",
                              "ऑर्डर लेते समय दुकान पर नकद या UPI भुगतान करें।",
                            )
                          : t(
                              "Pay cash when your parcel arrives. Subject to confirmation.",
                              "पार्सल मिलने पर नकद भुगतान।",
                            )}
                      </T>
                    </Pressable>
                  )}
                </View>
                {online && c.whatsappAlerts && (
                  <View style={s.between}>
                    <T style={[s.small, { flex: 1 }]}>
                      {t(
                        "Send order updates on WhatsApp",
                        "WhatsApp पर ऑर्डर अपडेट भेजें",
                      )}
                    </T>
                    <Switch value={waOptIn} onValueChange={setWaOptIn} />
                  </View>
                )}
                {online && (
                  <B alt={!accepted} onPress={() => setAccepted(!accepted)}>
                    {(accepted ? "✓ " : "") +
                      t(
                        "I accept the shop terms & policies",
                        "मैं दुकान की शर्तों और नीतियों को स्वीकार करता हूँ",
                      )}
                  </B>
                )}
              </>
            ) : (
              <>
                <View style={s.row}>
                  <B
                    alt={pickup}
                    selected={!pickup}
                    style={{ flex: 1, minHeight: 44 }}
                    onPress={() => setPickup(false)}
                  >
                    {t("Home delivery", "होम डिलीवरी")}
                  </B>
                  <B
                    alt={!pickup}
                    selected={pickup}
                    style={{ flex: 1, minHeight: 44 }}
                    onPress={() => setPickup(true)}
                  >
                    {t("Store pickup · Free", "दुकान से लें · मुफ़्त")}
                  </B>
                </View>
                {pickup && (
                  <View
                    style={{
                      backgroundColor: okBg,
                      borderRadius: 12,
                      padding: 12,
                      gap: 2,
                    }}
                  >
                    <T style={[s.small, { color: green, fontFamily: "Bold" }]}>
                      {c.location || c.brand}
                    </T>
                    {!!c.hours && <T style={s.small}>{c.hours}</T>}
                    <T style={s.small}>
                      {t(
                        "No delivery charge. We'll notify you when your order is ready at the counter.",
                        "कोई डिलीवरी शुल्क नहीं। ऑर्डर तैयार होने पर हम बताएँगे।",
                      )}
                    </T>
                  </View>
                )}
                {!pickup &&
                  account?.addresses?.map((a) => (
                    <B
                      alt
                      key={a.id}
                      onPress={() =>
                        edit({
                          ...a,
                          email: address.email || user?.email || "",
                          address: online
                            ? a.address || ""
                            : [a.address, a.city, a.state]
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
                  ...(online ? [["email", t("Email", "ईमेल")]] : []),
                  ...(!pickup
                    ? [
                        [
                          "address",
                          online
                            ? t("Delivery street address", "डिलीवरी पता")
                            : t("Street, city and state", "पता, शहर और राज्य"),
                        ],
                        ...(online
                          ? [
                              ["city", t("City", "शहर")],
                              ["state", t("State", "राज्य")],
                            ]
                          : []),
                        ["pin", t("PIN code", "पिन कोड")],
                      ]
                    : []),
                ].map(([key, label]) => (
                  <Field
                    key={key}
                    title={label}
                    value={address[key] || ""}
                    maxLength={key === "pin" ? 6 : key === "phone" ? 10 : 150}
                    autoCapitalize={key === "email" ? "none" : "sentences"}
                    autoComplete={
                      {
                        name: "name",
                        phone: "tel",
                        email: "email",
                        address: "street-address",
                        pin: "postal-code",
                      }[key]
                    }
                    returnKeyType={key === "pin" ? "done" : "next"}
                    keyboardType={
                      ["pin", "phone"].includes(key)
                        ? "number-pad"
                        : key === "email"
                          ? "email-address"
                          : "default"
                    }
                    onChangeText={(v) => edit({ ...address, [key]: v })}
                  />
                ))}
                {!!address.phone &&
                  address.phone.length === 10 &&
                  !/^[6-9]\d{9}$/.test(address.phone) && (
                    <T style={s.small}>
                      {t(
                        "Enter a valid 10-digit Indian mobile number.",
                        "सही 10 अंकों का मोबाइल नंबर डालें।",
                      )}
                    </T>
                  )}
                {online &&
                  !!address.email?.trim() &&
                  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email.trim()) && (
                    <T style={s.small}>
                      {t("Enter a valid email address.", "सही ईमेल पता डालें।")}
                    </T>
                  )}
                {!pickup && !!address.pin && address.pin.length === 6 && (
                  <T style={s.small}>
                    {!c.pins.length
                      ? online
                        ? t("Delivery PIN valid", "पिन कोड मान्य")
                        : t("Format check only in preview", "केवल प्रारूप जाँच")
                      : c.pins.includes(address.pin)
                        ? t("In delivery area", "सेवा उपलब्ध")
                        : t("Outside delivery area", "सेवा उपलब्ध नहीं")}
                  </T>
                )}
                <Field
                  title={t("Order note (optional)", "ऑर्डर नोट (वैकल्पिक)")}
                  placeholder={t(
                    "e.g., cut into 2 pieces of 2.5 m",
                    "जैसे: 2.5 मीटर के 2 टुकड़े काट दें",
                  )}
                  value={note}
                  maxLength={200}
                  onChangeText={setNote}
                />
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
              disabled={busy || !code.trim()}
              onPress={() =>
                run(async () => {
                  const clean = code.trim().toUpperCase();
                  apply({
                    ...(await api("coupon", { code: clean, subtotal })),
                    subtotal,
                    code: clean,
                  });
                })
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
          <T>{t("Subtotal", "उप-योग")}</T>
          <T>{money(subtotal)}</T>
        </View>
                <View style={s.between}>
                  <T>{pickup ? t("Store pickup", "दुकान से लें") : t("Delivery", "डिलीवरी")}</T>
                  <T>{pickup ? t("Free", "मुफ़्त") : money(c.shipping)}</T>
                </View>
                {c.fulfilment.days > 0 && (
                  <T style={s.small}>
                    {t(
                      `${c.fulfilment.days}-day return & exchange window after delivery.`,
                      `डिलीवरी के बाद ${c.fulfilment.days} दिन की वापसी/बदलाव सुविधा।`,
                    )}
                  </T>
                )}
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
            (delivery &&
              (!ready || (confirm && (quote !== current || (online && !accepted)))))
          }
          onPress={() => {
            if (!delivery)
              return go(
                !user && !c.features.guestCheckout ? "Account" : "Checkout",
              );
            if (!confirm) {
              setQuote(current);
              if (online) setRequestId(randomUUID());
              return review(true);
            }
            run(async () => {
              const reqId = online ? requestId || randomUUID() : undefined;
              if (online && !requestId) setRequestId(reqId);
              const result = await api("orders", {
                name: address.name.trim(),
                address: pickup ? "" : address.address.trim(),
                phone: address.phone,
                pin: pickup ? "" : address.pin,
                pickup,
                ...(note.trim() ? { note: note.trim() } : {}),
                ...(online
                  ? {
                      email: address.email.trim(),
                      city: pickup ? "" : address.city.trim(),
                      state: pickup ? "" : address.state.trim(),
                      requestId: reqId,
                      termsVersion: c.version,
                      acceptTerms: accepted ? "yes" : "no",
                    }
                  : {}),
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
                shipping: ship,
                result: cod && eligible ? "cod" : "success",
                whatsappOptIn: online && c.whatsappAlerts && waOptIn ? "yes" : "",
                fromCart: true,
              });
              await finish({ ...result, requestId: reqId });
            });
          }}
        >
          {!delivery
            ? t("Checkout", "चेकआउट")
            : confirm
              ? online
                ? cod && eligible
                  ? t("Place COD order", "COD ऑर्डर करें")
                  : t("Pay with Razorpay", "रेज़रपे से भुगतान करें")
                : t("Place test order", "टेस्ट ऑर्डर करें")
              : t("Continue to review", "आगे बढ़ें")}
        </B>
      </View>
    </View>
  );
}
