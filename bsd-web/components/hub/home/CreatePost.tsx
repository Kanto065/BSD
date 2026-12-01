"use client";

// "+ Create Post" opens the same bottom sheet as the + button (HubFab, dialog#fab-sheet).
export default function CreatePost({ label, className }: { label: string; className: string }) {
  return (
    <button type="button" aria-haspopup="dialog" onClick={() => (document.getElementById("fab-sheet") as HTMLDialogElement | null)?.showModal()} className={className}>
      {label}
    </button>
  );
}
