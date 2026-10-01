import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useCreateAddress, useUpdateAddress, useDeleteAddress } from "@/hooks/use-profile";
import type { ProfileAddress } from "@/types/api.types";
import type { AddressFormData } from "@/components/account/account-address-form-dialog";

export function useAddressForm(onSaved?: () => void) {
  const t = useTranslations("account");
  const tPayment = useTranslations("payment");

  const schema = useMemo(() => z.object({
    fullName: z.string().trim().min(2, tPayment("validNameTooShort")),
    phone: z.string().trim().transform(v => v.replace(/\s/g, "")).refine(v => /^(0|\+84)\d{9}$/.test(v), { message: tPayment("validPhoneInvalid") }),
    addressLine1: z.string().trim().min(5, tPayment("validAddressTooShort")),
    addressLine2: z.string().trim().optional(),
    city: z.string().trim().min(1, tPayment("validRequired")),
    district: z.string().trim().min(1, tPayment("validRequired")),
    ward: z.string().trim().min(1, tPayment("validRequired")),
    postalCode: z.string().trim().optional(),
    isDefault: z.boolean().optional(),
  }), [tPayment]);

  const blank: AddressFormData = { fullName: "", phone: "", addressLine1: "", addressLine2: "", city: "", district: "", ward: "", postalCode: "", isDefault: false };

  const { register, handleSubmit, formState: { errors }, reset, control } = useForm<AddressFormData>({
    resolver: zodResolver(schema),
    defaultValues: blank,
  });

  const createAddress = useCreateAddress();
  const updateAddress = useUpdateAddress();
  const deleteAddress = useDeleteAddress();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProfileAddress | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const openNew = () => { setEditing(null); reset(blank); setOpen(true); };
  const openEdit = (a: ProfileAddress) => {
    setEditing(a);
    reset({ fullName: a.fullName, phone: a.phone, addressLine1: a.addressLine1, addressLine2: a.addressLine2 ?? "", city: a.city, district: a.district, ward: a.ward, postalCode: a.postalCode ?? "", isDefault: a.isDefault });
    setOpen(true);
  };

  const onSubmit = async (data: AddressFormData) => {
    const payload = { fullName: data.fullName.trim(), phone: data.phone.trim(), addressLine1: data.addressLine1.trim(), addressLine2: data.addressLine2?.trim() || undefined, city: data.city.trim(), district: data.district.trim(), ward: data.ward.trim(), postalCode: data.postalCode?.trim() || undefined, isDefault: !!data.isDefault };
    try {
      if (editing) { await updateAddress.mutateAsync({ id: editing.id, data: payload }); }
      else { await createAddress.mutateAsync(payload); }
      toast.success(t("addressSaved"));
      setOpen(false);
      onSaved?.();
    } catch (error: unknown) {
      const axErr = error as { response?: { data?: { message?: string | string[] } } };
      const raw = axErr?.response?.data?.message;
      const message = (Array.isArray(raw) ? raw[0] : raw) || t("loadError");
      toast.error(typeof message === "string" ? message : t("loadError"));
    }
  };

  const confirmDelete = async () => {
    if (deleteId == null) return;
    try {
      await deleteAddress.mutateAsync(deleteId);
      toast.success(t("addressDeleted"));
    } catch { toast.error(t("loadError")); }
    finally { setDeleteId(null); }
  };

  const isBusy = createAddress.isPending || updateAddress.isPending || deleteAddress.isPending;

  return {
    open, setOpen, editing, isEditing: !!editing,
    deleteId, setDeleteId,
    register, errors, control,
    isBusy,
    openNew, openEdit,
    onSubmit: handleSubmit(onSubmit),
    confirmDelete,
  };
}
