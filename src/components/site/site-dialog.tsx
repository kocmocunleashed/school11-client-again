import { useLayoutEffect, useRef, type ComponentProps } from "react";

// Native modality isolates the page and restores focus when the dialog closes.
export function SiteDialog({ children, onDismiss, ...props }: ComponentProps<"dialog"> & { onDismiss: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog {...props} ref={ref} onCancel={onDismiss}
      onMouseDown={event => { if (event.target === event.currentTarget) onDismiss(); }}
      onKeyDown={event => {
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
