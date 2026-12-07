import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { prayersApi, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { MyPrayer, TodayPrayer, TodayPrayerTarget } from "@/types";
import { josa, monthDay, shorten, todayKst } from "./prayer-utils";

/**
 * 오늘의 기도
 * - 내 기도: 미응답 기도제목에 [오늘 기도했어요]
 * - 함께 기도: 이번 주(일~토) 모임에서 나눈 기도제목이 있는 소그룹원을 한 명씩. 맨 앞이 오늘의 사람
 */
function TodayPrayerPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState<TodayPrayer | null>(null);
  const [myPrayers, setMyPrayers] = useState<MyPrayer[]>([]);
  /** 지금 크게 보여주는 소그룹원 */
  const [focusId, setFocusId] = useState<string | null>(null);
  /** 방금 기도한 사람 (전해졌어요 문구) */
  const [justPrayedId, setJustPrayedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    Promise.allSettled([prayersApi.getToday(), prayersApi.getMyPrayers()])
      .then(([t, mine]) => {
        if (t.status === "fulfilled") {
          setToday(t.value);
          const firstUnprayed = t.value.targets.find((x) => !x.prayedToday);
          setFocusId(firstUnprayed?.memberId ?? null);
        } else {
          toast.error("오늘의 기도를 불러오지 못했습니다.");
        }
        if (mine.status === "fulfilled") setMyPrayers(mine.value.filter((p) => !p.isAnswered));
      })
      .finally(() => setLoading(false));
  }, []);

  const targets = useMemo(() => today?.targets ?? [], [today]);
  const prayedCount = targets.filter((t) => t.prayedToday).length;
  const allDone = targets.length > 0 && prayedCount === targets.length;
  const focus = targets.find((t) => t.memberId === focusId) ?? null;

  /** 순서상 current 다음의 아직 기도하지 않은 사람 (끝까지 가면 처음부터) */
  const nextUnprayed = useCallback(
    (currentId: string | null, list: TodayPrayerTarget[]) => {
      const start = currentId ? list.findIndex((t) => t.memberId === currentId) : -1;
      for (let i = 1; i <= list.length; i++) {
        const t = list[(start + i) % list.length];
        if (!t.prayedToday) return t;
      }
      return null;
    },
    []
  );

  const setPrayed = (memberId: string, prayed: boolean) => {
    setToday((prev) =>
      prev
        ? {
            ...prev,
            targets: prev.targets.map((t) => (t.memberId === memberId ? { ...t, prayedToday: prayed } : t)),
          }
        : prev
    );
  };

  const togglePrayFor = async (target: TodayPrayerTarget) => {
    setBusyId(target.memberId);
    const next = !target.prayedToday;
    setPrayed(target.memberId, next);
    try {
      if (next) {
        await prayersApi.prayFor(target.memberId);
        setJustPrayedId(target.memberId);
        setFocusId(target.memberId);
      } else {
        await prayersApi.unprayFor(target.memberId);
        if (justPrayedId === target.memberId) setJustPrayedId(null);
      }
    } catch (err) {
      setPrayed(target.memberId, !next);
      toast.error(err instanceof ApiError ? err.message : "저장하지 못했습니다.");
    } finally {
      setBusyId(null);
    }
  };

  const goNext = () => {
    const next = nextUnprayed(focusId, targets);
    setJustPrayedId(null);
    setFocusId(next?.memberId ?? null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleMyPrayer = async (prayer: MyPrayer) => {
    const date = todayKst();
    const next = !prayer.prayedToday;
    setBusyId(prayer.id);
    const apply = (prayed: boolean) =>
      setMyPrayers((prev) =>
        prev.map((p) =>
          p.id === prayer.id
            ? {
                ...p,
                prayedToday: prayed,
                prayCount: Math.max(0, p.prayCount + (prayed ? 1 : -1)),
                recentPrayedDates: prayed
                  ? [...p.recentPrayedDates, date]
                  : p.recentPrayedDates.filter((d) => d !== date),
              }
            : p
        )
      );
    apply(next);
    try {
      if (next) await prayersApi.markPrayed(prayer.id);
      else await prayersApi.unmarkPrayed(prayer.id);
    } catch (err) {
      setMyPrayers((prev) => prev.map((p) => (p.id === prayer.id ? prayer : p)));
      toast.error(err instanceof ApiError ? err.message : "저장하지 못했습니다.");
    } finally {
      setBusyId(null);
    }
  };

  /** 알림으로 바로 들어와 앱 안 이전 화면이 없으면 기도 탭으로 */
  const goBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate("/prayers", { replace: true });
  };

  if (loading) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const isTodayPerson = focus && focus.memberId === today?.todayMemberId;
  const remaining = targets.length - prayedCount;

  return (
    <div className="space-y-6 px-4 py-6 pb-10">
      <div className="flex items-center gap-2">
        <button onClick={goBack} className="-ml-1 p-1" aria-label="뒤로">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-lg font-bold">오늘의 기도</h1>
          <p className="text-xs text-muted-foreground">{formatToday()}</p>
        </div>
      </div>

      {/* 함께 기도 */}
      <section className="space-y-2.5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold">함께 기도</h2>
          {targets.length > 0 && (
            <span className="text-[11px] text-muted-foreground">
              오늘 {prayedCount}/{targets.length}명
            </span>
          )}
        </div>

        {targets.length === 0 ? (
          <Card className="border-dashed shadow-none">
            <CardContent className="py-6 text-center text-sm text-muted-foreground">
              이번 주 모임에서 나눈 기도제목이 아직 없어요.
              <br />
              모임 기록이 올라오면 함께 기도할 수 있어요.
            </CardContent>
          </Card>
        ) : allDone && !justPrayedId ? (
          <Card className="border-primary/25 bg-primary/5 shadow-none">
            <CardContent className="py-6 text-center">
              <div className="mb-2 text-3xl">🎉</div>
              <p className="text-sm font-semibold">오늘 소그룹 {targets.length}명 모두를 위해 기도했어요</p>
              <p className="mt-1 text-xs text-muted-foreground">기도해준 마음이 한 분 한 분께 전해져요</p>
            </CardContent>
          </Card>
        ) : focus ? (
          <Card className="border-primary/25 bg-primary/5 shadow-none">
            <CardContent className="space-y-3 py-4">
              <div>
                <p className="text-base font-bold">
                  {isTodayPerson ? `오늘은 ${focus.name}님을 위해 기도해요` : `${focus.name}님을 위해 기도해요`}
                </p>
                <p className="text-xs text-muted-foreground">
                  {focus.groupName} · {monthDay(focus.gatheringDate)} 모임에서 나눈 기도제목
                </p>
              </div>
              <ul className="space-y-2">
                {focus.prayers.map((p) => (
                  <li key={p.id} className="rounded-lg bg-background/80 px-3 py-2">
                    <p className="whitespace-pre-wrap break-words text-sm font-medium leading-snug">{p.prayerRequest}</p>
                    {p.description && (
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{p.description}</p>
                    )}
                  </li>
                ))}
              </ul>
              <Button
                variant={focus.prayedToday ? "default" : "outline"}
                disabled={busyId === focus.memberId}
                onClick={() => togglePrayFor(focus)}
                className="h-10 w-full gap-1 rounded-full"
              >
                {focus.prayedToday ? (
                  <>
                    <Check className="h-4 w-4" />
                    기도했어요
                  </>
                ) : (
                  "🙏 기도했어요"
                )}
              </Button>

              {justPrayedId === focus.memberId && focus.prayedToday && (
                <div className="space-y-2 text-center animate-in fade-in slide-in-from-top-1 duration-300">
                  <p className="text-sm font-medium text-primary">✓ {focus.name}님께 전해졌어요</p>
                  {remaining > 0 ? (
                    <Button variant="ghost" size="sm" onClick={goNext} className="gap-0.5 text-xs">
                      다른 분도 기도해볼까요?
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      🎉 오늘 소그룹 {targets.length}명 모두를 위해 기도했어요
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ) : null}
      </section>

      {/* 내 기도 */}
      {myPrayers.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold">내 기도</h2>
            <button
              onClick={() => navigate("/prayers")}
              className="flex items-center gap-0.5 text-[11px] text-muted-foreground"
            >
              전체보기 <ChevronRight className="h-3 w-3" />
            </button>
          </div>
          <div className="space-y-2">
            {myPrayers.map((p) => (
              <div key={p.id} className="flex items-start gap-3 rounded-xl bg-accent/60 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="whitespace-pre-wrap break-words text-sm font-medium leading-snug">{p.prayerRequest}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {p.prayedToday
                      ? `오늘도 '${shorten(p.prayerRequest, 8)}'${josa(p.prayerRequest.slice(0, 8), "을", "를")} 맡겨드렸어요`
                      : `${p.prayingDays}일째 기도 중`}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={p.prayedToday ? "default" : "outline"}
                  disabled={busyId === p.id}
                  onClick={() => toggleMyPrayer(p)}
                  className="h-8 shrink-0 gap-1 rounded-full px-3 text-xs"
                >
                  {p.prayedToday ? <Check className="h-3.5 w-3.5" /> : "🙏"}
                  {p.prayedToday ? "기도함" : "기도했어요"}
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 이번 주 소그룹 기도제목 전체 */}
      {targets.length > 1 && (
        <section className="space-y-2.5">
          <h2 className="text-sm font-semibold">이번 주 소그룹 기도제목</h2>
          <div className="space-y-2">
            {targets.map((t) => (
              <div
                key={t.memberId}
                className={cn(
                  "rounded-xl border px-3 py-2.5",
                  t.memberId === focusId ? "border-primary/40" : "border-border/60"
                )}
              >
                <div className="flex items-center gap-2">
                  <button
                    className="min-w-0 flex-1 text-left"
                    onClick={() => {
                      setFocusId(t.memberId);
                      setJustPrayedId(null);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    <span className="text-sm font-semibold">{t.name}</span>
                    <span className="ml-1.5 text-[11px] text-muted-foreground">{t.groupName}</span>
                  </button>
                  <Button
                    size="sm"
                    variant={t.prayedToday ? "default" : "outline"}
                    disabled={busyId === t.memberId}
                    onClick={() => togglePrayFor(t)}
                    className="h-7 shrink-0 gap-1 rounded-full px-2.5 text-[11px]"
                  >
                    {t.prayedToday ? <Check className="h-3 w-3" /> : "🙏"}
                    {t.prayedToday ? "기도함" : "기도했어요"}
                  </Button>
                </div>
                <ul className="mt-1.5 space-y-0.5">
                  {t.prayers.map((p) => (
                    <li key={p.id} className="flex gap-1.5 text-xs text-muted-foreground">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/50" />
                      <span className="min-w-0 whitespace-pre-wrap break-words">{p.prayerRequest}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function formatToday(): string {
  const date = todayKst();
  const [y, m, d] = date.split("-").map(Number);
  const day = ["일", "월", "화", "수", "목", "금", "토"][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}월 ${d}일 ${day}요일`;
}

export default TodayPrayerPage;
