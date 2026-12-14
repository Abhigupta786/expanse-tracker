import Swal from 'sweetalert2';

// Single wrapper over SweetAlert2. Replaces 48 inline Swal.fire calls with
// consistent styling, titles and loading UX.
const base = { allowOutsideClick: false, confirmButtonText: 'OK' };

export const notify = {
  success(title, text) {
    return Swal.fire({ ...base, icon: 'success', title, text, timer: 2000, showConfirmButton: false });
  },
  error(title, text) {
    return Swal.fire({ ...base, icon: 'error', title, text });
  },
  warning(title, text) {
    return Swal.fire({ ...base, icon: 'warning', title, text });
  },
  info(title, html) {
    return Swal.fire({ ...base, icon: 'info', title, html });
  },
  confirm({ title, text, confirmText = 'Yes', cancelText = 'Cancel' }) {
    return Swal.fire({
      ...base,
      icon: 'question',
      title,
      text,
      showCancelButton: true,
      confirmButtonText: confirmText,
      cancelButtonText: cancelText,
    });
  },
  /** Show a blocking loading popup. Returns a close() handle. */
  loading(message = 'Loading...') {
    Swal.fire({
      title: message,
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => Swal.showLoading(),
    });
    return { close: () => Swal.close() };
  },
};
