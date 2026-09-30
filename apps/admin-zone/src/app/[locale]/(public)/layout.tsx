import { Header } from '@/shared/components/layout/Header';
import { Footer } from '@/shared/components/layout/Footer';
import { FloatingWhatsApp } from '@/shared/components/ui/FloatingWhatsApp/FloatingWhatsApp';
import { WishlistSync } from '@/domains/shop';

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <WishlistSync />
      <main id="main-content">{children}</main>
      <FloatingWhatsApp />
      <Footer />
    </>
  );
}
