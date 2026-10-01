import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { locales } from "@/i18n/config";
import { AuthProvider } from "@cheerfully/shared/components/providers/AuthProvider";

export const metadata: Metadata = {
  title: "Cheerfully — Kerajinan Manik-Manik Handmade",
  description:
    "Temukan keindahan kerajinan manik-manik handmade yang unik dan penuh warna. Gelang, kalung, anting, dan cincin dari Cheerfully.",
  icons: {
    icon: "/images/Logo-cheerfuly.png",
    shortcut: "/images/Logo-cheerfuly.png",
    apple: "/images/Logo-cheerfuly.png",
  },
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <AuthProvider>
      <NextIntlClientProvider locale={locale} messages={messages}>
        {children}
      </NextIntlClientProvider>
    </AuthProvider>
  );
}
