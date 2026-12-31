import { showToast } from './uiHelpers.js';

let deferredPrompt = null;
let initialized = false;

export function isStandaloneMode() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

export function isIosSafari() {
  const ua = window.navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIos && isSafari;
}

export function canShowInstallPrompt() {
  if (isStandaloneMode()) return false;
  return Boolean(deferredPrompt || isIosSafari());
}

function syncInstallButtons() {
  const show = canShowInstallPrompt();
  document.querySelectorAll('[data-pwa-install-btn]').forEach((btn) => {
    if (show) {
      btn.classList.remove('d-none');
    } else {
      btn.classList.add('d-none');
    }
  });
}

function syncOfflineBanner() {
  const banner = document.getElementById('offlineBanner');
  if (!banner) return;
  if (navigator.onLine) {
    banner.classList.add('d-none');
  } else {
    banner.classList.remove('d-none');
  }
}

export async function triggerPwaInstall() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    try {
      const choice = await deferredPrompt.userChoice;
      if (choice && choice.outcome === 'accepted') {
        showToast('Aplikasi sekolah sedang dipasang ke perangkat Anda.', 'success');
      }
    } catch (_) {
      // Abaikan jika prompt ditutup
    }
    deferredPrompt = null;
    syncInstallButtons();
    return;
  }
  if (isIosSafari()) {
    const modalEl = document.getElementById('iosInstallModal');
    if (modalEl && window.bootstrap) {
      window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }
    return;
  }
  showToast('Gunakan menu browser lalu pilih "Instal aplikasi" atau "Tambahkan ke layar utama".', 'warning');
}

export function initPwa() {
  if (initialized) {
    syncInstallButtons();
    syncOfflineBanner();
    return;
  }
  initialized = true;

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((err) => {
        console.warn('Service worker gagal didaftarkan:', err && err.message);
      });
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    syncInstallButtons();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    syncInstallButtons();
    showToast('Portal SMPN 3 Gangga berhasil dipasang.', 'success');
  });

  window.addEventListener('online', () => {
    syncOfflineBanner();
    showToast('Koneksi internet kembali aktif.', 'success');
  });

  window.addEventListener('offline', () => {
    syncOfflineBanner();
    showToast('Anda sedang offline. Menampilkan halaman yang tersimpan.', 'warning');
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pwa-install-btn]');
    if (!btn) return;
    e.preventDefault();
    triggerPwaInstall();
  });

  syncInstallButtons();
  syncOfflineBanner();
}

export function refreshPwaButtons() {
  syncInstallButtons();
  syncOfflineBanner();
}
