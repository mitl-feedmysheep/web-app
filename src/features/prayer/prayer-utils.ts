/** KST 기준 오늘 (YYYY-MM-DD) */
export function todayKst(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}

/** KST 기준 오늘부터 거슬러 n일 (오래된 날 → 오늘 순, YYYY-MM-DD) */
export function lastKstDates(n: number): string[] {
  const [y, m, d] = todayKst().split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const date = new Date(Date.UTC(y, m - 1, d - (n - 1 - i)));
    return date.toISOString().slice(0, 10);
  });
}

export function shorten(text: string, max = 10): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** 끝 글자 받침에 맞춰 조사 선택 (을/를, 이/가). 한글이 아니면 "을(를)" 형태 */
export function josa(text: string, withBatchim: string, withoutBatchim: string): string {
  const last = text.trim().replace(/[…\s.,!?~]+$/, "").slice(-1);
  const code = last.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return `${withBatchim}(${withoutBatchim})`;
  return code % 28 === 0 ? withoutBatchim : withBatchim;
}

/** "M월 D일" (YYYY-MM-DD 입력) */
export function monthDay(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${m}월 ${d}일`;
}

/**
 * 함께 기도한 사람 문구 (최근순 이름 목록)
 * 1명: "민수님이 함께 기도했어요" / 2명: "민수, 지혜님이 …" / 3명 이상: "민수, 지혜님 외 3명이 …"
 */
export function supportersText(names: string[]): string | null {
  if (names.length === 0) return null;
  if (names.length === 1) return `${names[0]}님이 함께 기도했어요`;
  if (names.length === 2) return `${names[0]}, ${names[1]}님이 함께 기도했어요`;
  return `${names[0]}, ${names[1]}님 외 ${names.length - 2}명이 함께 기도했어요`;
}
