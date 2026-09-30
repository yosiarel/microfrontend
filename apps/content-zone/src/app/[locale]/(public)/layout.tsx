import { Header } from '@cheerfully/shared/components/layout/Header';
import { Footer } from '@cheerfully/shared/components/layout/Footer';
import { FloatingWhatsApp } from '@cheerfully/shared/components/ui/FloatingWhatsApp/FloatingWhatsApp';
import { WishlistSync } from '@cheerfully/shared/components/providers/WishlistSync';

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
