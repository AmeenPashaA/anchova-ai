import { Toaster } from "sonner";

/** Quiet global toasts — short, few at a time, never stacking noise. */
export function AppToaster() {
  return (
    <Toaster
      position="top-right"
      richColors
      closeButton
      visibleToasts={2}
      duration={2600}
      gap={8}
      toastOptions={{
        classNames: {
          toast: "dm-toast",
          title: "dm-toast-title",
          description: "dm-toast-desc",
        },
      }}
    />
  );
}
