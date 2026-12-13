import DashboardClient from "../../../components/DashboardClient";

export const metadata = {
  title: "Canvases — Draftboard",
};

export default function CanvasesPage() {
  return (
    <DashboardClient
      filterType="canvas"
      title="Canvases"
      subtitle="Create and manage your infinite visual whiteboards."
    />
  );
}
