import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Skills } from './pages/Skills';
import { Agents } from './pages/Agents';
import { Hooks } from './pages/Hooks';
import { Commands } from './pages/Commands';
import { Plugins } from './pages/Plugins';
import { Config } from './pages/Config';
import { Export } from './pages/Export';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/skills" element={<Skills />} />
          <Route path="/agents" element={<Agents />} />
          <Route path="/hooks" element={<Hooks />} />
          <Route path="/commands" element={<Commands />} />
          <Route path="/plugins" element={<Plugins />} />
          <Route path="/config" element={<Config />} />
          <Route path="/export" element={<Export />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
