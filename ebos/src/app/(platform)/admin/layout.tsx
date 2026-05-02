import { redirect } from "next/navigation";
import { getServerAuthSession } from "~/server/auth";
import { AdminLayout } from "~/components/platform/AdminLayout";

export default async function PlatformAdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role !== "PLATFORM_ADMIN") {
    redirect("/admin/login");
  }
  return <AdminLayout userName={session.user.name ?? "Admin"}>{children}</AdminLayout>;
}
