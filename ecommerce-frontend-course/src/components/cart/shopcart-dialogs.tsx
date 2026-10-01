import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Trash2 } from "lucide-react";
import type { CartItemDisplay } from "./cart-item-row";

interface ShopCartDialogsProps {
  cartItems: CartItemDisplay[];
  itemToRemove: number | null;
  itemToDelete: number | null;
  onRemoveClose: () => void;
  onRemoveConfirm: (id: number | -1) => void;
  onDeleteClose: () => void;
  onDeleteConfirm: (id: number) => void;
  labels: {
    confirmUnselect: string;
    confirmUnselectAll: string;
    confirmUnselectItem: (name: string) => string;
    confirmDelete: string;
    confirmDeleteDesc: (name: string) => string;
    cancel: string;
    confirm: string;
    delete: string;
  };
}

export function ShopCartDialogs({
  cartItems, itemToRemove, itemToDelete,
  onRemoveClose, onRemoveConfirm, onDeleteClose, onDeleteConfirm, labels,
}: ShopCartDialogsProps) {
  return (
    <>
      <AlertDialog open={itemToRemove !== null} onOpenChange={(open) => !open && onRemoveClose()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{labels.confirmUnselect}</AlertDialogTitle>
            <AlertDialogDescription>
              {itemToRemove === -1 ? labels.confirmUnselectAll : labels.confirmUnselectItem(cartItems.find(i => i.id === itemToRemove)?.name ?? "")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={onRemoveClose}>{labels.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { if (itemToRemove !== null) onRemoveConfirm(itemToRemove as number | -1); }}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >{labels.confirm}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={itemToDelete !== null} onOpenChange={(open) => !open && onDeleteClose()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{labels.confirmDelete}</AlertDialogTitle>
            <AlertDialogDescription>{labels.confirmDeleteDesc(cartItems.find(i => i.id === itemToDelete)?.name ?? "")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={onDeleteClose}>{labels.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={() => itemToDelete !== null && onDeleteConfirm(itemToDelete)} className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">
              <Trash2 className="h-4 w-4" />{labels.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
