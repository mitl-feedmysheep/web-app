import { useEffect, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  autoRedirect,
  chooseToStay,
  currentInApp,
  hasChosenToStay,
  openExternal,
} from "@/lib/in-app-browser";

const APP_NAMES = { kakao: "카카오톡", line: "라인", "android-webview": "이 앱" } as const;

/**
 * 인앱 브라우저(카카오톡 등)에서 열리면 Safari/Chrome으로 넘긴다.
 * - 자동 이동 가능: 이동을 시도하고, 남겨진 인앱 화면에는 다시 열기 버튼을 보여준다
 * - 자동 이동 불가 (iOS 기타 인앱): 앱은 그대로 쓰게 두고 위에 안내 배너만 띄운다
 */
export function InAppBrowserGate({ children }: { children: ReactNode }) {
  const [kind] = useState(currentInApp);
  const [stay, setStay] = useState(hasChosenToStay);

  useEffect(() => {
    if (!stay) autoRedirect(kind);
  }, [kind, stay]);

  if (stay || kind.type === "none") return <>{children}</>;

  if (kind.type === "guide") {
    return (
      <>
        <div className="fixed inset-x-0 top-0 z-[100] mx-auto flex max-w-[32rem] items-start gap-2 bg-primary px-4 py-3 text-sm text-primary-foreground shadow-md">
          <p className="flex-1 leading-relaxed">
            알림을 받으려면 오른쪽 위 <b>⋯</b> 메뉴에서 <b>'Safari로 열기'</b>를 눌러 주세요.
          </p>
          <button
            type="button"
            aria-label="닫기"
            className="-mr-1 shrink-0 p-1"
            onClick={() => {
              chooseToStay();
              setStay(true);
            }}
          >
            <X className="size-4" />
          </button>
        </div>
        {children}
      </>
    );
  }

  const appName = APP_NAMES[kind.app];
  return (
    <div className="mx-auto flex min-h-dvh max-w-[32rem] flex-col items-center justify-center gap-6 px-8 text-center">
      <img src="/icon-192.png" alt="" className="size-20 rounded-2xl" />
      <div className="space-y-2">
        <h1 className="text-xl font-bold">{kind.browser}에서 열고 있어요</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {appName} 안에서는 알림을 받을 수 없어서
          <br />
          {kind.browser}에서 열어요.
          <br />
          열리지 않았다면 아래 버튼을 눌러 주세요.
        </p>
      </div>
      <Button size="lg" className="w-full" onClick={() => openExternal(kind)}>
        {kind.browser}에서 열기
      </Button>
      <button
        type="button"
        className="text-sm text-muted-foreground underline underline-offset-4"
        onClick={() => {
          chooseToStay();
          setStay(true);
        }}
      >
        {appName}에서 계속하기
      </button>
    </div>
  );
}
