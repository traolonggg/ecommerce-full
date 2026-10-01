"use client"

import Image from "next/image"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"
import { CometCard } from "@/components/ui/comet-card"
import Link from "next/link"
import { getShopCatalogUrl } from "@/lib/shop-url"

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2,
    },
  },
}

export function PromoBanners() {
  const t = useTranslations("promo")

  const promos = [
    {
      titleKey: "newProductTitle",
      headingKey: "newProductHeading",
      descKey: "newProductDesc",
      image: "/images/promo-1.jpg",
      buttonKey: "newProductBtn",
      dark: true
    },
    {
      titleKey: "winterTitle",
      headingKey: "winterHeading",
      descKey: "winterDesc",
      image: "/images/promo-2.jpg",
      buttonKey: "winterBtn",
      dark: false
    }
  ]

  return (
    <section className="py-12 lg:py-16 bg-background">
      <div className="container mx-auto px-4">
        <motion.div 
          className="grid md:grid-cols-2 gap-4 lg:gap-6"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
        >
          {promos.map((promo, index) => (
            <CometCard key={index}>
              <div className={`rounded-2xl overflow-hidden border border-border/50 ${promo.dark ? "bg-foreground" : "bg-card"}`}>
                <div className="grid md:grid-cols-2 h-full">
                  {/* Content */}
                  <div className={`p-6 lg:p-8 flex flex-col justify-center ${
                    promo.dark ? "text-background" : "text-foreground"
                  } ${index === 1 ? "order-2" : ""}`}>
                    <motion.span 
                      className={`text-xs font-medium tracking-wider mb-2 ${
                        promo.dark ? "text-background/60" : "text-muted-foreground"
                      }`}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: 0.1 }}
                    >
                      {t(promo.titleKey)}
                    </motion.span>
                    <motion.h3 
                      className="text-xl lg:text-2xl font-bold mb-3"
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: 0.2 }}
                    >
                      {t(promo.headingKey)}
                    </motion.h3>
                    <motion.p 
                      className={`text-sm mb-4 leading-relaxed ${
                        promo.dark ? "text-background/80" : "text-muted-foreground"
                      }`}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: 0.3 }}
                    >
                      {t(promo.descKey)}
                    </motion.p>
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: 0.4 }}
                    >
                      <Button
                        variant={promo.dark ? "secondary" : "outline"}
                        className="w-fit rounded-xl"
                        asChild
                      >
                        <Link href={getShopCatalogUrl()}>{t(promo.buttonKey)}</Link>
                      </Button>
                    </motion.div>
                  </div>

                  {/* Image */}
                  <div className={`relative aspect-4/3 md:aspect-auto min-h-50 ${index === 1 ? "order-1" : ""}`}>
                    <Image
                      src={promo.image}
                      alt={t(promo.headingKey)}
                      fill
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>
            </CometCard>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
