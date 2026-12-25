import { lazy, Suspense } from 'react';
import { Switch, Route, Router as WouterRouter, useLocation } from 'wouter';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from '@/lib/theme-provider';
import Layout from '@/components/Layout';
import { PageErrorBoundary } from '@/components/PageErrorBoundary';
import { LoadingScreen } from '@/components/LoadingScreen';

// Route-level code splitting: each page (and its heavy deps — globe, charts, maps) loads on demand.
const Home = lazy(() => import('@/pages/Home'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Analytics = lazy(() => import('@/pages/Analytics'));
const Maps = lazy(() => import('@/pages/Maps'));
const Travel = lazy(() => import('@/pages/Travel'));
const Insights = lazy(() => import('@/pages/Insights'));
const Astronomy = lazy(() => import('@/pages/Astronomy'));
const NotFound = lazy(() => import('@/pages/not-found'));

function Pages() {
  const [location] = useLocation();
  return (
    // Keyed by page so navigating away from a crashed page recovers.
    <PageErrorBoundary key={location}>
      <Suspense fallback={<LoadingScreen />}>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/dashboard" component={Dashboard} />
          <Route path="/analytics" component={Analytics} />
          <Route path="/maps" component={Maps} />
          <Route path="/travel" component={Travel} />
          <Route path="/insights" component={Insights} />
          <Route path="/astronomy" component={Astronomy} />
          <Route component={NotFound} />
        </Switch>
      </Suspense>
    </PageErrorBoundary>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      {/* Honour the system "reduce motion" setting */}
      <MotionConfig reducedMotion="user">
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Layout>
            <Pages />
          </Layout>
        </WouterRouter>
      </MotionConfig>
    </ThemeProvider>
  );
}
