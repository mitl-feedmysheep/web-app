import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, BookMarked, Youtube, ChevronLeft, ChevronRight, CheckCircle2, Circle, Headphones, Video, ImageIcon, X, ZoomIn } from "lucide-react";
import { toast } from "sonner";
import { readingApi } from "@/lib/api";
import type { TodayReading, MyReadingProgress } from "@/types";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function localDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "YYYY-MM-DD" → "2월 10일 (수)" */
function formatMonthDay(dateStr: string): string {
  const [y, m, d] = dateStr.slice(0, 10).split("-").map(Number);
  const dow = new Date(y, m - 1, d).getDay();
  return `${m}월 ${d}일 (${WEEKDAYS[dow]})`;
}

/** 이전/다음 읽는 날 이동 바 */
function DateNavBar({
  label,
  prevDate,
  nextDate,
  onMove,
}: {
  label: string;
  prevDate: string | null;
  nextDate: string | null;
  onMove: (date: string) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border px-1 py-1">
      <button
        type="button"
        disabled={!prevDate}
        onClick={() => prevDate && onMove(prevDate)}
        aria-label="이전 읽는 날"
        className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted disabled:opacity-30 disabled:hover:bg-transparent"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <p className="text-sm font-semibold">{label}</p>
      <button
        type="button"
        disabled={!nextDate}
        onClick={() => nextDate && onMove(nextDate)}
        aria-label="다음 읽는 날"
        className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted disabled:opacity-30 disabled:hover:bg-transparent"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}

function MediaImage({ url }: { url: string }) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [lightbox, setLightbox] = useState(false);

  return (
    <>
      <div className="relative flex items-center justify-center rounded-xl overflow-hidden bg-muted/40 min-h-[100px]">
        {!loaded && !error && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground/50" />
          </div>
        )}
        {error ? (
          <div className="flex flex-col items-center gap-1.5 py-8 text-muted-foreground/40">
            <ImageIcon className="h-8 w-8" />
            <span className="text-xs">이미지를 불러올 수 없어요</span>
          </div>
        ) : (
          <button type="button" onClick={() => loaded && setLightbox(true)} className="relative w-full">
            <img
              src={url}
              alt="오늘의 요약"
              crossOrigin="anonymous"
              onLoad={() => setLoaded(true)}
              onError={() => setError(true)}
              className={`w-full max-h-[320px] rounded-xl object-contain transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
            />
            {loaded && (
              <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-black/40 px-2 py-1 text-[10px] font-medium text-white backdrop-blur-sm">
                <ZoomIn className="h-3 w-3" />
                크게 보기
              </span>
            )}
          </button>
        )}
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4"
          onClick={() => setLightbox(false)}
        >
          <button
            type="button"
            className="absolute right-4 top-4 rounded-full bg-black/50 p-1.5 text-white"
            onClick={() => setLightbox(false)}
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={url}
            alt="오늘의 요약"
            crossOrigin="anonymous"
            className="max-h-[85dvh] max-w-full rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}

export default function ReadingTodayPage() {
  const [reading, setReading] = useState<TodayReading | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [todayCount, setTodayCount] = useState<number | null>(null);
  const [progress, setProgress] = useState<MyReadingProgress | null>(null);
  const [progressLoaded, setProgressLoaded] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dateParam = searchParams.get("date");

  const departmentId = localStorage.getItem("departmentId") ?? "";

  const load = useCallback(async () => {
    if (!departmentId) { setLoading(false); return; }
    try {
      const isEnabled = await readingApi.getStatus(departmentId);
      setEnabled(isEnabled);
      if (!isEnabled) { setLoading(false); return; }
      const [data, count] = await Promise.all([
        dateParam
          ? readingApi.getByDate(departmentId, dateParam)
          : readingApi.getToday(departmentId),
        !dateParam ? readingApi.getTodayCount(departmentId) : Promise.resolve(null),
      ]);
      setReading(data);
      setTodayCount(count);
    } catch {
      setReading(null);
    } finally {
      setLoading(false);
    }
  }, [departmentId, dateParam]);

  useEffect(() => { load(); }, [load]);

  // 진도: 쉬는 날 안내 + 이전/다음 읽는 날 이동에 사용 (날짜를 옮겨도 다시 부르지 않음)
  useEffect(() => {
    if (!departmentId) return;
    readingApi.getMyProgress(departmentId)
      .then(setProgress)
      .catch(() => setProgress(null))
      .finally(() => setProgressLoaded(true));
  }, [departmentId]);

  const todayStr = localDateStr(new Date());
  const currentDate = dateParam ?? todayStr;
  const scheduled = (progress?.scheduledDates ?? []).map((d) => d.slice(0, 10));
  const prevDate = [...scheduled].reverse().find((d) => d < currentDate) ?? null;
  const nextDate = scheduled.find((d) => d > currentDate && d <= todayStr) ?? null;

  const moveToDate = (date: string) => {
    navigate(date === todayStr ? "/reading" : `/reading?date=${date}`, { replace: true });
  };

  // 날짜 이동은 replace라서, 뒤로가기는 이 화면에 들어오기 전 화면(홈/내 진도)으로 간다
  const goBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate(dateParam ? "/reading/progress" : "/");
  };

  const handleToggle = async () => {
    if (!reading || toggling) return;
    const newCompleted = !reading.completed;
    setToggling(true);
    setReading((prev) => prev ? { ...prev, completed: newCompleted } : prev);
    try {
      if (newCompleted) {
        await readingApi.markComplete(departmentId, reading.dayId);
        toast.success("완독 완료! 🎉");
        setTodayCount((c) => (c ?? 0) + 1);
      } else {
        await readingApi.unmarkComplete(departmentId, reading.dayId);
        toast.success("완독이 취소됐습니다.");
        setTodayCount((c) => Math.max((c ?? 1) - 1, 0));
      }
    } catch {
      setReading((prev) => prev ? { ...prev, completed: !newCompleted } : prev);
      toast.error("처리 중 오류가 발생했습니다.");
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!enabled) {
    return (
      <div className="px-4 py-4">
        <div className="mb-4 flex items-center gap-2">
          <button type="button" onClick={() => navigate("/")} className="p-1 -ml-1 text-muted-foreground hover:text-foreground">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <BookMarked className="h-5 w-5 text-primary" />
          <h1 className="text-lg font-bold">리딩지저스</h1>
        </div>
        <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-2 text-center">
          <BookMarked className="h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">이 부서에서는 리딩지저스가 운영되지 않습니다.</p>
        </div>
      </div>
    );
  }

  if (!reading && !dateParam && !progressLoaded) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!reading) {
    const totalDays = progress?.totalDays ?? 0;
    const scheduledCount = progress?.scheduledDates.length ?? 0;
    const isPlanFinished = !dateParam && totalDays > 0 && scheduledCount >= totalDays;
    const missedCount = Math.max(scheduledCount - (progress?.completedCount ?? 0), 0);
    return (
      <div className="px-4 py-4">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => navigate("/")} className="p-1 -ml-1 text-muted-foreground hover:text-foreground">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <BookMarked className="h-5 w-5 text-primary" />
            <h1 className="text-lg font-bold">리딩지저스</h1>
          </div>
          <button
            type="button"
            className="flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => navigate("/reading/progress")}
          >
            📊 내 진도 <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
        {isPlanFinished ? (
          <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-center">
            <span className="text-5xl">🎉</span>
            <p className="text-base font-bold">통독 일정이 끝났어요!</p>
            <p className="text-sm text-muted-foreground">
              {missedCount > 0
                ? <>아직 체크하지 않은 날이 <span className="font-semibold text-orange-500">{missedCount}일</span> 있어요.<br />놓친 날은 내 진도에서 읽고 체크할 수 있어요.</>
                : <>모든 일차를 완독했어요. 수고 많으셨어요!</>}
            </p>
            <button
              type="button"
              onClick={() => navigate("/reading/progress")}
              className="mt-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground active:scale-95 transition-transform"
            >
              {missedCount > 0 ? "놓친 날 체크하러 가기" : "내 진도 보기"}
            </button>
          </div>
        ) : !dateParam && progress ? (
          <div className="space-y-4">
            {prevDate && (
              <DateNavBar label={`오늘 · ${formatMonthDay(todayStr)}`} prevDate={prevDate} nextDate={null} onMove={moveToDate} />
            )}
            <div className="flex min-h-[45dvh] flex-col items-center justify-center gap-2 text-center">
              <BookMarked className="h-10 w-10 text-muted-foreground/40" />
              {progress.todaySkipReason && (
                <span className="mt-1 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  {progress.todaySkipReason}
                </span>
              )}
              <p className="text-base font-bold">오늘은 쉬는 날이에요 🙌</p>
              {progress.nextReadingDate && (
                <p className="text-sm text-muted-foreground">
                  {formatMonthDay(progress.nextReadingDate)}{" "}
                  <span className="font-semibold text-primary">{progress.nextDayNumber}일차</span>부터 이어서 읽어요.
                </p>
              )}
              {missedCount > 0 && (
                <div className="mt-4 flex w-full flex-col items-center gap-3 rounded-xl border bg-card px-4 py-4">
                  <p className="text-sm text-muted-foreground">
                    아직 체크하지 않은 날이 <span className="font-semibold text-orange-500">{missedCount}일</span> 있어요.
                    <br />
                    쉬는 날에 밀린 분량을 읽어보는 건 어때요?
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate("/reading/progress")}
                    className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground active:scale-95 transition-transform"
                  >
                    놓친 날 체크하러 가기
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-2 text-center">
            <BookMarked className="h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">오늘의 읽기 분량이 없습니다.</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 px-4 py-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={goBack}
            className="p-1 -ml-1 text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold leading-tight">{reading.planTitle ?? "리딩플랜"}</h1>
            {dateParam && !progress && (
              <p className="text-xs text-muted-foreground leading-tight">
                {dateParam.replace(/-/g, ".")}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          className="flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          onClick={() => navigate("/reading/progress")}
        >
          📊 내 진도 <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 이전/다음 읽는 날 이동 */}
      {progress && (prevDate || nextDate || dateParam) && (
        <DateNavBar
          label={`${currentDate === todayStr ? "오늘 · " : ""}${formatMonthDay(currentDate)} · ${reading.dayNumber}일차`}
          prevDate={prevDate}
          nextDate={nextDate}
          onMove={moveToDate}
        />
      )}

      {/* 요약 텍스트 */}
      {reading.description && (
        <div className="rounded-xl border px-3 py-2.5">
          <p className="text-[11px] text-muted-foreground mb-1">요약</p>
          <p className="text-xs leading-relaxed whitespace-pre-line">{reading.description}</p>
        </div>
      )}

      {/* 읽기 범위 */}
      <div className="rounded-xl bg-primary/5 px-4 py-3">
        <p className="text-xs text-muted-foreground mb-0.5">오늘 읽을 범위</p>
        <p className="text-base font-semibold text-primary">{reading.readingRange}</p>
      </div>

      {/* 요약 사진 */}
      {reading.medias.length > 0 && (
        <div className="space-y-2">
          {reading.medias.map((m, i) => (
            <MediaImage key={i} url={m.url} />
          ))}
        </div>
      )}

      {/* 유튜브 링크 */}
      {reading.youtubeUrl && (
        <a
          href={reading.youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 hover:bg-red-100 transition-colors dark:border-red-900/30 dark:bg-red-950/20"
        >
          <Youtube className="h-4 w-4 text-red-500 shrink-0" />
          <p className="text-sm font-medium">유튜브로 듣기</p>
        </a>
      )}

      {/* 오디오 링크 */}
      {reading.audioUrl && (
        <a
          href={reading.audioUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 rounded-xl border border-sky-100 bg-sky-50 px-3 py-2.5 hover:bg-sky-100 transition-colors dark:border-sky-900/30 dark:bg-sky-950/20"
        >
          <Headphones className="h-4 w-4 text-sky-500 shrink-0" />
          <p className="text-sm font-medium">오디오로 듣기</p>
        </a>
      )}

      {/* 비디오 링크 */}
      {reading.videoUrl && (
        <a
          href={reading.videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 rounded-xl border border-violet-100 bg-violet-50 px-3 py-2.5 hover:bg-violet-100 transition-colors dark:border-violet-900/30 dark:bg-violet-950/20"
        >
          <Video className="h-4 w-4 text-violet-500 shrink-0" />
          <p className="text-sm font-medium">영상으로 보기</p>
        </a>
      )}

      {/* 오늘 부서 완독 현황 (날짜 지정 뷰에서는 숨김) */}
      {!dateParam && todayCount !== null && (
        <div className="flex items-center justify-center gap-1.5 rounded-xl bg-orange-50 py-2.5 text-sm font-medium text-orange-600 dark:bg-orange-950/20 dark:text-orange-400">
          {todayCount === 0
            ? "오늘 첫 번째 완독자가 되어보세요! 🔥"
            : `오늘 벌써 ${todayCount}명 완독 완료 🔥`}
        </div>
      )}

      {/* 완독 버튼 */}
      <button
        type="button"
        onClick={handleToggle}
        disabled={toggling}
        className={`w-full flex items-center justify-center gap-2.5 rounded-xl py-4 text-base font-semibold transition-all ${
          reading.completed
            ? "bg-primary/10 text-primary border-2 border-primary/30"
            : "bg-primary text-primary-foreground hover:bg-primary/90"
        }`}
      >
        {toggling ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : reading.completed ? (
          <>
            <CheckCircle2 className="h-5 w-5" />
            완독 완료 ✓
          </>
        ) : (
          <>
            <Circle className="h-5 w-5" />
            완독했어요
          </>
        )}
      </button>
    </div>
  );
}
