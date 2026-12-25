import { createServerFn } from "@tanstack/react-start";

export type InstallGuideInput = {
  device: string;
  browser: string;
  goal: string;
  notes: string;
};

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

function buildDeterministicInstallGuide(data: InstallGuideInput): string {
  const device = data.device.toLowerCase();
  const browser = data.browser.toLowerCase();
  const goal = data.goal.toLowerCase();

  if (goal.includes("android package") || goal.includes("apk") || goal.includes("play store")) {
    return [
      "1. Open pwabuilder.com in your desktop browser.",
      "2. Paste this archive's live web address into the box and start the scan.",
      "3. Confirm the web app manifest and icons are detected cleanly.",
      "4. Select Package for stores and choose Android.",
      "5. Download the generated package and install the APK on your device (enable installing from this source if prompted).",
      "Troubleshooting: There is no Play Store or App Store listing yet; if PWABuilder flags an offline error, make sure you used the live HTTPS address.",
    ].join("\n");
  }

  if (device.includes("iphone") || device.includes("ipad") || device.includes("ios")) {
    if (browser.includes("chrome") || browser.includes("edge") || browser.includes("firefox")) {
      return [
        "1. Open this archive in Chrome, Edge, or Firefox on your iPhone or iPad.",
        "2. Tap the Share button in the browser address bar or menu.",
        "3. Scroll down and select Add to Home Screen.",
        "4. Keep the name SCU Archive and tap Add in the top corner.",
        "5. Launch the app from your home screen icon.",
        "Troubleshooting: If Add to Home Screen is missing, open the same link in Safari and use Safari's Share button.",
      ].join("\n");
    }
    return [
      "1. Open this archive in Safari on your iPhone or iPad.",
      "2. Tap the Share icon at the bottom (or top on iPad) of the screen.",
      "3. Scroll down the share sheet and tap Add to Home Screen.",
      "4. Confirm the title and tap Add in the upper-right corner.",
      "5. Open SCU Archive from your home screen for the full-screen experience.",
      "Troubleshooting: Make sure you are not in Private Browsing mode and that you tapped Safari's Share icon rather than a link menu.",
    ].join("\n");
  }

  if (device.includes("android")) {
    if (browser.includes("firefox")) {
      return [
        "1. Open this archive in Firefox for Android.",
        "2. Tap the three-dot menu button near the address bar.",
        "3. Select Install (or Add to Home screen).",
        "4. Confirm Add when Android prompts you.",
        "5. Launch SCU Archive from your home screen or app drawer.",
        "Troubleshooting: If Install does not appear, refresh the page once while connected to HTTPS.",
      ].join("\n");
    }
    return [
      "1. Open this archive in Chrome, Edge, or Brave on your Android phone.",
      "2. Tap the three-dot menu in the top-right corner.",
      "3. Tap Install app (or Add to Home screen).",
      "4. Confirm Install on the pop-up prompt.",
      "5. Launch SCU Archive directly from your home screen or app drawer.",
      "Troubleshooting: If you only see Create shortcut, wait a few seconds for the page to finish loading and refresh once.",
    ].join("\n");
  }

  if (device.includes("mac") && browser.includes("safari")) {
    return [
      "1. Open this archive in Safari on macOS (Sonoma or newer).",
      "2. In the top menu bar, click File.",
      "3. Choose Add to Dock.",
      "4. Keep or edit the name SCU Archive and click Add.",
      "5. Open the archive from your Dock like a desktop app.",
      "Troubleshooting: If Add to Dock is greyed out, update macOS or install the app through Chrome or Edge instead.",
    ].join("\n");
  }

  return [
    "1. Open this archive in Chrome, Edge, or Brave on your computer.",
    "2. Look at the right side of the address bar for the Install icon (a monitor or plus symbol).",
    "3. Click the Install icon, or open the browser menu and select Save and share / Apps -> Install SCU Archive.",
    "4. Click Install in the confirmation dialog.",
    "5. Launch SCU Archive from your desktop shortcut, Start menu, or Applications folder.",
    "Troubleshooting: If the Install icon is missing, check that you are not in an incognito/private window and reload the page.",
  ].join("\n");
}

/**
 * Serves tailored, device-specific install steps directly from the server without
 * exposing unauthenticated AI model calls or allowing prompt injection.
 */
export const getInstallGuide = createServerFn({ method: "POST" })
  .inputValidator((input: InstallGuideInput): InstallGuideInput => ({
    device: clip(input?.device, 60),
    browser: clip(input?.browser, 60),
    goal: clip(input?.goal, 80),
    notes: clip(input?.notes, 500),
  }))
  .handler(async ({ data }): Promise<{ steps: string; error?: string }> => {
    if (!data.device) return { steps: "", error: "Please choose your device." };
    return { steps: buildDeterministicInstallGuide(data) };
  });
