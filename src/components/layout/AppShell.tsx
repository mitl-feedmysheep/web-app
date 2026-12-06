import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import BottomNav from "./BottomNav";
import { Toaster } from "@/components/ui/sonner";
import { setGlobalNavigate, setGlobalToast } from "@/lib/auth-handler";
import { NotificationPromptSheet } from "@/components/NotificationPromptSheet";
import { PushDefaultsNoticeSheet } from "@/components/PushDefaultsNoticeSheet";
import { loadPushNotice, markPushNoticeSeen, type PushNotice } from "@/lib/push-notice";
import { isSupported, getPermission, silentSync } from "@/lib/push";
import { appNoticesApi, type AppNoticeDetail } from "@/lib/api";
import { AppNoticeContext } from "@/features/app-notices/app-notice-context";
import { AppNoticePopupSheet } from "@/features/app-notices/AppNoticePopupSheet";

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
  /** 업데이트 소식 상태를 한 번이라도 받았는지 (받기 전엔 다른 시트를 띄우지 않는다) */
  const [noticeLoaded, setNoticeLoaded] = useState(false);
  const [noticeUnreadCount, setNoticeUnreadCount] = useState(0);
  /** 띄울 업데이트 소식 팝업 (홈에서 보여줌) */
  const [pendingPopup, setPendingPopup] = useState<AppNoticeDetail | null>(null);
  const [popupNotice, setPopupNotice] = useState<AppNoticeDetail | null>(null);
  /** 이번 실행에서 업데이트 소식 팝업을 띄웠으면 알림 시트는 다음 실행으로 미룬다 (한 번에 하나만) */
  const [popupShown, setPopupShown] = useState(false);
  const popupHandledRef = useRef(false);

  /** 어떤 로그인 토큰으로 업데이트 소식을 불러왔는지 (AppShell은 로그인 화면에서도 유지되므로 로그인 후 다시 불러온다) */
  const noticeTokenRef = useRef<string | null>(null);
  /** 마지막으로 업데이트 소식 상태를 불러온 시각(ms). 서버는 이 호출로 마지막 접속 일시도 남긴다 */
  const noticeFetchedAtRef = useRef(0);

  const refreshAppNotice = useCallback(() => {
    const token = localStorage.getItem("authToken");
    if (!token) return;
    noticeTokenRef.current = token;
    noticeFetchedAtRef.current = Date.now();
    appNoticesApi
      .getStatus()
      .then((status) => {
        setNoticeUnreadCount(status.unreadCount);
        setPendingPopup(status.popup);
      })
      .catch(() => {})
      .finally(() => setNoticeLoaded(true));
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (token && token !== noticeTokenRef.current) refreshAppNotice();
  }, [pathname, refreshAppNotice]);

  // 백그라운드에 있던 앱을 다시 볼 때도 (10분 넘게 지났으면) 새 소식과 접속 기록을 갱신
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - noticeFetchedAtRef.current < 10 * 60 * 1000) return;
      refreshAppNotice();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refreshAppNotice]);

  // 꼭 알아야 하는 업데이트 소식은 홈에서 1회 팝업
  useEffect(() => {
    if (pathname !== "/" || !pendingPopup || popupShown) return;
    const timer = setTimeout(() => {
      setPopupShown(true);
      popupHandledRef.current = false;
      setPopupNotice(pendingPopup);
      setPendingPopup(null);
    }, 800);
    return () => clearTimeout(timer);
  }, [pathname, pendingPopup, popupShown]);

  const handlePopupClose = () => {
    if (!popupNotice || popupHandledRef.current) return;
    popupHandledRef.current = true;
    const id = popupNotice.id;
    setPopupNotice(null);
    appNoticesApi.markRead(id, "POPUP_CLOSED").catch(() => {}).finally(refreshAppNotice);
  };

  const handlePopupDetail = async () => {
    if (!popupNotice || popupHandledRef.current) return;
    popupHandledRef.current = true;
    const id = popupNotice.id;
    setPopupNotice(null);
    // 상세 화면의 DETAIL 기록보다 먼저 남도록 기다린다
    await appNoticesApi.markRead(id, "POPUP_DETAIL").catch(() => {});
    navigate(`/my/app-notices/${id}`);
  };

  const appNoticeContext = useMemo(
    () => ({ unreadCount: noticeUnreadCount, refresh: refreshAppNotice }),
    [noticeUnreadCount, refreshAppNotice]
  );

  /** 알림 관련 시트를 띄워도 되는지: 업데이트 소식을 확인했고, 팝업이 없었을 때만 */
  const canShowPushSheets = noticeLoaded && !pendingPopup && !popupShown;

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
    if (pathname !== "/" || !canShowPushSheets) return;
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
  }, [pathname, canShowPushSheets]);

  // 이미 알림을 허용한 사람에게 이번에 추가된 알림만 한 번 안내
  useEffect(() => {
    if (pathname !== "/" || !canShowPushSheets) return;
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
  }, [pathname, canShowPushSheets]);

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
    <AppNoticeContext.Provider value={appNoticeContext}>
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
      <AppNoticePopupSheet notice={popupNotice} onClose={handlePopupClose} onDetail={handlePopupDetail} />
    </div>
    </AppNoticeContext.Provider>
  );
}

export default AppShell;
