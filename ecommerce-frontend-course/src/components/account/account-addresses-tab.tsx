"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProfileAddress } from "@/types/api.types";

interface AccountAddressesTabProps {
  addresses: ProfileAddress[];
  onAdd: () => void;
  onEdit: (a: ProfileAddress) => void;
  onDelete: (id: number) => void;
  labels: {
    title: string; addAddress: string; noAddresses: string;
    defaultBadge: string; editAddress: string; deleteAddress: string;
  };
}

export function AccountAddressesTab({ addresses, onAdd, onEdit, onDelete, labels }: AccountAddressesTabProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle>{labels.title}</CardTitle>
        <Button size="sm" onClick={onAdd}>{labels.addAddress}</Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {addresses.length === 0 ? (
          <p className="text-muted-foreground text-sm">{labels.noAddresses}</p>
        ) : (
          <ul className="space-y-4">
            {addresses.map((a) => (
              <li key={a.id} className="rounded-xl border border-border p-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="space-y-1 text-sm">
                  <div className="font-medium flex items-center gap-2">
                    {a.fullName}
                    {a.isDefault && <Badge variant="secondary">{labels.defaultBadge}</Badge>}
                  </div>
                  <div className="text-muted-foreground">{a.phone}</div>
                  <div>{a.addressLine1}{a.addressLine2 ? `, ${a.addressLine2}` : ""}</div>
                  <div className="text-muted-foreground">
                    {a.ward}, {a.district}, {a.city}{a.postalCode ? ` — ${a.postalCode}` : ""}
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={() => onEdit(a)}>{labels.editAddress}</Button>
                  <Button variant="ghost" size="sm" className="text-destructive" onClick={() => onDelete(a.id)}>{labels.deleteAddress}</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
