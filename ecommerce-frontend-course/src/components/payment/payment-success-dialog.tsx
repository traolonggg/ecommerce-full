"use client";

import {
  Dialog, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";

interface PaymentSuccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClose: () => void;
  labels: { successTitle: string; successDesc: string; viewStatus: string };
}

export function PaymentSuccessDialog({ open, onOpenChange, onClose, labels }: PaymentSuccessDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 rounded-full bg-success-subtle flex items-center justify-center">
              <CheckCircle2 className="h-10 w-10 text-success" />
            </div>
          </div>
          <DialogTitle className="text-center">{labels.successTitle}</DialogTitle>
          <DialogDescription className="text-center">{labels.successDesc}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button className="w-full" onClick={onClose}>{labels.viewStatus}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
