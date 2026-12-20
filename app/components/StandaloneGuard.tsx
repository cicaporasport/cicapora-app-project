'use client';

import { useEffect, useState } from 'react';

export default function StandaloneGuard({ children }: { children: React.ReactNode }) {
  const [isStandalone, setIsStandalone] = useState(false);
  const [isDev, setIsDev] = useState(false);

  useEffect(() => {
    // Deteksi mode development
    const isDevelopment = process.env.NODE_ENV === 'development' || 
                          window.location.hostname === 'localhost';
    setIsDev(isDevelopment);

    // Deteksi standalone / PWA
    const standalone = window.matchMedia('(display-mode: standalone)').matches ||
                       (window.navigator as any).standalone === true ||
                       document.referrer.includes('android-app://');

    setIsStandalone(standalone);
  }, []);

  // Lewati guard jika sedang development
  if (isDev) {
    return <>{children}</>;
  }

  // Di production, tetap ketat
  if (!isStandalone) {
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
        <h1 style={{ fontSize: '32px', marginBottom: '16px' }}>Akses Ditolak</h1>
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