import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { useAuthStore } from "./store/use-auth-store";
import SignInPage from "./pages/SignIn";
import DashboardPage from "./pages/Dashboard";
import TeamPage from "./pages/Team";
import BuilderPage from "./pages/Builder";
import NotFound from "@/pages/not-found";
import { useEffect } from "react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: 1 },
  },
});

function AuthRedirect() {
  const { isSignedIn } = useAuthStore();
  const [, setLocation] = useLocation();
  useEffect(() => {
    setLocation(isSignedIn ? "/dashboard" : "/signin");
  }, [isSignedIn, setLocation]);
  return null;
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isSignedIn } = useAuthStore();
  const [, setLocation] = useLocation();
  useEffect(() => {
    if (!isSignedIn) setLocation("/signin");
  }, [isSignedIn, setLocation]);
  if (!isSignedIn) return null;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Switch>
      <Route path="/" component={AuthRedirect} />
      <Route path="/signin" component={SignInPage} />
      <Route path="/dashboard">
        <RequireAuth><DashboardPage /></RequireAuth>
      </Route>
      <Route path="/team">
        <RequireAuth><TeamPage /></RequireAuth>
      </Route>
      <Route path="/builder">
        <RequireAuth><BuilderPage /></RequireAuth>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <AppRoutes />
        <Toaster />
      </WouterRouter>
    </QueryClientProvider>
  );
}

export default App;
