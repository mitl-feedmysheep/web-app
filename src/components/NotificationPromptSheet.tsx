import { useState } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { subscribe } from "@/lib/push";
import { pushApi, readingApi } from "@/lib/api";
import { toast } from "sonner";

/**
 * 처음 알림을 허용한 사람은 기도/함께 기도/성경읽기 알림도 기본으로 켠다.
 * 성경읽기는 소속 부서에 통독 계획이 있을 때만 켠다.
 * 토픽 등록이 실패해도 기기 구독은 이미 성공했으므로 흐름을 막지 않는다.
 */
async function enableDefaultTopics() {
  const departmentId = localStorage.getItem("departmentId") ?? "";
  const hasReadingPlan = departmentId
    ? await readingApi.getStatus(departmentId).catch(() => false)
    : false;

  const topics = ["PRAYER", "INTERCESSION", ...(hasReadingPlan ? ["READING"] : [])];
  await Promise.all(topics.map((t) => pushApi.subscribeTopic(t).catch(() => {})));
}

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function NotificationPromptSheet({ open, onClose, onSuccess }: Props) {
  const [loading, setLoading] = useState(false);

  const handleAllow = async () => {
    setLoading(true);
    try {
      const success = await subscribe();
      if (success) {
        await enableDefaultTopics();
        onSuccess?.();
      } else {
        toast.error("알림 권한이 거부되었습니다. MY 탭에서 다시 설정할 수 있어요.");
      }
    } catch (e) {
      toast.error("알림 설정 중 오류가 발생했습니다: " + String(e));
    } finally {
      setLoading(false);
      onClose();
    }
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" showCloseButton={false} className="rounded-t-2xl pb-10">
        <SheetHeader className="items-center pt-2 pb-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 mb-2">
            <Bell className="h-7 w-7 text-primary" />
          </div>
          <SheetTitle className="text-center text-lg">알림 설정</SheetTitle>
          <SheetDescription className="text-center leading-relaxed">
            매일 아침 기도제목 알림과 성경읽기 알림,{"\n"}
            공지사항 알림을 보내드려요.{"\n"}
            받고 싶은 알림은 MY 탭에서 언제든 바꿀 수 있어요.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-2 px-4">
          <Button onClick={handleAllow} disabled={loading} className="w-full">
            알림 허용하기
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={loading} className="w-full text-muted-foreground">
            나중에 하기
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
