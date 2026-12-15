import { useLayoutEffect, useRef, type ComponentProps } from "react";

function outside(dialog: HTMLDialogElement, event: PointerEvent) {
  const rect = dialog.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
}

export function SiteDialog({ children, onDismiss, ...props }: ComponentProps<"dialog"> & { onDismiss: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const root = document.documentElement;
    const gutter = root.style.scrollbarGutter;
    if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = "stable";
    dialog.showModal();
    const controller = new AbortController();
    // Browsers without light dismiss still support native modality and Escape.
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let startedOutside = false;
      dialog.addEventListener("pointerdown", event => { startedOutside = outside(dialog, event); }, { signal: controller.signal });
      dialog.addEventListener("pointerup", event => {
        if (startedOutside && outside(dialog, event)) dialog.close();
      }, { signal: controller.signal });
    }
    return () => {
      controller.abort();
      dialog.close();
      root.style.scrollbarGutter = gutter;
    };
  }, []);

  return (
    <dialog {...props} ref={ref} closedby="any" onClose={event => { if (!event.currentTarget.open) onDismiss(); }}
      onKeyDown={event => {
        // Native modality isolates the page, but Chromium can tab into the browser toolbar.
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>("button:enabled, a[href]");
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && event.target === first) { event.preventDefault(); last.focus(); }
        if (!event.shiftKey && event.target === last) { event.preventDefault(); first.focus(); }
      }}>
      {children}
    </dialog>
  );
}
