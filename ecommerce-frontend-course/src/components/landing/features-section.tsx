"use client"

import { Sparkles, BadgePercent, Truck } from "lucide-react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { motion } from "framer-motion"
import { CometCard } from "@/components/ui/comet-card"
import { getShopCatalogUrl } from "@/lib/shop-url"

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
    },
  },
}

export function FeaturesSection() {
  const t = useTranslations("features")
  const tCommon = useTranslations("common")

  const features = [
    { icon: Sparkles, titleKey: "techTitle", descKey: "techDesc" },
    { icon: BadgePercent, titleKey: "priceTitle", descKey: "priceDesc" },
    { icon: Truck, titleKey: "shippingTitle", descKey: "shippingDesc" },
  ]

  return (
    <section className="py-12 lg:py-20 bg-secondary">
      <div className="container mx-auto px-4">
        <motion.h2 
          className="text-2xl lg:text-3xl font-bold text-foreground text-center mb-10 lg:mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          {t.rich("heading", { brand: (chunks) => <span className="text-primary">{chunks}</span> })}
        </motion.h2>

        <motion.div 
          className="grid md:grid-cols-3 gap-6 lg:gap-8"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
        >
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <CometCard key={index}>
                <div className="bg-card rounded-2xl border border-border/50 p-6 lg:p-8 h-full">
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: index * 0.1 }}
                    className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4"
                  >
                    <Icon className="w-6 h-6 text-primary" />
                  </motion.div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">{t(feature.titleKey)}</h3>
                  <p className="text-sm text-muted-foreground mb-4 leading-relaxed">{t(feature.descKey)}</p>
                  <Link
                    href={getShopCatalogUrl()}
                    className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1"
                  >
                    {tCommon("learnMore")}
                    <span className="inline-block">{'>'}</span>
                  </Link>
                </div>
              </CometCard>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}
