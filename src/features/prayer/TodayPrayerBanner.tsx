import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, HandHeart } from "lucide-react";
import { prayersApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { TodayPrayer } from "@/types";

/**
 * 오늘의 기도 진입 카드 (홈 상단, 기도 탭 상단).
 * 이번 주 모임 기도제목이 있는 소그룹원이 없으면 그리지 않는다.
 */
export default function TodayPrayerBanner({ className }: { className?: string }) {
  const navigate = useNavigate();
  const [today, setToday] = useState<TodayPrayer | null>(null);

  useEffect(() => {
    prayersApi.getToday().then(setToday).catch(() => setToday(null));
  }, []);

  if (!today || today.targets.length === 0) return null;

  const first = today.targets[0];
  const total = today.targets.length;
  const allDone = today.prayedCount >= total;

  let message: string;
  if (allDone) message = `오늘 소그룹 ${total}명 모두를 위해 기도했어요 🎉`;
  else if (first.prayedToday) message = `오늘 ${today.prayedCount}명을 위해 기도했어요 · 다른 분도 기도해볼까요?`;
  else message = `오늘은 ${first.name}님을 위해 기도해요`;

  return (
    <button
      type="button"
      onClick={() => navigate("/prayers/today")}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2.5 text-left transition-colors hover:bg-primary/10",
        className
      )}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
        <HandHeart className="h-4 w-4 text-primary" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-primary">오늘의 기도</span>
        <span className="block truncate text-sm font-medium">{message}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" />
    </button>
  );
}
