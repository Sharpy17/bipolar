import Header from "@/components/Header";
import Footer from "@/components/Footer";
import VariantSwitch from "@/components/VariantSwitch";

export default function LuxLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer />
      <VariantSwitch />
    </>
  );
}
