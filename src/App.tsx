import { useState, useCallback, useEffect } from "react";
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import { pushApi } from "@/lib/api";
import AppShell from "@/components/layout/AppShell";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import SplashScreen from "@/features/auth/SplashScreen";
import LoginPage from "@/features/auth/LoginPage";
import SelectChurchPage from "@/features/auth/SelectChurchPage";
import SignupPage from "@/features/auth/SignupPage";
import ResetPasswordPage from "@/features/auth/ResetPasswordPage";
import RequestChurchPage from "@/features/auth/RequestChurchPage";
import PendingApprovalPage from "@/features/auth/PendingApprovalPage";
import ProvisionPage from "@/features/auth/ProvisionPage";
import HomePage from "@/features/home/HomePage";
import GroupListPage from "@/features/group/GroupListPage";
import GroupDetailPage from "@/features/group/GroupDetailPage";
import GatheringDetailPage from "@/features/gathering/GatheringDetailPage";
import CreateGatheringPage from "@/features/gathering/CreateGatheringPage";
import PrayerPage from "@/features/prayer/PrayerPage";
import TodayPrayerPage from "@/features/prayer/TodayPrayerPage";
import MyPage from "@/features/my/MyPage";
import AccountPage from "@/features/my/AccountPage";
import ChangePasswordPage from "@/features/my/ChangePasswordPage";
import SelectDepartmentPage from "@/features/my/SelectDepartmentPage";
import NotificationSettingsPage from "@/features/my/NotificationSettingsPage";
import ReportListPage from "@/features/my/ReportListPage";
import ReportCreatePage from "@/features/my/ReportCreatePage";
import ReportDetailPage from "@/features/my/ReportDetailPage";
import MessagesPage from "@/features/messages/MessagesPage";
import NotificationsPage from "@/features/notifications/NotificationsPage";
import GroupManagePage from "@/features/group/GroupManagePage";
import SermonNotesPage from "@/features/sermon-notes/SermonNotesPage";
import CreateSermonNotePage from "@/features/sermon-notes/CreateSermonNotePage";
import SermonNoteDetailPage from "@/features/sermon-notes/SermonNoteDetailPage";
import AnnouncementsPage from "@/features/announcements/AnnouncementsPage";
import AnnouncementDetailPage from "@/features/announcements/AnnouncementDetailPage";
import AppNoticeListPage from "@/features/app-notices/AppNoticeListPage";
import AppNoticeDetailPage from "@/features/app-notices/AppNoticeDetailPage";
import BulletinDetailPage from "@/features/bulletins/BulletinDetailPage";
import ReadingTodayPage from "@/features/reading/ReadingTodayPage";
import ReadingProgressPage from "@/features/reading/ReadingProgressPage";

function isSplashEnabled(): boolean {
  const raw = String(import.meta.env.VITE_IS_SPLASH_ON ?? "true").toLowerCase();
  if (!["true", "1", "yes", "on"].includes(raw)) return false;
  return localStorage.getItem("splash.seen") !== "true";
}

/**
 * 푸시 알림 URL의 `pd`(deliveryId) 쿼리를 읽어 클릭을 기록하고 주소에서 제거한다.
 * 서비스워커의 클릭 수집이 누락되거나(구버전 SW, iOS) 실패한 경우를 보완한다.
 */
function PushClickTracker() {
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const deliveryId = params.get("pd");
    if (!deliveryId) return;
    pushApi.recordClick(deliveryId);
    params.delete("pd");
    const search = params.toString();
    navigate(
      { pathname: location.pathname, search: search ? `?${search}` : "", hash: location.hash },
      { replace: true }
    );
  }, [location.search, location.pathname, location.hash, navigate]);
  return null;
}

const PENDING_NAV_CACHE = "mitl-pending-nav";
const PENDING_NAV_KEY = "/__pending-nav";
/** 이보다 오래된 이동 요청은 무시 (지난 알림 클릭으로 엉뚱하게 이동하지 않도록) */
const PENDING_NAV_MAX_AGE_MS = 2 * 60 * 1000;

/**
 * 앱이 이미 열려 있을 때 알림을 누르면 서비스워커가 이동할 주소를 보낸다.
 * 1) postMessage로 바로 받거나
 * 2) iOS 홈 화면 앱처럼 백그라운드에서 돌아오며 메시지가 유실되면, 다시 보일 때 서비스워커가 남겨둔 주소를 읽어 이동한다.
 * 같은 주소(알림마다 고유한 pd 포함)로 두 번 이동하지 않는다.
 */
function SwNavigateHandler() {
  const navigate = useNavigate();
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let lastUrl: string | null = null;

    const go = (url: string) => {
      if (!url || url === lastUrl) return;
      lastUrl = url;
      navigate(url);
    };

    const consumePending = async () => {
      try {
        const cache = await caches.open(PENDING_NAV_CACHE);
        const res = await cache.match(PENDING_NAV_KEY);
        if (!res) return;
        await cache.delete(PENDING_NAV_KEY);
        const { url, at } = (await res.json()) as { url?: string; at?: number };
        if (url && at && Date.now() - at < PENDING_NAV_MAX_AGE_MS) go(url);
      } catch {
        // Cache API를 못 쓰면 postMessage에만 의존
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "navigate" && event.data.url) {
        go(event.data.url);
        caches.open(PENDING_NAV_CACHE).then((c) => c.delete(PENDING_NAV_KEY)).catch(() => {});
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") consumePending();
    };

    navigator.serviceWorker.addEventListener("message", onMessage);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", consumePending);
    window.addEventListener("pageshow", consumePending);
    consumePending();
    return () => {
      navigator.serviceWorker.removeEventListener("message", onMessage);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", consumePending);
      window.removeEventListener("pageshow", consumePending);
    };
  }, [navigate]);
  return null;
}

function App() {
  const [showSplash, setShowSplash] = useState(isSplashEnabled);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
    try { localStorage.setItem("splash.seen", "true"); } catch {}
  }, []);

  if (showSplash) {
    return <SplashScreen onComplete={handleSplashComplete} />;
  }

  return (
    <BrowserRouter>
      <SwNavigateHandler />
      <PushClickTracker />
      <Routes>
        <Route element={<AppShell />}>
          {/* Public - Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/select-church" element={<SelectChurchPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/request-church" element={<RequestChurchPage />} />
          <Route path="/pending-approval" element={<PendingApprovalPage />} />
          <Route path="/provision/email" element={<ProvisionPage />} />

          {/* Protected - requires auth token */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/groups" element={<GroupListPage />} />
            <Route path="/prayers" element={<PrayerPage />} />
            <Route path="/prayers/today" element={<TodayPrayerPage />} />
            <Route path="/sermon-notes" element={<SermonNotesPage />} />
            <Route path="/sermon-notes/create" element={<CreateSermonNotePage />} />
            <Route path="/sermon-notes/:id" element={<SermonNoteDetailPage />} />
            <Route path="/sermon-notes/:id/edit" element={<CreateSermonNotePage />} />
            <Route path="/my" element={<MyPage />} />
            <Route path="/my/account" element={<AccountPage />} />
            <Route path="/my/password" element={<ChangePasswordPage />} />
            <Route path="/my/department" element={<SelectDepartmentPage />} />
            <Route path="/my/notifications" element={<NotificationSettingsPage />} />
            <Route path="/my/report" element={<ReportListPage />} />
            <Route path="/my/app-notices" element={<AppNoticeListPage />} />
            <Route path="/my/app-notices/:id" element={<AppNoticeDetailPage />} />
            <Route path="/my/report/new" element={<ReportCreatePage />} />
            <Route path="/my/report/:reportId" element={<ReportDetailPage />} />
            <Route path="/messages" element={<MessagesPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/announcements" element={<AnnouncementsPage />} />
            <Route path="/announcements/:id" element={<AnnouncementDetailPage />} />
            <Route path="/bulletins/:id" element={<BulletinDetailPage />} />
            <Route path="/reading" element={<ReadingTodayPage />} />
            <Route path="/reading/progress" element={<ReadingProgressPage />} />

            <Route path="/groups/:groupId" element={<GroupDetailPage />} />
            <Route path="/groups/:groupId/manage" element={<GroupManagePage />} />
            <Route
              path="/groups/:groupId/gathering/:gatheringId"
              element={<GatheringDetailPage />}
            />
            <Route
              path="/groups/:groupId/create"
              element={<CreateGatheringPage />}
            />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
