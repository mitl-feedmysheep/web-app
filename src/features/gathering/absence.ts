import type { AbsenceReasonType, GatheringMember } from "@/types";

/** 결석 사유 유형 (화면 표시 순서) */
export const ABSENCE_REASONS: { type: AbsenceReasonType; label: string }[] = [
  { type: "WORK", label: "근무" },
  { type: "TRAVEL", label: "여행" },
  { type: "SICK", label: "질병" },
  { type: "EXAM", label: "시험" },
  { type: "FAMILY", label: "가족행사" },
  { type: "ETC", label: "기타" },
];

export const ABSENCE_MEMO_MAX = 200;

export function absenceReasonLabel(type?: AbsenceReasonType | null): string | null {
  if (!type) return null;
  return ABSENCE_REASONS.find((r) => r.type === type)?.label ?? null;
}

/** 모임 체크가 꺼진 회원 = 결석 */
export function absentMembers(members: GatheringMember[]): GatheringMember[] {
  return members.filter((m) => !m.gatheringAttendance);
}
