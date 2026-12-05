import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { TOPIC_INFO, type PushNotice } from "@/lib/push-notice";

function TopicRow({ topic, isNew }: { topic: string; isNew?: boolean }) {
  const info = TOPIC_INFO[topic];
  if (!info) return null;
  const Icon = info.icon;
  return (
    <li className="flex items-start gap-3">
      <Icon className={isNew ? "mt-0.5 h-4 w-4 shrink-0 text-primary" : "mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {info.name}
          <span className="ml-1.5 text-xs font-normal text-muted-foreground">{info.time}</span>
          {isNew && (
            <span className="ml-1.5 rounded-full bg-primary/15 px-1.5 py-px text-[10px] font-semibold text-primary">
              NEW
            </span>
          )}
        </p>
        <p className="text-xs text-muted-foreground">{info.text}</p>
      </div>
    </li>
  );
}

interface Props {
  notice: PushNotice | null;
  onClose: () => void;
}

/** 기존 알림 구독자에게 이번에 추가된 알림을 한 번 알려준다 */
export function PushDefaultsNoticeSheet({ notice, onClose }: Props) {
  const navigate = useNavigate();

  return (
    <Sheet open={notice !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" showCloseButton={false} className="rounded-t-2xl pb-10">
        <SheetHeader className="items-center pt-2 pb-3">
          <div className="mb-1 text-3xl">🔔</div>
          <SheetTitle className="text-center text-lg">알림이 추가되었어요</SheetTitle>
          <SheetDescription className="sr-only">새로 추가된 알림 안내</SheetDescription>
        </SheetHeader>

        {notice && (
          <div className="mx-4 space-y-3">
            <div className="rounded-xl bg-primary/5 px-4 py-3">
              <p className="mb-2 text-xs font-semibold text-primary">새로 추가된 알림</p>
              <ul className="space-y-2.5">
                {notice.added.map((t) => (
                  <TopicRow key={t} topic={t} isNew />
                ))}
              </ul>
            </div>
            {notice.existing.length > 0 && (
              <div className="rounded-xl bg-accent/50 px-4 py-3">
                <p className="mb-2 text-xs font-semibold text-muted-foreground">이미 켜져 있던 알림</p>
                <ul className="space-y-2.5">
                  {notice.existing.map((t) => (
                    <TopicRow key={t} topic={t} />
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
        <p className="mt-3 px-4 text-center text-xs text-muted-foreground">
          원치 않는 알림은 MY &gt; 알림 설정에서 끌 수 있어요.
        </p>

        <div className="mt-4 flex flex-col gap-2 px-4">
          <Button onClick={onClose} className="w-full">
            확인
          </Button>
          <Button
            variant="ghost"
            className="w-full text-muted-foreground"
            onClick={() => {
              onClose();
              navigate("/my/notifications");
            }}
          >
            알림 설정 바꾸기
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
