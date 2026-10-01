"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { FieldDescription } from "@/components/ui/field";
import { QrCode, CreditCard } from "lucide-react";

type PaymentMethod = "qr" | "paylater";

interface PaymentMethodPickerProps {
  value: PaymentMethod;
  disabled?: boolean;
  onValueChange: (value: PaymentMethod) => void;
  labels: {
    title: string;
    qrPayment: string; qrPaymentDesc: string;
    payLater: string; payLaterDesc: string;
  };
}

export function PaymentMethodPicker({ value, disabled, onValueChange, labels }: PaymentMethodPickerProps) {
  return (
    <Card className={disabled ? "opacity-60 pointer-events-none" : undefined}>
      <CardHeader>
        <CardTitle>{labels.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <RadioGroup value={value} onValueChange={(v) => onValueChange(v as PaymentMethod)} className="space-y-4">
          {[
            { id: "qr", Icon: QrCode, label: labels.qrPayment, desc: labels.qrPaymentDesc },
            { id: "paylater", Icon: CreditCard, label: labels.payLater, desc: labels.payLaterDesc },
          ].map(({ id, Icon, label, desc }) => (
            <div key={id} className="flex items-start space-x-3 p-4 border rounded-lg hover:bg-muted/50 cursor-pointer">
              <RadioGroupItem value={id} id={id} className="mt-1" />
              <Label htmlFor={id} className="flex-1 cursor-pointer">
                <div className="flex items-center gap-3">
                  <Icon className="h-6 w-6 text-primary" />
                  <div>
                    <div className="font-semibold">{label}</div>
                    <FieldDescription>{desc}</FieldDescription>
                  </div>
                </div>
              </Label>
            </div>
          ))}
        </RadioGroup>
      </CardContent>
    </Card>
  );
}
