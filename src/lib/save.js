// HD export size, canvas -> PNG save, and a short hash for file names
export const HD_SIZE = 1080;

const isIOS = () =>
  /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

// In-app browsers often ignore <a download>
const isInApp = () =>
  /Instagram|FBAN|FBAV|Line\/|TikTok|musical_ly|BytedanceWebview/i.test(
    navigator.userAgent,
  );

/**
 * Saves the canvas as PNG. Resolves with { status }:
 * "saved" | "cancelled" | "manual" (with `url`, so the user can long-press the image).
 */
export async function saveCanvas(canvas, name) {
  const manual = () => ({ status: "manual", url: canvas.toDataURL("image/png") });

  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) return manual();

  // iOS and in-app browsers: the native share sheet has "Save Image"
  if (isIOS() || isInApp()) {
    const file = new File([blob], `${name}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return { status: "saved" };
      } catch (error) {
        return error.name === "AbortError" ? { status: "cancelled" } : manual();
      }
    }
    if (isInApp()) return manual();
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Safari needs the URL to stay alive after the click
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return { status: "saved" };
}

// FNV-1a hash of the JSON-serialized value, cut to 6 hex chars (file name suffix,
// e.g. morpli-letter-A-7B21D4.png)
export function hashId(value) {
  const s = JSON.stringify(value);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, "0").slice(0, 6);
}
