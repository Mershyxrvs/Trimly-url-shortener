import Login from "@/components/login";
import Signup from "@/components/signup";
import {Tabs, TabsContent, TabsList, TabsTrigger} from "@/components/ui/tabs";
import {UrlState} from "@/context";
import {useEffect, useState} from "react";
import {useNavigate, useSearchParams} from "react-router-dom";
import FloatingShapes from "@/components/floating-shapes";
import {checkSupabaseConnection} from "@/db/apiAuth";
import {AlertTriangle} from "lucide-react";

function Auth() {
  let [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {isAuthenticated, loading} = UrlState();
  const longLink = searchParams.get("createNew");
  const [reachable, setReachable] = useState(true);

  useEffect(() => {
    if (isAuthenticated && !loading)
      navigate(`/dashboard?${longLink ? `createNew=${longLink}` : ""}`);
  }, [isAuthenticated, loading, navigate]);

  useEffect(() => {
    checkSupabaseConnection().then(setReachable);
  }, []);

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

      {!reachable && (
        <div className="relative z-10 flex w-full max-w-md items-center gap-3 rounded-2xl border-2 border-dashed border-max-orange/60 bg-max-orange/10 px-5 py-4 text-sm text-max-orange">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>
            <strong>Can&rsquo;t reach Supabase.</strong> Your project may be
            paused — open the{" "}
            <a
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noreferrer"
              className="underline decoration-2 underline-offset-2 hover:text-white"
            >
              Dashboard
            </a>{" "}
            and unpause it, then refresh.
          </span>
        </div>
      )}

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
