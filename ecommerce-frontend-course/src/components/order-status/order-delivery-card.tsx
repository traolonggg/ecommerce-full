import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Phone, MapPin } from "lucide-react";

interface OrderDeliveryCardProps {
  fullName: string;
  phone: string;
  address: string;
  labels: { title: string; recipient: string; phone: string; address: string };
}

export function OrderDeliveryCard({ fullName, phone, address, labels }: OrderDeliveryCardProps) {
  return (
    <Card>
      <CardHeader><CardTitle>{labels.title}</CardTitle></CardHeader>
      <CardContent>
        <div className="space-y-3">
          {[
            { icon: User, label: labels.recipient, value: fullName },
            { icon: Phone, label: labels.phone, value: phone },
            { icon: MapPin, label: labels.address, value: address },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3">
              <Icon className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="font-medium">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
