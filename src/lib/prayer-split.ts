/**
 * 카톡 등에서 복사해 온 기도제목 묶음을 한 칸에 하나씩 들어가도록 나눈다.
 *
 *   창수
 *   1. 블라블라        →  ["블라블라", "불라불라", "딩가딩가"]
 *   2. 불라불라
 *   3. 딩가딩가
 *
 * - 줄바꿈이 있으면 줄 단위로, 없으면 "1. … 2. …"(번호가 1씩 이어질 때만)이나 " / " 기준으로 나눈다
 * - 맨 앞의 짧은 이름 줄("창수", "오철:")과 카톡 복사 머리말("[홍길동] [오후 3:12]")은 버린다
 * - 줄 앞의 번호·불릿(1. 2) - * •)은 떼고, 번호 없는 줄은 앞 항목에 이어 붙인다(번호 목록일 때)
 * - 항목이 하나뿐이면 원문을 그대로 쓰도록 길이 1 배열을 돌려준다
 */

const MARKER = /^(?:\d{1,2}\s?[.)]|[①-⑳]|[-*•·▪◦])\s*/;
const KAKAO_HEADER = /^\[[^\]]*\]\s*\[(?:오전|오후)\s*\d{1,2}:\d{2}\]\s*/;
const INLINE_NUMBER = /(?:^|(?<=\s))(\d{1,2})\s?[.)](?!\d)/g;

/** 이름처럼 보이는 짧은 머리말인지 ("창수", "오철:", "윤서🤍") */
function isNamePrefix(text: string): boolean {
  const t = text.replace(/[:：\s]+$/, "").trim();
  return t.length > 0 && t.length <= 4 && !/^\d/.test(t);
}

function clean(text: string): string {
  return text.replace(/\s+/g, " ").trim().replace(/[,;]+$/, "").trim();
}

/** 한 줄 안의 "1. A 2. B 3. C" → [A, B, C]. 번호가 1씩 이어지지 않으면 나누지 않는다 */
function splitInlineNumbers(text: string): string[] {
  const matches = [...text.matchAll(INLINE_NUMBER)];
  if (matches.length < 2) return [text];
  const nums = matches.map((m) => Number(m[1]));
  if (nums.some((n, i) => i > 0 && n !== nums[i - 1] + 1)) return [text];

  const prefix = text.slice(0, matches[0].index).trim();
  const parts = matches.map((m, i) =>
    text.slice(m.index! + m[0].length, i + 1 < matches.length ? matches[i + 1].index : text.length)
  );
  // 번호 앞의 긴 머리말은 첫 항목에 붙이고, 이름 같은 짧은 머리말은 버린다
  if (prefix && !isNamePrefix(prefix)) parts[0] = `${prefix} ${parts[0]}`;
  return parts;
}

export function splitPrayerText(raw: string): string[] {
  let lines = raw
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(KAKAO_HEADER, "").trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  let items: string[];
  if (lines.length === 1) {
    items = splitInlineNumbers(lines[0]).flatMap((p) => p.split(/\s\/\s*|\s*\/\s/));
  } else {
    // 첫 줄이 이름이면 버린다 (아래가 번호·불릿 목록일 때만. "건강\n취업"은 둘 다 기도제목)
    if (isNamePrefix(lines[0]) && !MARKER.test(lines[0]) && lines.slice(1).some((l) => MARKER.test(l))) {
      lines = lines.slice(1);
    }

    const isList = lines.some((l) => MARKER.test(l));
    items = [];
    for (const line of lines) {
      if (isList && !MARKER.test(line) && items.length > 0) {
        // 번호 목록 중간에 번호 없는 줄은 앞 항목이 줄바꿈된 것으로 본다
        items[items.length - 1] += ` ${line}`;
      } else {
        items.push(line);
      }
    }
  }

  return items.map((i) => clean(i.replace(MARKER, ""))).filter(Boolean);
}
