import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import { ThemeProvider } from "./context/ThemeProvider";
import { ToastProvider } from "./components/ui/Toast";
import { Spinner } from "./components/ui/Spinner";
import ProtectedRoute from "./router/ProtectedRoute";
import AppLayout from "./layout/AppLayout";
import { RoleGuard } from "./components/auth/RoleGuard";
import { ScrollToTop } from "./components/common/ScrollToTop";
import { NotFoundPage } from "./components/common/NotFoundPage";

const LoginPage = lazy(() => import("./modules/auth/pages/LoginPage"));
const RecoverPage = lazy(() => import("./modules/auth/pages/RecoverPage"));
const DashboardPage = lazy(
  () => import("./modules/dashboard/pages/DashboardPage"),
);
const JovenesPage = lazy(() => import("./modules/jovenes/pages/JovenesPage"));
const ComunicadosPage = lazy(
  () => import("./modules/comunicados/pages/ComunicadosPage"),
);
const ComunicadoNuevoPage = lazy(
  () => import("./modules/comunicados/pages/ComunicadoNuevoPage"),
);
const ComunicadoManualPage = lazy(
  () => import("./modules/comunicados/pages/ComunicadoManualPage"),
);
const ComunicadoEditarPage = lazy(
  () => import("./modules/comunicados/pages/ComunicadoEditarPage"),
);
const CampamentosPage = lazy(
  () => import("./modules/campamentos/pages/CampamentosPage"),
);
const WhatsappPage = lazy(
  () => import("./modules/whatsapp/pages/WhatsappPage"),
);
const UsuariosPage = lazy(
  () => import("./modules/usuarios/pages/UsuariosPage"),
);
const ConfiguracionPage = lazy(
  () => import("./modules/configuracion/pages/ConfiguracionPage"),
);
const PublicScoreboardPage = lazy(
  () => import("./modules/puntajes/pages/PublicScoreboardPage"),
);
const ParticipantePage = lazy(
  () => import("./modules/puntajes/pages/ParticipantePage"),
);

function HomeRedirect() {
  const { user } = useAuth();
  return (
    <Navigate
      to={user?.roleName === "Participante" ? "/mi-campamento" : "/dashboard"}
      replace
    />
  );
}

function RouteFallback() {
  return (
    <div
      className="flex min-h-screen items-center justify-center text-gold"
      role="status"
      aria-label="Cargando página"
    >
      <Spinner size={28} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <ScrollToTop />
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/recuperar" element={<RecoverPage />} />
                <Route path="/puntajes" element={<PublicScoreboardPage />} />

                <Route element={<ProtectedRoute />}>
                  <Route element={<AppLayout />}>
                    <Route index element={<HomeRedirect />} />
                    <Route
                      path="/mi-campamento"
                      element={
                        <RoleGuard roles={["Participante"]}>
                          <ParticipantePage />
                        </RoleGuard>
                      }
                    />
                    <Route
                      path="/dashboard"
                      element={
                        <RoleGuard
                          roles={["Administrador", "Operador", "Usuario"]}
                        >
                          <DashboardPage />
                        </RoleGuard>
                      }
                    />
                    <Route
                      path="/jovenes"
                      element={
                        <RoleGuard
                          roles={["Administrador", "Operador", "Usuario"]}
                        >
                          <JovenesPage />
                        </RoleGuard>
                      }
                    />
                    <Route
                      path="/comunicados"
                      element={
                        <RoleGuard
                          roles={["Administrador", "Operador", "Usuario"]}
                        >
                          <ComunicadosPage />
                        </RoleGuard>
                      }
                    />
                    <Route
                      path="/comunicados/nuevo"
                      element={
                        <RoleGuard roles={["Administrador", "Operador"]}>
                          <ComunicadoNuevoPage />
                        </RoleGuard>
                      }
                    />
                    <Route
                      path="/comunicados/nuevo/manual"
                      element={
                        <RoleGuard roles={["Administrador", "Operador"]}>
                          <ComunicadoManualPage />
                        </RoleGuard>
                      }
                    />
                    <Route
                      path="/comunicados/:id/editar"
                      element={
                        <RoleGuard roles={["Administrador", "Operador"]}>
                          <ComunicadoEditarPage />
                        </RoleGuard>
                      }
                    />
                    <Route
                      path="/campamentos"
                      element={
                        <RoleGuard
                          roles={["Administrador", "Operador", "Usuario"]}
                        >
                          <CampamentosPage />
                        </RoleGuard>
                      }
                    />
                    <Route
                      path="/whatsapp"
                      element={
                        <RoleGuard roles={["Administrador", "Operador"]}>
                          <WhatsappPage />
                        </RoleGuard>
                      }
                    />
                    <Route
                      path="/usuarios"
                      element={
                        <RoleGuard roles={["Administrador"]}>
                          <UsuariosPage />
                        </RoleGuard>
                      }
                    />
                    <Route
                      path="/configuracion"
                      element={
                        <RoleGuard roles={["Administrador"]}>
                          <ConfiguracionPage />
                        </RoleGuard>
                      }
                    />
                  </Route>
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
