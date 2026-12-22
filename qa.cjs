const { chromium } = require("playwright"),
  { spawn } = require("child_process"),
  fs = require("fs"),
  { once } = require("events"),
  path = require("path"),
  { DatabaseSync } = require("node:sqlite"),
  assert = require("node:assert");
const folder = path.join(__dirname, "web-build");
const store = path.resolve(
  process.env.LKB_TEST_STORE || path.join(__dirname, "../store"),
);
const dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "lkb-mobile-")),
  dbPath = path.join(dir, "qa.sqlite"),
  mail = path.join(dir, "mail");
let server, gateway, b, p;
async function main() {
  server = spawn(process.execPath, [path.join(store, "server.mjs")], {
    env: {
      ...process.env,
      PORT: "4178",
      SHOP_DB: dbPath,
      SHOP_MODE: "demo",
      NODE_ENV: "test",
      PUBLIC_ORIGIN: "",
      LKB_TEST_MAILBOX: mail,
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  await once(server.stdout, "data");
  const db = new DatabaseSync(dbPath);
  require(path.join(store, "backend/test/fixtures.mjs")).seed(db);
  db.close();
  gateway = require("./gateway.cjs")({
    api: 4178,
    folder,
    pcAddress: "127.0.0.1:4182",
  }).listen(4182, "127.0.0.1");
  b = await chromium.launch({ channel: "msedge" });
  p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(4000);
  p.on("pageerror", (e) => console.log(e.message));
  p.on("response", async (r) => {
    if (r.status() >= 400 && r.url().includes("/api/"))
      console.log(r.status(), (await r.text()).slice(0, 100));
  });
  const btn = (name) => p.getByRole("button", { name, exact: true }).click(),
    fill = (l, v) => p.getByLabel(l, { exact: true }).fill(v),
    test = (x) => p.getByTestId(x).click();
  await p.goto("http://127.0.0.1:4182");
  await btn("Account");
  await fill("Email address", "qa@example.com");
  await btn("Continue with email");
  await p.getByLabel("6-digit code").waitFor();
  const code = fs
    .readFileSync(path.join(mail, fs.readdirSync(mail)[0]), "utf8")
    .match(/\b\d{6}\b/)[0];
  await fill("6-digit code", code);
  await btn("Verify and sign in");
  await p.getByText("Sign out", { exact: true }).waitFor();
  console.log("OTP OK");
  await btn("Shop");
  await btn("Save LKB101");
  await btn("Saved");
  await test("item-LKB101");
  await test("add");
  await btn("Increase");
  await btn("Decrease");
  await test("checkout");
  await fill("Full name", "Test Buyer");
  await fill("Mobile number", "9000000000");
  await fill("Street, city and state", "Test Road, Delhi, Delhi");
  await fill("PIN code", "110001");
  await test("checkout");
  await test("checkout");
  await p.getByText("Refresh status").waitFor();
  await btn("Refresh status");
  await p.getByText("Request cancellation").waitFor();
  const d = await fetch("http://127.0.0.1:4178/api/storefront").then((r) =>
    r.json(),
  );
  assert(d.products.find((x) => x.id === "LKB101").stock.roll < 15);
  console.log("Wishlist, stock, checkout and status OK");
  await fill("Reason", "Testing cancellation");
  await btn("Send request");
  await p.getByText("Order updates").waitFor();
  await btn("Account");
  await btn("Sign out");
  await btn("Saved");
  assert.equal(await p.getByTestId("item-LKB101").count(), 0);
  await btn("Shop");
  await btn("Ready-made");
  await test("item-LKB105");
  await btn("M");
  await test("add");
  await p.reload();
  await btn("Bag");
  await test("checkout");
  await fill("Full name", "Guest Buyer");
  await fill("Mobile number", "9000000000");
  await fill("Street, city and state", "Test Road, Delhi, Delhi");
  await fill("PIN code", "010001");
  assert(await p.getByTestId("checkout").isDisabled());
  await fill("PIN code", "110001");
  await test("checkout");
  await test("checkout");
  await p.getByText("Refresh status").waitFor();
  await btn("Account");
  await btn("Use password");
  await btn("Create account");
  const password = require("crypto").randomUUID();
  async function credentials() {
    await fill("Username", "testshopper");
    await fill("Password · 12+ characters", password);
  }
  await credentials();
  await btn("Create account");
  await p.getByText("Sign out", { exact: true }).waitFor();
  await btn("Saved");
  await p.getByText("Your wishlist").waitFor();
  assert.equal(await p.getByTestId("item-LKB101").count(), 0);
  await btn("Account");
  await btn("Sign out");
  await btn("Use password");
  await credentials();
  await btn("Sign in");
  await p.getByText("Sign out", { exact: true }).waitFor();
  await btn("Saved");
  console.log(
    "Guest bag persistence, PIN validation, guest order, ready-made, second account, password login OK",
  );
  await p.getByText("हिन्दी").click();
  await p.getByText("पसंदीदा", { exact: true }).waitFor();
  console.log("Request, logout isolation and Hindi OK");
}
main()
  .catch(async (e) => {
    console.log(e.message.slice(0, 350));
    process.exitCode = 1;
  })
  .finally(async () => {
    await b?.close();
    gateway?.close();
    server?.kill();
  });
