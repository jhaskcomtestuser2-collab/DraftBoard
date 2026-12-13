import Navbar from "../components/Navbar";
import HeroSection from "../components/HeroSection";
import WorkflowSection from "../components/WorkflowSection";
import EditorShowcase from "../components/EditorShowcase";
import CanvasShowcase from "../components/CanvasShowcase";
import CollabShowcase from "../components/CollabShowcase";
import FeaturesAndUseCases from "../components/FeaturesAndUseCases";
import FaqSection from "../components/FaqSection";
import Footer from "../components/Footer";
import HomeSplash from "../components/HomeSplash";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <HomeSplash />
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <WorkflowSection />
        <EditorShowcase />
        <CanvasShowcase />
        <CollabShowcase />
        <FeaturesAndUseCases />
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
}
