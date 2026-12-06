import { createContext, useContext } from "react";

export interface AppNoticeContextValue {
  /** 안 읽은 업데이트 소식 수 (빨간 점) */
  unreadCount: number;
  /** 서버에서 다시 불러온다 (읽음 처리 후) */
  refresh: () => void;
}

export const AppNoticeContext = createContext<AppNoticeContextValue>({
  unreadCount: 0,
  refresh: () => {},
});

export function useAppNotice() {
  return useContext(AppNoticeContext);
}
