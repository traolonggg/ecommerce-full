"use client"

import Image from "next/image"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { Star, Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { motion, type Variants } from "framer-motion"
import { formatPriceVND } from "@/lib/utils"
import type { ProductSearchBody } from "@/lib/api"
import { getShopProductUrl, getShopCatalogUrl } from "@/lib/shop-url"

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut",
    },
  },
} satisfies Variants

function ProductCard({ product, t }: { product: ProductSearchBody; t: (key: string) => string }) {
  return (
    <motion.div variants={itemVariants} className="h-full group">
      <div className="bg-card rounded-2xl overflow-hidden border border-border/50 h-full relative aspect-square">
        <Image
          src={product.imageUrl || "/images/placeholder.png"}
          alt={product.name}
          fill
          className="object-cover"
          unoptimized
        />
        {/* Overlay: tên, sao, giá, nút - chỉ hiện khi hover */}
        <div className="absolute inset-0 p-5 lg:p-6 flex flex-col justify-end bg-linear-to-t from-background/95 via-background/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <div className="flex items-center gap-1 mb-2">
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
            <span className="text-sm text-muted-foreground">{product.ratingAverage?.toFixed(1) || "0"}</span>
          </div>
          <h3 className="font-medium text-foreground text-base lg:text-lg mb-2">{product.name}</h3>
          <div className="mb-3">
            {product.compareAtPrice != null && product.compareAtPrice > product.price && (
              <span className="text-sm line-through text-muted-foreground block">
                {formatPriceVND(product.compareAtPrice)}
              </span>
            )}
            <span className="font-bold text-primary text-lg">{formatPriceVND(product.price)}</span>
          </div>
          <div className="flex gap-2">
            <Button asChild size="sm" className="flex-1 rounded-xl text-sm lg:text-base h-10 lg:h-11">
              <Link href={getShopProductUrl(product.id)}>{t("buyNow")}</Link>
            </Button>
            <Button size="icon-sm" variant="outline" className="rounded-xl h-10 w-10 lg:h-11 lg:w-11">
              <Heart className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export function ProductGrid({ products }: { products: ProductSearchBody[] }) {
  const t = useTranslations("common")
  return (
    <section className="py-12 lg:py-16 bg-background">
      <div className="container mx-auto px-4">
        <motion.div 
          className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-5 lg:gap-8"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
        >
          {products.map((product) => (
            <ProductCard key={product.id} product={product} t={t} />
          ))}
        </motion.div>

        <motion.div 
          className="flex flex-wrap items-center justify-between gap-3 mt-8 lg:mt-12"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <div className="flex items-center gap-3 sm:gap-4">
            <span className="text-2xl font-bold text-foreground">01</span>
            <div className="hidden sm:block w-32 h-0.5 bg-border">
              <motion.div 
                className="w-1/3 h-full bg-primary"
                initial={{ width: 0 }}
                whileInView={{ width: "33%" }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.5 }}
              />
            </div>
          </div>
          <Button asChild variant="outline" className="rounded-xl">
            <Link href={getShopCatalogUrl()}>{t("viewAll")}</Link>
          </Button>
        </motion.div>
      </div>
    </section>
  )
}
