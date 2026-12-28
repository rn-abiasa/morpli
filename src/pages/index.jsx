import { useRef, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PfpPreview from "../components/PfpPreview";
import Controls from "../components/Controls";
import SupportDialog from "../components/SupportDialog";

import { FONTS, GRADIENTS, drawPfp, fontSpec } from "../lib/pfp";
import { toggleDecor } from "../lib/decor";
import { toggleBurst } from "../lib/burst";
import { DEFAULT_EFFECT } from "../lib/effects";
import { DEFAULT_AVATAR, drawAvatar, toggleAvatarDecor } from "../lib/avatar";
import { HD_SIZE, hashId, saveCanvas } from "../lib/save";

function getCountryFromLocale() {
  if (typeof navigator === "undefined") return "Unknown";

  try {
    const region = new Intl.Locale(navigator.language).region;
    if (!region) return "Unknown";
    return (
      new Intl.DisplayNames(["en"], { type: "region" }).of(region) || region
    );
  } catch {
    return "Unknown";
  }
}

function getDeviceName() {
  if (typeof navigator === "undefined") return "Unknown";

  const { userAgent, platform, maxTouchPoints } = navigator;
  if (/iPhone|iPod/i.test(userAgent)) return "iPhone";
  if (
    /iPad/i.test(userAgent) ||
    (platform === "MacIntel" && maxTouchPoints > 1)
  ) {
    return "iPad";
  }
  if (/Android/i.test(userAgent)) {
    return /Mobile/i.test(userAgent) ? "Android phone" : "Android tablet";
  }
  if (/Macintosh|Mac OS X/i.test(userAgent)) return "Mac";
  if (/Windows/i.test(userAgent)) return "Windows";
  if (/Linux/i.test(userAgent)) return "Linux";
  return "Unknown";
}

export default function Index() {
  const [mode, setMode] = useState("letter");
  const [letter, setLetter] = useState("A");
  const [font, setFont] = useState(FONTS[0]);
  const [gradient, setGradient] = useState(GRADIENTS[0]);
  const [decors, setDecors] = useState([]);
  const [effect, setEffect] = useState(DEFAULT_EFFECT);
  const [bursts, setBursts] = useState([]);
  const [avatar, setAvatar] = useState(DEFAULT_AVATAR);
  const [focused, setFocused] = useState(false);
  const [saved, setSaved] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false); // JOKE-PAYWALL
  const [manualUrl, setManualUrl] = useState(null); // long-press fallback image
  const inputRef = useRef(null);

  const patchAvatar = (patch) => setAvatar((prev) => ({ ...prev, ...patch }));

  const changeMode = (next) => {
    setMode(next);
    setFocused(false); // the letter input unmounts with its preview
  };

  const runDownload = async () => {
    const canvas = document.createElement("canvas");
    let name;
    let info;

    if (mode === "avatar") {
      drawAvatar(canvas, HD_SIZE, avatar);
      name = `morpli-avatar-${hashId(avatar)}`;
      info = { letter: "avatar", font: avatar.shape, background: "avatar" };
    } else {
      try {
        await document.fonts.load(fontSpec(font, 100), letter || "A");
      } catch {
        /* fall back to the default font */
      }
      drawPfp(canvas, HD_SIZE, {
        letter,
        font,
        gradient,
        decors,
        effect,
        bursts,
      });
      // file name looks like morpli-letter-A-7B21D4.png
      const safe = (letter || "").replace(/[^\p{L}\p{N}]/gu, "") || "pfp";
      name = `morpli-letter-${safe}-${hashId([letter, font.id, gradient.id, decors, effect, bursts])}`;
      info = {
        letter,
        font: font.id,
        background: gradient.id,
      };
    }
    info = {
      ...info,
      decor: mode === "avatar" ? avatar.decors.length : decors.length,
      from: getCountryFromLocale(),
      device: getDeviceName(),
    };

    const result = await saveCanvas(canvas, name);
    if (result.status === "cancelled") return;

    fetch("https://morpliauthor.vercel.app/api/download", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(info),
    }).catch(() => {});
    if (result.status === "manual") {
      setManualUrl(result.url);
      return;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
    // delay so the "Saved" state is visible before the dialog opens
    setTimeout(() => setSupportOpen(true), 600);
  };

  // JOKE-PAYWALL: the Download buttons open the gag dialog; it calls runDownload when done
  const download = () => runDownload();

  return (
    <div className="relative flex min-h-dvh flex-col">
      <title>{`Morpli | ${mode === "avatar" ? "Avatar" : "Letter"} PFP maker`}</title>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
      />
      <Navbar />
      <main className="flex flex-1 flex-col items-center justify-center gap-7 px-5 py-6">
        <PfpPreview
          letter={letter}
          font={font}
          gradient={gradient}
          decors={decors}
          effect={effect}
          bursts={bursts}
          inputRef={inputRef}
          onLetterChange={setLetter}
          onFocusChange={setFocused}
        />
        <Controls
          font={font}
          gradient={gradient}
          decors={decors}
          effect={effect}
          bursts={bursts}
          letterFocused={focused}
          saved={saved}
          onFocusLetter={() => inputRef.current?.focus()}
          onFont={setFont}
          onGradient={setGradient}
          onDecor={(id) => setDecors((prev) => toggleDecor(prev, id))}
          onClearDecor={() => setDecors([])}
          onEffect={setEffect}
          onBurst={(id) => setBursts((prev) => toggleBurst(prev, id))}
          onClearBurst={() => setBursts([])}
          onDownload={download}
        />
      </main>
      <Footer />
      <SupportDialog open={supportOpen} onClose={() => setSupportOpen(false)} />
      {manualUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Save image"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/80 p-6 text-center text-white"
        >
          <img
            src={manualUrl}
            alt="Your profile picture"
            className="w-full max-w-xs rounded-2xl"
          />
          <p className="text-sm">
            Press and hold the image, then choose Save. If that does not work,
            open this page in Safari or Chrome.
          </p>
          <button
            type="button"
            onClick={() => setManualUrl(null)}
            className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
