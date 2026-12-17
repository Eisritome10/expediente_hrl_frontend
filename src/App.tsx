import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppProviders } from '@/app/providers'
import { AdminEntry } from '@/app/AdminEntry'
import { RequireAuth } from '@/app/RequireAuth'
import { AppShellLayout } from '@/layouts/AppShellLayout'
import { RoleLayout } from '@/layouts/RoleLayout'
import { LoginPage } from '@/pages/auth/LoginPage'
import { ForcedPasswordChangePage } from '@/pages/auth/ForcedPasswordChangePage'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { ConfirmEmailChangePage } from '@/pages/auth/ConfirmEmailChangePage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { InstitutionFormPage } from '@/pages/institutions/InstitutionFormPage'
import { InstitutionsListPage } from '@/pages/institutions/InstitutionsListPage'
import { DestinationsListPage } from '@/pages/destinations/DestinationsListPage'
import { ModalitiesListPage } from '@/pages/modalities/ModalitiesListPage'
import { AgreementsListPage } from '@/pages/agreements/AgreementsListPage'
import { RequestableDocumentsListPage } from '@/pages/requestable-documents/RequestableDocumentsListPage'
import { ReviewTypesListPage } from '@/pages/review-types/ReviewTypesListPage'
import { ProtocolsListPage } from '@/features/protocolos/components/ProtocolsListPage'
import { ProtocolWizardPage } from '@/features/protocolos/components/ProtocolWizardPage'
import { ProtocolEditPage } from '@/features/protocolos/components/ProtocolEditPage'
import { ProtocolDetailPage } from '@/features/protocolos/components/ProtocolDetailPage'
import { MyProtocolsPage } from '@/features/protocolos/components/MyProtocolsPage'
import { MyCertificatesPage } from '@/features/protocolos/components/MyCertificatesPage'
import { MyProtocolDetailPage } from '@/features/protocolos/components/MyProtocolDetailPage'
import { CorrectionWizardPage } from '@/features/protocolos/components/correction-wizard/CorrectionWizardPage'
import { ReviewWizardPage } from '@/features/protocolos/components/review-wizard/ReviewWizardPage'
import { AssessmentWizardPage } from '@/features/protocolos/components/assessment-wizard/AssessmentWizardPage'
import { UsersListPage } from '@/pages/users/UsersListPage'
import { TeamMembersListPage } from '@/pages/team-members/TeamMembersListPage'
import { ResearchLinesListPage } from '@/pages/research-lines/ResearchLinesListPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'
import { ObservationTypesPage } from '@/pages/observation-types/ObservationTypesPage'
import { CommitteeHomePage } from '@/pages/auth/CommitteeHomePage'
import { CommitteePendingPage } from '@/pages/auth/CommitteePendingPage'
import { FORCED_PASSWORD_CHANGE_PATH } from '@/lib/role-home'

export function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/recuperar-contrasena" element={<ForgotPasswordPage />} />
          <Route path="/restablecer-contrasena" element={<ResetPasswordPage />} />
          <Route path="/confirmar-correo" element={<ConfirmEmailChangePage />} />
          <Route element={<RequireAuth roles={['CIC', 'CIEI']}><AppShellLayout mode="committee" /></RequireAuth>}>
            <Route path="/comite" element={<CommitteeHomePage />} />
            <Route path="/comite/tipos-observacion" element={<ObservationTypesPage />} />
            <Route path="/comite/protocolos" element={<CommitteePendingPage />} />
            <Route path="/comite/:id" element={<ProtocolDetailPage committee />} />
          </Route>

          <Route
            path={FORCED_PASSWORD_CHANGE_PATH}
            element={
              <RequireAuth>
                <ForcedPasswordChangePage />
              </RequireAuth>
            }
          />

          <Route path="/protocolos/nuevo" element={<RequireAuth roles={['SUPERADMIN', 'ADMIN']}><ProtocolWizardPage /></RequireAuth>} />

          <Route path="/comite/:id/editar" element={<RequireAuth roles={['CIC', 'CIEI']}><ProtocolEditPage committee /></RequireAuth>} />
          <Route path="/protocolos/:id/editar" element={<RequireAuth roles={['SUPERADMIN', 'ADMIN', 'CIC', 'CIEI']}><ProtocolEditPage /></RequireAuth>} />
          <Route path="/mis-protocolos/:id/subsanar" element={<RequireAuth requirePerson><CorrectionWizardPage scope="mine" /></RequireAuth>} />
          <Route path="/protocolos/:id/subsanar" element={<RequireAuth roles={['SUPERADMIN', 'ADMIN']}><CorrectionWizardPage scope="staff" /></RequireAuth>} />
          <Route path="/comite/:id/subsanar" element={<RequireAuth roles={['CIC', 'CIEI']}><CorrectionWizardPage scope="staff" committee /></RequireAuth>} />
          <Route path="/protocolos/:id/observar" element={<RequireAuth roles={['SUPERADMIN', 'ADMIN']}><ReviewWizardPage /></RequireAuth>} />
          <Route path="/comite/:id/observar" element={<RequireAuth roles={['CIC', 'CIEI']}><ReviewWizardPage committee /></RequireAuth>} />
          <Route path="/protocolos/:id/evaluar/:submissionId" element={<RequireAuth roles={['SUPERADMIN']}><AssessmentWizardPage /></RequireAuth>} />
          <Route path="/comite/:id/evaluar/:submissionId" element={<RequireAuth roles={['CIC', 'CIEI']}><AssessmentWizardPage committee /></RequireAuth>} />

          <Route element={<AdminEntry />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/protocolos" element={<ProtocolsListPage />} />
            <Route path="/protocolos/:id" element={<ProtocolDetailPage />} />
            <Route path="/instituciones" element={<RequireAuth roles={['SUPERADMIN']}><InstitutionsListPage /></RequireAuth>} />
            <Route path="/instituciones/nueva" element={<RequireAuth roles={['SUPERADMIN']}><InstitutionFormPage /></RequireAuth>} />
            <Route path="/instituciones/:id/editar" element={<RequireAuth roles={['SUPERADMIN']}><InstitutionFormPage /></RequireAuth>} />
            <Route path="/destinos" element={<RequireAuth roles={['SUPERADMIN']}><DestinationsListPage /></RequireAuth>} />
            <Route path="/modalidades" element={<RequireAuth roles={['SUPERADMIN']}><ModalitiesListPage /></RequireAuth>} />
            <Route path="/convenios" element={<RequireAuth roles={['SUPERADMIN']}><AgreementsListPage /></RequireAuth>} />
            <Route path="/tipos-observacion" element={<RequireAuth roles={['SUPERADMIN']}><ObservationTypesPage /></RequireAuth>} />
            <Route path="/documentos-solicitables" element={<RequireAuth roles={['SUPERADMIN', 'ADMIN']}><RequestableDocumentsListPage /></RequireAuth>} />
            <Route path="/tipos-revision" element={<RequireAuth roles={['SUPERADMIN']}><ReviewTypesListPage /></RequireAuth>} />
            <Route path="/lineas-investigacion" element={<RequireAuth roles={['SUPERADMIN']}><ResearchLinesListPage /></RequireAuth>} />
            <Route
              path="/equipo-publico"
              element={
                <RequireAuth roles={['SUPERADMIN']}>
                  <TeamMembersListPage />
                </RequireAuth>
              }
            />
            <Route
              path="/usuarios"
              element={
                <RequireAuth roles={['SUPERADMIN']}>
                  <UsersListPage />
                </RequireAuth>
              }
            />
          </Route>

          <Route
            element={
              <RequireAuth requirePerson>
                <AppShellLayout mode="researcher" />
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
