"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  Bot,
  Copy,
  ExternalLink,
  MessageCircle,
  Package,
  RotateCcw,
  Send,
  Sparkles,
  Star,
  Tag,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/locale/locale";

interface ChatbotProductCard {
  id: number;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  stockQuantity: number;
  imageUrl: string;
  categoryName: string;
  ratingAverage: number;
}

interface ChatbotCouponCard {
  code: string;
  description: string | null;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  validUntil: string;
}

interface ChatbotOrderSummary {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  createdAt: string;
}

interface ChatbotMessageResponse {
  reply: string;
  source: "gemini" | "assistant";
  intent: string;
  products: ChatbotProductCard[];
  coupons: ChatbotCouponCard[];
  orders: ChatbotOrderSummary[];
  suggestions: string[];
}

interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  products?: ChatbotProductCard[];
  coupons?: ChatbotCouponCard[];
  orders?: ChatbotOrderSummary[];
  suggestions?: string[];
}

const STORAGE_KEY = "mtiktech_chatbot_history_v1";

function renderFormattedText(text: string): ReactNode[] {
  const lines = text.split("\n");
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    const renderedParts = parts.map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return (
          <strong key={idx} className="font-semibold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        return (
          <code
            key={idx}
            className="rounded bg-background/70 px-1 py-0.5 text-[11px] font-mono border border-border/50"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <span key={idx}>{part}</span>;
    });

    return (
      <span key={lineIdx} className="block leading-relaxed">
        {renderedParts}
      </span>
    );
  });
}

function ProductMiniCard({
  product,
  locale,
  viewLabel,
  inStockLabel,
  outOfStockLabel,
}: {
  product: ChatbotProductCard;
  locale: string;
  viewLabel: string;
  inStockLabel: string;
  outOfStockLabel: string;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <Link
      href={`/product/${product.id}`}
      className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-2 hover:border-primary/60 hover:shadow-sm transition-all group"
    >
      <div className="w-12 h-12 rounded-lg bg-muted overflow-hidden shrink-0 flex items-center justify-center border border-border/40">
        {product.imageUrl && !imgError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
          />
        ) : (
          <Package className="w-5 h-5 text-muted-foreground" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-foreground truncate group-hover:text-primary transition-colors">
          {product.name}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs font-bold text-primary">
            {formatMoney(product.price, locale)}
          </span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-[10px] line-through text-muted-foreground">
              {formatMoney(product.compareAtPrice, locale)}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 mt-1">
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-0.5">
              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
              {Number(product.ratingAverage || 0).toFixed(1)}
            </span>
            <span>•</span>
            <span
              className={
                product.stockQuantity > 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-destructive"
              }
            >
              {product.stockQuantity > 0 ? inStockLabel : outOfStockLabel}
            </span>
          </div>
          <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-primary">
            {viewLabel}
            <ExternalLink className="w-2.5 h-2.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function ChatbotWidget() {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("chatbot");

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [starterSuggestions, setStarterSuggestions] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isHiddenRoute =
    pathname?.startsWith("/admin") || pathname?.startsWith("/auth");

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessageItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }

    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: t("welcome"),
      },
    ]);
  }, [t]);

  useEffect(() => {
    if (messages.length > 0) {
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-20)));
      } catch {
        // ignore storage errors
      }
    }
  }, [messages]);

  useEffect(() => {
    if (!isOpen || starterSuggestions.length > 0) return;

    let cancelled = false;
    fetch(`/api/nest/chatbot/suggestions?locale=${encodeURIComponent(locale)}`, {
      headers: { "Accept-Language": locale },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { suggestions?: string[]; aiEnabled?: boolean } | null) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.suggestions)) {
          setStarterSuggestions(data.suggestions);
        }
        if (typeof data.aiEnabled === "boolean") {
          setAiEnabled(data.aiEnabled);
        }
      })
      .catch(() => {
        // fallback gracefully without blocking chat
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, locale, starterSuggestions.length]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending, isOpen]);

  if (isHiddenRoute) {
    return null;
  }

  const handleReset = () => {
    const welcomeMsg: ChatMessageItem = {
      id: `welcome-${Date.now()}`,
      role: "assistant",
      content: t("welcome"),
      suggestions: starterSuggestions,
    };
    setMessages([welcomeMsg]);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessageItem = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const historyPayload = messages
      .filter((m) => m.id !== "welcome" && !m.id.startsWith("welcome-"))
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsSending(true);

    try {
      const response = await fetch(
        `/api/nest/chatbot/message?locale=${encodeURIComponent(locale)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept-Language": locale,
          },
          body: JSON.stringify({
            message: trimmed,
            history: historyPayload,
          }),
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = (await response.json()) as ChatbotMessageResponse;
      if (data.source === "gemini") {
        setAiEnabled(true);
      }

      const botMsg: ChatMessageItem = {
        id: `bot-${Date.now()}`,
        role: "assistant",
        content: data.reply,
        products: data.products,
        coupons: data.coupons,
        orders: data.orders,
        suggestions: data.suggestions,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: t("errorReply"),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleCopyCoupon = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(t("copiedCode", { code }));
    } catch {
      toast.success(code);
    }
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={t("openLabel")}
          className="fixed bottom-16 right-5 z-50 flex items-center gap-2.5 rounded-full bg-primary px-4 py-3 text-primary-foreground shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer border border-primary/20"
        >
          <div className="relative flex items-center justify-center">
            <MessageCircle className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-primary animate-pulse" />
          </div>
          <span className="text-sm font-semibold hidden sm:inline">
            {t("title")}
          </span>
        </button>
      )}

      {isOpen && (
        <div className="fixed bottom-16 right-4 sm:right-5 z-50 w-[390px] max-w-[calc(100vw-2rem)] h-[560px] max-h-[calc(100vh-5.5rem)] rounded-2xl border border-border bg-card text-card-foreground shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-primary text-primary-foreground shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-primary-foreground/15 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold truncate">{t("title")}</h3>
                  {aiEnabled && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-primary-foreground/20 px-1.5 py-0.5 text-[10px] font-semibold">
                      <Sparkles className="w-2.5 h-2.5" />
                      {t("aiBadge")}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-primary-foreground/80 flex items-center gap-1.5 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 inline-block" />
                  {t("subtitle")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                title={t("resetLabel")}
                aria-label={t("resetLabel")}
                className="p-1.5 rounded-lg hover:bg-primary-foreground/15 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title={t("closeLabel")}
                aria-label={t("closeLabel")}
                className="p-1.5 rounded-lg hover:bg-primary-foreground/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-background/60"
          >
            {messages.map((msg, index) => {
              const isUser = msg.role === "user";
              const isLatestBot =
                !isUser && index === messages.length - 1 && !isSending;
              const chipList =
                msg.suggestions && msg.suggestions.length > 0
                  ? msg.suggestions
                  : index === 0
                    ? starterSuggestions
                    : [];

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"} gap-2`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] shadow-xs ${
                      isUser
                        ? "bg-primary text-primary-foreground rounded-br-sm"
                        : "bg-muted text-foreground rounded-bl-sm border border-border/50"
                    }`}
                  >
                    {renderFormattedText(msg.content)}
                  </div>

                  {/* Product cards */}
                  {msg.products && msg.products.length > 0 && (
                    <div className="w-full space-y-2 pr-2">
                      {msg.products.map((product) => (
                        <ProductMiniCard
                          key={product.id}
                          product={product}
                          locale={locale}
                          viewLabel={t("viewProduct")}
                          inStockLabel={t("inStock")}
                          outOfStockLabel={t("outOfStock")}
                        />
                      ))}
                    </div>
                  )}

                  {/* Coupon cards */}
                  {msg.coupons && msg.coupons.length > 0 && (
                    <div className="w-full space-y-1.5 pr-2">
                      {msg.coupons.map((coupon) => {
                        const valueLabel =
                          coupon.discountType === "percentage"
                            ? `${coupon.discountValue}%`
                            : formatMoney(coupon.discountValue, locale);
                        return (
                          <div
                            key={coupon.code}
                            className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-primary/50 bg-primary/5 px-3 py-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <Tag className="w-3.5 h-3.5 text-primary shrink-0" />
                                <span className="text-xs font-bold text-primary tracking-wide">
                                  {coupon.code}
                                </span>
                                <span className="text-[11px] font-medium text-foreground">
                                  • {t("discountOff", { value: valueLabel })}
                                </span>
                              </div>
                              {coupon.minOrderAmount > 0 && (
                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                  {t("minOrder", {
                                    amount: formatMoney(
                                      coupon.minOrderAmount,
                                      locale,
                                    ),
                                  })}
                                </p>
                              )}
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => void handleCopyCoupon(coupon.code)}
                              className="h-7 px-2 text-[11px] shrink-0 gap-1"
                            >
                              <Copy className="w-3 h-3" />
                              {t("copyCode")}
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Order summaries */}
                  {msg.orders && msg.orders.length > 0 && (
                    <div className="w-full space-y-1.5 pr-2">
                      {msg.orders.map((order) => (
                        <Link
                          key={order.orderNumber}
                          href="/product/order-status"
                          className="block rounded-xl border border-border bg-card px-3 py-2 hover:border-primary/60 transition-colors"
                        >
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span>{order.orderNumber}</span>
                            <span className="text-primary">
                              {formatMoney(order.totalAmount, locale)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-1">
                            <span>
                              {t("orderStatus")}: {order.status}
                            </span>
                            <span>
                              {t("paymentStatus")}: {order.paymentStatus}
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Quick suggestions */}
                  {(isLatestBot || (index === 0 && messages.length === 1)) &&
                    chipList.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {chipList.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => void sendMessage(suggestion)}
                            className="rounded-full border border-border bg-card hover:bg-primary/10 hover:border-primary/50 hover:text-primary px-2.5 py-1 text-[11px] text-foreground transition-colors cursor-pointer"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm bg-muted border border-border/50 px-3.5 py-2 text-xs text-muted-foreground flex items-center gap-2">
                  <span className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce [animation-delay:-0.1s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" />
                  </span>
                  <span>{t("thinking")}</span>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-border bg-card p-3 shrink-0"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("placeholder")}
              disabled={isSending}
              maxLength={1000}
              className="h-9 text-xs sm:text-sm rounded-xl"
            />
            <Button
              type="submit"
              size="icon"
              disabled={isSending || !input.trim()}
              aria-label={t("send")}
              className="h-9 w-9 rounded-xl shrink-0"
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </div>
      )}
    </>
  );
}

