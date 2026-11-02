"use client"

import Image from "next/image"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { getShopCatalogUrl } from "@/lib/shop-url"

export function SaleBanner() {
  const t = useTranslations("sale")
  const tCommon = useTranslations("common")

  return (
    <section className="py-12 lg:py-16 bg-background">
      <div className="container mx-auto px-4">
        <div className="relative rounded-2xl overflow-hidden bg-primary">
          <div className="grid md:grid-cols-2 items-center">
            <div className="p-8 lg:p-12">
              <span className="text-xs font-medium text-primary-foreground/70 tracking-wider uppercase mb-2 block">
                {t("badge")}
              </span>
              <h2 className="text-3xl lg:text-4xl font-bold text-primary-foreground mb-4">
                {t("title")}
              </h2>
              <p className="text-primary-foreground/80 mb-6 max-w-md">
                {t("description")}
              </p>
              <Button variant="secondary" size="lg" className="font-semibold" asChild>
                <Link href={getShopCatalogUrl()}>{tCommon("buyNow")}</Link>
              </Button>
            </div>

            {/* Image */}
            <div className="relative aspect-video md:aspect-auto md:h-full">
              <Image
                src="/images/sale-banner.jpg"
                alt="Sale Banner"
                fill
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
