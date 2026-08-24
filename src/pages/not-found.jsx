import {Button} from "@/components/ui/button";
import FloatingShapes from "@/components/floating-shapes";
import {Link} from "react-router-dom";

/* Shared by the router's catch-all 404 route and broken short links */
const NotFoundPage = ({
  title = "Lost in the void?",
  message = "This page got eaten by the internet monster. Let's get you back to safety!",
}) => {
  return (
    <div className="relative flex min-h-[70vh] flex-col items-center justify-center gap-6 py-16 text-center">
      <FloatingShapes />

      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 z-0 -translate-x-1/2 -translate-y-1/2 select-none font-display text-[14rem] leading-none text-max-purple/15 md:text-[18rem]"
      >
        404
      </span>

      <span aria-hidden="true" className="relative z-10 animate-bounce-subtle text-7xl">
        🔗💥
      </span>

      <h1 className="relative z-10 font-heading text-4xl font-black uppercase tracking-tighter text-white text-shadow-triple md:text-6xl">
        <span className="text-gradient">{title}</span>
      </h1>

      <p className="relative z-10 max-w-md text-lg font-medium leading-relaxed text-white/70">
        {message}
      </p>

      <Button asChild size="lg" variant="destructive" className="relative z-10">
        <Link to="/">Take me home 🏠</Link>
      </Button>
    </div>
  );
};

export default NotFoundPage;
