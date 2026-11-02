"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { getShopCatalogUrl } from "@/lib/shop-url"
import { Heart, Share2 } from "lucide-react"
import { motion } from "framer-motion"

const Laptop3D = dynamic(
  () => import("@/components/landing/laptop-3d").then((mod) => mod.Laptop3D),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full min-h-screen bg-muted/20 animate-pulse" />
    ),
  }
)

export function HeroSection() {
  const t = useTranslations("hero")
  const tCommon = useTranslations("common")
  const [selectedColor, setSelectedColor] = useState(0)
  const [selectedSize, setSelectedSize] = useState(1)

  const colors = [
    { name: t("colorBlack"), value: "#1a1a2e" },
    { name: t("colorSilver"), value: "#c0c0c0" },
    { name: t("colorWhite"), value: "#f5f5f5" },
  ]
  const sizes = ["256GB", "512GB", "1TB"]

  return (
    <section className="relative min-h-screen w-full overflow-hidden">
      {/* 3D model - full size, nằm phía sau (z-index thấp) */}
      <div className="absolute inset-0 z-0">
        <Laptop3D />
      </div>

      {/* Content overlay - tên sản phẩm và thông tin nằm trên (z-index cao) */}
      <div className="relative z-10 flex min-h-screen flex-col justify-center">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 py-12 lg:py-20 items-center">
            {/* Left content - card nền rõ để chữ đọc được trên 3D trắng đen xám */}
            <div className="flex flex-col justify-center order-2 lg:order-1 rounded-2xl p-5 sm:p-6 lg:p-8 backdrop-blur-md bg-background/98 shadow-2xl border border-border/80 max-w-xl">
            {/* Slide indicator */}
            <motion.div 
              className="flex items-center gap-3 sm:gap-4 mb-6 sm:mb-8 lg:mb-10"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span className="text-4xl sm:text-5xl lg:text-7xl font-bold text-foreground/10">01</span>
              <div className="flex flex-col gap-1.5">
                <div className="w-10 h-0.5 bg-foreground"></div>
                <div className="w-5 h-0.5 bg-foreground/30"></div>
                <div className="w-5 h-0.5 bg-foreground/30"></div>
              </div>
            </motion.div>

            {/* Main heading */}
            <motion.h1 
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold text-foreground leading-[1.1] mb-4 tracking-tight"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              {t("productName")}
              <br />
              <span className="text-primary">{t("productVariant")}</span>
            </motion.h1>

            {/* Description */}
            <motion.p 
              className="text-muted-foreground text-sm lg:text-base mb-8 lg:mb-10 max-w-md leading-relaxed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              {t("description")}
            </motion.p>

            {/* Product options */}
            <motion.div 
              className="flex flex-wrap items-center gap-5 sm:gap-8 lg:gap-12 mb-8 lg:mb-10"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              {/* Price */}
              <div>
                <span className="text-xs text-muted-foreground block mb-1">{tCommon("priceFrom")}</span>
                <span className="text-2xl lg:text-3xl font-bold text-foreground">49.990.000đ</span>
              </div>

              {/* Color */}
              <div>
                <span className="text-xs text-muted-foreground block mb-2">{t("colorLabel")}</span>
                <div className="flex gap-2">
                  {colors.map((color, index) => (
                    <motion.button
                      key={index}
                      onClick={() => setSelectedColor(index)}
                      className={`w-7 h-7 rounded-full border-2 transition-all ${
                        selectedColor === index ? "border-primary ring-2 ring-primary/30" : "border-border"
                      }`}
                      style={{ backgroundColor: color.value }}
                      title={color.name}
                      whileHover={{ scale: 1.15 }}
                      whileTap={{ scale: 0.95 }}
                    />
                  ))}
                </div>
              </div>

              {/* Size */}
              <div>
                <span className="text-xs text-muted-foreground block mb-2">{t("storageLabel")}</span>
                <div className="flex gap-2">
                  {sizes.map((size, index) => (
                    <motion.button
                      key={index}
                      onClick={() => setSelectedSize(index)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-all ${
                        selectedSize === index
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-foreground border-border hover:border-primary"
                      }`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {size}
                    </motion.button>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* CTA Buttons */}
            <motion.div 
              className="flex flex-wrap items-center gap-3"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
            >
              <Button size="lg" className="w-full sm:w-auto px-8 h-12 font-medium" asChild>
                <Link href={getShopCatalogUrl()}>{tCommon("buyNow")}</Link>
              </Button>
              <Button variant="outline" size="icon" className="h-12 w-12">
                <Heart className="w-5 h-5" />
              </Button>
              <Button variant="outline" size="icon" className="h-12 w-12">
                <Share2 className="w-5 h-5" />
              </Button>
            </motion.div>
            </div>

            {/* Right - placeholder để cân layout grid (3D đã chuyển ra background) */}
            <div className="hidden lg:block" aria-hidden />
          </div>
        </div>
      </div>

      {/* Side navigation */}
      <div className="hidden lg:flex flex-col gap-3 fixed left-6 top-1/2 -translate-y-1/2 z-40">
        <motion.div 
          className="w-2 h-2 rounded-full bg-red-500 cursor-pointer hover:scale-125 transition-transform"
          whileHover={{ scale: 1.3 }}
        />
        <motion.div 
          className="w-2 h-2 rounded-full bg-yellow-500 cursor-pointer hover:scale-125 transition-transform"
          whileHover={{ scale: 1.3 }}
        />
        <motion.div 
          className="w-2 h-2 rounded-full bg-blue-500 cursor-pointer hover:scale-125 transition-transform"
          whileHover={{ scale: 1.3 }}
        />
      </div>
    </section>
  )
}
