import {RouterProvider, createBrowserRouter} from "react-router-dom";
import {Toaster} from "sonner";
import UrlProvider from "./context";
import {TOAST_STYLE} from "@/lib/theme";

import AppLayout from "./layouts/app-layout";
import RequireAuth from "./components/require-auth";
import RouteError from "./components/route-error";

import RedirectLink from "./pages/redirect-link";
import LandingPage from "./pages/landing";
import Dashboard from "./pages/dashboard";
import LinkPage from "./pages/link";
import Auth from "./pages/auth";
import NotFoundPage from "./pages/not-found";

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      {
        path: "/",
        element: <LandingPage />,
      },
      {
        path: "/auth",
        element: <Auth />,
      },
      {
        path: "/dashboard",
        element: (
          <RequireAuth>
            <Dashboard />
          </RequireAuth>
        ),
      },
      {
        path: "/link/:id",
        element: (
          <RequireAuth>
            <LinkPage />
          </RequireAuth>
        ),
      },
      {
        path: "/:id",
        element: <RedirectLink />,
      },
      {
        path: "*",
        element: <NotFoundPage />,
      },
    ],
  },
]);

function App() {
  return (
    <UrlProvider>
      <RouterProvider router={router} />
      <Toaster
        theme="dark"
        position="top-center"
        toastOptions={{style: TOAST_STYLE}}
      />
    </UrlProvider>
  );
}

export default App;
