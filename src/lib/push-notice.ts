import { HandHeart, Users, type LucideIcon } from "lucide-react";
import { pushApi } from "@/lib/api";

/** 안내를 이미 본 알림 종류 (JSON 배열). 나중에 새 알림이 추가되면 그것만 다시 안내한다 */
const SEEN_KEY = "notice.push-new-topics.seen";

/**
 * 안내에 보여줄 알림 종류. 여기 없는 토픽은 안내하지 않는다.
 * 성경읽기(READING)는 통독 계획이 끝나 지금은 발송되지 않으므로 뺐다.
 */
export const TOPIC_INFO: Record<string, { icon: LucideIcon; name: string; time: string; text: string }> = {
  PRAYER: { icon: HandHeart, name: "기도 알림", time: "아침 9시", text: "오늘 마음에 둘 내 기도제목" },
  INTERCESSION: { icon: Users, name: "함께 기도 알림", time: "저녁 8시", text: "함께 기도할 소그룹원 한 명" },
};

export interface PushNotice {
  added: string[];
  existing: string[];
}

/**
 * 배포 시 일괄로 켜진 알림 중 아직 안내하지 않은 것이 있으면 안내 내용을, 없으면 null.
 * added = 이번에 새로 켜진 알림, existing = 원래 켜져 있던 알림
 */
export async function loadPushNotice(): Promise<PushNotice | null> {
  const [current, autoEnabled] = await Promise.all([pushApi.getTopics(), pushApi.getAutoEnabledTopics()]);
  const seen = new Set<string>(JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]"));
  const added = autoEnabled.filter((t) => TOPIC_INFO[t] && !seen.has(t));
  if (added.length === 0) return null;
  const existing = current.filter((t) => TOPIC_INFO[t] && !autoEnabled.includes(t));
  return { added, existing };
}

/** 안내한 알림을 기록 (다시 띄우지 않음) */
export function markPushNoticeSeen(topics: string[]) {
  const seen = new Set<string>(JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]"));
  topics.forEach((t) => seen.add(t));
  localStorage.setItem(SEEN_KEY, JSON.stringify([...seen]));
}

