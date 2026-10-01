"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/locale/locale";
import type { Locale } from "@/i18n/config";

type OrderStatus = "pending" | "confirmed" | "processing" | "shipping" | "delivered" | "cancelled";

export interface OrderStatusStep {
  id: OrderStatus;
  label: string;
  description: string;
  icon: React.ReactNode;
}

interface OrderTimelineProps {
  steps: OrderStatusStep[];
  currentStepIndex: number;
  deliveryDate?: string;
  locale: Locale;
  labels: { title: string; current: string; expectedDelivery: string };
}

export function OrderTimeline({ steps, currentStepIndex, deliveryDate, locale, labels }: OrderTimelineProps) {
  return (
    <Card>
      <CardHeader><CardTitle>{labels.title}</CardTitle></CardHeader>
      <CardContent>
        <div className="space-y-6">
          {steps.map((step, index) => {
            const isCompleted = index <= currentStepIndex;
            const isCurrent = index === currentStepIndex;
            return (
              <div key={step.id} className="flex gap-4">
                <div className="flex-shrink-0">
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center ${isCompleted ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                    {step.icon}
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`h-12 w-0.5 ml-5 ${isCompleted ? "bg-primary" : "bg-muted"}`} />
                  )}
                </div>
                <div className="flex-1 pb-6">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className={`font-semibold ${isCompleted ? "text-foreground" : "text-muted-foreground"}`}>{step.label}</h3>
                    {isCurrent && <Badge className="bg-primary text-primary-foreground text-xs">{labels.current}</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">{step.description}</p>
                  {isCurrent && step.id === "shipping" && deliveryDate && (
                    <p className="text-sm text-primary mt-2">{labels.expectedDelivery} {formatDate(deliveryDate, locale)}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
