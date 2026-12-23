import React, { useState } from "react";
import { View, ScrollView, Linking, Switch, Platform } from "react-native";
import { B, T, s, Field } from "./ui";
import { api, money, status } from "./store";
import { QuickLogin, Device, remember, device, forget } from "./Device";
export function Account({ ctx }) {
  const [saveLogin, setSave] = useState(false);
  const {
    user,
    account: a,
    act,
    go,
    t,
    hi,
    busy,
    run,
    track,
    c,
    screen,
    refresh,
    refreshing,
  } = ctx;
  const [step, set] = useState(c.features.emailLogin ? "email" : "login"),
    [v, edit] = useState({}),
    [id, ref] = useState("");
  const field = (k, l, opts = {}) => (
    <Field
      key={k}
      title={l}
      value={v[k] || ""}
      onChangeText={(x) => edit({ ...v, [k]: x })}
      autoCapitalize="none"
      {...opts}
    />
  );
  const mode = (k) => {
    edit({});
    set(k);
  };
  const orders = a?.orders || [];
  return (
    <ScrollView
      contentContainerStyle={s.section}
      keyboardShouldPersistTaps="handled"
    >
      <T style={s.title}>
        {screen === "Updates"
          ? t("Order updates", "ऑर्डर अपडेट")
          : user
            ? user.username
            : t("Welcome", "स्वागत है")}
      </T>
      {!user && screen !== "Updates" && (
        <View style={s.card}>
          {step === "email" || step === "code" ? (
            <>
              <T>
                {c.mode === "demo"
                  ? t(
                      "One email for sign-in and signup. Codes appear in the private test mailbox on Windows.",
                      "ईमेल से लॉगिन या नया खाता। कोड Windows के निजी मेलबॉक्स में मिलेगा।",
                    )
                  : t(
                      "Enter your email to receive a 6-digit sign-in code.",
                      "6 अंकों का लॉगिन कोड पाने के लिए ईमेल दर्ज करें।",
                    )}
              </T>
              {field("email", t("Email address", "ईमेल"), {
                keyboardType: "email-address",
                editable: step !== "code",
              })}
              {step === "code" &&
                field("code", t("6-digit code", "6 अंकों का कोड"), {
                  keyboardType: "number-pad",
                  maxLength: 6,
                  autoComplete: "one-time-code",
                })}
              <B
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    if (step === "email") {
                      await api("member", {
                        action: "otpStart",
                        email: v.email,
                        lang: hi ? "hi" : "en",
                      });
                      set("code");
                    } else await act("otpFinish", v);
                  })
                }
              >
                {step === "email"
                  ? t("Continue with email", "कोड भेजें")
                  : t("Verify and sign in", "लॉगिन करें")}
              </B>
              {step === "code" && (
                <B alt onPress={() => mode("email")}>
                  {t("Change email", "ईमेल बदलें")}
                </B>
              )}
              <B alt onPress={() => mode("login")}>
                {t("Use password", "पासवर्ड से लॉगिन")}
              </B>
            </>
          ) : (
            <>
              {field("username", t("Username", "उपयोगकर्ता नाम"))}
              {field(
                "password",
                t("Password · 12+ characters", "पासवर्ड · 12 अक्षर"),
                { secureTextEntry: true },
              )}
              {step === "register" &&
                field(
                  "referral",
                  t("Referral username (optional)", "रेफरल नाम (वैकल्पिक)"),
                )}
              <QuickLogin
                run={run}
                login={(x) => act("login", x)}
                save={saveLogin}
                setSave={setSave}
              />
              <B
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    await act(step, v);
                    if (saveLogin)
                      await remember({
                        username: v.username,
                        password: v.password,
                      });
                  })
                }
              >
                {step === "register"
                  ? t("Create account", "खाता बनाएँ")
                  : t("Sign in", "लॉगिन")}
              </B>
              <B
                alt
                onPress={() => mode(step === "register" ? "login" : "register")}
              >
                {step === "register"
                  ? t("Use existing account", "लॉगिन")
                  : t("Create account", "खाता बनाएँ")}
              </B>
              {c.features.emailLogin && (
                <B alt onPress={() => mode("email")}>
                  {t("Use email code", "ईमेल कोड")}
                </B>
              )}
            </>
          )}
        </View>
      )}
      {user && screen !== "Updates" && (
        <View style={s.card}>
          <T>
            {user.email || user.username} · {a.points} {t("points", "अंक")}
          </T>
          {!!user.email && (
            <View style={s.between}>
              <T style={{ flex: 1 }}>
                {t("Saved bag email reminders", "बैग ईमेल रिमाइंडर")}
              </T>
              <Switch
                disabled={busy}
                value={a.cartMail}
                onValueChange={(enabled) =>
                  run(() =>
                    act("cartMail", {
                      enabled,
                      accountId: user.id,
                      lang: hi ? "hi" : "en",
                    }),
                  )
                }
              />
            </View>
          )}
          <B
            alt
            disabled={busy}
            onPress={() =>
              run(async () => {
                await act("logout", { device: await device() });
                await forget();
                mode(c.features.emailLogin ? "email" : "login");
              })
            }
          >
            {t("Sign out", "लॉग आउट")}
          </B>
        </View>
      )}
      {user && (
        <>
          <View style={s.between}>
            <T style={s.heading}>{t("My orders", "मेरे ऑर्डर")}</T>
            <B alt disabled={refreshing} onPress={refresh}>
              {t("Refresh", "रीफ़्रेश")}
            </B>
          </View>
          {orders.length === 0 && <T>{t("No orders yet", "कोई ऑर्डर नहीं")}</T>}
          {orders.map((o) => (
            <B key={o.id} alt onPress={() => track(o.id)}>
              <View style={{ width: "100%" }}>
                <View style={s.between}>
                  <T style={s.price}>{money(o.total)}</T>
                  <T>{status[o.status] || o.status}</T>
                </View>
                <T style={s.small}>
                  {o.id.slice(0, 8)} ·{" "}
                  {new Date(o.date).toLocaleDateString("en-IN")}
                </T>
                {o.cases.map((x, i) => (
                  <T key={i}>
                    {[x.kind, x.state, x.pickup, x.payout, x.note]
                      .filter(Boolean)
                      .join(" · ")}
                  </T>
                ))}
              </View>
            </B>
          ))}
        </>
      )}
      <View style={s.card}>
        <Field
          title={t("Order ID", "ऑर्डर आईडी")}
          value={id}
          autoCapitalize="none"
          onChangeText={ref}
        />
        <B alt disabled={!id.trim()} onPress={() => track(id.trim())}>
          {t("Track order", "ऑर्डर देखें")}
        </B>
      </View>
      {user && screen === "Account" && <Device run={run} hi={hi} />}
      <T style={s.heading}>{t("Visit our shop", "हमारी दुकान")}</T>
      <T>{c.location}</T>
      {[
        [c.phone, "tel:" + c.phone],
        [c.supportEmail, "mailto:" + c.supportEmail],
        [c.features.showMap && c.mapUrl && "Google Maps", c.mapUrl],
      ].map(([label, url]) =>
        label ? (
          <B alt key={url} onPress={() => run(() => Linking.openURL(url))}>
            {label}
          </B>
        ) : null,
      )}
      <T style={s.small}>
        {(hi && c.hindiPolicies) || c.policies || c.contact}
      </T>
    </ScrollView>
  );
}

export function Receipt({ ctx, o }) {
  const { t, track, user, account, act, run, busy, go, products, c } = ctx;
  const [reason, edit] = useState(""),
    [rating, rate] = useState(5),
    [review, write] = useState(""),
    [target, pick] = useState(null);
  const own = account?.orders?.find((x) => x.id === o.id),
    cancel = ["paid", "test-paid", "packed", "cod-due", "cod-review"].includes(
      o.status,
    ),
    delivered = o.status === "delivered";
  return (
    <ScrollView
      contentContainerStyle={s.section}
      keyboardShouldPersistTaps="handled"
    >
      <T style={s.label}>
        {c?.mode === "live"
          ? t("Order", "ऑर्डर")
          : t("Private test order", "निजी टेस्ट ऑर्डर")}
      </T>
      <T style={s.title}>{status[o.status] || o.status}</T>
      <T selectable>{o.id}</T>
      <View style={s.card}>
        {o.items?.map((l, i) => (
          <View key={i} style={s.between}>
            <T style={{ flex: 1 }}>
              {l.name} · {l.option}
              {l.variant === "roll" ? " m" : ""} × {l.qty}
            </T>
            <T>{money(l.amount)}</T>
          </View>
        ))}
        <T style={s.price}>
          {t("Total", "कुल")} · {money(o.total)}
        </T>
        {!!o.tracking && <T>{o.tracking}</T>}
        {c?.mode === "demo" && (
          <T>
            {t("No real payment or shipment.", "कोई असली भुगतान या डिलीवरी नहीं।")}
          </T>
        )}
      </View>
      {o.status === "pending" && !!o.url && (
        <B
          onPress={() =>
            run(() =>
              Platform.OS === "web"
                ? window.open(o.url, "_blank")
                : Linking.openURL(o.url),
            )
          }
        >
          {t("Complete payment", "भुगतान पूरा करें")}
        </B>
      )}
      <B alt onPress={() => track(o.id)}>
        {t("Refresh status", "स्थिति देखें")}
      </B>
      {own &&
        (cancel || delivered) &&
        !own.cases.some((k) => ["open", "approved"].includes(k.state)) && (
          <View style={s.card}>
            <T style={s.price}>
              {cancel
                ? t("Request cancellation", "रद्द करें")
                : t("Returns and exchanges", "वापसी और बदलाव")}
            </T>
            {delivered && (
              <View style={s.wrap}>
                <B alt={!!target} onPress={() => pick(null)}>
                  {t("Full return", "पूरा ऑर्डर वापस")}
                </B>
                {own.lines.flatMap((l, i) =>
                  l.variant === "roll"
                    ? []
                    : products
                        .find((p) => p.id === l.id)
                        ?.options.filter((x) => x !== l.option)
                        .map((x) => (
                          <B
                            key={i + x}
                            alt={target?.line !== i || target?.size !== x}
                            onPress={() => pick({ line: i, size: x })}
                          >
                            {l.name + " → " + x}
                          </B>
                        )) || [],
                )}
              </View>
            )}
            <Field
              title={t("Reason", "कारण")}
              value={reason}
              onChangeText={edit}
              maxLength={300}
            />
            <B
              disabled={busy || !reason.trim()}
              onPress={() =>
                run(async () => {
                  await act("request", {
                    id: o.id,
                    reason,
                    kind: cancel ? "cancel" : target ? "exchange" : "return",
                    ...target,
                  });
                  go("Updates");
                })
              }
            >
              {t("Send request", "अनुरोध भेजें")}
            </B>
          </View>
        )}
      {own && delivered && (
        <View style={s.card}>
          <T style={s.heading}>{t("Write a review", "समीक्षा लिखें")}</T>
          <View style={s.wrap}>
            {[1, 2, 3, 4, 5].map((x) => (
              <B key={x} alt={x !== rating} onPress={() => rate(x)}>
                {String(x)}
              </B>
            ))}
          </View>
          <Field
            title={t("Review", "समीक्षा")}
            value={review}
            maxLength={800}
            onChangeText={write}
          />
          {own.lines.map((l, i) => (
            <B
              key={i}
              disabled={busy || !review.trim()}
              onPress={() =>
                run(async () => {
                  await act("review", {
                    id: l.id,
                    stars: rating,
                    body: review,
                  });
                  go("Account");
                })
              }
            >
              {t("Submit · ", "भेजें · ") + l.name}
            </B>
          ))}
        </View>
      )}
      <B onPress={() => go("Home")}>
        {t("Continue shopping", "खरीदारी जारी रखें")}
      </B>
    </ScrollView>
  );
}
