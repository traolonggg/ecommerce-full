"use client"

import Link from "next/link"
import { useTranslations } from "next-intl"
import { Facebook, Instagram, Youtube, Twitter, CreditCard, Truck, Shield, Headphones } from "lucide-react"
import { getShopCatalogUrl } from "@/lib/shop-url"

export function Footer() {
  const t = useTranslations("footer")
  const shopCatalog = getShopCatalogUrl()
  return (
    <footer className="bg-foreground text-background">
      <div className="container mx-auto px-4">
        {/* Main footer */}
        <div className="py-12 lg:py-16">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {/* Brand */}
            <div className="col-span-2 md:col-span-1">
              <Link href="/" className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <span className="text-primary-foreground font-bold text-sm">M</span>
                </div>
                <span className="text-lg font-bold">Mtiktech</span>
              </Link>
              <p className="text-sm text-background/60 mb-4 leading-relaxed">
                {t("brandDesc")}
              </p>
              <div className="flex gap-3">
                <Link href="#" className="w-9 h-9 rounded-full bg-background/10 flex items-center justify-center hover:bg-primary transition-colors">
                  <Facebook className="w-4 h-4" />
                </Link>
                <Link href="#" className="w-9 h-9 rounded-full bg-background/10 flex items-center justify-center hover:bg-primary transition-colors">
                  <Instagram className="w-4 h-4" />
                </Link>
                <Link href="#" className="w-9 h-9 rounded-full bg-background/10 flex items-center justify-center hover:bg-primary transition-colors">
                  <Youtube className="w-4 h-4" />
                </Link>
                <Link href="#" className="w-9 h-9 rounded-full bg-background/10 flex items-center justify-center hover:bg-primary transition-colors">
                  <Twitter className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-4">{t("productsTitle")}</h4>
              <ul className="space-y-2 text-sm text-background/60">
                <li><Link href={shopCatalog} className="hover:text-background transition-colors">{t("laptop")}</Link></li>
                <li><Link href={shopCatalog} className="hover:text-background transition-colors">{t("phone")}</Link></li>
                <li><Link href={shopCatalog} className="hover:text-background transition-colors">{t("headphones")}</Link></li>
                <li><Link href={shopCatalog} className="hover:text-background transition-colors">{t("smartwatch")}</Link></li>
                <li><Link href={shopCatalog} className="hover:text-background transition-colors">{t("accessories")}</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">{t("supportTitle")}</h4>
              <ul className="space-y-2 text-sm text-background/60">
                <li><Link href="#" className="hover:text-background transition-colors">{t("helpCenter")}</Link></li>
                <li><Link href="#" className="hover:text-background transition-colors">{t("warranty")}</Link></li>
                <li><Link href="#" className="hover:text-background transition-colors">{t("returns")}</Link></li>
                <li><Link href="#" className="hover:text-background transition-colors">{t("payment")}</Link></li>
                <li><Link href="#" className="hover:text-background transition-colors">{t("shipping")}</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">{t("contactTitle")}</h4>
              <ul className="space-y-2 text-sm text-background/60">
                <li>{t("hotline")}</li>
                <li>{t("email")}</li>
                <li>{t("address")}</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Trust badges */}
        <div className="py-6 border-t border-background/10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-3">
              <Truck className="w-6 h-6 text-primary" />
              <div>
                <span className="text-sm font-medium block">{t("fastShipping")}</span>
                <span className="text-xs text-background/60">{t("nationwide")}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-primary" />
              <div>
                <span className="text-sm font-medium block">{t("genuineWarranty")}</span>
                <span className="text-xs text-background/60">{t("warrantyPeriod")}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <CreditCard className="w-6 h-6 text-primary" />
              <div>
                <span className="text-sm font-medium block">{t("diversePayment")}</span>
                <span className="text-xs text-background/60">{t("paymentMethods")}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Headphones className="w-6 h-6 text-primary" />
              <div>
                <span className="text-sm font-medium block">{t("support247")}</span>
                <span className="text-xs text-background/60">{t("alwaysReady")}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="py-6 border-t border-background/10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-background/60">
              {t.rich("copyright", { developer: (chunks) => <span className="text-primary font-medium">{chunks}</span> })}
            </p>
            <div className="flex items-center gap-4">
              <Link href="#" className="text-sm text-background/60 hover:text-background transition-colors">
                {t("termsOfService")}
              </Link>
              <Link href="#" className="text-sm text-background/60 hover:text-background transition-colors">
                {t("privacyPolicy")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
