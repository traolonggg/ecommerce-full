"use client";

import type { UseFormRegister, FieldErrors } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldContent,
  FieldError,
} from "@/components/ui/field";

export interface PaymentFormData {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  ward: string;
  note?: string;
}

interface PaymentDeliveryFormProps {
  register: UseFormRegister<PaymentFormData>;
  errors: FieldErrors<PaymentFormData>;
  disabled?: boolean;
  labels: {
    title: string;
    fullName: string; fullNamePlaceholder: string;
    phone: string; phonePlaceholder: string;
    address: string; addressPlaceholder: string;
    city: string; cityPlaceholder: string;
    district: string; districtPlaceholder: string;
    ward: string; wardPlaceholder: string;
    note: string; notePlaceholder: string;
    required: string;
  };
}

export function PaymentDeliveryForm({ register, errors, disabled, labels }: PaymentDeliveryFormProps) {
  const req = <span className="text-destructive">*</span>;

  return (
    <Card className={disabled ? "opacity-60 pointer-events-none" : undefined}>
      <CardHeader>
        <CardTitle>{labels.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="fullName">{labels.fullName} {req}</FieldLabel>
            <FieldContent>
              <Input id="fullName" placeholder={labels.fullNamePlaceholder} {...register("fullName")} aria-invalid={!!errors.fullName} />
              {errors.fullName && <FieldError className="text-destructive">{errors.fullName.message}</FieldError>}
            </FieldContent>
          </Field>

          <Field>
            <FieldLabel htmlFor="phone">{labels.phone} {req}</FieldLabel>
            <FieldContent>
              <Input id="phone" placeholder={labels.phonePlaceholder} {...register("phone")} inputMode="tel" aria-invalid={!!errors.phone} />
              {errors.phone && <FieldError className="text-destructive">{errors.phone.message}</FieldError>}
            </FieldContent>
          </Field>

          <Field>
            <FieldLabel htmlFor="address">{labels.address} {req}</FieldLabel>
            <FieldContent>
              <Input id="address" placeholder={labels.addressPlaceholder} {...register("address")} aria-invalid={!!errors.address} />
              {errors.address && <FieldError className="text-destructive">{errors.address.message}</FieldError>}
            </FieldContent>
          </Field>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(["city", "district", "ward"] as const).map((f) => (
              <Field key={f}>
                <FieldLabel htmlFor={f}>{labels[f]} {req}</FieldLabel>
                <FieldContent>
                  <Input id={f} placeholder={labels[`${f}Placeholder` as keyof typeof labels]} {...register(f)} aria-invalid={!!errors[f]} />
                  {errors[f] && <FieldError className="text-destructive">{errors[f]?.message}</FieldError>}
                </FieldContent>
              </Field>
            ))}
          </div>

          <Field>
            <FieldLabel htmlFor="note">{labels.note}</FieldLabel>
            <FieldContent>
              <Textarea id="note" placeholder={labels.notePlaceholder} {...register("note")} rows={3} />
            </FieldContent>
          </Field>
        </FieldGroup>
      </CardContent>
    </Card>
  );
}
