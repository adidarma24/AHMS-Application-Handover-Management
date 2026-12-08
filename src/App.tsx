import { useState, useEffect, useMemo } from "react";
import { INITIAL_STATE } from "./data";
import type { AppState, Application, Role } from "./types";
import { useAuth } from "./context/AuthContext";
import Login from "./components/Login";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import HandoverForm from "./pages/HandoverForm";
import MyApplications from "./pages/MyApplications";
import Review from "./pages/Review";
import ApplicationDetail from "./pages/ApplicationDetail";
import Reports from "./pages/Reports";
import MasterData from "./pages/MasterData";
import AuditLog from "./pages/AuditLog";
import ActionItems from "./pages/ActionItems";
import Documents from "./pages/Documents";
import Profile from "./pages/Profile";
import AIAssistant from "./components/AIAssistant";
import AccessDenied from "./components/AccessDenied";
import { can, canAccessPage, canViewApplication, visibleApplications } from "./lib/permissions";
import { logAudit, describeAppChange, describeStateChange } from "./lib/audit";

export type Page =
  | "dashboard"
  | "handover-form"
  | "my-applications"
  | "review"
  | "app-detail"
  | "reports"
  | "master-data"
  | "audit-log"
  | "action-items"
  | "documents"
  | "profile";

export default function App() {
  const { currentUser: session, notice, login, logout } = useAuth();
  const [currentPage, setCurrentPage] = useState<Page>("dashboard");
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [appState, setAppState] = useState<AppState>(INITIAL_STATE);

  // OTENTIKASI: identitas & role selalu diambil dari daftar user (bukan dari data
  // sesi di localStorage). Akun yang dihapus/nonaktif otomatis dikeluarkan.
  const account = session
    ? appState.users.find((u) => u.name === session.name && u.active)
    : undefined;
  const currentUser = account
    ? { name: account.name, role: account.role, email: account.email }
    : null;

  useEffect(() => {
    if (session && !account) {
      logAudit({ user: session.name, role: session.role, category: "auth", result: "denied", action: "Sesi dihentikan: akun dihapus atau dinonaktifkan" });
      logout({ silent: true });
    }
  }, [session, account]);

  // OTORISASI data: tiap role hanya menerima aplikasi yang boleh dilihatnya,
  // sehingga semua halaman, pencarian, notifikasi dan asisten AI ikut terbatas.
  const scopedState = useMemo<AppState>(
    () =>
      currentUser
        ? { ...appState, applications: visibleApplications(appState.applications, currentUser) }
        : appState,
    [appState, account],
  );

  // ACCOUNTING: percobaan akses di luar hak akses dicatat (sekali per kejadian)
  const deniedReason = currentUser
    ? !canAccessPage(currentUser.role, currentPage)
      ? `Mencoba membuka halaman "${currentPage}" tanpa hak akses`
      : currentPage === "app-detail" &&
          selectedAppId &&
          !scopedState.applications.some((a) => a.id === selectedAppId)
        ? `Mencoba membuka aplikasi ${selectedAppId} di luar hak akses`
        : null
    : null;

  useEffect(() => {
    if (deniedReason && currentUser) {
      logAudit({ user: currentUser.name, role: currentUser.role, category: "access", result: "denied", action: deniedReason });
    }
  }, [deniedReason]);

  function updateApp(id: string, updates: Partial<Application>) {
    const target = appState.applications.find((a) => a.id === id);
    if (!currentUser || !target) return;
    if (!canViewApplication(currentUser, target)) {
      logAudit({ user: currentUser.name, role: currentUser.role, category: "access", result: "denied", action: `Mencoba mengubah aplikasi "${target.name}" di luar hak akses` });
      return;
    }
    describeAppChange(target, updates).forEach((action) =>
      logAudit({ user: currentUser.name, role: currentUser.role, category: "data", result: "success", action }),
    );
    setAppState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === id ? { ...a, ...updates } : a,
      ),
    }));
  }

  function addApp(app: Application) {
    if (!currentUser) return;
    if (!can(currentUser.role, "app.submit")) {
      logAudit({ user: currentUser.name, role: currentUser.role, category: "access", result: "denied", action: `Mencoba mengajukan handover "${app.name}" tanpa izin` });
      return;
    }
    logAudit({ user: currentUser.name, role: currentUser.role, category: "data", result: "success", action: `Pengajuan handover dibuat: "${app.name}"` });
    setAppState((prev) => ({
      ...prev,
      applications: [app, ...prev.applications],
    }));
  }

  function updateState(updates: Partial<AppState>) {
    if (!currentUser) return;
    if (!can(currentUser.role, "masterdata.manage")) {
      logAudit({ user: currentUser.name, role: currentUser.role, category: "access", result: "denied", action: "Mencoba mengubah Master Data tanpa izin" });
      return;
    }
    describeStateChange(appState, updates).forEach((action) =>
      logAudit({ user: currentUser.name, role: currentUser.role, category: "master", result: "success", action }),
    );
    setAppState((prev) => ({ ...prev, ...updates }));
  }

  function navigate(page: Page, appId?: string) {
    setCurrentPage(page);
    if (appId) setSelectedAppId(appId);
  }

  function handleLogin(role: Role, name: string) {
    const user = appState.users.find((u) => u.name === name);
    // Tolak jika akun tidak ada, nonaktif, atau role tidak cocok dengan akun
    if (!user || !user.active || user.role !== role) {
      logAudit({ user: name, role, category: "auth", result: "failure", action: "Login gagal: akun tidak ditemukan, nonaktif, atau role tidak cocok" });
      return;
    }
    setCurrentPage("dashboard");
    login({ name: user.name, role: user.role, email: user.email });
  }

  function handleLogout() {
    logout();
    setCurrentPage("dashboard");
    setSelectedAppId(null);
  }

  if (!currentUser) {
    return <Login onLogin={handleLogin} users={appState.users} notice={notice} />;
  }

  const selectedApp = selectedAppId
    ? (scopedState.applications.find((a) => a.id === selectedAppId) ?? null)
    : null;

  function renderPage() {
    // Route guard: halaman di luar hak akses role tidak dirender sama sekali
    if (!canAccessPage(currentUser!.role, currentPage)) {
      return <AccessDenied onBack={() => navigate("dashboard")} />;
    }
    if (currentPage === "app-detail" && selectedAppId && !selectedApp) {
      return (
        <AccessDenied
          message="Aplikasi tidak ditemukan atau Anda tidak memiliki akses ke aplikasi ini."
          onBack={() => navigate("my-applications")}
        />
      );
    }
    switch (currentPage) {
      case "dashboard":
        return (
          <Dashboard
            appState={scopedState}
            currentUser={currentUser!}
            onNavigate={navigate}
          />
        );
      case "handover-form":
        return (
          <HandoverForm
            appState={scopedState}
            currentUser={currentUser!}
            onNavigate={navigate}
            onAddApp={addApp}
          />
        );
      case "my-applications":
        return (
          <MyApplications
            appState={scopedState}
            currentUser={currentUser!}
            onNavigate={navigate}
          />
        );
      case "review":
        return (
          <Review
            appState={scopedState}
            currentUser={currentUser!}
            onNavigate={navigate}
            onUpdateApp={updateApp}
          />
        );
      case "app-detail":
        return selectedApp ? (
          <ApplicationDetail
            app={selectedApp}
            appState={scopedState}
            currentUser={currentUser!}
            onNavigate={navigate}
            onUpdateApp={updateApp}
          />
        ) : (
          <MyApplications
            appState={scopedState}
            currentUser={currentUser!}
            onNavigate={navigate}
          />
        );
      case "reports":
        return <Reports appState={scopedState} currentUser={currentUser!} />;
      case "audit-log":
        return <AuditLog currentUser={currentUser!} />;
      case "master-data":
        return <MasterData appState={appState} onUpdateState={updateState} />;
      case "action-items":
        return (
          <ActionItems
            appState={scopedState}
            currentUser={currentUser!}
            onNavigate={navigate}
          />
        );
      case "documents":
        return (
          <Documents
            appState={scopedState}
            currentUser={currentUser!}
            onNavigate={navigate}
          />
        );
      case "profile":
        return (
          <Profile
            appState={scopedState}
            currentUser={currentUser!}
            onLogout={handleLogout}
          />
        );
      default:
        return (
          <Dashboard
            appState={scopedState}
            currentUser={currentUser!}
            onNavigate={navigate}
          />
        );
    }
  }

  return (
    <div style={{ height: "100vh", background: "#f0f4f8" }}>
      <Layout
        appState={scopedState}
        currentUser={currentUser}
        currentPage={currentPage}
        onNavigate={navigate}
        onLogout={handleLogout}
      >
        {renderPage()}
      </Layout>
      <AIAssistant
        appState={scopedState}
        currentUser={currentUser}
        onNavigate={navigate}
      />
    </div>
  );
}