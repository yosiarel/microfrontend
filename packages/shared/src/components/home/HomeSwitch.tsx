'use client';

import { useSession } from 'next-auth/react';
import { LandingPage } from './LandingPage';
import { LoggedInHome } from './LoggedInHome';

export function HomeSwitch() {
  const { data: session, status } = useSession();

  // Selama sesi masih dimuat, jangan render kosong. Versi guest dipakai sebagai
  // default, versi login hanya kalau sesinya benar-benar ada. Rendering kosong
  // membuat footer naik ke atas lalu terlempar saat konten muncul (CLS ~0,92).
  if (status === 'authenticated' && session) {
    return <LoggedInHome />;
  }

  return <LandingPage />;
}
