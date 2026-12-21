import { AgenciesSection } from './components/AgenciesSection';
import { ClubCaseSection } from './components/ClubCaseSection';
import { ContactSection } from './components/ContactSection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MethodSection } from './components/MethodSection';
import { PricingSection } from './components/PricingSection';
import { ReelsGallerySection } from './components/ReelsGallerySection';
import { ScrollStage3D } from './components/ScrollStage3D';

export default function App() {
  return (
    <div className="relative min-h-screen bg-transparent text-[#F3F5F6]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[80] focus:rounded-md focus:bg-[#CFE65A] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#0F1215]"
      >
        Saltar al contenido
      </a>

      <ScrollStage3D />

      <Header />

      <main id="main-content" className="relative z-10">
        <HeroSection />
        <AgenciesSection />
        <ReelsGallerySection />
        <ClubCaseSection />
        <PricingSection />
        <MethodSection />
        <ContactSection />
      </main>
    </div>
  );
}
