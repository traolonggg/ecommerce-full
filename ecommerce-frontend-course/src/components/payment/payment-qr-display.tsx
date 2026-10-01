import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import type { Payment as PaymentEntity } from "@/types/api.types";

interface PaymentQrDisplayProps {
  paymentInfo: PaymentEntity;
  isCheckingPayment: boolean;
  disabled?: boolean;
  labels: {
    scanQR: string; scanQRHint: string; noQR: string;
    bankAccount: string; accountHolder: string; bankBin: string; payosCode: string;
    openPaymentLink: string; checkingPayment: string;
  };
}

export function PaymentQrDisplay({ paymentInfo, isCheckingPayment, disabled, labels }: PaymentQrDisplayProps) {
  return (
    <Card className={disabled ? "opacity-60 pointer-events-none" : undefined}>
      <CardHeader>
        <CardTitle>{labels.scanQR}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center space-y-4">
          <div className="bg-card p-3 sm:p-4 rounded-lg border-2 border-primary w-full max-w-[18rem]">
            <div className="w-full aspect-square relative bg-muted rounded flex items-center justify-center">
              {paymentInfo.qrCode ? (
                <QRCodeSVG value={paymentInfo.qrCode} size={220} level="H" includeMargin={false} className="w-full h-full" />
              ) : (
                <span className="text-muted-foreground text-sm text-center px-4">{labels.noQR}</span>
              )}
            </div>
          </div>

          <p className="text-sm text-muted-foreground text-center">{labels.scanQRHint}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            {[
              { label: labels.bankAccount, value: paymentInfo.bankAccountNumber },
              { label: labels.accountHolder, value: paymentInfo.bankAccountName },
              { label: labels.bankBin, value: paymentInfo.bankBin },
              { label: labels.payosCode, value: paymentInfo.payosOrderCode },
            ].map(({ label, value }) => (
              <div key={label} className="p-4 border rounded-lg w-full">
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="font-semibold text-foreground">{value ?? "---"}</p>
              </div>
            ))}
          </div>

          {paymentInfo.paymentLinkUrl && (
            <Button variant="outline" asChild className="w-full sm:w-auto">
              <a href={paymentInfo.paymentLinkUrl} target="_blank" rel="noreferrer">{labels.openPaymentLink}</a>
            </Button>
          )}

          {isCheckingPayment && (
            <div className="flex items-center gap-2 text-primary">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">{labels.checkingPayment}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
