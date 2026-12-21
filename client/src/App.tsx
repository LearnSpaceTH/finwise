import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { lazy, Suspense, useEffect } from "react";
import { toast } from "sonner";
import { Route, Router as WouterRouter, Switch } from "wouter";
import AppShell from "./components/AppShell";
import ErrorBoundary from "./components/ErrorBoundary";
import { loginErrorMessage } from "./const";
import { ThemeProvider } from "./contexts/ThemeContext";
import { FinanceProvider } from "./lib/finance/FinanceProvider";

const Overview = lazy(() => import("./pages/Overview"));
const Transactions = lazy(() => import("./pages/Transactions"));
const Reports = lazy(() => import("./pages/Reports"));
const Categories = lazy(() => import("./pages/Categories"));
const Options = lazy(() => import("./pages/Options"));
const OptionDetail = lazy(() => import("./pages/OptionDetail"));

function PageFallback() {
  return <div className="py-24 text-center text-sm text-muted-foreground">กำลังโหลด…</div>;
}

function Router() {
  return (
    <Suspense fallback={<PageFallback />}>
      <WouterRouter base={import.meta.env.BASE_URL}>
        <Switch>
          <Route path="/" component={Overview} />
          <Route path="/transactions" component={Transactions} />
          <Route path="/reports" component={Reports} />
          <Route path="/categories" component={Categories} />
          <Route path="/options" component={Options} />
          <Route path="/options/:id" component={OptionDetail} />
          <Route path="/404" component={NotFound} />
          <Route component={NotFound} />
        </Switch>
      </WouterRouter>
    </Suspense>
  );
}

function App() {
  useEffect(() => {
    const message = loginErrorMessage();
    if (message) toast.error(message);
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <FinanceProvider>
            <Toaster position="top-center" />
            <AppShell>
              <Router />
            </AppShell>
          </FinanceProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
