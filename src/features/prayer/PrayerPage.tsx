import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, Loader2, CheckCircle2, Circle, Plus, Pin, Pencil, Check } from "lucide-react";
import { prayersApi, ApiError } from "@/lib/api";
import { toast } from "sonner";
import { cn, parseServerDateTime } from "@/lib/utils";
import type { MyPrayer } from "@/types";
import MyPrayerSheet from "./MyPrayerSheet";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

type FilterType = "all" | "praying" | "answered";

function PrayerPage() {
  const [prayers, setPrayers] = useState<MyPrayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<{ id: string; prayerRequest: string } | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  /** 방금 "오늘 기도했어요"를 누른 카드에만 확인 문구를 보여준다 */
  const [justChecked, setJustChecked] = useState<JustChecked | null>(null);
  /** 응답 체크 시 돌아보기 시트 */
  const [answeredSummary, setAnsweredSummary] = useState<MyPrayer | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const deepLinkHandled = useRef(false);

  const load = useCallback(async () => {
    try {
      const data = await prayersApi.getMyPrayers();
      setPrayers(data);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "기도제목을 불러오지 못했습니다."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // 푸시 알림 딥링크: ?highlight={prayerId} → 해당 기도제목 강조, ?write=1 → 작성 시트 열기
  useEffect(() => {
    if (loading || deepLinkHandled.current) return;
    const highlight = searchParams.get("highlight");
    const write = searchParams.get("write");
    if (!highlight && !write) return;
    deepLinkHandled.current = true;

    if (write === "1") {
      setEditing(null);
      setSheetOpen(true);
    }
    if (highlight && prayers.some((p) => p.id === highlight)) {
      setFilter("all");
      setHighlightId(highlight);
      requestAnimationFrame(() => {
        document.getElementById(`prayer-${highlight}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      window.setTimeout(() => setHighlightId(null), 2500);
    }

    const next = new URLSearchParams(searchParams);
    next.delete("highlight");
    next.delete("write");
    setSearchParams(next, { replace: true });
  }, [loading, prayers, searchParams, setSearchParams]);

  const openCreate = () => {
    setEditing(null);
    setSheetOpen(true);
  };

  const openEdit = (prayer: MyPrayer) => {
    setEditing({ id: prayer.id, prayerRequest: prayer.prayerRequest });
    setSheetOpen(true);
  };

  const handleFilterClick = (type: FilterType) => {
    setFilter(type);
  };

  const prayingCount = prayers.filter((p) => !p.isAnswered).length;
  const answeredCount = prayers.filter((p) => p.isAnswered).length;

  const handleToggleAnswered = useCallback(
    async (prayer: MyPrayer) => {
      const newValue = !prayer.isAnswered;
      setTogglingId(prayer.id);

      setPrayers((prev) =>
        prev.map((p) =>
          p.id === prayer.id ? { ...p, isAnswered: newValue } : p
        )
      );

      try {
        await prayersApi.updateAnswered(prayer.id, newValue);
        if (newValue) setAnsweredSummary(prayer);
      } catch (err) {
        setPrayers((prev) =>
          prev.map((p) =>
            p.id === prayer.id ? { ...p, isAnswered: !newValue } : p
          )
        );
        toast.error(
          err instanceof ApiError ? err.message : "업데이트에 실패했습니다."
        );
      } finally {
        setTogglingId(null);
      }
    },
    []
  );

  const handleTogglePrayed = useCallback(async (prayer: MyPrayer) => {
    const today = todayKst();
    setCheckingId(prayer.id);

    if (prayer.prayedToday) {
      // 오늘 체크 취소
      setJustChecked((prev) => (prev?.id === prayer.id ? null : prev));
      setPrayers((prev) =>
        prev.map((p) =>
          p.id === prayer.id
            ? {
                ...p,
                prayedToday: false,
                prayCount: Math.max(0, p.prayCount - 1),
                recentPrayedDates: p.recentPrayedDates.filter((d) => d !== today),
              }
            : p
        )
      );
      try {
        await prayersApi.unmarkPrayed(prayer.id);
      } catch (err) {
        setPrayers((prev) => prev.map((p) => (p.id === prayer.id ? prayer : p)));
        toast.error(err instanceof ApiError ? err.message : "취소하지 못했습니다.");
      } finally {
        setCheckingId(null);
      }
      return;
    }

    setPrayers((prev) =>
      prev.map((p) =>
        p.id === prayer.id
          ? {
              ...p,
              prayedToday: true,
              prayCount: p.prayCount + 1,
              recentPrayedDates: [...p.recentPrayedDates, today],
            }
          : p
      )
    );
    try {
      const result = await prayersApi.markPrayed(prayer.id);
      setPrayers((prev) =>
        prev.map((p) =>
          p.id === prayer.id
            ? {
                ...p,
                prayedToday: true,
                prayingDays: result.prayingDays,
                prayCount: result.prayCount,
                recentPrayedDates: result.recentPrayedDates,
              }
            : p
        )
      );
      setJustChecked({ id: prayer.id, prayingDays: result.prayingDays, prayCount: result.prayCount });
    } catch (err) {
      setPrayers((prev) => prev.map((p) => (p.id === prayer.id ? prayer : p)));
      toast.error(err instanceof ApiError ? err.message : "체크하지 못했습니다.");
    } finally {
      setCheckingId(null);
    }
  }, []);

  const filteredPrayers = prayers.filter((p) => {
    if (filter === "praying") return !p.isAnswered;
    if (filter === "answered") return p.isAnswered;
    return true; // "all"
  });

  const myPrayers = filteredPrayers
    .filter((p) => p.source === "MY")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const grouped = groupByMonth(filteredPrayers.filter((p) => p.source !== "MY"));

  if (loading) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-5 px-4 py-6 pb-8">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-lg font-bold">나의 기도제목</h1>
          <Button size="sm" variant="outline" className="h-8 gap-1 rounded-full" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" />
            직접 쓰기
          </Button>
        </div>
        <p className="mt-1 text-[9.5px] text-muted-foreground/70 leading-relaxed">
          그들이 부르기 전에 내가 응답하겠고 그들이 말을 마치기 전에 내가 들을 것이며 (이사야 65:24)
        </p>
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2">
        {(
          [
            { type: "all" as FilterType, label: "전체", count: prayers.length },
            { type: "praying" as FilterType, label: "기도 중", count: prayingCount },
            { type: "answered" as FilterType, label: "응답됨", count: answeredCount },
          ] as const
        ).map(({ type, label, count }) => (
          <button
            key={type}
            onClick={() => handleFilterClick(type)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              filter === type
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            )}
          >
            {label}({count}개)
          </button>
        ))}
      </div>

      {/* Prayer List */}
      {prayers.length === 0 ? (
        <EmptyState type="all" onWrite={openCreate} />
      ) : filteredPrayers.length === 0 ? (
        <EmptyState type="filtered" />
      ) : (
        <div className="space-y-6">
          {myPrayers.length > 0 && (
            <div className="space-y-2.5">
              <p className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <Pin className="h-3 w-3" />
                내가 쓴 기도제목
              </p>
              <div className="space-y-2">
                {myPrayers.map((prayer) => (
                  <PrayerCard
                    key={prayer.id}
                    prayer={prayer}
                    toggling={togglingId === prayer.id}
                    highlighted={highlightId === prayer.id}
                    onToggle={handleToggleAnswered}
                    checking={checkingId === prayer.id}
                    justChecked={justChecked?.id === prayer.id ? justChecked : null}
                    onTogglePrayed={handleTogglePrayed}
                    onEdit={openEdit}
                  />
                ))}
              </div>
            </div>
          )}
          {grouped.map(({ label, items }) => (
            <div key={label} className="space-y-2.5">
              <p className="text-xs font-semibold text-muted-foreground">
                {label}
              </p>
              <div className="space-y-2">
                {items.map((prayer) => (
                  <PrayerCard
                    key={prayer.id}
                    prayer={prayer}
                    toggling={togglingId === prayer.id}
                    highlighted={highlightId === prayer.id}
                    onToggle={handleToggleAnswered}
                    checking={checkingId === prayer.id}
                    justChecked={justChecked?.id === prayer.id ? justChecked : null}
                    onTogglePrayed={handleTogglePrayed}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <MyPrayerSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        editing={editing}
        onSaved={load}
      />

      <AnsweredSheet prayer={answeredSummary} onClose={() => setAnsweredSummary(null)} />
    </div>
  );
}

function PrayerCard({
  prayer,
  toggling,
  highlighted,
  onToggle,
  onEdit,
  checking,
  justChecked,
  onTogglePrayed,
}: {
  prayer: MyPrayer;
  toggling: boolean;
  highlighted?: boolean;
  onToggle: (prayer: MyPrayer) => void;
  checking: boolean;
  justChecked: JustChecked | null;
  onTogglePrayed: (prayer: MyPrayer) => void;
  /** 나의 기도만 수정 가능 */
  onEdit?: (prayer: MyPrayer) => void;
}) {
  const context = buildContext(prayer);

  return (
    <Card
      id={`prayer-${prayer.id}`}
      className={cn(
        "border shadow-none transition-all duration-500",
        prayer.isAnswered
          ? "border-primary/25 bg-primary/5"
          : "border-transparent bg-accent/60",
        highlighted && "ring-2 ring-primary ring-offset-2"
      )}
    >
      <CardContent className="py-3">
        <div className="flex items-start gap-3">
          <button
            onClick={() => onToggle(prayer)}
            disabled={toggling}
            className="mt-0.5 shrink-0 cursor-pointer transition-colors"
          >
            {prayer.isAnswered ? (
              <CheckCircle2 className="h-6 w-6 text-primary" />
            ) : (
              <Circle className="h-6 w-6 text-muted-foreground/40" />
            )}
          </button>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-medium leading-snug">
              {prayer.prayerRequest}
              {prayer.isAnswered && (
                <span className="ml-1.5 inline-flex items-center align-middle rounded-full bg-primary/15 px-1.5 py-px text-[10px] font-semibold text-primary leading-none">
                  응답됨
                </span>
              )}
            </p>
            {prayer.description && (
              <p className="text-xs text-muted-foreground leading-relaxed">
                {prayer.description}
              </p>
            )}
            {context && (
              <p className="text-xs text-muted-foreground/70">{context}</p>
            )}
            {!prayer.isAnswered && (
              <PrayerProgress
                prayer={prayer}
                checking={checking}
                justChecked={justChecked}
                onTogglePrayed={onTogglePrayed}
              />
            )}
          </div>
          {onEdit && (
            <button
              onClick={() => onEdit(prayer)}
              className="mt-0.5 shrink-0 rounded-md p-1 text-muted-foreground/60 transition-colors hover:text-foreground"
              aria-label="수정"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface JustChecked {
  id: string;
  prayingDays: number;
  prayCount: number;
}

/** KST 기준 오늘 (YYYY-MM-DD) */
function todayKst(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}

/** KST 기준 오늘부터 거슬러 n일 (오래된 날 → 오늘 순, YYYY-MM-DD) */
function lastKstDates(n: number): string[] {
  const [y, m, d] = todayKst().split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const date = new Date(Date.UTC(y, m - 1, d - (n - 1 - i)));
    return date.toISOString().slice(0, 10);
  });
}

function shorten(text: string, max = 10): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** 끝 글자 받침에 맞춰 조사 선택 (을/를, 이/가). 한글이 아니면 "을(를)" 형태 */
function josa(text: string, withBatchim: string, withoutBatchim: string): string {
  const last = text.trim().replace(/[…\s.,!?~]+$/, "").slice(-1);
  const code = last.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return `${withBatchim}(${withoutBatchim})`;
  return code % 28 === 0 ? withoutBatchim : withBatchim;
}

const RECENT_DAYS = 7;

function PrayerProgress({
  prayer,
  checking,
  justChecked,
  onTogglePrayed,
}: {
  prayer: MyPrayer;
  checking: boolean;
  justChecked: JustChecked | null;
  onTogglePrayed: (prayer: MyPrayer) => void;
}) {
  // 작성일 이전 날짜는 그리지 않는다 (작성 3일째면 점 3개)
  const dates = lastKstDates(Math.min(RECENT_DAYS, Math.max(1, prayer.prayingDays)));
  const prayed = new Set(prayer.recentPrayedDates);

  return (
    <div className="space-y-2 pt-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1" aria-label={`최근 ${dates.length}일 중 ${dates.filter((d) => prayed.has(d)).length}일 기도`}>
          {dates.map((d) => (
            <span
              key={d}
              className={cn(
                "h-2 w-2 rounded-full",
                prayed.has(d) ? "bg-primary" : "bg-muted-foreground/20"
              )}
            />
          ))}
        </div>
        <span className="text-[11px] text-muted-foreground">{prayer.prayingDays}일째 기도 중</span>
      </div>

      <Button
        size="sm"
        variant={prayer.prayedToday ? "default" : "outline"}
        disabled={checking}
        onClick={() => onTogglePrayed(prayer)}
        className="h-8 w-full gap-1 rounded-full text-xs"
      >
        {prayer.prayedToday ? (
          <>
            <Check className="h-3.5 w-3.5" />
            오늘 기도했어요
          </>
        ) : (
          "🙏 오늘 기도했어요"
        )}
      </Button>

      {justChecked && prayer.prayedToday && (
        <div className="text-center animate-in fade-in slide-in-from-top-1 duration-300">
          <p className="text-xs font-medium text-primary">
            ✓ 오늘도 '{shorten(prayer.prayerRequest)}'{josa(prayer.prayerRequest.slice(0, 10), "을", "를")} 맡겨드렸어요
          </p>
          <p className="text-[11px] text-muted-foreground">
            ({justChecked.prayingDays}일째 · {justChecked.prayCount}번째 기도)
          </p>
        </div>
      )}
    </div>
  );
}

function AnsweredSheet({ prayer, onClose }: { prayer: MyPrayer | null; onClose: () => void }) {
  return (
    <Sheet open={prayer !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" showCloseButton={false} className="rounded-t-2xl pb-10">
        {prayer && (
          <SheetHeader className="items-center pt-4 pb-4">
            <div className="mb-2 text-4xl">🎉</div>
            <SheetTitle className="text-center text-lg">
              '{shorten(prayer.prayerRequest, 14)}'{josa(prayer.prayerRequest.slice(0, 14), "이", "가")} 응답됐어요
            </SheetTitle>
            <SheetDescription className="text-center leading-relaxed">
              {prayer.prayCount > 0
                ? `${prayer.prayingDays}일 동안 ${prayer.prayCount}번 기도했어요`
                : `${prayer.prayingDays}일 동안 품어온 기도였어요`}
            </SheetDescription>
          </SheetHeader>
        )}
        <div className="px-4">
          <Button onClick={onClose} className="w-full">
            감사해요
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function EmptyState({ type, onWrite }: { type: "all" | "filtered"; onWrite?: () => void }) {
  return (
    <div className="flex min-h-[40dvh] flex-col items-center justify-center px-4">
      <Heart className="mb-4 h-12 w-12 text-muted-foreground/30" />
      <p className="text-lg font-semibold text-foreground">
        {type === "all" ? "기도제목이 없습니다" : "해당하는 기도제목이 없습니다"}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {type === "all"
          ? "마음에 있는 기도제목을 직접 적어보세요"
          : "다른 필터를 선택해보세요"}
      </p>
      {type === "all" && onWrite && (
        <Button className="mt-4 gap-1" onClick={onWrite}>
          <Plus className="h-4 w-4" />
          기도제목 쓰기
        </Button>
      )}
    </div>
  );
}

function buildContext(prayer: MyPrayer): string | null {
  if (prayer.source === "MY") {
    const d = parseServerDateTime(prayer.createdAt);
    return `나의 기도 · ${d.getMonth() + 1}월 ${d.getDate()}일`;
  }
  if (!prayer.groupName) return null;
  if (prayer.gatheringDate) {
    const d = new Date(prayer.gatheringDate + "T00:00:00");
    return `${prayer.groupName} · ${d.getMonth() + 1}월 ${d.getDate()}일 모임`;
  }
  return prayer.groupName;
}

interface MonthGroup {
  label: string;
  items: MyPrayer[];
}

function getGatheringDateKey(prayer: MyPrayer): string {
  if (prayer.gatheringDate) {
    const d = new Date(prayer.gatheringDate + "T00:00:00");
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }
  return "0000-00";
}

function getGatheringTimestamp(prayer: MyPrayer): number {
  if (prayer.gatheringDate) {
    return new Date(prayer.gatheringDate + "T00:00:00").getTime();
  }
  return 0;
}

function groupByMonth(prayers: MyPrayer[]): MonthGroup[] {
  const map = new Map<string, MyPrayer[]>();

  for (const prayer of prayers) {
    const key = getGatheringDateKey(prayer);
    const existing = map.get(key);
    if (existing) {
      existing.push(prayer);
    } else {
      map.set(key, [prayer]);
    }
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, items]) => {
      items.sort((a, b) => getGatheringTimestamp(b) - getGatheringTimestamp(a));
      if (key === "0000-00") {
        return { label: "기타", items };
      }
      const [year, month] = key.split("-");
      return {
        label: `${year}년 ${parseInt(month)}월`,
        items,
      };
    });
}

export default PrayerPage;
