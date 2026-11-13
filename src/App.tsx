import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppProviders } from '@/app/providers'
import { RequireAuth } from '@/app/RequireAuth'
import { AuthLayout } from '@/layouts/AuthLayout'
import { AdminLayout } from '@/layouts/AdminLayout'
import { ResearcherLayout } from '@/layouts/ResearcherLayout'
import { RoleLayout } from '@/layouts/RoleLayout'
import { LoginPage } from '@/pages/auth/LoginPage'
import { ForcedPasswordChangePage } from '@/pages/auth/ForcedPasswordChangePage'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { ConfirmEmailChangePage } from '@/pages/auth/ConfirmEmailChangePage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { InstitutionsListPage } from '@/pages/institutions/InstitutionsListPage'
import { DestinationsListPage } from '@/pages/destinations/DestinationsListPage'
import { ModalitiesListPage } from '@/pages/modalities/ModalitiesListPage'
import { AgreementsListPage } from '@/pages/agreements/AgreementsListPage'
import { ProtocolsListPage } from '@/pages/protocols/ProtocolsListPage'
import { ProtocolWizardPage } from '@/pages/protocols/ProtocolWizardPage'
import { ProtocolEditPage } from '@/pages/protocols/ProtocolEditPage'
import { ProtocolDetailPage } from '@/pages/protocols/ProtocolDetailPage'
import { MyProtocolsPage } from '@/pages/protocols/MyProtocolsPage'
import { MyCertificatesPage } from '@/pages/protocols/MyCertificatesPage'
import { MyProtocolDetailPage } from '@/pages/protocols/MyProtocolDetailPage'
import { UsersListPage } from '@/pages/users/UsersListPage'
import { AuditLogsListPage } from '@/pages/audit-logs/AuditLogsListPage'
import { ResearchLinesListPage } from '@/pages/research-lines/ResearchLinesListPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'
import { FORCED_PASSWORD_CHANGE_PATH } from '@/lib/role-home'

export function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/recuperar-contrasena" element={<ForgotPasswordPage />} />
            <Route path="/restablecer-contrasena" element={<ResetPasswordPage />} />
            <Route path="/confirmar-correo" element={<ConfirmEmailChangePage />} />
          </Route>

          <Route
            element={
              <RequireAuth>
                <AuthLayout />
              </RequireAuth>
            }
          >
            <Route path={FORCED_PASSWORD_CHANGE_PATH} element={<ForcedPasswordChangePage />} />
          </Route>

          <Route
            element={
              <RequireAuth roles={['OADI_ADMIN', 'OADI_USER']}>
                <AdminLayout />
              </RequireAuth>
            }
          >
            <Route path="/" element={<DashboardPage />} />
            <Route path="/protocolos" element={<ProtocolsListPage />} />
            <Route path="/protocolos/nuevo" element={<ProtocolWizardPage />} />
            <Route path="/protocolos/:id/editar" element={<ProtocolEditPage />} />
            <Route path="/protocolos/:id" element={<ProtocolDetailPage />} />
            <Route path="/instituciones" element={<InstitutionsListPage />} />
            <Route path="/destinos" element={<DestinationsListPage />} />
            <Route path="/modalidades" element={<ModalitiesListPage />} />
            <Route path="/convenios" element={<AgreementsListPage />} />
            <Route path="/lineas-investigacion" element={<ResearchLinesListPage />} />
            <Route
              path="/usuarios"
              element={
                <RequireAuth roles={['OADI_ADMIN']}>
                  <UsersListPage />
                </RequireAuth>
              }
            />
            <Route
              path="/auditoria"
              element={
                <RequireAuth roles={['OADI_ADMIN']}>
                  <AuditLogsListPage />
                </RequireAuth>
              }
            />
          </Route>

          <Route
            element={
              <RequireAuth requirePerson>
                <ResearcherLayout />
              </RequireAuth>
            }
          >
            <Route path="/mis-protocolos" element={<MyProtocolsPage />} />
            <Route path="/mis-constancias" element={<MyCertificatesPage />} />
            <Route path="/mis-protocolos/:id" element={<MyProtocolDetailPage />} />
          </Route>

          <Route
            element={
              <RequireAuth>
                <RoleLayout />
              </RequireAuth>
            }
          >
            <Route path="/ajustes" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProviders>
  )
}
