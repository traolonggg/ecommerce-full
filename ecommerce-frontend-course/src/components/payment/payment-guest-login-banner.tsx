"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LogIn, Loader2 } from "lucide-react";

interface PaymentGuestLoginBannerProps {
  googleLoading: boolean;
  claimPending: boolean;
  cartId?: number;
  onGoogleLogin: () => void;
  labels: { title: string; desc: string; signInWithGoogle: string };
}

export function PaymentGuestLoginBanner({
  googleLoading,
  claimPending,
  cartId,
  onGoogleLogin,
  labels,
}: PaymentGuestLoginBannerProps) {
  return (
    <Card className="border-primary/40 bg-muted/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <LogIn className="h-5 w-5 text-primary" />
          {labels.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">{labels.desc}</p>
        <Button
          type="button"
          size="lg"
          className="w-full sm:w-auto"
          onClick={onGoogleLogin}
          disabled={googleLoading || claimPending || !cartId}
        >
          {googleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <LogIn className="h-4 w-4 mr-2" />
          )}
          {labels.signInWithGoogle}
        </Button>
      </CardContent>
    </Card>
  );
}
