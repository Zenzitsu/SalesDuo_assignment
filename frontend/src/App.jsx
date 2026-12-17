import { BrowserRouter, Link, NavLink, Route, Routes } from 'react-router-dom';
import { OptimizePage } from './pages/OptimizePage.jsx';
import { HistoryPage } from './pages/HistoryPage.jsx';
import { RunDetailPage } from './pages/RunDetailPage.jsx';
import layout from './styles/layout.module.css';

export function App() {
  return (
    <BrowserRouter>
      <div className={layout.shell}>
        <header className={layout.header}>
          <div className={layout.headerInner}>
            <Link to="/" className={layout.brand}>
              <span className={layout.brandBadge}>AMZ</span>
              <span>Listing Optimizer</span>
            </Link>

            <nav className={layout.nav} aria-label="Primary">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `${layout.navLink} ${isActive ? layout.navLinkActive : ''}`
                }
              >
                Optimize
              </NavLink>
              <NavLink
                to="/history"
                className={({ isActive }) =>
                  `${layout.navLink} ${isActive ? layout.navLinkActive : ''}`
                }
              >
                History
              </NavLink>
            </nav>
          </div>
        </header>

        <main className={layout.main}>
          <Routes>
            <Route path="/" element={<OptimizePage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/history/:asin" element={<HistoryPage />} />
            <Route path="/runs/:id" element={<RunDetailPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
