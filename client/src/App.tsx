import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AppShell } from "./components/layout/AppShell";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { DashboardPage } from "./pages/DashboardPage";
import { LibraryPage } from "./pages/LibraryPage";
import { ChatPage } from "./pages/ChatPage";
import { ComparePage } from "./pages/ComparePage";
import { SearchPage } from "./pages/SearchPage";
import { PlaybooksPage } from "./pages/PlaybooksPage";
import { BookmarksPage } from "./pages/BookmarksPage";
import { EvidencePage } from "./pages/EvidencePage";
import { IntelligencePage } from "./pages/IntelligencePage";
import { CollectionsPage } from "./pages/CollectionsPage";
import { ActivityPage } from "./pages/ActivityPage";
import { CampaignsPage } from "./pages/CampaignsPage";
import { CampaignEditorPage } from "./pages/CampaignEditorPage";
import { ProfilePage } from "./pages/ProfilePage";
import { BillingPage } from "./pages/BillingPage";
import { AdminUsersPage } from "./pages/AdminUsersPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="library" element={<LibraryPage />} />
        <Route path="documents/:id" element={<ChatPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="intelligence" element={<IntelligencePage />} />
        <Route path="collections" element={<CollectionsPage />} />
        <Route path="playbooks" element={<PlaybooksPage />} />
        <Route path="bookmarks" element={<BookmarksPage />} />
        <Route path="evidence" element={<EvidencePage />} />
        <Route path="campaigns" element={<CampaignsPage />} />
        <Route path="campaigns/:id" element={<CampaignEditorPage />} />
        <Route path="activity" element={<ActivityPage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="billing" element={<BillingPage />} />
        <Route path="admin" element={<AdminUsersPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
