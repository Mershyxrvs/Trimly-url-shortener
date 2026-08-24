import Login from "@/components/login";
import Signup from "@/components/signup";
import {Tabs, TabsContent, TabsList, TabsTrigger} from "@/components/ui/tabs";
import {UrlState} from "@/context";
import {useEffect} from "react";
import {useNavigate, useSearchParams} from "react-router-dom";
import FloatingShapes from "@/components/floating-shapes";

function Auth() {
  let [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {isAuthenticated, loading} = UrlState();
  const longLink = searchParams.get("createNew");

  useEffect(() => {
    if (isAuthenticated && !loading)
      navigate(`/dashboard?${longLink ? `createNew=${longLink}` : ""}`);
  }, [isAuthenticated, loading, navigate]);

  return (
    <div className="relative mt-20 flex min-h-[70vh] flex-col items-center gap-10 md:mt-28">
      <FloatingShapes />

      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 z-0 select-none font-display text-[16rem] leading-none text-max-magenta/10"
      >
        YO!
      </span>

      <h1 className="relative z-10 text-center font-heading text-5xl font-black uppercase tracking-tighter text-white text-shadow-double md:text-6xl">
        {searchParams.get("createNew") ? (
          <>
            Hold up!{" "}
            <span className="text-gradient">Login</span> first.. 🔒
          </>
        ) : (
          <>
            Join the{" "}
            <span className="text-gradient">party</span> 🎉
          </>
        )}
      </h1>

      <Tabs
        defaultValue="login"
        className="relative z-10 w-full max-w-md shadow-multi rounded-[2rem]"
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="login">Login</TabsTrigger>
          <TabsTrigger value="signup">Signup</TabsTrigger>
        </TabsList>
        <TabsContent value="login" className="mt-8">
          <Login />
        </TabsContent>
        <TabsContent value="signup" className="mt-8">
          <Signup />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default Auth;
