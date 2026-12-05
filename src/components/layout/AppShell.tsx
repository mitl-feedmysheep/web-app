import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import BottomNav from "./BottomNav";
import { Toaster } from "@/components/ui/sonner";
import { setGlobalNavigate, setGlobalToast } from "@/lib/auth-handler";
import { NotificationPromptSheet } from "@/components/NotificationPromptSheet";
import { PushDefaultsNoticeSheet } from "@/components/PushDefaultsNoticeSheet";
import { loadPushNotice, markPushNoticeSeen, type PushNotice } from "@/lib/push-notice";
import { isSupported, getPermission, silentSync } from "@/lib/push";

const MAIN_TABS = ["/", "/groups", "/prayers", "/sermon-notes", "/my"];
/** 이전 버전: "나중에 하기"를 한 번 누르면 "1"이 저장되고 다시 안 떴다 */
const LEGACY_PROMPTED_KEY = "notification.prompted";
/** {"count": 나중에 하기 누른 횟수, "at": 마지막으로 누른 시각(ms)} */
const PROMPT_DISMISS_KEY = "notification.prompt.dismissed";
/** n번째 "나중에 하기" 후 다시 보여주기까지 기다리는 일수. 이 횟수를 넘으면 더 안 띄운다 */
const PROMPT_RETRY_DAYS = [7, 30];
const DAY_MS = 24 * 60 * 60 * 1000;

function readPromptDismissal(): { count: number; at: number } {
  try {
    const raw = localStorage.getItem(PROMPT_DISMISS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // 잘못된 값이면 처음 상태로
  }
  // 예전에 한 번 닫은 사람은 1번 닫은 것으로 보고, 오래전이므로 바로 다시 보여준다
  if (localStorage.getItem(LEGACY_PROMPTED_KEY)) return { count: 1, at: 0 };
  return { count: 0, at: 0 };
}

/**
 * 알림 허용 시트를 지금 보여줄지.
 * 처음엔 바로, "나중에 하기" 1번 후엔 7일 뒤, 2번 후엔 30일 뒤, 3번 누르면 더 안 띄운다.
 * "7일 뒤"는 그 날짜에 보내는 게 아니라 7일이 지난 뒤 처음 앱을 열 때 보여준다는 뜻.
 */
function shouldShowPrompt(now: number): boolean {
  const { count, at } = readPromptDismissal();
  if (count === 0) return true;
  if (count > PROMPT_RETRY_DAYS.length) return false;
  return now - at >= PROMPT_RETRY_DAYS[count - 1] * DAY_MS;
}

function AppShell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false);
  const [pushNotice, setPushNotice] = useState<PushNotice | null>(null);

  useEffect(() => {
    setGlobalToast((msg) => toast.error(msg));
    setGlobalNavigate((path, replace) =>
      navigate(path, { replace: !!replace })
    );
  }, [navigate]);

  useEffect(() => {
    silentSync();
  }, []);

  useEffect(() => {
    if (pathname !== "/") return;
    const authToken = localStorage.getItem("authToken");
    if (
      authToken &&
      isSupported() &&
      getPermission() === "default" &&
      shouldShowPrompt(Date.now())
    ) {
      const timer = setTimeout(() => setShowNotificationPrompt(true), 1500);
      return () => clearTimeout(timer);
    }
  }, [pathname]);

  // 이미 알림을 허용한 사람에게 이번에 추가된 알림만 한 번 안내
  useEffect(() => {
    if (pathname !== "/") return;
    if (!localStorage.getItem("authToken") || !isSupported() || getPermission() !== "granted") return;
    let cancelled = false;
    const timer = setTimeout(() => {
      loadPushNotice()
        .then((notice) => {
          if (!cancelled && notice) setPushNotice(notice);
        })
        .catch(() => {});
    }, 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pathname]);

  const handlePushNoticeClose = () => {
    if (pushNotice) markPushNoticeSeen(pushNotice.added);
    setPushNotice(null);
  };

  const handleNotificationPromptClose = () => {
    const { count } = readPromptDismissal();
    localStorage.setItem(PROMPT_DISMISS_KEY, JSON.stringify({ count: count + 1, at: Date.now() }));
    localStorage.removeItem(LEGACY_PROMPTED_KEY);
    setShowNotificationPrompt(false);
  };

  const handleNotificationPromptSuccess = () => {
    navigate("/my/notifications");
  };

  const showBottomNav = MAIN_TABS.includes(pathname);

  return (
    <div className="mx-auto min-h-dvh max-w-lg bg-background">
      <main className={showBottomNav ? "pb-20" : ""}>
        <Outlet />
      </main>
      {showBottomNav && <BottomNav />}
      <Toaster position="top-center" richColors duration={2000} />
      <NotificationPromptSheet
        open={showNotificationPrompt}
        onClose={handleNotificationPromptClose}
        onSuccess={handleNotificationPromptSuccess}
      />
      <PushDefaultsNoticeSheet notice={pushNotice} onClose={handlePushNoticeClose} />
    </div>
  );
}

export default AppShell;
