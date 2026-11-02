"use client"

import { useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { Search, X, Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LanguageSwitcher } from "@/components/ui/language-switcher"
import type { User } from "@/types/profile"

interface MobileMenuProps {
  isOpen: boolean
  onClose: () => void
  user: User | null
  loading: boolean
  onSignOut: () => void
  shopCatalogHref: string
  signInHref: string
  shopUrl: string
}

export function MobileMenu({
  isOpen,
  onClose,
  user,
  loading,
  onSignOut,
  shopCatalogHref,
  signInHref,
  shopUrl,
}: MobileMenuProps) {
  const t = useTranslations("header")
  const [searchValue, setSearchValue] = useState("")

  if (!isOpen) return null

  const handleSearch = () => {
    const q = searchValue.trim()
    window.location.href = `${shopUrl}/product/catalog${q ? `?q=${encodeURIComponent(q)}` : ""}`
    onClose()
  }

  return (
    <div className="lg:hidden border-t border-border py-5 bg-background/98 backdrop-blur-lg animate-in slide-in-from-top-4 duration-300 rounded-b-2xl shadow-xl px-1">
      <nav className="flex flex-col gap-1 mb-5">
        <Link
          href="/"
          onClick={onClose}
          className="px-4 py-3 text-sm font-bold text-foreground hover:bg-primary/5 hover:text-primary rounded-xl transition-all duration-150 ease-out cursor-pointer"
        >
          {t("home")}
        </Link>
        <a
          href={shopCatalogHref}
          className="px-4 py-3 text-sm font-semibold text-foreground/80 hover:bg-primary/5 hover:text-primary rounded-xl transition-all duration-150 ease-out cursor-pointer"
        >
          {t("products")}
        </a>
        <Link
          href="#"
          className="px-4 py-3 text-sm font-semibold text-foreground/80 hover:bg-primary/5 hover:text-primary rounded-xl transition-all duration-150 ease-out cursor-pointer"
        >
          {t("support")}
        </Link>
        <Link
          href="#"
          className="px-4 py-3 text-sm font-semibold text-foreground/80 hover:bg-primary/5 hover:text-primary rounded-xl transition-all duration-150 ease-out cursor-pointer"
        >
          {t("contact")}
        </Link>
      </nav>

      <div className="border-t border-border pt-5 flex flex-col gap-4 px-2">
        <div className="flex items-center gap-2.5 bg-secondary/30 border border-border rounded-full px-4 h-11 focus-within:border-primary focus-within:bg-background transition-all duration-150 ease-out">
          <Search className="w-[18px] h-[18px] text-foreground shrink-0" />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleSearch() }}
            placeholder="Tìm kiếm sản phẩm..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none font-semibold cursor-text"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => setSearchValue("")}
              className="text-foreground hover:text-primary transition-colors p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <LanguageSwitcher className="h-10 w-10 rounded-full border border-border shadow-none flex items-center justify-center bg-secondary/30 hover:bg-primary/5 !text-foreground hover:!text-primary hover:!bg-primary/5 [&>button]:border-0 [&>button]:shadow-none [&>button]:w-full [&>button]:h-full [&>button]:cursor-pointer" />
          <button
            type="button"
            className="w-10 h-10 flex items-center justify-center rounded-full border border-border text-foreground hover:text-primary hover:bg-primary/5 transition-colors cursor-pointer"
            aria-label="Wishlist"
          >
            <Heart className="w-[18px] h-[18px]" />
          </button>

          {loading ? (
            <div className="flex-1 h-10 rounded-full bg-secondary/50 animate-pulse" />
          ) : user ? (
            <div className="flex flex-1 gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 h-10 rounded-full font-bold border-border cursor-pointer"
                asChild
              >
                <Link href="/product/account">{t("account")}</Link>
              </Button>
              <Button
                size="sm"
                variant="destructive"
                className="flex-1 h-10 rounded-full font-bold cursor-pointer"
                onClick={onSignOut}
              >
                {t("signOut")}
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              className="flex-1 h-10 rounded-full bg-gradient-to-r from-primary to-accent text-white font-bold shadow-md cursor-pointer"
              asChild
            >
              <a href={signInHref}>{t("signIn")}</a>
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
