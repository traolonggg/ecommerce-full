"use client"

import { useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { 
  Laptop, 
  Smartphone, 
  Headphones, 
  Watch, 
  Tablet, 
  Camera, 
  Gamepad2,
  Cable,
  Grid3X3,
  LucideIcon
} from "lucide-react"
import { motion, type Variants } from "framer-motion"
import { getShopCatalogUrl } from "@/lib/shop-url"

const ICON_MAP: Record<string, LucideIcon> = {
  laptop: Laptop,
  "điện thoại": Smartphone,
  "điện thoai": Smartphone,
  smartphone: Smartphone,
  "tai nghe": Headphones,
  headphones: Headphones,
  "đồng hồ": Watch,
  watch: Watch,
  "máy tính bảng": Tablet,
  tablet: Tablet,
  "máy ảnh": Camera,
  camera: Camera,
  gaming: Gamepad2,
  "phụ kiện": Cable,
  accessories: Cable,
}

function getIconForCategory(name: string): LucideIcon {
  const key = name.toLowerCase().trim()
  return ICON_MAP[key] ?? Cable
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: "easeOut",
    },
  },
}

interface CategorySectionProps {
  categories: { id: number; name: string; slug: string }[]
}

export function CategorySection({ categories }: CategorySectionProps) {
  const t = useTranslations("landing")
  const [activeCategory, setActiveCategory] = useState(0)

  if (categories.length === 0) return null

  return (
    <section className="py-12 lg:py-16 bg-background">
      <div className="container mx-auto px-4">
        {/* Section header */}
        <motion.div
          className="flex items-center justify-between mb-8 lg:mb-12"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-2xl lg:text-3xl font-bold text-foreground">{t("categories")}</h2>
          <motion.button 
            className="p-2 border border-border rounded-lg hover:bg-secondary transition-colors"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Grid3X3 className="w-5 h-5 text-muted-foreground" />
          </motion.button>
        </motion.div>

        {/* Categories */}
        <motion.div
          className="flex flex-wrap justify-center gap-4 lg:gap-6"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
        >
          {categories.map((category, index) => {
            const Icon = getIconForCategory(category.name)
            return (
              <Link key={category.id} href={getShopCatalogUrl(category.id)}>
                <motion.span
                  variants={itemVariants}
                  onClick={() => setActiveCategory(index)}
                  className={`flex flex-col items-center gap-2 p-4 lg:p-6 rounded-xl transition-all min-w-25 cursor-pointer ${
                    activeCategory === index
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                      : "bg-card hover:bg-secondary text-foreground border border-border"
                  }`}
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Icon className="w-6 h-6 lg:w-7 lg:h-7" />
                  <span className="text-xs lg:text-sm font-medium whitespace-nowrap">{category.name}</span>
                </motion.span>
              </Link>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}
