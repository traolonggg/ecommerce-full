'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2 } from 'lucide-react';
import { useAuthSession, useSignOut } from '@/hooks/use-auth';
import { useProfile, useOrderHistory } from '@/hooks/use-profile';
import { useAddressForm } from '@/hooks/use-address-form';
import { useProfileEditor } from '@/hooks/use-profile-editor';
import type { Locale } from '@/i18n/config';
import { AccountProfileTab } from './account-profile-tab';
import { AccountAddressesTab } from './account-addresses-tab';
import { AccountAddressFormDialog } from './account-address-form-dialog';
import { AccountOrdersTab } from './account-orders-tab';
import { AccountWishlistTab } from './account-wishlist-tab';

export function AccountPage() {
  const t = useTranslations('account');
  const tHeader = useTranslations('header');
  const tCommon = useTranslations('common');
  const locale = useLocale() as Locale;
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialTab = searchParams.get('tab') || 'profile';
  const [activeTab, setActiveTab] = useState(initialTab);

  const { data: session, isPending, isFetched, isFetching } = useAuthSession();
  const currentUser =
    session?.isAuthenticated && !session.isGuest ? session.user ?? null : null;
  const isAuthLoading = !isFetched || isPending || (isFetching && !session);
  const { mutate: signOut, isPending: isSigningOut } = useSignOut({
    success: tHeader('signedOut'),
  });
  const { data: profile, isLoading: isProfileLoading, isError } = useProfile(Boolean(currentUser));
  const [page, setPage] = useState(1);
  const { data: historyPage, isLoading: isOrdersLoading } = useOrderHistory(page, 8, Boolean(currentUser));

  const profileEditor = useProfileEditor(profile);
  const addressForm = useAddressForm();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (initialTab && ['profile', 'addresses', 'orders', 'wishlist'].includes(initialTab)) setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!isFetched) return;
    const authed =
      session?.isAuthenticated && !session.isGuest && Boolean(session.user);
    if (!authed) {
      router.replace(
        `/auth/signin?redirect=${encodeURIComponent('/product/account')}`,
      );
    }
  }, [isFetched, session, router]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    router.replace(`/product/account?tab=${value}`, { scroll: false });
  };

  const isLoading = isAuthLoading || (!!currentUser && isProfileLoading);
  if (!currentUser && !isAuthLoading) return null;

  const addrLabels = { title: t('addressesTitle'), addAddress: t('addAddress'), noAddresses: t('noAddresses'), defaultBadge: t('defaultBadge'), editAddress: t('editAddress'), deleteAddress: t('deleteAddress') };
  const dialogLabels = { editAddress: t('editAddress'), addAddress: t('addAddress'), fullName: t('addressFullName'), phone: t('addressPhone'), addressLine1: t('addressLine1'), addressLine2: t('addressLine2'), city: t('city'), district: t('district'), ward: t('ward'), postalCode: t('postalCode'), isDefault: t('isDefault'), cancel: t('cancel'), saveAddress: t('saveAddress') };

  return (
    <>
    <div className="page-container">
        <div className="breadcrumb">
          <Link href="/product/catalog" className="breadcrumb-link">{tCommon('productList')}</Link>
          <span>/</span>
          <span className="text-foreground">{t('breadcrumb')}</span>
        </div>
        <div className="mb-6">
          <h1 className="page-title-lg">{t('title')}</h1>
          <p className="text-muted-foreground mt-2">{t('subtitle')}</p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />{tCommon('loading')}
          </div>
        ) : isError || !profile ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">{t('loadError')}</CardContent></Card>
        ) : (
          <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
            <TabsList className="grid w-full max-w-lg grid-cols-4">
              <TabsTrigger value="profile">{t('tabProfile')}</TabsTrigger>
              <TabsTrigger value="addresses">{t('tabAddresses')}</TabsTrigger>
              <TabsTrigger value="orders">{t('tabOrders')}</TabsTrigger>
              <TabsTrigger value="wishlist">Yêu thích</TabsTrigger>
            </TabsList>

            <TabsContent value="profile">
              <AccountProfileTab
                profile={profile}
                name={profileEditor.name} phone={profileEditor.phone} image={profileEditor.image}
                birthday={profileEditor.birthday} gender={profileEditor.gender}
                isSaving={profileEditor.isSaving}
                onNameChange={profileEditor.setName} onPhoneChange={profileEditor.setPhone}
                onImageChange={profileEditor.setImage} onBirthdayChange={profileEditor.setBirthday}
                onGenderChange={profileEditor.setGender}
                onSave={() => void profileEditor.handleSaveProfile()}
                onSignOut={() => signOut()}
                isSigningOut={isSigningOut}
                labels={{ title: t('tabProfile'), email: t('email'), name: t('name'), phone: t('phone'), avatarUrl: t('avatarUrl'), birthday: t('birthday'), gender: t('gender'), genderPlaceholder: t('genderPlaceholder'), saving: t('saving'), saveProfile: t('saveProfile'), signOut: tHeader('signOut'), signingOut: tHeader('signingOut') }}
              />
            </TabsContent>

            <TabsContent value="addresses">
              <AccountAddressesTab
                addresses={profile.addresses ?? []}
                onAdd={addressForm.openNew}
                onEdit={addressForm.openEdit}
                onDelete={(id) => addressForm.setDeleteId(id)}
                labels={addrLabels}
              />
            </TabsContent>

            <TabsContent value="orders">
              <AccountOrdersTab
                orders={historyPage?.items ?? []}
                page={page}
                totalPages={historyPage?.totalPages ?? 0}
                isLoading={isOrdersLoading}
                locale={locale}
                onPrevPage={() => setPage(p => Math.max(1, p - 1))}
                onNextPage={() => setPage(p => p + 1)}
                labels={{ title: t('ordersTitle'), noOrders: t('noOrders'), loading: tCommon('loading'), orderDate: t('orderDate'), currentStep: t('currentStep'), paymentStatus: t('paymentStatus'), lineItems: t('lineItems'), viewDetail: t('viewDetail'), orderItemCount: t('orderItemCount', { count: 0 }).replace('0', ''), pageInfo: (p, tot) => t('pageInfo', { page: p, total: tot }), prevPage: t('prevPage'), nextPage: t('nextPage') }}
              />
            </TabsContent>

            <TabsContent value="wishlist">
              <AccountWishlistTab locale={locale} />
            </TabsContent>
          </Tabs>
        )}
      </div>

      <AccountAddressFormDialog
        open={addressForm.open}
        isEditing={addressForm.isEditing}
        isBusy={addressForm.isBusy}
        register={addressForm.register}
        errors={addressForm.errors}
        control={addressForm.control}
        onClose={() => addressForm.setOpen(false)}
        onSubmit={addressForm.onSubmit}
        labels={dialogLabels}
      />

      <AlertDialog open={addressForm.deleteId != null} onOpenChange={() => addressForm.setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('confirmDeleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('confirmDeleteDesc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void addressForm.confirmDelete()}>{tCommon('confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
