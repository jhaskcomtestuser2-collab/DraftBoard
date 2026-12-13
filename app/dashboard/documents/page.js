import DashboardClient from "../../../components/DashboardClient";

export const metadata = {
  title: "Documents — Draftboard",
};

export default function DocumentsPage() {
  return (
    <DashboardClient
      filterType="document"
      title="Documents"
      subtitle="Create and manage your structured word documents."
    />
  );
}
