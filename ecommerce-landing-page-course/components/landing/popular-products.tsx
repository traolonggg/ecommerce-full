"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { Heart, ShoppingCart, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"
import { CometCard } from "@/components/ui/comet-card"
import { formatPriceVND } from "@/lib/utils"
import type { ProductSearchBody } from "@/lib/api"
import { getShopProductUrl, getShopUrl } from "@/lib/shop-url"

function PopularProductCard({ product, index, t }: { product: ProductSearchBody; index: number; t: (key: string) => string }) {
  const description = product.shortDescription || product.description || ""
  return (
    <CometCard>
      <div className="bg-card rounded-2xl overflow-hidden border border-border/50">
        <div className="grid md:grid-cols-2 h-full">
          <div className="relative aspect-square bg-secondary overflow-hidden">
            <Image
              src={product.imageUrl || "/images/placeholder.png"}
              alt={product.name}
              fill
              className="object-cover"
              unoptimized
            />
          </div>

          <div className="p-6 flex flex-col">
            <motion.h3 
              className="text-lg font-bold text-foreground mb-2"
              initial={{ opacity: 0, x: -10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
            >
              {product.name}
            </motion.h3>
            <p className="text-sm text-muted-foreground mb-4 leading-relaxed line-clamp-3">{description}</p>

            <div className="mt-auto">
              <div className="mb-4">
                <span className="text-xs text-muted-foreground block mb-1">{t("price")}</span>
                <span className="text-xl font-bold text-primary">{formatPriceVND(product.price)}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild size="default" className="flex-1 rounded-xl">
                  <Link href={getShopProductUrl(product.id)}>{t("buyNow")}</Link>
                </Button>
                <Button size="icon" variant="outline" className="rounded-xl shrink-0">
                  <Heart className="w-4 h-4" />
                </Button>
                <Button asChild size="icon" variant="outline" className="rounded-xl shrink-0">
                  <Link href={`${getShopUrl()}/product/shopcart`}>
                    <ShoppingCart className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CometCard>
  )
}

export function PopularProducts({ products }: { products: ProductSearchBody[] }) {
  const t = useTranslations("common")
  const tLanding = useTranslations("landing")
  const [currentSlide, setCurrentSlide] = useState(0)

  if (products.length === 0) return null

  return (
    <section className="py-12 lg:py-16 bg-background">
      <div className="container mx-auto px-4">
        <motion.div 
          className="flex flex-wrap items-center justify-between gap-4 mb-8 lg:mb-12"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-2xl lg:text-3xl font-bold text-foreground">{tLanding("featuredProducts")}</h2>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <span className="text-2xl font-bold text-foreground">01</span>
            <div className="hidden md:flex w-32 h-0.5 bg-border">
              <motion.div 
                className="w-1/2 h-full bg-primary"
                initial={{ width: 0 }}
                whileInView={{ width: "50%" }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.3 }}
              />
            </div>
            {products.length > 2 && (
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="icon"
                  className="rounded-xl"
                  onClick={() => setCurrentSlide(Math.max(0, currentSlide - 1))}
                  disabled={currentSlide === 0}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button 
                  variant="outline" 
                  size="icon"
                  className="rounded-xl"
                  onClick={() => setCurrentSlide(Math.min(products.length - 1, currentSlide + 1))}
                  disabled={currentSlide === products.length - 1}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {products.map((product, index) => (
            <PopularProductCard key={product.id} product={product} index={index} t={t} />
          ))}
        </div>
      </div>
    </section>
  )
}
