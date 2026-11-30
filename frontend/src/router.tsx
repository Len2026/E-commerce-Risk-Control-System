import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthProvider'
import { RequireAuth, RequireRole } from './components/auth/Guards'
import { AppLayout } from './components/layout/AppLayout'
import { AuditPage } from './pages/AuditPage'
import { CasesPage } from './pages/CasesPage'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PoliciesPage } from './pages/PoliciesPage'
import { SimulatorPage } from './pages/SimulatorPage'
import { ROLE_HOME } from './lib/constants'

/** 登录后按角色跳转默认首页 */
function HomeRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={ROLE_HOME[user.role] ?? '/dashboard'} replace />
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route index element={<HomeRedirect />} />
        <Route
          path="dashboard"
          element={
            <RequireRole roles={['reviewer', 'strategist', 'admin']}>
              <DashboardPage />
            </RequireRole>
          }
        />
        <Route
          path="cases"
          element={
            <RequireRole roles={['reviewer', 'admin']}>
              <CasesPage />
            </RequireRole>
          }
        />
        <Route
          path="policies"
          element={
            <RequireRole roles={['strategist', 'admin']}>
              <PoliciesPage />
            </RequireRole>
          }
        />
        <Route
          path="simulator"
          element={
            <RequireRole roles={['reviewer', 'strategist', 'admin']}>
              <SimulatorPage />
            </RequireRole>
          }
        />
        <Route
          path="audit"
          element={
            <RequireRole roles={['admin']}>
              <AuditPage />
            </RequireRole>
          }
        />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
