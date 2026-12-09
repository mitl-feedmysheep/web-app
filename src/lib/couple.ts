/**
 * 부부 묶음 표시 유틸.
 * 백엔드는 배우자가 같은 목록(소그룹/모임)에 있을 때만 coupleId를 내려준다.
 */

export interface CoupleColor {
  /** 카드 왼쪽 세로 띠 */
  bar: string;
  /** 아바타 묶음 배경 */
  bg: string;
}

// 역할 링(primary)과 겹치지 않는 톤으로 6색 순환
export const COUPLE_COLORS: CoupleColor[] = [
  { bar: "border-l-rose-300", bg: "bg-rose-50" },
  { bar: "border-l-sky-300", bg: "bg-sky-50" },
  { bar: "border-l-amber-300", bg: "bg-amber-50" },
  { bar: "border-l-emerald-300", bg: "bg-emerald-50" },
  { bar: "border-l-violet-300", bg: "bg-violet-50" },
  { bar: "border-l-orange-300", bg: "bg-orange-50" },
];

type WithCouple = { coupleId?: string | null };

/**
 * 부부를 먼저 나온 사람 자리에 나란히 붙인다. 나머지 순서는 그대로.
 * 짝이 목록에 없는 coupleId는 무시한다.
 */
export function sortByCouple<T extends WithCouple>(list: T[]): T[] {
  const counts = new Map<string, number>();
  for (const item of list) {
    if (item.coupleId) counts.set(item.coupleId, (counts.get(item.coupleId) ?? 0) + 1);
  }
  const placed = new Set<T>();
  const result: T[] = [];
  for (const item of list) {
    if (placed.has(item)) continue;
    result.push(item);
    placed.add(item);
    if (item.coupleId && counts.get(item.coupleId) === 2) {
      const spouse = list.find((o) => o !== item && o.coupleId === item.coupleId);
      if (spouse && !placed.has(spouse)) {
        result.push(spouse);
        placed.add(spouse);
      }
    }
  }
  return result;
}

/** 나온 순서대로 coupleId에 색을 배정한다. 짝이 다 있는 부부만. */
export function coupleColorMap<T extends WithCouple>(list: T[]): Map<string, CoupleColor> {
  const counts = new Map<string, number>();
  for (const item of list) {
    if (item.coupleId) counts.set(item.coupleId, (counts.get(item.coupleId) ?? 0) + 1);
  }
  const colors = new Map<string, CoupleColor>();
  for (const item of list) {
    const id = item.coupleId;
    if (id && counts.get(id) === 2 && !colors.has(id)) {
      colors.set(id, COUPLE_COLORS[colors.size % COUPLE_COLORS.length]);
    }
  }
  return colors;
}

/** 나란히 정렬한 목록을 [혼자] 또는 [부부 둘] 묶음으로 나눈다. */
export function chunkByCouple<T extends WithCouple>(sorted: T[]): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i];
    const next = sorted[i + 1];
    if (cur.coupleId && next && next.coupleId === cur.coupleId) {
      chunks.push([cur, next]);
      i++;
    } else {
      chunks.push([cur]);
    }
  }
  return chunks;
}
