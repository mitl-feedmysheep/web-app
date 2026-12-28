import { ChevronRight } from "lucide-react";
import type { GatheringMember } from "@/types";
import { absenceReasonLabel, absentMembers } from "./absence";

interface AbsenceSectionProps {
  members: GatheringMember[];
  disabled?: boolean;
  /** 지난 소그룹처럼 사유를 볼 수만 있을 때 */
  readOnly?: boolean;
  onSelect: (member: GatheringMember) => void;
}

/** 모임 상세 회원 목록 아래, 결석자와 사유 목록 (리더/부리더만) */
export default function AbsenceSection({ members, disabled, readOnly, onSelect }: AbsenceSectionProps) {
  const absentees = absentMembers(members);
  if (absentees.length === 0) return null;

  return (
    <section className="rounded-xl border border-amber-100 bg-card px-3.5 pt-3.5 pb-1.5">
      <div className="mb-1 flex items-baseline justify-between">
        <h3 className="text-[15px] font-bold">
          모임 결석 <span className="text-amber-700">{absentees.length}명</span>
        </h3>
        <span className="text-[11px] text-muted-foreground">리더만 보여요</span>
      </div>

      <ul>
        {absentees.map((m, i) => {
          const label = absenceReasonLabel(m.absenceReasonType);
          return (
            <li key={m.groupMemberId} className={i > 0 ? "border-t border-border/60" : undefined}>
              <button
                type="button"
                disabled={disabled || readOnly}
                onClick={() => onSelect(m)}
                className={`flex min-h-14 w-full items-center justify-between gap-2.5 text-left ${disabled ? "opacity-50" : ""}`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-medium text-muted-foreground">
                    {m.name.slice(-2)}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-sm font-semibold">{m.name}</span>
                    {m.absenceMemo && (
                      <span className="mt-0.5 truncate text-[13px] text-amber-700">{m.absenceMemo}</span>
                    )}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  {label ? (
                    <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
                      {label}
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-muted-foreground">{readOnly ? "사유 없음" : "사유 선택"}</span>
                  )}
                  {!readOnly && <ChevronRight className="h-4 w-4 text-muted-foreground/70" />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
