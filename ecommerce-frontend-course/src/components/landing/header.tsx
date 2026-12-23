"use client"

import { useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { Heart, ShoppingCart, Menu, X } from "lucide-react"
import { LanguageSwitcher } from "@/components/ui/language-switcher"
import { SearchBar } from "@/components/landing/header-search-bar"
import { UserMenu } from "@/components/landing/header-user-menu"
import { MobileMenu } from "@/components/landing/header-mobile-menu"
import { useCurrentUser } from "@/hooks/use-current-user"
import { getAuthClient, getShopUrl } from "@/lib/auth-client"
import { toast } from "sonner"

export function Header() {
  const t = useTranslations("header")
  const shopUrl = getShopUrl()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const { user, loading, refetch } = useCurrentUser()

  const signInHref = "/auth/signin"
  const shopCatalogHref = `${shopUrl}/product/catalog`

  const handleSignOut = async () => {
    try {
      await getAuthClient().signOut()
    } catch {
    } finally {
      localStorage.removeItem("token")
      await refetch()
      toast.success(t("signedOut"))
    }
  }

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b border-border shadow-sm transition-all duration-150 ease-out">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="flex items-center justify-between h-16 lg:h-[72px] gap-4 w-full">

          <div className="flex items-center justify-start lg:flex-1 shrink-0">
            <Link href="/" className="flex items-center gap-2.5 shrink-0 cursor-pointer">
              <div className="w-8 h-8 bg-foreground rounded-lg flex items-center justify-center">
                <span className="text-background font-bold text-sm">M</span>
              </div>
              <span className="text-base font-bold text-foreground tracking-tight">Mtiktech</span>
            </Link>
          </div>

          <nav className="hidden lg:flex items-center justify-center gap-8">
            <Link
              href="/"
              className="text-[15px] font-bold text-primary relative py-1.5 cursor-pointer shrink-0"
            >
              {t("home")}
              <span className="absolute bottom-0 left-0 w-full h-[2px] bg-primary rounded-full" />
            </Link>
            <a
              href={shopCatalogHref}
              className="text-[15px] font-semibold text-foreground/80 hover:text-primary relative py-1.5 group cursor-pointer transition-colors duration-150 ease-out shrink-0"
            >
              {t("products")}
              <span className="absolute bottom-0 left-0 w-full h-[2px] bg-primary rounded-full scale-x-0 group-hover:scale-x-100 transition-transform duration-200 ease-out origin-left" />
            </a>
            <Link
              href="/support"
              className="text-[15px] font-semibold text-foreground/80 hover:text-primary relative py-1.5 group cursor-pointer transition-colors duration-150 ease-out shrink-0"
            >
              {t("support")}
              <span className="absolute bottom-0 left-0 w-full h-[2px] bg-primary rounded-full scale-x-0 group-hover:scale-x-100 transition-transform duration-200 ease-out origin-left" />
            </Link>
            <Link
              href="/contact"
              className="text-[15px] font-semibold text-foreground/80 hover:text-primary relative py-1.5 group cursor-pointer transition-colors duration-150 ease-out shrink-0"
            >
              {t("contact")}
              <span className="absolute bottom-0 left-0 w-full h-[2px] bg-primary rounded-full scale-x-0 group-hover:scale-x-100 transition-transform duration-200 ease-out origin-left" />
            </Link>
          </nav>

          <div className="hidden lg:flex items-center justify-end gap-2.5 lg:flex-1">
            <SearchBar shopUrl={shopUrl} />

            <button
              type="button"
              className="w-10 h-10 flex items-center justify-center rounded-full border border-border hover:border-primary/50 bg-secondary/30 hover:bg-primary/5 text-foreground hover:text-primary shadow-sm hover:scale-105 active:scale-95 transition-all duration-150 ease-out cursor-pointer"
              aria-label="Wishlist"
            >
              <Heart className="w-[18px] h-[18px] transition-transform duration-150 ease-out hover:scale-110" />
            </button>

            <a
              href={`${shopUrl}/product/shopcart`}
              className="w-10 h-10 flex items-center justify-center rounded-full border border-border hover:border-primary/50 bg-secondary/30 hover:bg-primary/5 text-foreground hover:text-primary shadow-sm hover:scale-105 active:scale-95 transition-all duration-150 ease-out relative cursor-pointer"
              aria-label="Cart"
            >
              <ShoppingCart className="w-[18px] h-[18px]" />
              <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-primary rounded-full ring-2 ring-background animate-pulse shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
            </a>

            <div className="w-px h-5 bg-border mx-1" />

            <LanguageSwitcher className="w-10 h-10 rounded-full border border-border bg-secondary/30 hover:bg-primary/5 !text-foreground hover:!text-primary hover:!bg-primary/5 shadow-sm hover:scale-105 active:scale-95 transition-all duration-150 ease-out flex items-center justify-center cursor-pointer shadow-none [&>button]:border-0 [&>button]:shadow-none [&>button]:w-full [&>button]:h-full [&>button]:cursor-pointer" />

            <UserMenu
              user={user}
              loading={loading}
              onSignOut={() => void handleSignOut()}
              signInHref={signInHref}
              shopCatalogHref={shopCatalogHref}
            />
          </div>

          <div className="flex lg:hidden items-center gap-2 ml-auto">
            <a
              href={`${shopUrl}/product/shopcart`}
              className="w-10 h-10 flex items-center justify-center rounded-full border border-border hover:border-primary/30 bg-secondary/30 hover:bg-primary/5 text-foreground hover:text-primary shadow-sm transition-all duration-150 ease-out relative cursor-pointer"
            >
              <ShoppingCart className="w-[18px] h-[18px]" />
              <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-primary rounded-full ring-2 ring-background animate-pulse shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
            </a>
            <button
              type="button"
              className="w-10 h-10 flex items-center justify-center rounded-full border border-border hover:border-primary/30 bg-secondary/30 hover:bg-primary/5 text-foreground hover:text-primary shadow-sm transition-all duration-150 ease-out cursor-pointer"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <MobileMenu
          isOpen={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          user={user}
          loading={loading}
          onSignOut={() => void handleSignOut()}
          shopCatalogHref={shopCatalogHref}
          signInHref={signInHref}
          shopUrl={shopUrl}
        />
      </div>
    </header>
  )
}
