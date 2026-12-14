 

import {useNavigate} from "react-router-dom";
import {useEffect} from "react";
import {UrlState} from "@/context";
import {BarLoader} from "react-spinners";
import {PALETTE} from "@/lib/theme";

function RequireAuth({children}) {
  const navigate = useNavigate();

  const {loading, isAuthenticated} = UrlState();

  useEffect(() => {
    if (!isAuthenticated && loading === false) navigate("/auth");
  }, [isAuthenticated, loading, navigate]);

  if (loading) return <BarLoader width={"100%"} color={PALETTE.magenta} height={6} />;

  if (isAuthenticated) return children;

  return null;
}

export default RequireAuth;
