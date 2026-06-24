import { useCallback, useEffect, useState } from "react";

/**
 * The Document Picture-in-Picture API — a real always-on-top OS window that can
 * host arbitrary HTML, so our mini player floats above every other app. Shipped
 * in Chromium (Chrome/Edge 116+); absent in Firefox/Safari, where we hide the
 * trigger entirely. These types aren't in the TS DOM lib yet, so we declare the
 * slice we use.
 */
interface DocumentPictureInPicture {
  readonly window: Window | null;
  requestWindow(options?: {
    width?: number;
    height?: number;
    disallowReturnToOpener?: boolean;
  }): Promise<Window>;
}

declare global {
  interface Window {
    documentPictureInPicture?: DocumentPictureInPicture;
  }
}

export const docPiPSupported = (): boolean =>
  typeof window !== "undefined" && "documentPictureInPicture" in window;

/**
 * Mirror the host document's styles into the pop-out so Tailwind utilities and
 * our cabinet classes render identically. Same-origin sheets (Vite/Tailwind) are
 * inlined rule-by-rule; cross-origin ones (Google Fonts) can't be read, so we
 * re-link them by href instead.
 */
function copyStyles(src: Document, dest: Document): void {
  for (const sheet of Array.from(src.styleSheets)) {
    try {
      const cssText = Array.from(sheet.cssRules)
        .map((rule) => rule.cssText)
        .join("\n");
      const style = dest.createElement("style");
      style.textContent = cssText;
      dest.head.appendChild(style);
    } catch {
      // Cross-origin stylesheet (e.g. Google Fonts) — cssRules is unreadable.
      if (sheet.href) {
        const link = dest.createElement("link");
        link.rel = "stylesheet";
        if (sheet.media.length) link.media = sheet.media.mediaText;
        link.href = sheet.href;
        dest.head.appendChild(link);
      }
    }
  }
  // Carry the font preconnects across so glyphs load without a flash.
  for (const node of Array.from(
    src.querySelectorAll('link[rel="preconnect"]'),
  )) {
    dest.head.appendChild(node.cloneNode(true));
  }
}

export interface DocumentPiP {
  pipWindow: Window | null;
  supported: boolean;
  open: () => Promise<void>;
  close: () => void;
}

export function useDocumentPiP(
  size: { width: number; height: number } = { width: 340, height: 480 },
): DocumentPiP {
  const [pipWindow, setPipWindow] = useState<Window | null>(null);

  const open = useCallback(async () => {
    const dpip = window.documentPictureInPicture;
    if (!dpip) return;
    if (dpip.window) {
      dpip.window.focus();
      return;
    }
    let win: Window;
    try {
      win = await dpip.requestWindow({
        width: size.width,
        height: size.height,
      });
    } catch (err) {
      // User dismissed the prompt, or the context disallows a pop-out
      // (e.g. an automated browser). Fail quietly — the inline player remains.
      console.warn("Les Ondes — mini-poste indisponible:", err);
      return;
    }
    copyStyles(document, win.document);
    win.document.documentElement.lang = "fr";
    win.document.title = "Les Ondes";
    win.document.body.style.margin = "0";
    // Reset our state the moment the pop-out is closed (user X, OS, or back).
    win.addEventListener("pagehide", () => setPipWindow(null), { once: true });
    setPipWindow(win);
  }, [size.width, size.height]);

  const close = useCallback(() => {
    window.documentPictureInPicture?.window?.close();
    setPipWindow(null);
  }, []);

  // If the host tab goes away, take the pop-out with it.
  useEffect(() => {
    return () => window.documentPictureInPicture?.window?.close();
  }, []);

  return { pipWindow, supported: docPiPSupported(), open, close };
}
