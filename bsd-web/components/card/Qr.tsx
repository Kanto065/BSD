"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";

/** A QR drawn in the browser. A tap opens it full screen on white, which is the brightest the phone screen can show it. */
export default function Qr({ text, label }: { text: string; label: string }) {
  const [svg, setSvg] = useState<string | null>(null);
  const big = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let alive = true;
    QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#FFFFFF" } })
      .then((s) => alive && setSvg(s))
      .catch(() => alive && setSvg(null));
    return () => {
      alive = false;
    };
  }, [text]);
  if (!svg) return <div className="mx-auto aspect-square w-full max-w-[260px] rounded-xl bg-white" aria-hidden="true" />;
  // The svg is made here by the qrcode library from our own token or code, never from user input.
  const html = { __html: svg };
  return (
    <>
      <button type="button" aria-label={`${label}. Tap for full screen`} onClick={() => big.current?.showModal()} className="mx-auto block aspect-square w-full max-w-[260px] rounded-xl bg-white p-2 focus-visible:outline-white [&>span>svg]:h-full [&>span>svg]:w-full">
        <span className="block h-full w-full" dangerouslySetInnerHTML={html} />
      </button>
      <dialog ref={big} aria-label={label} onClick={() => big.current?.close()} className="m-0 h-dvh max-h-none w-screen max-w-none bg-white p-6">
        <div className="flex h-full flex-col items-center justify-center gap-6">
          <div role="img" aria-label={label} className="w-full max-w-[min(90vw,70vh)] [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={html} />
          <button type="button" className="min-h-12 rounded-full border border-slate-400 px-8 text-base font-semibold text-slate-900">Close</button>
        </div>
      </dialog>
    </>
  );
}
