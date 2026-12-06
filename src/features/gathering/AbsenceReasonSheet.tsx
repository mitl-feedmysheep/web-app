import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { gatheringsApi, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { AbsenceReasonType, GatheringMember } from "@/types";
import { ABSENCE_MEMO_MAX, ABSENCE_REASONS } from "./absence";

interface AbsenceReasonSheetProps {
  gatheringId: string;
  /** 사유를 적을 회원. null이면 닫힘 */
  member: GatheringMember | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (groupMemberId: string, reasonType: AbsenceReasonType | null, memo: string | null) => void;
}

/** 결석 사유 입력 바텀시트 (리더/부리더) */
export default function AbsenceReasonSheet({ gatheringId, member, onOpenChange, onSaved }: AbsenceReasonSheetProps) {
  const [reasonType, setReasonType] = useState<AbsenceReasonType | null>(null);
  const [memo, setMemo] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (member) {
      setReasonType(member.absenceReasonType ?? null);
      setMemo(member.absenceMemo ?? "");
    }
  }, [member]);

  const hasSaved = !!(member?.absenceReasonType || member?.absenceMemo);

  const save = async (type: AbsenceReasonType | null, memoValue: string) => {
    if (!member || saving) return;
    const trimmed = memoValue.trim();
    setSaving(true);
    try {
      const res = await gatheringsApi.updateAbsenceReason(gatheringId, member.groupMemberId, {
        reasonType: type,
        memo: trimmed || null,
      });
      onSaved(member.groupMemberId, res.absenceReasonType, res.absenceMemo);
      toast.success(
        res.absenceReasonType || res.absenceMemo
          ? `${member.name}님 결석 사유를 저장했어요`
          : `${member.name}님 결석 사유를 지웠어요`
      );
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "저장에 실패했어요");
    } finally {
      setSaving(false);
    }
  };

  const canSave = !!reasonType || !!memo.trim() || hasSaved;

  return (
    <Sheet open={!!member} onOpenChange={(o) => !saving && onOpenChange(o)}>
      <SheetContent side="bottom" className="mx-auto max-w-lg rounded-t-2xl">
        <SheetHeader className="pr-8">
          <SheetTitle>{member?.name}님 결석 사유</SheetTitle>
          <SheetDescription>리더만 볼 수 있어요</SheetDescription>
        </SheetHeader>

        <div className="space-y-4 px-4">
          <div className="grid grid-cols-3 gap-2">
            {ABSENCE_REASONS.map((r) => {
              const selected = reasonType === r.type;
              return (
                <button
                  key={r.type}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setReasonType(selected ? null : r.type)}
                  className={cn(
                    "h-11 rounded-lg border text-sm font-medium transition-colors",
                    selected
                      ? "border-amber-500 bg-amber-50 text-amber-700"
                      : "border-transparent bg-muted text-foreground/80"
                  )}
                >
                  {r.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="absence-memo" className="text-xs font-medium text-muted-foreground">
              메모 (선택)
            </label>
            <Input
              id="absence-memo"
              value={memo}
              onChange={(e) => setMemo(e.target.value.slice(0, ABSENCE_MEMO_MAX))}
              maxLength={ABSENCE_MEMO_MAX}
              placeholder="예) 이번 달까지 야간 근무"
              className="h-11"
            />
          </div>
        </div>

        <div className="flex gap-2 px-4 pb-6">
          {hasSaved && (
            <Button variant="outline" className="h-12" onClick={() => save(null, "")} disabled={saving}>
              지우기
            </Button>
          )}
          <Button className="h-12 flex-1" onClick={() => save(reasonType, memo)} disabled={!canSave || saving}>
            {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            저장
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
