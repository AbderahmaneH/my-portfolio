import Hero from "@/components/home/Hero";
import Work from "@/components/home/Work";
import Places from "@/components/home/Places";
import Motion from "@/components/Motion";
import { About, Contact, Experience, Footer } from "@/components/home/Sections";

export default function Home() {
  return (
    <>
      <main id="top">
        <Hero />
        <Places />
        <Work />
        <Experience />
        <About />
        <Contact />
      </main>
      <Footer />
      <Motion />
    </>
  );
}
