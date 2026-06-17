import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import SkuList from "./pages/SkuList";
import SkuDetail from "./pages/SkuDetail";
import ForecastPage from "./pages/ForecastPage";
import AlertPage from "./pages/AlertPage";
import ReplenishmentPage from "./pages/ReplenishmentPage";

function AppRoutes() {
  return (
    <DashboardLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/skus" component={SkuList} />
        <Route path="/skus/:id" component={SkuDetail} />
        <Route path="/forecast" component={ForecastPage} />
        <Route path="/alerts" component={AlertPage} />
        <Route path="/replenishment" component={ReplenishmentPage} />
        <Route component={NotFound} />
      </Switch>
    </DashboardLayout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster richColors position="top-right" />
          <AppRoutes />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
