import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ErrorBoundary, PageErrorBoundary } from './components/ErrorBoundary';
import { Loader2 } from 'lucide-react';

// Lazy load all page components for code splitting
const Dashboard = lazy(() => import('./pages/Dashboard').then(m => ({ default: m.Dashboard })));
const Skills = lazy(() => import('./pages/Skills').then(m => ({ default: m.Skills })));
const Agents = lazy(() => import('./pages/Agents').then(m => ({ default: m.Agents })));
const Hooks = lazy(() => import('./pages/Hooks').then(m => ({ default: m.Hooks })));
const Commands = lazy(() => import('./pages/Commands').then(m => ({ default: m.Commands })));
const Plugins = lazy(() => import('./pages/Plugins').then(m => ({ default: m.Plugins })));
const Config = lazy(() => import('./pages/Config').then(m => ({ default: m.Config })));
const Export = lazy(() => import('./pages/Export').then(m => ({ default: m.Export })));

// Loading fallback component
function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 text-violet-500 animate-spin" />
        <p className="text-sm text-zinc-500">Loading...</p>
      </div>
    </div>
  );
}

// Suspense wrapper for lazy-loaded pages
function LazyPage({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageLoader />}>
      {children}
    </Suspense>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={
              <LazyPage>
                <PageErrorBoundary>
                  <Dashboard />
                </PageErrorBoundary>
              </LazyPage>
            } />
            <Route path="/skills" element={
              <LazyPage>
                <PageErrorBoundary>
                  <Skills />
                </PageErrorBoundary>
              </LazyPage>
            } />
            <Route path="/agents" element={
              <LazyPage>
                <PageErrorBoundary>
                  <Agents />
                </PageErrorBoundary>
              </LazyPage>
            } />
            <Route path="/hooks" element={
              <LazyPage>
                <PageErrorBoundary>
                  <Hooks />
                </PageErrorBoundary>
              </LazyPage>
            } />
            <Route path="/commands" element={
              <LazyPage>
                <PageErrorBoundary>
                  <Commands />
                </PageErrorBoundary>
              </LazyPage>
            } />
            <Route path="/plugins" element={
              <LazyPage>
                <PageErrorBoundary>
                  <Plugins />
                </PageErrorBoundary>
              </LazyPage>
            } />
            <Route path="/config" element={
              <LazyPage>
                <PageErrorBoundary>
                  <Config />
                </PageErrorBoundary>
              </LazyPage>
            } />
            <Route path="/export" element={
              <LazyPage>
                <PageErrorBoundary>
                  <Export />
                </PageErrorBoundary>
              </LazyPage>
            } />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}