import { toast } from "sonner";
import Swal from "sweetalert2";

/**
 * Feedback policy (anti-irritation):
 * - Toast errors always.
 * - Toast success only for meaningful milestones (upload, compose, send, delete).
 * - Never toast for routine saves, renames, preview, nav, or logout.
 * - Confirm only for destructive / irreversible actions.
 */

export function notifySuccess(message: string) {
  toast.success(message, { duration: 2600 });
}

export function notifyError(message: string) {
  toast.error(message, { duration: 4200 });
}

export function notifyInfo(message: string) {
  toast.message(message, { duration: 2400 });
}

export function notifyWarning(message: string) {
  toast.warning(message, { duration: 3200 });
}

type ConfirmOptions = {
  title: string;
  text?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
};

/** Branded SweetAlert2 confirm — use for deletes / irreversible sends only. */
export async function confirmAction(opts: ConfirmOptions): Promise<boolean> {
  const result = await Swal.fire({
    title: opts.title,
    text: opts.text,
    icon: opts.danger ? "warning" : "question",
    showCancelButton: true,
    focusCancel: true,
    reverseButtons: true,
    confirmButtonText: opts.confirmText || "Confirm",
    cancelButtonText: opts.cancelText || "Cancel",
    buttonsStyling: false,
    customClass: {
      popup: "dm-swal",
      title: "dm-swal-title",
      htmlContainer: "dm-swal-text",
      actions: "dm-swal-actions",
      confirmButton: opts.danger ? "dm-swal-confirm-danger" : "dm-swal-confirm",
      cancelButton: "dm-swal-cancel",
      icon: "dm-swal-icon",
    },
  });
  return result.isConfirmed;
}
