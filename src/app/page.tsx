import Hero from "@/components/home/Hero";
import Work from "@/components/home/Work";
import Places from "@/components/home/Places";
import Numbers from "@/components/home/Numbers";
import Lab from "@/components/lab/Lab";
import Motion from "@/components/Motion";
import { About, Contact, Experience, Footer } from "@/components/home/Sections";

export default function Home() {
  return (
    <>
      <main id="top">
        <Hero />
        <Places />
        <Work />
        <Lab />
        <Numbers />
        <Experience />
        <About />
        <Contact />
      </main>
      <Footer />
      <Motion />
    </>
  );
}
