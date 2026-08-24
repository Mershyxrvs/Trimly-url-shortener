import {Button} from "@/components/ui/button";
import {Link, useRouteError} from "react-router-dom";

/* Root errorElement for the data router — catches render crashes */
const RouteError = () => {
  const error = useRouteError();
  console.error("Router error:", error);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 py-16 text-center">
      <span aria-hidden="true" className="animate-wiggle text-7xl">
        💥
      </span>

      <h1 className="font-heading text-4xl font-black uppercase tracking-tighter text-white text-shadow-double md:text-5xl">
        Something{" "}
        <span className="text-gradient">
          exploded
        </span>
      </h1>

      <p className="max-w-md text-lg font-medium leading-relaxed text-white/70">
        An unexpected error occurred. Try again — or head back home and act
        like nothing happened.
      </p>

      <div className="flex flex-wrap justify-center gap-4">
        <Button onClick={() => window.location.reload()}>Retry 🔄</Button>
        <Button asChild variant="outline">
          <Link to="/">Go Home 🏠</Link>
        </Button>
      </div>
    </div>
  );
};

export default RouteError;
