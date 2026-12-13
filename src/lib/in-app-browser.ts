/**
 * 카카오톡 등 앱 안의 브라우저(인앱 브라우저)에서 열렸을 때 Safari/Chrome으로 넘기기.
 *
 * 인앱 브라우저에서는 푸시 알림, 홈 화면 추가가 안 되고(특히 iOS) 로그인도 매번 풀리기 쉬워서
 * 가능한 경우 외부 브라우저로 자동 이동한다.
 *
 * - 카카오톡 (iOS/Android): kakaotalk://web/openExternal 로 기본 브라우저에서 연다
 * - 라인: ?openExternalBrowser=1 을 붙이면 외부 브라우저로 연다
 * - 그 밖의 Android 웹뷰 (인스타그램, 네이버 등): intent:// 로 Chrome에서 연다
 * - 그 밖의 iOS 인앱 (인스타그램, 네이버 등): 앱에서 넘길 방법이 없어 안내 배너만 보여준다
 */

export type InAppKind =
  | { type: "none" }
  /** 자동 이동 가능 */
  | { type: "redirect"; app: "kakao" | "line" | "android-webview"; externalUrl: string; browser: string }
  /** 자동 이동 불가 (iOS 기타 인앱): 메뉴에서 직접 Safari로 열도록 안내 */
  | { type: "guide" };

/** 같은 탭에서 자동 이동을 이미 시도했는지 (실패 후 되돌아왔을 때 무한 반복 방지) */
const REDIRECTED_KEY = "inapp.redirected";
/** 사용자가 "여기서 계속하기"를 눌렀는지 */
const STAY_KEY = "inapp.stay";

const IOS_IN_APP = /Instagram|FBAN|FBAV|NAVER\(inapp|DaumApps|everytimeApp|BAND\/|Snapchat|Threads|Twitter/i;

export function isIOS(ua: string, maxTouchPoints = 0): boolean {
  // iPadOS는 데스크톱 Safari UA(Macintosh)로 보이므로 터치 지원으로 구분
  return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && maxTouchPoints > 1);
}

export function detectInApp(href: string, ua: string, maxTouchPoints = 0): InAppKind {
  const url = new URL(href);
  const android = /Android/i.test(ua);
  const ios = isIOS(ua, maxTouchPoints);
  // 카톡·라인은 기본 브라우저로 열리므로 Android에서는 Chrome이 아닐 수 있다 (삼성 인터넷 등)
  const browser = ios ? "Safari" : "브라우저";

  if (/KAKAOTALK/i.test(ua)) {
    return {
      type: "redirect",
      app: "kakao",
      externalUrl: `kakaotalk://web/openExternal?url=${encodeURIComponent(href)}`,
      browser,
    };
  }

  if (/\bLine\//i.test(ua)) {
    // 이미 붙였는데 다시 열렸다면 라인이 무시한 것 → 반복하지 않는다
    if (url.searchParams.get("openExternalBrowser") === "1") return { type: "none" };
    url.searchParams.set("openExternalBrowser", "1");
    return { type: "redirect", app: "line", externalUrl: url.href, browser };
  }

  // Android 웹뷰는 UA에 "; wv)"가 들어간다 (Chrome, 삼성 인터넷, 설치된 PWA에는 없음)
  if (android && /; wv\)/.test(ua)) {
    const path = url.pathname + url.search; // hash는 intent 구분자(#Intent)와 충돌하므로 제외 (BrowserRouter라 쓰지 않음)
    return {
      type: "redirect",
      app: "android-webview",
      externalUrl: `intent://${url.host}${path}#Intent;scheme=https;package=com.android.chrome;end`,
      browser: "Chrome",
    };
  }

  if (ios && IOS_IN_APP.test(ua)) return { type: "guide" };

  return { type: "none" };
}

function readSession(key: string): boolean {
  try {
    return sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeSession(key: string) {
  try {
    sessionStorage.setItem(key, "1");
  } catch {
    // 저장 불가 환경이면 무시
  }
}

export function currentInApp(): InAppKind {
  return detectInApp(window.location.href, navigator.userAgent, navigator.maxTouchPoints);
}

export function hasChosenToStay(): boolean {
  return readSession(STAY_KEY);
}

export function chooseToStay() {
  writeSession(STAY_KEY);
}

/**
 * 자동 이동을 시도한다. 같은 탭에서 이미 시도했으면(실패 후 돌아온 경우) 다시 하지 않는다.
 * @returns 이번에 이동을 시도했으면 true
 */
export function autoRedirect(kind: InAppKind): boolean {
  if (kind.type !== "redirect") return false;
  if (readSession(REDIRECTED_KEY)) return false;
  writeSession(REDIRECTED_KEY);
  openExternal(kind);
  return true;
}

/** 버튼으로 직접 다시 시도 */
export function openExternal(kind: InAppKind) {
  if (kind.type !== "redirect") return;
  window.location.href = kind.externalUrl;
}
