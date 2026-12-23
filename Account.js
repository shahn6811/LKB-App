import React, { useState, useEffect } from "react";
import { View, ScrollView, Linking, Switch, Platform } from "react-native";
import { B, T, Badge, EmptyState, statusTone, s, Field, green, clay } from "./ui";
import { api, money, status } from "./store";
import { QuickLogin, Device, remember, device, forget, suspendLock } from "./Device";
import Storage from "@react-native-async-storage/async-storage";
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
  const defaultStep =
    c.phoneLoginReady && c.mode !== "demo"
      ? "phone"
      : c.features.emailLogin
        ? "email"
        : c.phoneLoginReady
          ? "phone"
          : "login";
  const [step, set] = useState(defaultStep),
    [v, edit] = useState({}),
    [profileName, setProfileName] = useState(""),
    [cooldown, setCooldown] = useState(0),
    [id, ref] = useState(""),
    [info, setInfo] = useState(""),
    [addrOpen, setAddrOpen] = useState(false),
    [addr, setAddr] = useState({}),
    [verifyStep, setVerifyStep] = useState(""),
    [delConfirm, setDelConfirm] = useState(false);
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);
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
    setInfo("");
    setCooldown(0);
    set(k);
  };
  const orders = a?.orders || [];
  const heading =
    screen === "Updates"
      ? t("Order updates", "ऑर्डर अपडेट")
      : user
        ? user.name ||
          user.email ||
          (user.phone
            ? "+91 " + user.phone
            : user.username?.startsWith("buyer-")
              ? t("My account", "मेरा खाता")
              : user.username)
        : t("Welcome", "स्वागत है");
  return (
    <ScrollView
      contentContainerStyle={s.section}
      keyboardShouldPersistTaps="handled"
    >
      <T style={s.title}>{heading}</T>
      {!!info && <T style={s.link}>{info}</T>}
      {!user && screen !== "Updates" && (
        <View style={s.card}>
          {["phone", "phoneCode", "email", "code"].includes(step) ? (
            <>
              {c.phoneLoginReady && c.features.emailLogin && (
                <View style={s.row}>
                  <B
                    style={{ flex: 1, minHeight: 42 }}
                    selected={step === "phone" || step === "phoneCode"}
                    alt={!(step === "phone" || step === "phoneCode")}
                    onPress={() => mode("phone")}
                  >
                    {t("Mobile (+91)", "मोबाइल (+91)")}
                  </B>
                  <B
                    style={{ flex: 1, minHeight: 42 }}
                    selected={step === "email" || step === "code"}
                    alt={!(step === "email" || step === "code")}
                    onPress={() => mode("email")}
                  >
                    {t("Email", "ईमेल")}
                  </B>
                </View>
              )}
              {step === "phone" || step === "phoneCode" ? (
                <>
                  <T>
                    {c.mode === "demo"
                      ? t(
                          "Sign in or create an account with your 10-digit mobile number. Demo OTPs appear in the private test mailbox.",
                          "10 अंकों के मोबाइल नंबर से लॉगिन करें। डेमो कोड निजी मेलबॉक्स में मिलेगा।",
                        )
                      : t(
                          "Enter your 10-digit mobile number to receive a 6-digit OTP.",
                          "6 अंकों का OTP पाने के लिए 10 अंकों का मोबाइल नंबर डालें।",
                        )}
                  </T>
                  {field("phone", t("Mobile number (+91)", "मोबाइल नंबर (+91)"), {
                    keyboardType: "number-pad",
                    maxLength: 10,
                    autoComplete: "tel",
                    textContentType: "telephoneNumber",
                    editable: step !== "phoneCode",
                  })}
                  {step === "phoneCode" &&
                    field("code", t("6-digit code", "6 अंकों का कोड"), {
                      keyboardType: "number-pad",
                      maxLength: 6,
                      autoComplete: "one-time-code",
                      textContentType: "oneTimeCode",
                    })}
                  <B
                    disabled={
                      busy ||
                      !/^[6-9]\d{9}$/.test((v.phone || "").trim()) ||
                      (step === "phoneCode" && (v.code || "").trim().length < 6)
                    }
                    onPress={() =>
                      run(async () => {
                        const phone = (v.phone || "").trim();
                        if (step === "phone") {
                          await api("member", {
                            action: "phoneOtpStart",
                            phone,
                            lang: hi ? "hi" : "en",
                          });
                          set("phoneCode");
                          setCooldown(30);
                          setInfo(
                            c.mode === "demo"
                              ? t(
                                  "Demo OTP saved to private mailbox.",
                                  "डेमो OTP निजी मेलबॉक्स में भेजा गया।",
                                )
                              : t(
                                  "OTP sent to +91 " + phone + ".",
                                  "+91 " + phone + " पर OTP भेजा गया।",
                                ),
                          );
                        } else {
                          await act("phoneOtpFinish", {
                            phone,
                            code: (v.code || "").trim(),
                          });
                        }
                      })
                    }
                  >
                    {step === "phone"
                      ? t("Send OTP", "OTP भेजें")
                      : t("Verify and sign in", "लॉगिन करें")}
                  </B>
                  {step === "phoneCode" && (
                    <>
                      <B
                        alt
                        disabled={busy || cooldown > 0}
                        onPress={() =>
                          run(async () => {
                            await api("member", {
                              action: "phoneOtpStart",
                              phone: (v.phone || "").trim(),
                              lang: hi ? "hi" : "en",
                            });
                            setCooldown(30);
                            setInfo(t("New OTP sent.", "नया OTP भेजा गया।"));
                          })
                        }
                      >
                        {cooldown > 0
                          ? t(
                              "Resend code in " + cooldown + "s",
                              cooldown + " सेकंड में फिर भेजें",
                            )
                          : t("Resend code", "कोड फिर भेजें")}
                      </B>
                      <B alt onPress={() => mode("phone")}>
                        {t("Change number", "नंबर बदलें")}
                      </B>
                    </>
                  )}
                </>
              ) : (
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
                    autoComplete: "email",
                    textContentType: "emailAddress",
                    editable: step !== "code",
                  })}
                  {step === "code" &&
                    field("code", t("6-digit code", "6 अंकों का कोड"), {
                      keyboardType: "number-pad",
                      maxLength: 6,
                      autoComplete: "one-time-code",
                      textContentType: "oneTimeCode",
                    })}
                  <B
                    disabled={
                      busy ||
                      !v.email?.trim() ||
                      (step === "code" && !v.code?.trim())
                    }
                    onPress={() =>
                      run(async () => {
                        if (step === "email") {
                          await api("member", {
                            action: "otpStart",
                            email: v.email.trim(),
                            lang: hi ? "hi" : "en",
                          });
                          set("code");
                          setCooldown(30);
                          setInfo(
                            t("Code sent. Check your email.", "कोड भेजा गया।"),
                          );
                        } else
                          await act("otpFinish", {
                            ...v,
                            email: v.email.trim(),
                          });
                      })
                    }
                  >
                    {step === "email"
                      ? t("Continue with email", "कोड भेजें")
                      : t("Verify and sign in", "लॉगिन करें")}
                  </B>
                  {step === "code" && (
                    <>
                      <B
                        alt
                        disabled={busy || cooldown > 0}
                        onPress={() =>
                          run(async () => {
                            await api("member", {
                              action: "otpStart",
                              email: v.email.trim(),
                              lang: hi ? "hi" : "en",
                            });
                            setCooldown(30);
                            setInfo(t("New code sent.", "नया कोड भेजा गया।"));
                          })
                        }
                      >
                        {cooldown > 0
                          ? t(
                              "Resend code in " + cooldown + "s",
                              cooldown + " सेकंड में फिर भेजें",
                            )
                          : t("Resend code", "कोड फिर भेजें")}
                      </B>
                      <B alt onPress={() => mode("email")}>
                        {t("Change email", "ईमेल बदलें")}
                      </B>
                    </>
                  )}
                </>
              )}
              <B alt onPress={() => mode("login")}>
                {t("Use password", "पासवर्ड से लॉगिन")}
              </B>
            </>
          ) : step === "reset" || step === "resetCode" ? (
            <>
              <T style={s.heading}>
                {t("Reset password", "पासवर्ड रीसेट")}
              </T>
              {field("username", t("Username", "उपयोगकर्ता नाम"), {
                editable: step !== "resetCode",
              })}
              {field("email", t("Verified email", "सत्यापित ईमेल"), {
                keyboardType: "email-address",
                editable: step !== "resetCode",
              })}
              {step === "resetCode" && (
                <>
                  {field("code", t("8-digit code", "8 अंकों का कोड"), {
                    keyboardType: "number-pad",
                    maxLength: 8,
                  })}
                  {field(
                    "password",
                    t("New password · 12+ characters", "नया पासवर्ड · 12+ अक्षर"),
                    { secureTextEntry: true },
                  )}
                </>
              )}
              <B
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    if (step === "reset") {
                      await api("member", {
                        action: "resetStart",
                        username: v.username,
                        email: v.email,
                        lang: hi ? "hi" : "en",
                      });
                      set("resetCode");
                      setInfo(
                        t(
                          "If the account and email match, a code was sent.",
                          "यदि विवरण सही है तो कोड भेजा गया।",
                        ),
                      );
                    } else {
                      await api("member", {
                        action: "resetFinish",
                        username: v.username,
                        email: v.email,
                        code: v.code,
                        password: v.password,
                      });
                      mode("login");
                      setInfo(
                        t(
                          "Password updated. Sign in with your new password.",
                          "पासवर्ड बदल गया। अब लॉगिन करें।",
                        ),
                      );
                    }
                  })
                }
              >
                {step === "reset"
                  ? t("Send reset code", "रीसेट कोड भेजें")
                  : t("Update password", "पासवर्ड बदलें")}
              </B>
              <B alt onPress={() => mode("login")}>
                {t("Back to sign in", "वापस लॉगिन")}
              </B>
            </>
          ) : (
            <>
              {field("username", t("Username", "उपयोगकर्ता नाम"), {
                autoComplete: "username",
                textContentType: "username",
              })}
              {field(
                "password",
                t("Password · 12+ characters", "पासवर्ड · 12 अक्षर"),
                {
                  secureTextEntry: true,
                  autoComplete:
                    step === "register" ? "new-password" : "current-password",
                  textContentType:
                    step === "register" ? "newPassword" : "password",
                },
              )}
              {step === "register" && (
                <>
                  {field(
                    "again",
                    t("Confirm password", "पासवर्ड दोहराएँ"),
                    { secureTextEntry: true },
                  )}
                  {field(
                    "referral",
                    t("Referral username (optional)", "रेफरल नाम (वैकल्पिक)"),
                  )}
                </>
              )}
              <QuickLogin
                run={run}
                login={(x) => act("login", x)}
                save={saveLogin}
                setSave={setSave}
              />
              <B
                disabled={
                  busy ||
                  !v.username?.trim() ||
                  !v.password ||
                  (step === "register" && v.password !== v.again)
                }
                onPress={() =>
                  run(async () => {
                    if (
                      step === "register" &&
                      (v.password.length < 12 || v.password.length > 128)
                    )
                      throw Error("Use a password of 12 to 128 characters.");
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
              {step === "register" &&
                !!v.again &&
                v.password !== v.again && (
                  <T style={s.small}>
                    {t("Passwords do not match.", "पासवर्ड मेल नहीं खाते।")}
                  </T>
                )}
              <B
                alt
                onPress={() => mode(step === "register" ? "login" : "register")}
              >
                {step === "register"
                  ? t("Use existing account", "लॉगिन")
                  : t("Create account", "खाता बनाएँ")}
              </B>
              {step === "login" && (
                <B alt onPress={() => mode("reset")}>
                  {t("Forgot password?", "पासवर्ड भूल गए?")}
                </B>
              )}
              {c.phoneLoginReady && (
                <B alt onPress={() => mode("phone")}>
                  {t("Use mobile OTP", "मोबाइल OTP")}
                </B>
              )}
              {c.features.emailLogin && (
                <B alt onPress={() => mode("email")}>
                  {t("Use email code", "ईमेल कोड")}
                </B>
              )}
            </>
          )}
        </View>
      )}
      {user && !user.name && screen === "Account" && (
        <View style={s.card}>
          <T style={s.heading}>
            {t("What should we call you?", "आपका नाम क्या है?")}
          </T>
          <T style={s.small}>
            {t(
              "Add your name once to speed up checkout and store pickup.",
              "चेकआउट और दुकान पिकअप आसान बनाने के लिए अपना नाम जोड़ें।",
            )}
          </T>
          <Field
            title={t("Full name", "पूरा नाम")}
            value={profileName}
            maxLength={80}
            autoComplete="name"
            textContentType="name"
            onChangeText={setProfileName}
          />
          <B
            disabled={busy || !profileName.trim()}
            onPress={() =>
              run(async () => {
                await act("profile", {
                  accountId: user.id,
                  name: profileName.trim(),
                });
                setProfileName("");
                setInfo(t("Name saved.", "नाम सहेजा गया।"));
              })
            }
          >
            {t("Save name", "नाम सहेजें")}
          </B>
        </View>
      )}
      {user && screen !== "Updates" && (
        <View style={s.card}>
          <T>
            {[
              user.phone ? "+91 " + user.phone : "",
              user.email,
              !user.phone && !user.email ? user.username : "",
              a.points + " " + t("points", "अंक"),
            ]
              .filter(Boolean)
              .join(" · ")}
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
            danger
            disabled={busy}
            onPress={() =>
              run(async () => {
                await act("logout", { device: await device() });
                await forget();
                mode(defaultStep);
              })
            }
          >
            {t("Sign out", "लॉग आउट")}
          </B>
          {!user.email && screen === "Account" && (
            <>
              {verifyStep ? (
                <>
                  {field("email", t("Email to verify", "ईमेल सत्यापित करें"), {
                    keyboardType: "email-address",
                    editable: verifyStep === "start",
                  })}
                  {verifyStep === "start" ? (
                    field(
                      "password",
                      t("Account password", "खाते का पासवर्ड"),
                      { secureTextEntry: true },
                    )
                  ) : (
                    field("code", t("8-digit code", "8 अंकों का कोड"), {
                      keyboardType: "number-pad",
                      maxLength: 8,
                    })
                  )}
                  <B
                    disabled={busy}
                    onPress={() =>
                      run(async () => {
                        if (verifyStep === "start") {
                          await api("member", {
                            action: "verifyStart",
                            email: v.email,
                            password: v.password,
                            lang: hi ? "hi" : "en",
                          });
                          setVerifyStep("code");
                        } else {
                          await api("member", {
                            action: "verifyFinish",
                            email: v.email,
                            code: v.code,
                          });
                          setVerifyStep("");
                          edit({});
                          await act("session");
                        }
                      })
                    }
                  >
                    {verifyStep === "start"
                      ? t("Send verification code", "कोड भेजें")
                      : t("Confirm email", "ईमेल पक्का करें")}
                  </B>
                </>
              ) : (
                <B alt onPress={() => setVerifyStep("start")}>
                  {user.phone
                    ? t("Verify email (optional)", "ईमेल सत्यापित करें")
                    : t("Verify email (needed for COD)", "ईमेल सत्यापित करें")}
                </B>
              )}
            </>
          )}
        </View>
      )}
      {user && screen === "Account" && (
        <View style={s.card}>
          <T style={s.heading}>{t("Saved addresses", "सहेजे गए पते")}</T>
          {(a?.addresses || []).map((ad) => (
            <View key={ad.id} style={s.between}>
              <T style={{ flex: 1 }}>
                {ad.name} · {[ad.address, ad.city, ad.pin].filter(Boolean).join(", ")}
              </T>
              <B
                danger
                disabled={busy}
                onPress={() =>
                  run(() => act("removeAddress", { id: ad.id }))
                }
              >
                {t("Remove", "हटाएँ")}
              </B>
            </View>
          ))}
          {addrOpen ? (
            <>
              {[
                ["name", t("Full name", "नाम")],
                ["phone", t("Mobile number", "मोबाइल नंबर")],
                ["address", t("Street address", "पता")],
                ["city", t("City", "शहर")],
                ["state", t("State", "राज्य")],
                ["pin", t("PIN code", "पिन कोड")],
              ].map(([k, l]) => (
                <Field
                  key={k}
                  title={l}
                  value={addr[k] || ""}
                  maxLength={k === "pin" ? 6 : k === "phone" ? 10 : 150}
                  keyboardType={
                    ["pin", "phone"].includes(k) ? "number-pad" : "default"
                  }
                  onChangeText={(x) => setAddr({ ...addr, [k]: x })}
                />
              ))}
              <B
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    await act("address", addr);
                    setAddr({});
                    setAddrOpen(false);
                  })
                }
              >
                {t("Save address", "पता सहेजें")}
              </B>
            </>
          ) : (
            <B alt onPress={() => setAddrOpen(true)}>
              {t("Add address", "पता जोड़ें")}
            </B>
          )}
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
          {orders.length === 0 && (
            <EmptyState
              icon="Bag"
              title={t("No orders yet", "कोई ऑर्डर नहीं")}
              body={t(
                "Orders you place will show up here with live tracking.",
                "आपके ऑर्डर और उनकी स्थिति यहाँ दिखेगी।",
              )}
              action={t("Browse shop", "खरीदारी करें")}
              onAction={() => go("Shop")}
            />
          )}
          {orders.map((o) => (
            <B key={o.id} alt onPress={() => track(o.id)}>
              <View style={{ width: "100%", gap: 6 }}>
                <View style={s.between}>
                  <T style={[s.price, { fontVariant: ["tabular-nums"] }]}>
                    {money(o.total)}
                  </T>
                  <Badge tone={statusTone(o.status)}>
                    {o.pickup && o.status === "shipped"
                      ? t("Ready for pickup", "पिकअप के लिए तैयार")
                      : o.pickup && o.status === "delivered"
                        ? t("Picked up", "ले लिया गया")
                        : status[o.status] || o.status}
                  </Badge>
                </View>
                <T style={s.small}>
                  {o.id.slice(0, 8)} ·{" "}
                  {new Date(o.date).toLocaleDateString("en-IN")}
                  {o.pickup ? " · " + t("Pickup", "पिकअप") : ""}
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
      {user && screen === "Account" && (
        <View style={s.card}>
          {delConfirm ? (
            <>
              <T style={s.small}>
                {t(
                  "This permanently removes your profile, saved bag, addresses and wishlist.",
                  "यह आपकी प्रोफ़ाइल, सहेजा गया बैग, पते और पसंदीदा स्थायी रूप से हटा देगा।",
                )}
              </T>
              <B
                danger
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    await act("deleteAccount", { confirm: true });
                    await forget();
                    setDelConfirm(false);
                  })
                }
              >
                {t("Confirm delete account", "खाता हटाने की पुष्टि करें")}
              </B>
              <B alt onPress={() => setDelConfirm(false)}>
                {t("Cancel", "रद्द करें")}
              </B>
            </>
          ) : (
            <B danger onPress={() => setDelConfirm(true)}>
              {t("Delete account", "खाता हटाएँ")}
            </B>
          )}
        </View>
      )}
      <T style={s.heading}>{t("Visit our shop", "हमारी दुकान")}</T>
      <T>{c.location}</T>
      {!!c.hours && <T style={s.small}>{c.hours}</T>}
      {[
        [c.phone, "tel:" + c.phone],
        [
          String(c.whatsapp || "").replace(/\D/g, "") && "WhatsApp",
          "https://wa.me/" + String(c.whatsapp || "").replace(/\D/g, ""),
        ],
        [c.supportEmail, "mailto:" + c.supportEmail],
        [c.features.showMap && c.mapUrl && "Google Maps", c.mapUrl],
      ].map(([label, url]) =>
        label ? (
          <B
            alt
            key={url}
            onPress={() =>
              run(() => {
                suspendLock(60000);
                return Linking.openURL(url);
              })
            }
          >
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
      <T style={s.title}>
        {o.pickup && o.status === "shipped"
          ? t("Ready for pickup", "पिकअप के लिए तैयार")
          : o.pickup && o.status === "delivered"
            ? t("Picked up", "ले लिया गया")
            : status[o.status] || o.status}
      </T>
      <T selectable style={s.small}>
        #{o.id}
      </T>
      {["paid", "test-paid", "cod-review", "cod-due", "packed", "shipped", "delivered"].includes(
        o.status,
      ) && (
        <View style={[s.row, { gap: 6 }]}>
          {(o.pickup
            ? [
                [t("Placed", "प्राप्त"), 0],
                [t("Packed", "पैक"), 1],
                [t("Ready", "तैयार"), 2],
                [t("Picked up", "ले लिया"), 3],
              ]
            : [
                [t("Placed", "प्राप्त"), 0],
                [t("Packed", "पैक"), 1],
                [t("Shipped", "रवाना"), 2],
                [t("Delivered", "डिलीवर"), 3],
              ]
          ).map(([label, stepIdx]) => {
            const current =
              o.status === "delivered"
                ? 3
                : o.status === "shipped"
                  ? 2
                  : o.status === "packed"
                    ? 1
                    : 0;
            const done = stepIdx <= current;
            return (
              <View key={label} style={{ flex: 1, gap: 4 }}>
                <View
                  style={{
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: done ? green : "#dedfd5",
                  }}
                />
                <T
                  style={{
                    fontSize: 11,
                    fontFamily: done ? "Bold" : "Sans",
                    color: done ? green : "#53685e",
                  }}
                >
                  {label}
                </T>
              </View>
            );
          })}
        </View>
      )}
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
        {o.pickup && (
          <T style={s.small}>
            {t("Store pickup", "दुकान से लें")}
            {c?.location ? " — " + c.location : ""}
            {c?.hours ? " · " + c.hours : ""}
          </T>
        )}
        {!!o.note && (
          <T style={s.small}>
            {t("Note: ", "नोट: ")}
            {o.note}
          </T>
        )}
        {!!o.tracking && <T>{o.tracking}</T>}
        {o.pickup && !!(c?.features?.showMap && c?.mapUrl) && (
          <B
            alt
            onPress={() =>
              run(() => {
                suspendLock(60000);
                return Linking.openURL(c.mapUrl);
              })
            }
          >
            {t("Directions to shop", "दुकान का रास्ता")}
          </B>
        )}
        {c?.mode === "demo" && (
          <T>
            {t("No real payment or shipment.", "कोई असली भुगतान या डिलीवरी नहीं।")}
          </T>
        )}
      </View>
      {o.status === "pending" && !!(o.url || o.paymentUrl) && (
        <B
          onPress={() =>
            run(() => {
              const target = o.url || o.paymentUrl;
              if (Platform.OS === "web") return window.open(target, "_blank");
              suspendLock(60000);
              return Linking.openURL(target);
            })
          }
        >
          {t("Complete payment", "भुगतान पूरा करें")}
        </B>
      )}
      {o.status === "pending" && c?.mode !== "demo" && (
        <B
          alt
          disabled={busy}
          onPress={() =>
            run(async () => {
              const saved = JSON.parse(
                (await Storage.getItem("pending.order")) || "null",
              );
              const requestId = saved?.id === o.id ? saved.requestId : undefined;
              await api(
                "orders/cancel-pending",
                { id: o.id, requestId },
                requestId ? { "x-checkout-request": requestId } : {},
              );
              if (saved?.id === o.id) await Storage.removeItem("pending.order");
              await track(o.id);
            })
          }
        >
          {t("Cancel unpaid order", "अभुगतान ऑर्डर रद्द करें")}
        </B>
      )}
      <B alt onPress={() => track(o.id)}>
        {t("Refresh status", "स्थिति देखें")}
      </B>
      {!user && (
        <View style={s.card}>
          <T style={s.price}>
            {t("Save your details for next time", "अगली बार के लिए जानकारी सहेजें")}
          </T>
          <T style={s.small}>
            {t(
              "Sign in or create an account to track orders effortlessly and receive dispatch alerts.",
              "ऑर्डर ट्रैक करने और डिस्पैच अलर्ट पाने के लिए लॉगिन करें या खाता बनाएँ।",
            )}
          </T>
          <B alt onPress={() => go("Account")}>
            {t("Create account / Sign in", "खाता बनाएँ / लॉगिन करें")}
          </B>
        </View>
      )}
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
