import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Pressable,
  Image,
  ScrollView,
  FlatList,
  Modal,
  Platform,
  Linking,
  Share,
} from "react-native";
import {
  B,
  T,
  Badge,
  EmptyState,
  Icon,
  Field,
  s,
  clay,
  green,
  paper,
  cardBg,
  line,
  heroBorder,
  okBg,
} from "./ui";
import { money, base, nameOf, inStock, units } from "./store";
import { suspendLock } from "./Device";

function Cover({ ctx, products }) {
  const { open, w, t, hi } = ctx;
  const [index, set] = useState(0),
    ref = useRef(null);
  const width = w - 36,
    item = products[index] || products[0];
  useEffect(() => {
    if (products.length < 2) return;
    const timer = setTimeout(
      () =>
        ref.current?.scrollTo({
          x: width * ((index + 1) % products.length),
          animated: true,
        }),
      5500,
    );
    return () => clearTimeout(timer);
  }, [index, width, products.length]);
  if (!item) return null;
  return (
    <View
      style={{
        backgroundColor: green,
        borderRadius: 22,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: heroBorder,
        ...s.heroShadow,
      }}
    >
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={(e) =>
          set(
            Math.max(
              0,
              Math.min(
                products.length - 1,
                Math.round(e.nativeEvent.contentOffset.x / width),
              ),
            ),
          )
        }
        scrollEventThrottle={60}
      >
        {products.map((p) => (
          <Pressable
            accessibilityLabel={nameOf(p, hi)}
            key={p.id}
            onPress={() => open(p)}
          >
            <Image
              source={{ uri: base + p.image }}
              style={{
                width,
                height: Math.min(width * 1.05, 420),
                backgroundColor: "#e6ded2",
              }}
            />
          </Pressable>
        ))}
      </ScrollView>
      <View
        accessibilityLabel={`Slide ${index + 1} of ${products.length}`}
        style={[
          s.row,
          {
            position: "absolute",
            right: 14,
            top: 14,
            borderRadius: 18,
            paddingHorizontal: 11,
            paddingVertical: 4,
            backgroundColor: "#142d26bf",
          },
        ]}
      >
        <T style={{ color: "white", fontSize: 12 }}>
          {index + 1} / {products.length}
        </T>
      </View>
      {products.length > 1 && (
        <View
          style={{
            flexDirection: "row",
            justifyContent: "center",
            gap: 6,
            paddingTop: 10,
          }}
        >
          {products.map((p, i) => (
            <View
              key={p.id}
              style={{
                width: i === index ? 18 : 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: i === index ? "#ffdf9e" : "#ffffff66",
              }}
            />
          ))}
        </View>
      )}
      <Pressable
        onPress={() => open(item)}
        style={[s.between, { padding: 18 }]}
      >
        <View style={{ flex: 1 }}>
          <T style={[s.label, { color: "#e9cc9e" }]}>
            {item.fabric
              ? t("Unstitched fabric", "कपड़ा")
              : t("Ready to wear", "रेडीमेड")}
          </T>
          <T numberOfLines={2} style={[s.heading, { color: paper }]}>
            {nameOf(item, hi)}
          </T>
          <T style={{ color: "#eeeadd" }}>
            {money(item.price)}
            {item.fabric ? t(" / metre", " / मीटर") : ""}
          </T>
        </View>
        <View style={{ padding: 12, backgroundColor: paper, borderRadius: 32 }}>
          <Icon name="Next" />
        </View>
      </Pressable>
    </View>
  );
}
export function Browse({ ctx, home, saved }) {
  const {
    products,
    c,
    t,
    hi,
    likes,
    toggle,
    open,
    w,
    query,
    search,
    kind,
    filter,
    refreshing,
    refresh,
  } = ctx;
  const [order, sort] = useState(0),
    [stock, only] = useState(false);
  const fresh = c.arrivals
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);
  const feed = home
    ? [...new Set([...fresh, ...products])].slice(0, 12)
    : products
        .filter((p) =>
          saved
            ? likes.includes(p.id)
            : (!kind || (kind === "fabric") === p.fabric) &&
              (!stock || p.options.some((o) => inStock(p, o))) &&
              [p.name, p.color, p.id, p.kind, p.hindi?.name]
                .join(" ")
                .toLowerCase()
                .includes(query.trim().toLowerCase()),
        )
        .sort((a, b) => order * (a.price - b.price));
  const picks = [
    ...new Set([
      ...c.featured.map((k) => products.find((p) => p.id === k)),
      ...products,
    ]),
  ]
    .filter((p) => p && p.options.some((o) => inStock(p, o)))
    .slice(0, 6);
  const width = (w - 49) / 2;
  const waNum = String(c.whatsapp || "").replace(/\D/g, "");
  const hasShopBar =
    home && (c.location || c.hours || c.phone || waNum || (c.features?.showMap && c.mapUrl));
  return (
    <FlatList
      style={{ flex: 1 }}
      keyboardShouldPersistTaps="handled"
      refreshing={refreshing}
      onRefresh={refresh}
      data={feed}
      numColumns={2}
      keyExtractor={(p) => p.id}
      contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 22 }}
      columnWrapperStyle={{ gap: 13 }}
      initialNumToRender={6}
      ListHeaderComponent={
        <View style={{ gap: 15, paddingVertical: 14 }}>
          {home ? (
            <>
              {!!c.announcement && (
                <View
                  style={{
                    backgroundColor: okBg,
                    borderColor: line,
                    borderWidth: 1,
                    borderRadius: 12,
                    paddingHorizontal: 14,
                    paddingVertical: 9,
                  }}
                >
                  <T style={[s.small, { color: green, fontFamily: "Bold" }]}>
                    {c.announcement}
                  </T>
                </View>
              )}
              <Cover ctx={ctx} products={picks} />
              <View style={s.row}>
                {[
                  ["fabric", t("Fabrics", "कपड़े")],
                  ["ready", t("Ready-made", "रेडीमेड")],
                ].map(([k, v]) => (
                  <B key={k} alt style={{ flex: 1 }} onPress={() => filter(k)}>
                    {v}
                  </B>
                ))}
              </View>
              {hasShopBar && (
                <View style={[s.card, { padding: 13, gap: 8 }]}>
                  <View style={{ gap: 2 }}>
                    <T style={s.label}>
                      {t("Visit our shop", "हमारी दुकान पर आएँ")}
                    </T>
                    {!!c.location && <T style={s.price}>{c.location}</T>}
                    {!!c.hours && <T style={s.small}>{c.hours}</T>}
                  </View>
                  <View style={s.wrap}>
                    {!!c.phone && (
                      <B
                        alt
                        style={s.chip}
                        onPress={() => {
                          suspendLock(60000);
                          Linking.openURL("tel:" + c.phone).catch(() => {});
                        }}
                      >
                        {t("Call shop", "कॉल करें")}
                      </B>
                    )}
                    {!!waNum && (
                      <B
                        alt
                        style={s.chip}
                        onPress={() => {
                          suspendLock(60000);
                          Linking.openURL("https://wa.me/" + waNum).catch(
                            () => {},
                          );
                        }}
                      >
                        WhatsApp
                      </B>
                    )}
                    {!!(c.features?.showMap && c.mapUrl) && (
                      <B
                        alt
                        style={s.chip}
                        onPress={() => {
                          suspendLock(60000);
                          Linking.openURL(c.mapUrl).catch(() => {});
                        }}
                      >
                        {t("Directions", "रास्ता देखें")}
                      </B>
                    )}
                  </View>
                </View>
              )}
              <View style={s.between}>
                <T style={s.heading}>{t("New arrivals", "नए उत्पाद")}</T>
                <Pressable onPress={() => filter("")}>
                  <T style={s.link}>{t("Shop all →", "सभी देखें →")}</T>
                </Pressable>
              </View>
            </>
          ) : saved ? (
            <T style={s.title}>{t("Your wishlist", "पसंदीदा")}</T>
          ) : (
            <>
              <Field
                placeholder={t(
                  "Search products, colour or SKU",
                  "उत्पाद या रंग खोजें",
                )}
                value={query}
                onChangeText={search}
                clearButtonMode="while-editing"
              />
              <View style={s.wrap}>
                {[
                  ["", t("All", "सभी")],
                  ["fabric", t("Fabrics", "कपड़े")],
                  ["ready", t("Ready-made", "रेडीमेड")],
                ].map(([k, v]) => (
                  <B
                    key={k}
                    style={s.chip}
                    selected={kind === k}
                    alt={kind !== k}
                    onPress={() => filter(k, true)}
                  >
                    {v}
                  </B>
                ))}
              </View>
              <View style={s.between}>
                <T style={s.small}>
                  {feed.length} {t("pieces", "उत्पाद")}
                </T>
                <Pressable onPress={() => only(!stock)}>
                  <T style={s.link}>
                    {stock ? "✓ " : ""}
                    {t("In stock", "स्टॉक में")}
                  </T>
                </Pressable>
                <Pressable
                  onPress={() => sort(order === 0 ? 1 : order === 1 ? -1 : 0)}
                >
                  <T style={s.link}>
                    {t("Price", "मूल्य")}{" "}
                    {order === 1 ? "↑" : order === -1 ? "↓" : "↕"}
                  </T>
                </Pressable>
              </View>
            </>
          )}
        </View>
      }
      ListEmptyComponent={
        <EmptyState
          icon={saved ? "Saved" : "Search"}
          title={
            saved
              ? t("Your wishlist is empty", "पसंदीदा सूची खाली है")
              : t("No matches found", "कोई उत्पाद नहीं मिला")
          }
          body={
            saved
              ? t("Tap a heart to save a piece.", "पसंद करने के लिए दिल दबाएँ।")
              : t("Try another search or filter.", "दूसरा नाम या फ़िल्टर आज़माएँ।")
          }
        />
      }
      renderItem={({ item: p }) => {
        const available = p.options.some((o) => inStock(p, o));
        return (
          <View
            style={{
              width,
              marginBottom: 18,
              backgroundColor: cardBg,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: line,
              overflow: "hidden",
              ...s.shadowBtn,
            }}
          >
            <Pressable
              testID={"item-" + p.id}
              onPress={() => open(p)}
              style={{ flex: 1 }}
            >
              <View>
                <Image
                  source={{ uri: base + p.image }}
                  style={{
                    width,
                    height: width * 1.24,
                    backgroundColor: "#ebe6db",
                  }}
                />
                {!available && (
                  <View style={{ position: "absolute", left: 8, bottom: 8 }}>
                    <Badge tone="danger">{t("Sold out", "स्टॉक खत्म")}</Badge>
                  </View>
                )}
              </View>
              <View style={{ padding: 10, gap: 4, flex: 1 }}>
                <T numberOfLines={1} style={s.small}>
                  {p.fabric ? t("Fabric", "कपड़ा") : p.kind} · {p.color}
                </T>
                <T style={[s.price, { fontSize: 15, flex: 1 }]} numberOfLines={2}>
                  {nameOf(p, hi)}
                </T>
                <T style={{ fontFamily: "Bold", color: green }}>
                  {money(p.price)}
                  {p.fabric ? " / m" : ""}
                </T>
                <View
                  style={[
                    s.between,
                    {
                      borderTopWidth: 1,
                      borderColor: line,
                      paddingTop: 7,
                      marginTop: 3,
                    },
                  ]}
                >
                  <T style={[s.link, { fontSize: 13 }]}>
                    {!available
                      ? t("Sold out", "स्टॉक खत्म")
                      : p.fabric
                        ? t("Choose length", "लंबाई चुनें")
                        : t("Choose size", "साइज़ चुनें")}
                  </T>
                  <Icon name="Next" size={14} color={clay} />
                </View>
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={"Save " + p.id}
              hitSlop={6}
              onPress={() => toggle(p)}
              style={{
                position: "absolute",
                top: 8,
                right: 8,
                backgroundColor: "#fcfaf5ee",
                padding: 8,
                borderRadius: 20,
              }}
            >
              <Icon name="Saved" size={18} fill={likes.includes(p.id)} />
            </Pressable>
          </View>
        );
      }}
    />
  );
}
export function Detail({ ctx, p }) {
  const { w, t, hi, likes, toggle, c, add, bag } = ctx;
  const [opt, pick] = useState(
      p.options.find((o) => inStock(p, o, bag)) || p.options[0],
    ),
    [pin, setPin] = useState(""),
    [zoom, setZoom] = useState(null);
  const photos = [...new Set([p.image, ...(p.gallery || [])])];
  const valid = /^[1-9]\d{5}$/.test(pin),
    allowed = !c.pins.length || c.pins.includes(pin),
    available = inStock(p, opt, bag);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={s.section}
        keyboardShouldPersistTaps="handled"
      >
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
        >
          {photos.map((src) => (
            <Pressable
              key={src}
              accessibilityRole="button"
              accessibilityLabel="View full screen photo"
              onPress={() => setZoom(src)}
            >
              <Image
                source={{ uri: base + src }}
                style={[
                  s.img,
                  { width: w - 36, height: Math.min((w - 36) * 1.15, 480) },
                ]}
              />
            </Pressable>
          ))}
        </ScrollView>
        <View style={{ gap: 4 }}>
          <T style={s.label}>
            {p.kind} · {p.id} · {p.color}
          </T>
          <T style={s.title}>{nameOf(p, hi)}</T>
          <View style={s.between}>
            <T style={[s.price, { fontSize: 19, color: green }]}>
              {money(p.price)}
              {p.fabric ? " / m" : ""}
            </T>
            <Badge tone={available ? "ok" : "danger"}>
              {available
                ? t("In stock", "उपलब्ध")
                : t("Out of stock", "उपलब्ध नहीं")}
            </Badge>
          </View>
        </View>
        <Modal
          visible={!!zoom}
          transparent
          animationType="fade"
          onRequestClose={() => setZoom(null)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "#0e1f1ae8",
              justifyContent: "center",
              padding: 16,
            }}
          >
            {!!zoom && (
              <Image
                source={{ uri: base + zoom }}
                resizeMode="contain"
                style={{ width: "100%", height: "80%" }}
              />
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close photo viewer"
              onPress={() => setZoom(null)}
              style={{
                position: "absolute",
                top: 44,
                right: 18,
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: paper,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="Close" size={20} color={green} />
            </Pressable>
          </View>
        </Modal>
        {p.fabric && (
          <T style={s.small}>
            {t(
              "Unstitched fabric. Model photos show styling ideas.",
              "बिना सिला कपड़ा। मॉडल की तस्वीर उदाहरण है।",
            )}
          </T>
        )}
        <T style={s.price}>
          {p.fabric ? t("Cut length", "लंबाई") : t("Size", "साइज़")}
        </T>
        <View style={s.wrap}>
          {p.options.map((o) => (
            <B alt={o !== opt} key={o} onPress={() => pick(o)}>
              {o + (p.fabric ? " m" : "")}
            </B>
          ))}
        </View>
        {ctx.user && !inStock(p, opt) && (
          <B
            alt
            onPress={() =>
              ctx.run(() =>
                ctx.act(
                  ctx.account.watches.some(
                    (x) => x.id === p.id && x.option === opt,
                  )
                    ? "unwatch"
                    : "watch",
                  { id: p.id, option: opt },
                ),
              )
            }
          >
            {ctx.account.watches.some((x) => x.id === p.id && x.option === opt)
              ? t("Stop stock alerts", "अलर्ट बंद करें")
              : t("Notify when available", "उपलब्ध होने पर बताएँ")}
          </B>
        )}
        {!ctx.user && !inStock(p, opt) && (
          <T style={s.small}>
            {t(
              "Sign in under Account to get restock alerts.",
              "उपलब्ध होने की सूचना के लिए खाता टैब में लॉगिन करें।",
            )}
          </T>
        )}
        <T style={s.small}>
          {p.stock[p.fabric ? "roll" : opt] || 0}
          {p.fabric ? " m" : ""} {t("in stock", "उपलब्ध")}
          {!inStock(p, opt, bag)
            ? " · " +
              (p.fabric
                ? t(
                    `Not enough stock for ${opt} m`,
                    `${opt} मीटर के लिए पर्याप्त स्टॉक नहीं`,
                  )
                : t("Currently sold out", "फिलहाल उपलब्ध नहीं"))
            : ""}
        </T>
        {[p.description, p.measurements, p.care].filter(Boolean).map((v, i) => (
          <T key={i}>{v}</T>
        ))}
        <View style={s.row}>
          {!!String(c.whatsapp || "").replace(/\D/g, "") && (
            <B
              alt
              style={{ flex: 1, minHeight: 44 }}
              onPress={() => {
                const wa = String(c.whatsapp).replace(/\D/g, "");
                const text =
                  "Hello! I'd like to ask about " +
                  nameOf(p, hi) +
                  " (" +
                  p.id +
                  ", " +
                  opt +
                  (p.fabric ? " m" : "") +
                  ", " +
                  money(p.price) +
                  (p.fabric ? "/m" : "") +
                  ").";
                suspendLock(60000);
                Linking.openURL(
                  "https://wa.me/" + wa + "?text=" + encodeURIComponent(text),
                ).catch(() => {});
              }}
            >
              {t("Ask on WhatsApp", "WhatsApp पर पूछें")}
            </B>
          )}
          <B
            alt
            style={{ flex: 1, minHeight: 44 }}
            onPress={() => {
              Share.share({
                message:
                  nameOf(p, hi) +
                  " (" +
                  p.id +
                  ") — " +
                  money(p.price) +
                  (p.fabric ? " / m" : "") +
                  (c.brand ? "\n" + c.brand : "") +
                  (c.location ? " · " + c.location : ""),
              }).catch(() => {});
            }}
          >
            {t("Share", "शेयर करें")}
          </B>
        </View>
        <Field
          title={t("Delivery PIN", "डिलीवरी पिन")}
          value={pin}
          maxLength={6}
          keyboardType="number-pad"
          onChangeText={setPin}
        />
        {!!pin && (
          <T>
            {!valid
              ? t("Enter 6 digits", "6 अंक डालें")
              : !allowed
                ? t("Outside delivery area", "डिलीवरी उपलब्ध नहीं")
                : (c.mode === "live"
                    ? t("Estimated delivery", "अनुमानित डिलीवरी")
                    : t(
                        "Preview only · no courier booking",
                        "पूर्वावलोकन · बुकिंग नहीं",
                      )) +
                  (c.fulfilment.days
                    ? " · " + c.fulfilment.days + t(" days", " दिन")
                    : "")}
          </T>
        )}
        {(c.fulfilment.days > 0 || c.fulfilment.limit > 0 || c.mode !== "demo") && (
          <View style={[s.card, { padding: 12, gap: 6 }]}>
            {c.mode !== "demo" && (
              <T style={s.small}>
                {t("✓ Secure Razorpay payment (UPI, Card, Netbanking)", "✓ रेज़रपे सुरक्षित भुगतान")}
              </T>
            )}
            {c.fulfilment.limit > 0 && (
              <T style={s.small}>
                {t(
                  `✓ Cash on delivery available up to ${money(c.fulfilment.limit)}`,
                  `✓ ${money(c.fulfilment.limit)} तक कैश ऑन डिलीवरी उपलब्ध`,
                )}
              </T>
            )}
            {c.fulfilment.days > 0 && (
              <T style={s.small}>
                {t(
                  `✓ Easy ${c.fulfilment.days}-day return & exchange window`,
                  `✓ ${c.fulfilment.days} दिन की आसान वापसी और बदलाव सुविधा`,
                )}
              </T>
            )}
          </View>
        )}
        <T style={s.heading}>
          {t("Reviews", "समीक्षाएँ")} · {p.reviews.length}
        </T>
        {p.reviews.map((r, i) => (
          <T key={i}>
            {"★".repeat(r.stars)} {r.body}
          </T>
        ))}
      </ScrollView>
      <View style={[s.row, s.bar]}>
        <B alt label="Wishlist" onPress={() => toggle(p)}>
          <Icon name="Saved" fill={likes.includes(p.id)} />
        </B>
        <B
          testID="add"
          style={{ flex: 1 }}
          disabled={!inStock(p, opt, bag) || c.paused}
          onPress={() => add(p, opt)}
        >
          {!inStock(p, opt, bag)
            ? t("Out of stock", "स्टॉक खत्म")
            : c.paused
              ? t("Checkout paused", "चेकआउट रुका है")
              : t("Add to bag", "बैग में जोड़ें") +
                " · " +
                money(p.price * units(p, opt))}
        </B>
      </View>
    </View>
  );
}
