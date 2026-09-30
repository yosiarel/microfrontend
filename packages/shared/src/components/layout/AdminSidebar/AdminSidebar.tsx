'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { ZoneAwareLink as Link } from '@/shared/components/navigation/ZoneAwareLink';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useSession, signOut } from 'next-auth/react';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  BookOpen,
  Users,
  Star,
  HelpCircle,
  Inbox,
  Menu,
  X,
  LogOut,
  Home,
} from 'lucide-react';
import styles from './AdminSidebar.module.css';
import { getRoleLabelKey, hasPermission, type Permission } from '@/shared/lib/rbac';

interface AdminMenuItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  permission: Permission;
}

interface AdminMenuSection {
  title: string;
  items: AdminMenuItem[];
}

export function AdminSidebar({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const roleTranslations = useTranslations('admin.roles');
  const pathname = usePathname();
  const { data: session } = useSession();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const prefix = `/${locale}/admin`;

  const menuSections: AdminMenuSection[] = [
    {
      title: 'Menu Utama',
      items: [
        { label: 'Dashboard', href: prefix, icon: <LayoutDashboard size={18} />, permission: 'dashboard.view' },
        { label: 'Produk', href: `${prefix}/products`, icon: <ShoppingBag size={18} />, permission: 'products.manage' },
        { label: 'Pesanan', href: `${prefix}/orders`, icon: <Package size={18} />, permission: 'orders.manage' },
        { label: 'Blog', href: `${prefix}/blog`, icon: <BookOpen size={18} />, permission: 'blog.manage' },
      ],
    },
    {
      title: 'Manajemen',
      items: [
        { label: 'Pengguna', href: `${prefix}/users`, icon: <Users size={18} />, permission: 'users.manage' },
        { label: 'Testimoni', href: `${prefix}/testimonials`, icon: <Star size={18} />, permission: 'testimonials.manage' },
        { label: 'FAQ', href: `${prefix}/faq`, icon: <HelpCircle size={18} />, permission: 'faq.manage' },
        { label: 'Pesan', href: `${prefix}/messages`, icon: <Inbox size={18} />, permission: 'messages.manage' },
      ],
    },
  ];

  const role = session?.user?.role;
  const visibleSections = menuSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => hasPermission(role, item.permission)),
    }))
    .filter((section) => section.items.length > 0);

  const isActive = (href: string) => {
    if (href === prefix) return pathname === prefix;
    return pathname.startsWith(href);
  };

  // Close sidebar on route change (mobile)
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

  // Lock body scroll when sidebar is open on mobile
  useEffect(() => {
    if (isSidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isSidebarOpen]);

  const userName = session?.user?.name || 'Admin';
  const userInitial = userName.charAt(0).toUpperCase();

  return (
    <div className={styles.layout}>
      {/* Sidebar */}
      <aside className={`${styles.sidebar} ${isSidebarOpen ? styles.open : ''}`}>
        <div className={styles.sidebarHeader}>
          <Link href={`/${locale}`} className={styles.sidebarLogo}>
            <Image
              src="/images/Logo-cheerfuly.png"
              alt=""
              width={32}
              height={32}
              className={styles.sidebarLogoIcon}
              aria-hidden="true"
            />
            Cheerfully
          </Link>
          <button
            className={styles.sidebarClose}
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className={styles.sidebarNav} aria-label="Admin navigation">
          {visibleSections.map((section) => (
            <div key={section.title} className={styles.sidebarSection}>
              <p className={styles.sidebarSectionTitle}>{section.title}</p>
              {section.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`${styles.sidebarLink} ${isActive(item.href) ? styles.active : ''}`}
                >
                  {item.icon}
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.sidebarUser}>
            <div className={styles.sidebarAvatar}>{userInitial}</div>
            <div className={styles.sidebarUserInfo}>
              <p className={styles.sidebarUserName}>{userName}</p>
              <p className={styles.sidebarUserRole}>{roleTranslations(getRoleLabelKey(role))}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {isSidebarOpen && (
        <div
          className={styles.sidebarOverlay}
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <main className={styles.main}>
        <div className={styles.topBar}>
          <div className={styles.topBarLeft}>
            <button
              className={styles.menuToggle}
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={22} />
            </button>
          </div>
          <div className={styles.topBarRight}>
            <Link
              href={`/${locale}`}
              className={styles.menuToggle}
              aria-label="Back to site"
              style={{ display: 'flex' }}
            >
              <Home size={20} />
            </Link>
            <button
              className={styles.menuToggle}
              onClick={() => signOut()}
              aria-label="Sign out"
              style={{ display: 'flex' }}
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
        <div className={styles.content}>{children}</div>
      </main>
    </div>
  );
}
