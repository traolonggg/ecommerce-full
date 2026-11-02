"use client"

import Link from "next/link"
import { useTranslations } from "next-intl"
import { motion, type Variants } from "framer-motion"
import { TicketPercent, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatPriceVND } from "@/lib/utils"
import type { LandingCoupon } from "@/lib/api"
import { getShopCatalogUrl } from "@/lib/shop-url"

function discountBadge(c: LandingCoupon): string {
  if (c.discountType === "percentage") {
    return `-${c.discountValue}%`
  }
  return `-${formatPriceVND(c.discountValue)}`
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: "easeOut" },
  },
}

export function CouponPromoSection({ coupons }: { coupons: LandingCoupon[] }) {
  const t = useTranslations("coupons")
  const tCommon = useTranslations("common")

  if (!coupons.length) {
    return null
  }

  return (
    <section className="py-12 lg:py-16 bg-secondary/40 border-y border-border/60">
      <div className="container mx-auto px-4">
        <motion.div
          className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8 lg:mb-10"
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
        >
          <div>
            <p className="text-sm font-medium text-primary uppercase tracking-wider mb-1">
              {t("kicker")}
            </p>
            <h2 className="text-2xl lg:text-3xl font-bold text-foreground">
              {t("title")}
            </h2>
            <p className="text-muted-foreground mt-2 max-w-xl">{t("subtitle")}</p>
          </div>
          <Button asChild variant="outline" className="rounded-xl shrink-0">
            <Link href={getShopCatalogUrl()}>{t("ctaShop")}</Link>
          </Button>
        </motion.div>

        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-40px" }}
        >
          {coupons.map((c) => (
            <motion.div
              key={c.id}
              variants={itemVariants}
              className="group relative rounded-2xl border border-border/70 bg-card p-5 lg:p-6 shadow-sm hover:shadow-md hover:border-primary/30 transition-all duration-300"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <TicketPercent className="h-5 w-5" />
                </div>
                <span className="text-lg font-bold text-primary tabular-nums">
                  {discountBadge(c)}
                </span>
              </div>
              <div className="flex items-center gap-2 mb-2">
                <code className="text-base font-mono font-semibold tracking-wide text-foreground bg-muted/80 px-2.5 py-1 rounded-lg">
                  {c.code}
                </code>
                <Copy className="h-4 w-4 text-muted-foreground opacity-60" aria-hidden />
              </div>
              {c.description ? (
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                  {c.description}
                </p>
              ) : null}
              <p className="text-xs text-muted-foreground">
                {t("minOrder", { amount: formatPriceVND(c.minOrderAmount) })}
              </p>
              <div className="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-primary/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </motion.div>
          ))}
        </motion.div>

        <p className="text-center text-xs text-muted-foreground mt-8">
          {t("hint", { brand: tCommon("brandName") })}
        </p>
      </div>
    </section>
  )
}
