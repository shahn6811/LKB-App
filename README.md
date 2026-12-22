# Linen Khadi Bhandar customer preview

## Open on a phone

1. Keep Windows awake and Tailscale connected on both devices under the same account. No public tunnel is needed.
2. Install Expo Go with SDK 58 support. On iPhone scan Scan-with-Expo.png in Camera. On Android use Scan QR code in Expo Go. Allow local network access when asked.
3. The launcher prints the manual exp:// address. If you added a new device since launch, restart the app launcher to include it. If the phone cannot connect, open http:// followed by the same address and port and /status in the phone browser. Expect packager-status:running. Check Tailscale and restart the preview if needed. Never forward ports on your router.
4. For a PC preview open http://127.0.0.1:4180 in Edge.

## Restart on this PC

Start Desktop\LKB-Mobile\start.cmd first if the original backend is stopped. Wait for http://127.0.0.1:4174/shop/ to load. Then double-click Desktop\LKB-App\Start app.cmd. Keep both windows open. Do not run a second copy while the preview is running. Ctrl+C in the Expo launcher stops the app preview. The launcher generates a fresh QR in its folder. For the initial background session, a Windows restart also stops both processes.

## Try a purchase

- Shop by fabric or ready-made. Search a colour, select a product, choose a cut or size and add to bag. Check quantities, restart the app and check the saved bag. Saved hearts for guests belong to the device. Signed-in hearts come from the store account.
- Try Account with a fictional email. Find the latest code in %LOCALAPPDATA%\LinenKhadiBhandar\preview-mail on Windows. No email is sent externally. Password sign-in and registration are also available.
- Use fictional checkout details. Check a six-digit PIN and review the amount. The preview checks format only unless the store has configured a PIN list. The test order changes the shared demo inventory and appears in the existing admin. No money or shipment is involved.
- Guests should copy the full order ID from their receipt. Paste it into Account to track. Members can open orders from the bell and refresh status. Check cancellation requests in the admin. Test returns and reviews with a delivered member order.
- Try Hindi, sign out, then switch accounts. Confirm the first account's saved products and orders are absent.

See PRIVATE-MOBILE.md for the new owner tools, staff roles, native build requirements and updated test procedures.
