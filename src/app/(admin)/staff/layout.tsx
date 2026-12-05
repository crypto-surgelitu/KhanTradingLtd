import { InactivityLogout } from "@/components/admin/inactivity-logout";

export default function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <InactivityLogout>{children}</InactivityLogout>;
}
