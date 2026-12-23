import React, { useState, useRef, useEffect } from "react";
import { Privacy, useAlerts, suspendLock } from "./Device";
import {
  View,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
  BackHandler,
  AppState,
  ActivityIndicator,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Storage from "@react-native-async-storage/async-storage";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { Browse, Detail } from "./Browse";
import { Account, Receipt } from "./Account";
import { Checkout } from "./Checkout";
import {
  T,
  B,
  Banner,
  s,
  Icon,
  green,
  paper,
  line,
  clay,
  goldActive,
} from "./ui";
import { api } from "./store";
import { reportError } from "./crash";
class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("App render error", error?.message);
    reportError(error, { componentStack: info?.componentStack });
  }
  render() {
    if (this.state.error)
      return (
        <View style={s.center}>
          <T style={s.heading}>Something went wrong</T>
          <T style={s.small}>
            {this.state.error?.message || "Unexpected display error."}
          </T>
          <B onPress={() => this.setState({ error: null })}>Try again</B>
        </View>
      );
    return this.props.children;
  }
}
export default function App() {
  const [fonts, err] = useFonts({
    Display: require("@expo-google-fonts/cormorant-garamond/600SemiBold/CormorantGaramond_600SemiBold.ttf"),
    Sans: require("@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf"),
    Bold: require("@expo-google-fonts/dm-sans/600SemiBold/DMSans_600SemiBold.ttf"),
  });
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {fonts || err ? (
        <ErrorBoundary>
          <Privacy>
            <Store />
          </Privacy>
        </ErrorBoundary>
      ) : (
        <ActivityIndicator />
      )}
    </SafeAreaProvider>
  );
}
function Store() {
  const [data, setData] = useState(null),
    [account, setAccount] = useState(null),
    [bag, setBag] = useState([]),
    [guest, setGuest] = useState([]),
    [hi, lang] = useState(false),
    [screen, page] = useState("Home"),
    [sku, select] = useState(""),
    [receipt, show] = useState(null),
    [query, search] = useState(""),
    [kind, category] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const lock = useRef(false),
    prev = useRef("Home"),
    cartQueue = useRef(Promise.resolve()),
    w = Math.min(560, useWindowDimensions().width);
  const t = (a, b) => (hi ? b : a),
    user = account?.user,
    likes = user ? account.likes : guest,
    c = data?.settings,
    products = data?.products || [],
    p = products.find((x) => x.id === sku);
  const go = (k) => {
    warn("");
    page(k);
  };
  const back = () =>
    go(
      screen === "Checkout"
        ? "Bag"
        : screen === "Detail"
          ? prev.current
          : "Home",
    );
  const run = async (fn) => {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    warn("");
    try {
      await fn();
    } catch (e) {
      warn(e.message || "Check your connection and try again");
    } finally {
      wait(false);
      lock.current = false;
    }
  };
  const key = (u) => "bag." + (u?.id || "guest");
  async function update(a, transfer = false) {
    if (!account || user?.id !== a.user?.id) {
      let items =
        JSON.parse((await Storage.getItem(key(a.user))) || "null") ||
        a.savedCart ||
        [];
      if (transfer && a.user && bag.length) {
        items = [
          ...bag,
          ...items.filter(
            (x) => !bag.some((y) => x.id === y.id && x.option === y.option),
          ),
        ];
        await Storage.setItem(key(a.user), JSON.stringify(items));
        await Storage.removeItem(key(null));
      }
      setBag(items);
      show(null);
      if (account && !transfer) go("Account");
    }
    setAccount(a);
  }
  const refresh = () =>
    run(async () => {
      const d = await api("storefront");
      if (!["demo", "test", "live"].includes(d.settings.mode)) {
        setData(null);
        throw Error("Unexpected store mode: " + d.settings.mode);
      }
      await update(await api("member", { action: "session" }));
      setData(d);
    });
  useEffect(() => {
    Storage.getItem("language").then((x) => lang(x === "hi"));
    Storage.getItem("saved.guest").then((x) => setGuest(JSON.parse(x || "[]")));
    refresh();
  }, []);
  const stateRef = useRef({});
  stateRef.current = { screen, busy, back, refresh };
  useEffect(() => {
    const a = AppState.addEventListener("change", (x) => {
      if (x === "active") stateRef.current.refresh();
    });
    const b = BackHandler.addEventListener("hardwareBackPress", () => {
      const cur = stateRef.current;
      if (cur.screen === "Home") return false;
      if (!cur.busy) cur.back();
      return true;
    });
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  const act = async (action, fields = {}) =>
    update(
      await api("member", { ...fields, action }),
      !user && ["login", "register", "otpFinish", "phoneOtpFinish"].includes(action),
    );
  const toggle = (x) => {
    let saved = !likes.includes(x.id);
    if (user)
      return run(() =>
        act("wishlist", { accountId: user.id, id: x.id, saved }),
      );
    const next = saved ? [...guest, x.id] : guest.filter((id) => id !== x.id);
    setGuest(next);
    Storage.setItem("saved.guest", JSON.stringify(next));
  };
  function change(items) {
    setBag(items);
    Storage.setItem(key(user), JSON.stringify(items));
    if (user) {
      const uid = user.id;
      cartQueue.current = cartQueue.current
        .then(() =>
          api("member", { action: "cart", items, accountId: uid }),
        )
        .catch(() => {});
    }
  }
  function adjust(l, n) {
    const match = (x) => x.id === l.id && x.option === l.option;
    change(
      bag.some(match)
        ? bag
            .map((x) => (match(x) ? { ...x, qty: x.qty + n } : x))
            .filter((x) => x.qty > 0)
        : [...bag, { id: l.id, option: l.option, qty: 1 }],
    );
  }
  const track = (id) =>
    run(async () => {
      const saved = JSON.parse(
        (await Storage.getItem("pending.order")) || "null",
      );
      const headers =
        saved?.id === id && saved?.requestId
          ? { "x-checkout-request": saved.requestId }
          : {};
      const res = await api(
        "status/" + encodeURIComponent(id),
        undefined,
        headers,
      );
      if (saved?.id === id && res.status !== "pending")
        await Storage.removeItem("pending.order");
      show({ id, ...res, url: res.paymentUrl || res.url });
      go("Receipt");
    });
  async function finish(result) {
    setBag([]);
    Storage.setItem(key(user), "[]");
    const isPending = !!(result.url || result.processing);
    if (isPending && result.requestId)
      await Storage.setItem(
        "pending.order",
        JSON.stringify({ id: result.id, requestId: result.requestId }),
      );
    show({
      ...result,
      status:
        result.status ||
        (isPending
          ? "pending"
          : result.cod
            ? c?.mode === "demo"
              ? "cod-due"
              : "cod-review"
            : c?.mode === "demo"
              ? "test-paid"
              : "paid"),
    });
    go("Receipt");
    if (result.url) {
      if (Platform.OS === "web") window.open(result.url, "_blank");
      else {
        suspendLock(60000);
        await require("react-native").Linking.openURL(result.url);
      }
    }
    try {
      const headers = result.requestId
        ? { "x-checkout-request": result.requestId }
        : {};
      const latest = await api("status/" + result.id, undefined, headers);
      if (latest.status !== "pending") await Storage.removeItem("pending.order");
      show({
        id: result.id,
        ...latest,
        url: latest.paymentUrl || result.url,
      });
      await update(await api("member", { action: "session" }));
      setData(await api("storefront"));
    } catch {
      warn("Order saved. Refresh for details.");
    }
  }
  useAlerts((event) => {
    go(event === "stock" ? "Shop" : "Updates");
    refresh();
  });
  const ctx = {
    products,
    c,
    t,
    hi,
    w,
    likes,
    toggle,
    open: (x) => {
      prev.current = screen;
      select(x.id);
      go("Detail");
    },
    bag,
    adjust,
    add: (x, option) => {
      if (busy) return;
      adjust({ id: x.id, option }, 1);
      go("Bag");
    },
    query,
    search,
    kind,
    filter: (k, keep) => {
      category(k);
      if (!keep) search("");
      go("Shop");
    },
    refresh,
    refreshing: busy,
    user,
    account,
    act,
    go,
    screen,
    busy,
    run,
    finish,
    track,
  };
  const tabs = ["Home", "Shop", "Saved", "Bag", "Account"];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1, width: w, alignSelf: "center" }}
      >
        <View
          style={[
            s.between,
            {
              paddingHorizontal: 16,
              minHeight: 58,
              borderBottomWidth: 1,
              borderColor: line,
            },
          ]}
        >
          {!tabs.includes(screen) && (
            <Pressable accessibilityLabel="Back" hitSlop={10} onPress={back}>
              <Icon name="Back" />
            </Pressable>
          )}
          <Pressable onPress={() => go("Home")} style={{ flex: 1 }}>
            <T style={s.heading}>Linen Khadi</T>
            <T
              style={{
                fontFamily: "Bold",
                fontSize: 11,
                lineHeight: 14,
                letterSpacing: 1.8,
                color: clay,
              }}
            >
              {c?.mode === "live"
                ? "BHANDAR"
                : c?.mode === "test"
                  ? "BHANDAR · TEST"
                  : "BHANDAR · PREVIEW"}
            </T>
          </Pressable>
          {busy && data && (
            <ActivityIndicator size="small" style={{ marginRight: 10 }} />
          )}
          <Pressable
            hitSlop={8}
            onPress={() => {
              lang(!hi);
              Storage.setItem("language", hi ? "en" : "hi");
            }}
          >
            <T style={s.price}>{t("हिन्दी", "EN")}</T>
          </Pressable>
          <Pressable
            hitSlop={8}
            style={{ marginLeft: 18 }}
            accessibilityLabel="Updates"
            onPress={() => {
              go("Updates");
              refresh();
            }}
          >
            <Icon name="Bell" />
          </Pressable>
        </View>
        <Banner text={error} kind="error" onDismiss={() => warn("")} />
        {!data ? (
          <View style={[s.center, { alignItems: "stretch" }]}>
            <View style={[s.card, { alignItems: "center" }]}>
              <Icon name="Shop" size={28} />
              <T style={[s.heading, { textAlign: "center" }]}>
                {busy ? "Connecting to store" : "Store unavailable"}
              </T>
              <T style={[s.small, { textAlign: "center" }]}>
                {busy
                  ? "Waking up the store server, this can take a moment..."
                  : "Check your internet connection and tap below to try again."}
              </T>
              {busy ? (
                <ActivityIndicator />
              ) : (
                <B style={{ width: "100%" }} onPress={refresh}>
                  Retry connection
                </B>
              )}
            </View>
          </View>
        ) : screen === "Detail" && p ? (
          <Detail key={p.id} ctx={ctx} p={p} />
        ) : screen === "Receipt" && receipt ? (
          <Receipt ctx={ctx} o={receipt} />
        ) : ["Bag", "Checkout"].includes(screen) ? (
          <Checkout key={key(user)} ctx={ctx} />
        ) : ["Account", "Updates"].includes(screen) ? (
          <Account key={screen + key(user)} ctx={ctx} />
        ) : (
          <Browse
            key={screen}
            ctx={ctx}
            home={screen === "Home"}
            saved={screen === "Saved"}
          />
        )}
        <View accessibilityRole="tablist" style={s.tabBar}>
          {tabs.map((k, i) => {
            const active = k === screen;
            const color = active ? goldActive : paper;
            const bagCount =
              i === 3 && bag.length
                ? bag.reduce((v, x) => v + x.qty, 0)
                : 0;
            return (
              <Pressable
                accessibilityLabel={
                  bagCount ? `${k}, ${bagCount} items` : k
                }
                accessibilityRole="tab"
                accessibilityState={{ selected: active, disabled: busy }}
                key={k}
                style={s.tab}
                disabled={busy}
                onPress={() => go(k)}
              >
                {active && <View style={s.tabDot} />}
                <Icon name={k} color={color} />
                {bagCount > 0 && (
                  <View style={s.tabBadge}>
                    <T
                      style={{
                        fontFamily: "Bold",
                        fontSize: 10,
                        lineHeight: 12,
                        color: green,
                      }}
                    >
                      {bagCount > 9 ? "9+" : bagCount}
                    </T>
                  </View>
                )}
                <T
                  style={{
                    fontFamily: active ? "Bold" : "Sans",
                    fontSize: 12,
                    color,
                  }}
                >
                  {hi ? ["होम", "खरीदें", "पसंद", "बैग", "खाता"][i] : k}
                </T>
              </Pressable>
            );
          })}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
