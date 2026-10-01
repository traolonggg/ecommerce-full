import { OrderStatus } from "@/components/order-status";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function OrderStatusPage({ params }: PageProps) {
  const { id } = await params;
  return <OrderStatus orderId={id} />;
}
