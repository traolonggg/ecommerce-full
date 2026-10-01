"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { Loader2, Package } from "lucide-react"

import { Header } from "@/components/landing/header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"

import { authFetchJson, getShopUrl } from "@/lib/auth-client"
import { authService } from "@/services/auth.services"
import { useCurrentUser } from "@/hooks/use-current-user"
import type {
  CreateAddressDto,
  Order,
  ProfileAddress,
  ProfileResponse,
  UpdateAddressDto,
  UpdateProfileDto,
  OrderHistoryPage,
} from "@/types/profile"

const ORDER_STATUS_KEYS = [
  "pending",
  "confirmed",
  "processing",
  "shipping",
  "delivered",
  "completed",
  "cancelled",
  "refunded",
] as const

function toDateInputValue(iso?: string | null): string {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return d.toISOString().slice(0, 10)
}

const currencyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
})

function formatMoney(n?: number | null) {
  const v =
    typeof n === "string" ? parseFloat(n) : n
  return currencyFormatter.format(Number.isFinite(v as number) ? (v as number) : 0)
}

function lineItemsSummary(order: Order): string {
  const items = order.orderItems ?? order.items ?? []
  if (!items.length) return "—"
  return items
    .map((i) => `${i.productName ?? `#${i.productId}`} ×${i.quantity}`)
    .join(", ")
}

export function AccountPage() {
  const t = useTranslations("account")
  const tCommon = useTranslations("common")
  const tOrderStatus = useTranslations("orderStatus")
  const shopUrl = getShopUrl()
  const { user: currentUser, loading: authLoading, refetch: refetchUser } = useCurrentUser()

  const [profile, setProfile] = useState<ProfileResponse | null>(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)

  const [page, setPage] = useState(1)
  const pageSize = 8
  const [history, setHistory] = useState<OrderHistoryPage | null>(null)
  const [ordersLoading, setOrdersLoading] = useState(false)

  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [image, setImage] = useState("")
  const [birthday, setBirthday] = useState("")
  const [gender, setGender] = useState("")

  const [addressOpen, setAddressOpen] = useState(false)
  const [editing, setEditing] = useState<ProfileAddress | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [addrBusy, setAddrBusy] = useState(false)

  const [addrFullName, setAddrFullName] = useState("")
  const [addrPhone, setAddrPhone] = useState("")
  const [addrLine1, setAddrLine1] = useState("")
  const [addrLine2, setAddrLine2] = useState("")
  const [addrCity, setAddrCity] = useState("")
  const [addrDistrict, setAddrDistrict] = useState("")
  const [addrWard, setAddrWard] = useState("")
  const [addrPostal, setAddrPostal] = useState("")
  const [addrDefault, setAddrDefault] = useState(false)
  const [resendVerificationLoading, setResendVerificationLoading] = useState(false)

  useEffect(() => {
    if (!authLoading && currentUser === null) {
      window.location.href = `${shopUrl}/auth/signin`
    }
  }, [authLoading, currentUser, shopUrl])

  const loadProfile = useCallback(async () => {
    if (!currentUser) return
    setProfileLoading(true)
    setProfileError(false)
    try {
      const data = await authFetchJson<ProfileResponse>("/profile")
      setProfile(data)
      const u = data.user
      setName(u.name ?? "")
      setPhone(u.phone ?? "")
      setImage(u.image ?? "")
      setBirthday(toDateInputValue(u.birthday))
      setGender(u.gender ?? "")
    } catch {
      setProfileError(true)
    } finally {
      setProfileLoading(false)
    }
  }, [currentUser])

  const loadOrders = useCallback(async () => {
    if (!currentUser) return
    setOrdersLoading(true)
    try {
      const data = await authFetchJson<OrderHistoryPage>(
        `/profile/orders?pageNumber=${page}&pageSize=${pageSize}`,
      )
      setHistory(data)
    } catch {
      setHistory(null)
    } finally {
      setOrdersLoading(false)
    }
  }, [currentUser, page, pageSize])

  useEffect(() => {
    if (currentUser) void loadProfile()
  }, [currentUser, loadProfile])

  useEffect(() => {
    if (currentUser) void loadOrders()
  }, [currentUser, loadOrders])

  const openNewAddress = () => {
    setEditing(null)
    setAddrFullName("")
    setAddrPhone("")
    setAddrLine1("")
    setAddrLine2("")
    setAddrCity("")
    setAddrDistrict("")
    setAddrWard("")
    setAddrPostal("")
    setAddrDefault(false)
    setAddressOpen(true)
  }

  const openEditAddress = (a: ProfileAddress) => {
    setEditing(a)
    setAddrFullName(a.fullName)
    setAddrPhone(a.phone)
    setAddrLine1(a.addressLine1)
    setAddrLine2(a.addressLine2 ?? "")
    setAddrCity(a.city)
    setAddrDistrict(a.district)
    setAddrWard(a.ward)
    setAddrPostal(a.postalCode ?? "")
    setAddrDefault(a.isDefault)
    setAddressOpen(true)
  }

  const statusLabel = (status: string | undefined) => {
    if (!status) return "—"
    const s = status.toLowerCase()
    if ((ORDER_STATUS_KEYS as readonly string[]).includes(s)) {
      return tOrderStatus(s as (typeof ORDER_STATUS_KEYS)[number])
    }
    return status
  }

  const paymentLabel = (ps: string | undefined) => {
    if (ps === "paid") return t("paymentPaid")
    if (ps === "refunded") return t("paymentRefunded")
    return t("paymentUnpaid")
  }

  const handleSaveProfile = async () => {
    const dto: UpdateProfileDto = {
      name: name.trim() || undefined,
      phone: phone.trim() || undefined,
      image: image.trim() || undefined,
      birthday: birthday.trim() || undefined,
      gender: gender.trim() || undefined,
    }
    setSavingProfile(true)
    try {
      const data = await authFetchJson<ProfileResponse>("/profile", {
        method: "PATCH",
        body: JSON.stringify(dto),
      })
      setProfile(data)
      toast.success(t("profileSaved"))
      void refetchUser()
    } catch {
      toast.error(t("loadError"))
    } finally {
      setSavingProfile(false)
    }
  }

  const handleSaveAddress = async () => {
    const payload: CreateAddressDto = {
      fullName: addrFullName.trim(),
      phone: addrPhone.trim(),
      addressLine1: addrLine1.trim(),
      addressLine2: addrLine2.trim() || undefined,
      city: addrCity.trim(),
      district: addrDistrict.trim(),
      ward: addrWard.trim(),
      postalCode: addrPostal.trim() || undefined,
      isDefault: addrDefault,
    }
    if (
      !payload.fullName ||
      !payload.phone ||
      !payload.addressLine1 ||
      !payload.city ||
      !payload.district ||
      !payload.ward
    ) {
      toast.error(t("fillRequired"))
      return
    }
    setAddrBusy(true)
    try {
      if (editing) {
        await authFetchJson<ProfileAddress>(`/profile/addresses/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload as UpdateAddressDto),
        })
      } else {
        await authFetchJson<ProfileAddress>("/profile/addresses", {
          method: "POST",
          body: JSON.stringify(payload),
        })
      }
      toast.success(t("addressSaved"))
      setAddressOpen(false)
      await loadProfile()
    } catch {
      toast.error(t("loadError"))
    } finally {
      setAddrBusy(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (deleteId == null) return
    try {
      await authFetchJson(`/profile/addresses/${deleteId}`, { method: "DELETE" })
      toast.success(t("addressDeleted"))
      await loadProfile()
    } catch {
      toast.error(t("loadError"))
    } finally {
      setDeleteId(null)
    }
  }

  const addresses = profile?.addresses ?? []
  const orders = history?.items ?? []
  const totalPages = Math.max(1, history?.totalPages ?? 1)

  if (!currentUser && !authLoading) {
    return null
  }

  const loading = authLoading || (!!currentUser && profileLoading)

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center gap-2 mb-6 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-primary transition-colors">
            {tCommon("home")}
          </Link>
          <span>/</span>
          <span className="text-foreground">{t("breadcrumb")}</span>
        </div>

        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground">{t("title")}</h1>
          <p className="text-muted-foreground mt-2">{t("subtitle")}</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            {tCommon("loading")}
          </div>
        ) : profileError || !profile ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              {t("loadError")}
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue="profile" className="space-y-6">
            <TabsList className="grid w-full max-w-md grid-cols-3">
              <TabsTrigger value="profile">{t("tabProfile")}</TabsTrigger>
              <TabsTrigger value="addresses">{t("tabAddresses")}</TabsTrigger>
              <TabsTrigger value="orders">{t("tabOrders")}</TabsTrigger>
            </TabsList>

            <TabsContent value="profile">
              <Card>
                <CardHeader>
                  <CardTitle>{t("tabProfile")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 max-w-xl">
                  <div className="space-y-2">
                    <Label>{t("email")}</Label>
                    <Input value={profile.user.email} disabled readOnly />
                    {profile.user.emailVerified !== true && (
                      <p className="text-sm text-muted-foreground">
                        {t("emailNotVerified")}{" "}
                        <a
                          href="#"
                          className="font-medium text-primary hover:underline"
                          aria-disabled={resendVerificationLoading}
                          onClick={(e) => {
                            e.preventDefault()
                            if (resendVerificationLoading) return
                            setResendVerificationLoading(true)
                            void authService
                              .resendVerificationEmail(profile.user.email)
                              .then(() => {
                                toast.success(t("resendVerificationSuccess"))
                              })
                              .catch((err: Error) => {
                                toast.error(
                                  err.message || t("resendVerificationFailed"),
                                )
                              })
                              .finally(() => {
                                setResendVerificationLoading(false)
                              })
                          }}
                        >
                          {resendVerificationLoading
                            ? t("resendVerificationSending")
                            : t("resendVerificationEmail")}
                        </a>
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="acc-name">{t("name")}</Label>
                    <Input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="acc-phone">{t("phone")}</Label>
                    <Input id="acc-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="acc-image">{t("avatarUrl")}</Label>
                    <Input id="acc-image" value={image} onChange={(e) => setImage(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="acc-bday">{t("birthday")}</Label>
                    <Input
                      id="acc-bday"
                      type="date"
                      value={birthday}
                      onChange={(e) => setBirthday(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="acc-gender">{t("gender")}</Label>
                    <Input
                      id="acc-gender"
                      placeholder={t("genderPlaceholder")}
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                    />
                  </div>
                  <Button onClick={() => void handleSaveProfile()} disabled={savingProfile}>
                    {savingProfile ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        {t("saving")}
                      </>
                    ) : (
                      t("saveProfile")
                    )}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="addresses">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <CardTitle>{t("addressesTitle")}</CardTitle>
                  <Button size="sm" onClick={openNewAddress}>
                    {t("addAddress")}
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {addresses.length === 0 ? (
                    <p className="text-muted-foreground text-sm">{t("noAddresses")}</p>
                  ) : (
                    <ul className="space-y-4">
                      {addresses.map((a) => (
                        <li
                          key={a.id}
                          className="rounded-xl border border-border p-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3"
                        >
                          <div className="space-y-1 text-sm">
                            <div className="font-medium flex items-center gap-2">
                              {a.fullName}
                              {a.isDefault && (
                                <Badge variant="secondary">{t("defaultBadge")}</Badge>
                              )}
                            </div>
                            <div className="text-muted-foreground">{a.phone}</div>
                            <div>
                              {a.addressLine1}
                              {a.addressLine2 ? `, ${a.addressLine2}` : ""}
                            </div>
                            <div className="text-muted-foreground">
                              {a.ward}, {a.district}, {a.city}
                              {a.postalCode ? ` — ${a.postalCode}` : ""}
                            </div>
                          </div>
                          <div className="flex gap-2 shrink-0">
                            <Button variant="outline" size="sm" onClick={() => openEditAddress(a)}>
                              {t("editAddress")}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive"
                              onClick={() => setDeleteId(a.id)}
                            >
                              {t("deleteAddress")}
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="orders">
              <Card>
                <CardHeader>
                  <CardTitle>{t("ordersTitle")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {ordersLoading ? (
                    <div className="flex items-center gap-2 text-muted-foreground py-8">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      {tCommon("loading")}
                    </div>
                  ) : orders.length === 0 ? (
                    <p className="text-muted-foreground text-sm">{t("noOrders")}</p>
                  ) : (
                    <ul className="space-y-4">
                      {orders.map((order) => (
                        <li key={order.id} className="rounded-xl border border-border p-4 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Package className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">
                                {order.orderNumber ?? `#${order.id}`}
                              </span>
                            </div>
                            <Button variant="outline" size="sm" asChild>
                              <a
                                href={`${shopUrl}/product/order-status/${order.id}`}
                                rel="noopener noreferrer"
                              >
                                {t("viewDetail")}
                              </a>
                            </Button>
                          </div>
                          <div className="grid gap-2 text-sm sm:grid-cols-2">
                            <div>
                              <span className="text-muted-foreground">{t("orderDate")}: </span>
                              {order.createdAt ? new Date(order.createdAt).toLocaleString() : "—"}
                            </div>
                            <div>
                              <span className="text-muted-foreground">{t("currentStep")}: </span>
                              {statusLabel(order.status)}
                            </div>
                            <div>
                              <span className="text-muted-foreground">{t("paymentStatus")}: </span>
                              {paymentLabel(order.paymentStatus)}
                            </div>
                            <div>
                              <span className="text-muted-foreground">{t("lineItems")}: </span>
                              <span className="text-foreground">{lineItemsSummary(order)}</span>
                            </div>
                          </div>
                          <Separator />
                          <div className="text-sm font-medium">
                            {formatMoney(
                              typeof order.totalAmount === "string"
                                ? parseFloat(order.totalAmount)
                                : order.totalAmount,
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  {totalPages > 1 && (
                    <div className="flex items-center justify-between pt-4">
                      <p className="text-sm text-muted-foreground">
                        {t("pageInfo", { page, total: totalPages })}
                      </p>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={page <= 1 || ordersLoading}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                        >
                          {t("prevPage")}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={page >= totalPages || ordersLoading}
                          onClick={() => setPage((p) => p + 1)}
                        >
                          {t("nextPage")}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>

      <Dialog open={addressOpen} onOpenChange={setAddressOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? t("editAddress") : t("addAddress")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-2">
              <Label>{t("addressFullName")}</Label>
              <Input value={addrFullName} onChange={(e) => setAddrFullName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("addressPhone")}</Label>
              <Input value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("addressLine1")}</Label>
              <Input value={addrLine1} onChange={(e) => setAddrLine1(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("addressLine2")}</Label>
              <Input value={addrLine2} onChange={(e) => setAddrLine2(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="space-y-2">
                <Label>{t("city")}</Label>
                <Input value={addrCity} onChange={(e) => setAddrCity(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>{t("district")}</Label>
                <Input value={addrDistrict} onChange={(e) => setAddrDistrict(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>{t("ward")}</Label>
                <Input value={addrWard} onChange={(e) => setAddrWard(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t("postalCode")}</Label>
              <Input value={addrPostal} onChange={(e) => setAddrPostal(e.target.value)} />
            </div>
            <div className="flex items-center gap-2 pt-2">
              <Switch checked={addrDefault} onCheckedChange={setAddrDefault} id="addr-def" />
              <Label htmlFor="addr-def" className="cursor-pointer">
                {t("isDefault")}
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddressOpen(false)}>
              {t("cancel")}
            </Button>
            <Button onClick={() => void handleSaveAddress()} disabled={addrBusy}>
              {addrBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : t("saveAddress")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId != null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("confirmDeleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("confirmDeleteDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleConfirmDelete()}>
              {tCommon("confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
