import Header from "@/components/header";
import {Outlet} from "react-router-dom";

const AppLayout = () => {
  return (
    <div className="relative min-h-screen">
      {/* Global base patterns — fixed behind everything */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute inset-0 bg-background" />
        <div className="absolute inset-0 pattern-stripes" />
        <div className="absolute inset-0 pattern-dots opacity-60" />
      </div>

      <main className="relative z-10 container min-h-screen">
        <Header />
        <Outlet />
      </main>

      <footer className="relative z-10 mt-10 border-t-4 border-double border-max-magenta bg-max-muted/70 backdrop-blur-sm">
        <p className="container py-8 text-center font-display text-xl tracking-widest text-white md:text-2xl">
          Made with{" "}
          <span className="inline-block animate-bounce-subtle">💗</span> by
          Mershy
        </p>
      </footer>
    </div>
  );
};

export default AppLayout;
