import { createServerFn } from "@tanstack/react-start";

export type InstallGuideInput = {
  device: string;
  browser: string;
  goal: string;
  notes: string;
};

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export const getInstallGuide = createServerFn({ method: "POST" })
  .inputValidator((input: InstallGuideInput): InstallGuideInput => ({
    device: clip(input?.device, 60),
    browser: clip(input?.browser, 60),
    goal: clip(input?.goal, 80),
    notes: clip(input?.notes, 500),
  }))
  .handler(async ({ data }): Promise<{ steps: string; error?: string }> => {
    if (!data.device) return { steps: "", error: "Please choose your device." };
    const instructions =
      `You help visitors install the Sentinels Cinematic Universe lore archive, a web app. ` +
      `It supports "Add to Home Screen"/"Install app" from the browser (it has a web app manifest and icons), ` +
      `and an Android package can be made with PWABuilder (pwabuilder.com → enter the URL → Package for stores → Android). ` +
      `There is no App Store or Play Store listing yet. Give short, numbered, device-specific steps in plain language, ` +
      `then one line of troubleshooting tips. No more than 10 steps. Plain text only, no markdown symbols like ** or #. Never invent features.`;
    const promptInput = `Device: ${data.device}\nBrowser: ${data.browser || "unknown"}\nWhat they want: ${data.goal || "install on home screen"}\nExtra notes: ${data.notes || "none"}`;

    try {
      const { generateGemini, pickGeminiKey } = await import("./gemini.server");
      const text = await generateGemini(pickGeminiKey("chat"), {
        contents: [{ role: "user", parts: [{ text: promptInput }] }],
        config: { systemInstruction: instructions, maxOutputTokens: 900 },
      });
      return text.trim()
        ? { steps: text.trim() }
        : { steps: "", error: "No guide was returned. Please try again." };
    } catch (err) {
      console.error("install guide gemini error", err);
      return { steps: "", error: "The guide is unavailable right now. Please try again later." };
    }
  });
