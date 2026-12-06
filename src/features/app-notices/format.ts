import { parseServerDateTime } from "@/lib/utils";

/** 서버 UTC 시각 → "2026년 12월 6일" (기기 시간대) */
export function formatNoticeDate(iso: string): string {
  const d = parseServerDateTime(iso);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
}
