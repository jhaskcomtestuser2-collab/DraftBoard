import DashboardClient from "../../components/DashboardClient";

export const metadata = {
  title: "Recent Files — Draftboard",
};

export default function DashboardPage() {
  return (
    <DashboardClient
      filterType="all"
      title="Dashboard"
      subtitle="Your recent documents and canvases, synced to MongoDB."
    />
  );
}
