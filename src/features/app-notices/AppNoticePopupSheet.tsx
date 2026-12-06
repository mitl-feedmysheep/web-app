import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { AppNoticeDetail } from "@/lib/api";

interface Props {
  notice: AppNoticeDetail | null;
  /** 확인 / 바깥 탭 / 뒤로가기 */
  onClose: () => void;
  onDetail: () => void;
}

/** 꼭 알아야 하는 업데이트 소식을 앱 진입 시 1회 보여준다 */
export function AppNoticePopupSheet({ notice, onClose, onDetail }: Props) {
  return (
    <Sheet open={notice !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" showCloseButton={false} className="rounded-t-2xl pb-10">
        <SheetHeader className="items-center pt-2 pb-3">
          <div className="mb-1 text-3xl">📢</div>
          <p className="text-xs font-semibold text-primary">업데이트 소식</p>
          <SheetTitle className="text-center text-lg leading-snug">{notice?.title}</SheetTitle>
          <SheetDescription className="sr-only">새로운 업데이트 안내</SheetDescription>
        </SheetHeader>

        {notice && (
          <div className="mx-4 rounded-xl bg-accent/50 px-4 py-3">
            <p className="line-clamp-6 whitespace-pre-wrap text-sm leading-relaxed text-foreground/85">
              {notice.body}
            </p>
          </div>
        )}
        <p className="mt-3 px-4 text-center text-xs text-muted-foreground">
          MY &gt; 업데이트 소식에서 다시 볼 수 있어요.
        </p>

        <div className="mt-4 flex flex-col gap-2 px-4">
          <Button onClick={onClose} className="w-full">
            확인
          </Button>
          <Button variant="ghost" className="w-full text-muted-foreground" onClick={onDetail}>
            자세히 보기
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
