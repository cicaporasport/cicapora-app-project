'use client';

import { useEffect, useState } from 'react';

export default function StandaloneGuard({ children }: { children: React.ReactNode }) {
  const [allowed, setAllowed] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    // 1. Cek mode standalone (PWA / APK)
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes('android-app://');

    // 2. Cek parameter akses khusus
    const urlParams = new URLSearchParams(window.location.search);
    const hasPcAccess = urlParams.get('access') === 'pc-cicapora';

    // 3. Cek apakah sedang di localhost / develop
    const hostname = window.location.hostname;
    const isLocalDev =
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.includes('localhost') ||
      process.env.NODE_ENV === 'development';

    // 4. Cek desktop (opsional, untuk akses PC)
    const isDesktop = !/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );

    // Izinkan jika salah satu kondisi ini terpenuhi:
    // - Sudah standalone (dibuka lewat app)
    // - Sedang di localhost / develop mode
    // - Ada parameter access yang benar (bisa digabung dengan desktop atau tidak)
    if (
      isStandalone ||
      isLocalDev ||
      hasPcAccess ||                    // link khusus cukup dengan parameter ini
      (isDesktop && hasPcAccess)        // tetap support kondisi lama
    ) {
      setAllowed(true);
    }

    setChecked(true);
  }, []);

  if (!checked) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#0a1428',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white'
      }}>
        Memuat...
      </div>
    );
  }

  if (!allowed) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#0a1428',
        color: 'white',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '40px',
        textAlign: 'center',
        fontFamily: 'Arial, sans-serif'
      }}>
        <h1 style={{ fontSize: '36px', marginBottom: '16px' }}>Akses Ditolak</h1>
        <p style={{ fontSize: '18px', maxWidth: '500px', lineHeight: 1.6 }}>
          Aplikasi ini <strong>hanya dapat digunakan</strong> melalui aplikasi yang sudah diinstall (APK).
        </p>
        <p style={{ marginTop: '20px', color: '#94a3b8' }}>
          Silakan buka melalui aplikasi resmi CICAPORA.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}