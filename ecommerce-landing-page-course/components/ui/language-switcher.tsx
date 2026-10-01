"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { locales, type Locale } from "@/i18n/config";
import { setClientLocaleCookie } from "@/lib/locale";

const LOCALE_FLAG: Record<Locale, string> = {
  vi: "🇻🇳",
  en: "🇺🇸",
  ja: "🇯🇵",
  ko: "🇰🇷",
};

interface LanguageSwitcherProps {
  className?: string;
}

export function LanguageSwitcher({ className }: LanguageSwitcherProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations("common");
  const router = useRouter();

  const handleLocaleChange = (newLocale: Locale) => {
    if (newLocale === locale) return;
    setClientLocaleCookie(newLocale);
    router.refresh();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={`h-12 w-12 shrink-0 ${className ?? "rounded-xl"}`}
          aria-label={t("language")}
        >
          <span className="text-base leading-none">{LOCALE_FLAG[locale]}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {locales.map((l) => (
          <DropdownMenuItem key={l} onClick={() => handleLocaleChange(l)}>
            <span className="mr-2">{LOCALE_FLAG[l]}</span>
            {t(l)} {locale === l && "✓"}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
