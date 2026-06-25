import { createFileRoute, Outlet } from "@tanstack/react-router";
import { StorefrontLayout } from "@/components/storefront/storefront-layout";

export const Route = createFileRoute("/loja")({
  component: () => (
    <StorefrontLayout>
      <Outlet />
    </StorefrontLayout>
  ),
});
