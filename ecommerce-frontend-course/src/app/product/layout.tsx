import { Suspense } from "react";
import { Header } from "@/components/header";

export default function ProductLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <Suspense
        fallback={
          <div className="sticky top-0 z-50 h-16 border-b border-border bg-background/95" />
        }
      >
        <Header />
      </Suspense>
      {children}
    </div>
  );
}
