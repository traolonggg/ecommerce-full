"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { type Locale } from "@/i18n/config";
import { i18nService } from "@/services/i18n.services";
import { setClientLocaleCookie } from "@/lib/locale/locale";

interface LanguageSwitcherProps {
  className?: string;
}

const LOCALE_FLAG: Record<Locale, string> = {
  vi: "🇻🇳",
  en: "🇺🇸",
  ja: "🇯🇵",
  ko: "🇰🇷",
  de: "🇩🇪",
};

export function LanguageSwitcher({ className }: LanguageSwitcherProps) {
  const locale = useLocale();
  const t = useTranslations("common");
  const router = useRouter();
  const queryClient = useQueryClient();
  const [dynamicLocales, setDynamicLocales] = useState<
    Array<{ code: string; label: string }>
  >([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await i18nService.getSupportedLocales();
        if (cancelled) return;
        const fromApi = (res.locales ?? [])
          .map((l) => ({
            code: l.code?.trim().toLowerCase(),
            label:
              l.nativeName?.trim() || l.name?.trim() || l.code?.toUpperCase(),
          }))
          .filter((l) => l.code);
        if (fromApi.length > 0)
          setDynamicLocales(fromApi as Array<{ code: string; label: string }>);
      } catch {
        // fallback hiển thị code nếu API lỗi
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const renderLocales = useMemo(
    () =>
      dynamicLocales.length > 0
        ? dynamicLocales
        : [
            { code: "vi", label: "Tiếng Việt" },
            { code: "en", label: "English" },
            { code: "ja", label: "日本語" },
            { code: "ko", label: "한국어" },
            { code: "de", label: "Deutsch" },
          ],
    [dynamicLocales],
  );

  const handleLocaleChange = (newLocale: string) => {
    if (newLocale === locale) return;
    setClientLocaleCookie(newLocale);
    void queryClient.invalidateQueries();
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
          <span className="text-base leading-none">
            {LOCALE_FLAG[locale as Locale] || "🌐"}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {renderLocales.map((item) => (
          <DropdownMenuItem
            key={item.code}
            onClick={() => handleLocaleChange(item.code)}
          >
            <span className="mr-2">
              {LOCALE_FLAG[item.code as Locale] || "🌐"}
            </span>
            {t(item.code) || item.label} {locale === item.code && "✓"}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
