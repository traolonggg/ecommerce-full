"use client";

import type { UseFormRegister, FieldErrors, Control } from "react-hook-form";
import { Controller } from "react-hook-form";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";

export type AddressFormData = {
  fullName: string; phone: string;
  addressLine1: string; addressLine2?: string;
  city: string; district: string; ward: string;
  postalCode?: string; isDefault?: boolean;
};

interface AccountAddressFormDialogProps {
  open: boolean;
  isEditing: boolean;
  isBusy: boolean;
  register: UseFormRegister<AddressFormData>;
  errors: FieldErrors<AddressFormData>;
  control: Control<AddressFormData>;
  onClose: () => void;
  onSubmit: () => void;
  labels: {
    editAddress: string; addAddress: string;
    fullName: string; phone: string;
    addressLine1: string; addressLine2: string;
    city: string; district: string; ward: string; postalCode: string;
    isDefault: string; cancel: string; saveAddress: string;
  };
}

export function AccountAddressFormDialog({
  open, isEditing, isBusy, register, errors, control,
  onClose, onSubmit, labels,
}: AccountAddressFormDialogProps) {
  const req = <span className="text-destructive">*</span>;

  const err = (field: keyof AddressFormData) => {
    const e = errors[field];
    return e?.message ? <p className="text-destructive text-xs">{e.message}</p> : null;
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? labels.editAddress : labels.addAddress}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-2">
            <Label htmlFor="addr-fullName">{labels.fullName} {req}</Label>
            <Input id="addr-fullName" {...register("fullName")} aria-invalid={!!errors.fullName} />
            {err("fullName")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="addr-phone">{labels.phone} {req}</Label>
            <Input id="addr-phone" {...register("phone")} aria-invalid={!!errors.phone} />
            {err("phone")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="addr-line1">{labels.addressLine1} {req}</Label>
            <Input id="addr-line1" {...register("addressLine1")} aria-invalid={!!errors.addressLine1} />
            {err("addressLine1")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="addr-line2">{labels.addressLine2}</Label>
            <Input id="addr-line2" {...register("addressLine2")} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(["city", "district", "ward"] as const).map((f) => (
              <div key={f} className="space-y-2">
                <Label htmlFor={`addr-${f}`}>{labels[f]} {req}</Label>
                <Input id={`addr-${f}`} {...register(f)} aria-invalid={!!errors[f]} />
                {err(f)}
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <Label htmlFor="addr-postal">{labels.postalCode}</Label>
            <Input id="addr-postal" {...register("postalCode")} />
          </div>
          <div className="flex items-center gap-2 pt-2">
            <Controller
              name="isDefault"
              control={control}
              render={({ field }) => (
                <Switch checked={field.value} onCheckedChange={field.onChange} id="addr-def" />
              )}
            />
            <Label htmlFor="addr-def" className="cursor-pointer">{labels.isDefault}</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" type="button" onClick={onClose}>{labels.cancel}</Button>
          <Button type="button" onClick={onSubmit} disabled={isBusy}>
            {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : labels.saveAddress}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
