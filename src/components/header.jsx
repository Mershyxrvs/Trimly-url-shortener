import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {logout} from "@/db/apiAuth";
import useFetch from "@/hooks/use-fetch";
import {Avatar, AvatarFallback, AvatarImage} from "@radix-ui/react-avatar";
import {LinkIcon, LogOut} from "lucide-react";
import {Link, useNavigate} from "react-router-dom";
import {BarLoader} from "react-spinners";
import {Button} from "./ui/button";
import {UrlState} from "@/context";
import {PALETTE} from "@/lib/theme";

const Header = () => {
  const {loading, fn: fnLogout} = useFetch(logout);
  const navigate = useNavigate();

  const {user, fetchUser} = UrlState();

  return (
    <>
      <nav className="sticky top-0 z-50 -mx-6 mb-4 flex items-center justify-between border-b-4 border-dashed border-max-purple/70 bg-max-bg/70 px-6 py-3 backdrop-blur-md md:-mx-8 md:px-8">
        <Link
          to="/"
          className="inline-block transition-transform duration-300 hover:rotate-3 hover:scale-110"
        >
          <img
            src="/logo.svg"
            className="h-14 drop-shadow-[0_0_12px_rgba(255,58,242,0.5)] md:h-16"
            alt="Trimly Logo"
          />
        </Link>
        <div className="flex gap-4">
          {!user ? (
            <Button onClick={() => navigate("/auth")}>Login</Button>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Account menu"
                className="w-12 overflow-hidden rounded-full ring-4 ring-max-yellow ring-offset-2 ring-offset-max-bg transition-transform duration-300 hover:scale-110 focus-visible:outline-none focus-visible:ring-max-magenta"
              >
                <Avatar>
                  <AvatarImage src={user?.user_metadata?.profile_pic} alt={user?.user_metadata?.name || "avatar"} />
                  <AvatarFallback className="flex h-12 w-12 items-center justify-center bg-max-purple font-heading text-lg font-black text-white">
                    {(user?.user_metadata?.name || user?.email || "PA")
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>
                  {user?.user_metadata?.name}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/dashboard" className="flex items-center">
                    <LinkIcon className="mr-2 h-4 w-4" />
                    My Links
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    fnLogout().then(() => {
                      fetchUser();
                      navigate("/auth");
                    });
                  }}
                  className="text-max-orange hover:bg-max-orange/20 hover:text-max-orange focus:text-max-orange"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </nav>
      {loading && (
        <BarLoader className="mb-4" width={"100%"} color={PALETTE.magenta} height={6} />
      )}
    </>
  );
};

export default Header;
