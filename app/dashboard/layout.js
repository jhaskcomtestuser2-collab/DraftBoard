import DashboardShell from "../../components/DashboardShell";

export const metadata = {
  title: "Dashboard — Draftboard",
  description: "Create, access, and manage your documents and canvases.",
};

export default function DashboardLayout({ children }) {
  return <DashboardShell>{children}</DashboardShell>;
}
