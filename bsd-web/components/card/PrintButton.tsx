"use client";

export default function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="press mt-4 min-h-12 rounded-full bg-teal-700 px-6 text-base font-semibold text-white hover:bg-teal-800">Print or save as PDF</button>
  );
}
