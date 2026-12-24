import type {
  AbsenceReasonType,
  Church,
  CreateGatheringRequest,
  CreateSermonNoteRequest,
  Department,
  DepartmentMember,
  EducationProgram,
  EducationProgress,
  Gathering,
  GatheringDetail,
  GatheringResponse,
  Group,
  HomeSummary,
  JoinRequest,
  LoginRequest,
  LoginResponse,
  MemberSearchResult,
  MyReadingProgress,
  ReadingPlanDaySummary,
  ReportDetail,
  ReportStatus,
  ReportSummary,
  ReportType,
  SermonNote,
  SignupRequest,
  SignupResponse,
  TodayReading,
  UpdateSermonNoteRequest,
  User,
  MyPrayer,
  PrayedResult,
  TodayPrayer,
} from "@/types";
import { checkAndHandleJwtExpired } from "./auth-handler";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

export class ApiError extends Error {
  status: number;
  response?: unknown;

  constructor(message: string, status: number, response?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.response = response;
  }
}

async function authedFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem("authToken");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = token;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const apiError = new ApiError(
      (errorData as Record<string, string>).message ||
        `HTTP ${response.status}`,
      response.status,
      errorData
    );
    checkAndHandleJwtExpired(apiError);
    throw apiError;
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const authApi = {
  login: async (credentials: LoginRequest): Promise<LoginResponse> => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new ApiError(
        (errorData as Record<string, string>).message ||
          `HTTP ${response.status}`,
        response.status,
        errorData
      );
    }

    const data: LoginResponse = await response.json();

    if (data.accessToken) {
      const provisioned = (data as LoginResponse & { isProvisioned?: boolean })
        .isProvisioned;
      if (provisioned === true) {
        localStorage.setItem("provisionToken", data.accessToken);
        localStorage.setItem("provisionPending", "true");
      } else {
        localStorage.setItem("authToken", data.accessToken);
      }
    }

    return data;
  },

  sendEmailVerification: (email: string) =>
    authedFetch<void>("/auth/verification/email", {
      method: "POST",
      body: JSON.stringify({ email, type: "SIGNUP" }),
    }),

  confirmEmailVerification: (email: string, code: string) =>
    authedFetch<void>("/auth/verification/email/confirm", {
      method: "POST",
      body: JSON.stringify({ email, code, type: "SIGNUP" }),
    }),

  sendPasswordResetCode: (email: string) =>
    authedFetch<void>("/auth/verification/email", {
      method: "POST",
      body: JSON.stringify({ email, type: "PASSWORD_RESET" }),
    }),

  confirmPasswordResetCode: (email: string, code: string) =>
    authedFetch<void>("/auth/verification/email/confirm", {
      method: "POST",
      body: JSON.stringify({ email, code, type: "PASSWORD_RESET" }),
    }),

  resetPassword: (email: string, code: string, newPassword: string) =>
    authedFetch<void>("/auth/password/reset", {
      method: "POST",
      body: JSON.stringify({ email, code, newPassword }),
    }),

  signup: (payload: SignupRequest) =>
    authedFetch<SignupResponse>("/auth/signup", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  logout: () => {
    localStorage.clear();
  },

  isAuthenticated: (): boolean => !!localStorage.getItem("authToken"),

  getToken: (): string | null => localStorage.getItem("authToken"),

  checkPhoneAvailability: async (phone: string): Promise<boolean> => {
    const response = await fetch(
      `${API_BASE_URL}/auth/availability/phone?value=${encodeURIComponent(phone)}`
    );
    if (!response.ok) throw new ApiError(`HTTP ${response.status}`, response.status);
    const data: { available: boolean } = await response.json();
    return data.available;
  },

  checkEmailAvailability: async (email: string): Promise<boolean> => {
    const response = await fetch(
      `${API_BASE_URL}/auth/availability/email?value=${encodeURIComponent(email)}`
    );
    if (!response.ok) throw new ApiError(`HTTP ${response.status}`, response.status);
    const data: { available: boolean } = await response.json();
    return data.available;
  },
};

export const membersApi = {
  getMyInfo: () => authedFetch<User>("/members/me"),

  getHomeSummary: () => authedFetch<HomeSummary>("/members/me/home-summary"),

  verifyMember: async (email: string, name: string): Promise<boolean> => {
    await authedFetch<void>(
      `/auth/member/verify?email=${encodeURIComponent(email)}&name=${encodeURIComponent(name)}`
    );
    return true;
  },

  changePassword: (currentPassword: string, newPassword: string) =>
    authedFetch<void>("/members/password/change", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  changeEmail: (newEmail: string, tokenOverride?: string) =>
    authedFetch<void>("/members/email/change", {
      method: "POST",
      headers: tokenOverride
        ? { Authorization: tokenOverride }
        : undefined,
      body: JSON.stringify({ newEmail }),
    }),

  completeProvision: (newEmail: string, newPassword: string, tokenOverride?: string) =>
    authedFetch<void>("/members/provision/complete", {
      method: "POST",
      headers: tokenOverride
        ? { Authorization: tokenOverride }
        : undefined,
      body: JSON.stringify({ newEmail, newPassword }),
    }),

  updateMyInfo: (payload: {
    id: string;
    name: string;
    sex: "M" | "F";
    birthday: string;
    phone: string;
    address?: string;
    occupation?: string;
    baptismStatus?: string;
    mbti?: string;
  }) =>
    authedFetch<User>("/members/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};

export const churchesApi = {
  getMyChurches: () => authedFetch<Church[]>("/churches"),

  getPrayerRequestCount: (churchId: string) =>
    authedFetch<{ count: number }>(
      `/churches/${churchId}/prayer-request-count`
    ),

  getAllChurches: () => authedFetch<Church[]>("/churches/all"),

  getBirthdayMembers: (churchId: string, month: number) =>
    authedFetch<Array<{ memberId: string; name: string; birthday: string; sex: "M" | "F" | null }>>(
      `/churches/${churchId}/birthday-members?month=${month}`
    ),

  requestRegistration: (churchId: string, departmentId?: string) =>
    authedFetch<JoinRequest>(`/churches/${churchId}/join-request`, {
      method: "POST",
      body: departmentId ? JSON.stringify({ departmentId }) : undefined,
    }),

  getMyJoinRequests: () =>
    authedFetch<JoinRequest[]>("/churches/join-request/status"),

  hasPendingRequest: async (): Promise<boolean> => {
    try {
      const requests = await authedFetch<JoinRequest[]>(
        "/churches/join-request/status"
      );
      return requests.some((r) => r.status === "PENDING");
    } catch {
      return false;
    }
  },

  searchMembers: (churchId: string, searchText: string) =>
    authedFetch<MemberSearchResult[]>(
      `/churches/${churchId}/members/search?searchText=${encodeURIComponent(searchText)}`
    ),

  getGroupsWithLeaders: (churchId: string) =>
    authedFetch<
      Array<{ groupId: string; groupName: string; leaderName: string | null }>
    >(`/churches/${churchId}/groups-with-leaders`),
};

export const departmentsApi = {
  getByChurch: (churchId: string) =>
    authedFetch<Department[]>(`/churches/${churchId}/departments`),

  getMyDepartments: (churchId: string) =>
    authedFetch<DepartmentMember[]>(`/churches/${churchId}/my-departments`),

  getBirthdayMembers: (departmentId: string, month: number) =>
    authedFetch<Array<{ memberId: string; name: string; birthday: string; sex: "M" | "F" | null }>>(
      `/departments/${departmentId}/birthday-members?month=${month}`
    ),

  getGroupsWithLeaders: (departmentId: string) =>
    authedFetch<
      Array<{ groupId: string; groupName: string; leaderName: string | null }>
    >(`/departments/${departmentId}/groups-with-leaders`),

  searchMembers: (departmentId: string, searchText: string) =>
    authedFetch<MemberSearchResult[]>(
      `/departments/${departmentId}/members/search?searchText=${encodeURIComponent(searchText)}`
    ),
};

export const groupsApi = {
  getGroupsByDepartment: (departmentId: string) =>
    authedFetch<Group[]>(`/departments/${departmentId}/groups`),

  getGroupMembers: (groupId: string) =>
    authedFetch<User[]>(`/groups/${groupId}/members`),

  getGroupGatherings: (groupId: string) =>
    authedFetch<Gathering[]>(`/groups/${groupId}/gatherings`),

  getMyInfoInGroup: (groupId: string) =>
    authedFetch<User>(`/groups/${groupId}/me`),

  changeMemberRole: (groupId: string, groupMemberId: string, newRole: string) =>
    authedFetch<User>(`/groups/${groupId}/groupMembers/${groupMemberId}/role`, {
      method: "PATCH",
      body: JSON.stringify({ newRole }),
    }),
};

export const gatheringsApi = {
  create: (data: CreateGatheringRequest) =>
    authedFetch<GatheringResponse>("/gatherings", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getDetail: (gatheringId: string) =>
    authedFetch<GatheringDetail>(`/gatherings/${gatheringId}`),

  update: (
    gatheringId: string,
    payload: {
      name: string;
      date: string;
      place: string;
      startedAt: string;
      endedAt: string;
      description: string;
      leaderComment?: string;
    }
  ) =>
    authedFetch<GatheringResponse>(`/gatherings/${gatheringId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  /** 결석 사유 저장 (리더/부리더만). 둘 다 비우면 삭제, 메모만 있으면 기타로 저장 */
  updateAbsenceReason: (
    gatheringId: string,
    groupMemberId: string,
    payload: { reasonType: AbsenceReasonType | null; memo: string | null }
  ) =>
    authedFetch<{
      gatheringMemberId: string;
      absenceReasonType: AbsenceReasonType | null;
      absenceMemo: string | null;
    }>(`/gatherings/${gatheringId}/groupMember/${groupMemberId}/absence-reason`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  updateMember: (
    gatheringId: string,
    groupMemberId: string,
    updateData: {
      worshipAttendance: boolean;
      gatheringAttendance: boolean;
      story: string | null;
      goal?: string | null;
      prayers: Array<{ id?: string; prayerRequest: string; description: string }>;
    }
  ) =>
    authedFetch<{
      id: string;
      worshipAttendance: boolean;
      gatheringAttendance: boolean;
      story: string | null;
      goal?: string | null;
      prayers: Array<{
        id: string;
        prayerRequest: string;
        description: string;
        answered: boolean;
      }>;
    }>(`/gatherings/${gatheringId}/groupMember/${groupMemberId}`, {
      method: "PATCH",
      body: JSON.stringify(updateData),
    }),
};

export const messagesApi = {
  send: (receiverId: string, content: string, type: string) =>
    authedFetch<{ id: string; senderName: string; content: string; type: string; isRead: boolean; createdAt: string }>("/messages", {
      method: "POST",
      body: JSON.stringify({ receiverId, content, type }),
    }),

  getMyMessages: () =>
    authedFetch<Array<{ id: string; senderName: string; receiverName: string; content: string; type: string; isRead: boolean; createdAt: string }>>(
      "/messages"
    ),

  getSentMessages: () =>
    authedFetch<Array<{ id: string; senderName: string; receiverName: string; content: string; type: string; isRead: boolean; createdAt: string }>>(
      "/messages/sent"
    ),

  getUnreadCount: () =>
    authedFetch<{ count: number }>("/messages/unread-count"),

  markAsRead: (messageId: string) =>
    authedFetch<void>(`/messages/${messageId}/read`, { method: "PATCH" }),
};

export const notificationsApi = {
  getMyNotifications: (departmentId?: string) =>
    authedFetch<Array<{ id: string; type: string; entityType: string; entityId: string; targetUrl: string | null; departmentId: string | null; isRead: boolean; createdAt: string }>>(
      departmentId ? `/notifications?departmentId=${departmentId}` : "/notifications"
    ),

  getUnreadCount: (departmentId?: string) =>
    authedFetch<{ count: number }>(
      departmentId ? `/notifications/unread-count?departmentId=${departmentId}` : "/notifications/unread-count"
    ),

  markAsRead: (id: string) =>
    authedFetch<void>(`/notifications/${id}/read`, { method: "PATCH" }),

  markAllAsReadByEntity: (entityType: string, entityId: string) =>
    authedFetch<void>(
      `/notifications/read-by-entity?entityType=${entityType}&entityId=${entityId}`,
      { method: "PATCH" }
    ),
};

export const reportsApi = {
  create: (data: { type: ReportType; content: string }) =>
    authedFetch<{ id: string }>("/reports", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getList: (status?: ReportStatus) =>
    authedFetch<ReportSummary[]>(status ? `/reports?status=${status}` : "/reports"),

  getDetail: (reportId: string) =>
    authedFetch<ReportDetail>(`/reports/${reportId}`),

  addComment: (reportId: string, content: string) =>
    authedFetch<void>(`/reports/${reportId}/comments`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),

  updateStatus: (reportId: string, status: ReportStatus) =>
    authedFetch<void>(`/reports/${reportId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
};

export const prayersApi = {
  getMyPrayers: () => authedFetch<MyPrayer[]>("/prayers/me"),

  /** 나의 기도 작성 (모임과 무관, 본인만 열람) */
  create: (prayerRequest: string) =>
    authedFetch<{ id: string }>("/prayers", {
      method: "POST",
      body: JSON.stringify({ prayerRequest }),
    }),

  /** 나의 기도 내용 수정 */
  update: (prayerId: string, prayerRequest: string) =>
    authedFetch<void>(`/prayers/${prayerId}`, {
      method: "PATCH",
      body: JSON.stringify({ prayerRequest }),
    }),

  updateAnswered: (prayerId: string, isAnswered: boolean) =>
    authedFetch<void>(`/prayers/${prayerId}/answered`, {
      method: "PATCH",
      body: JSON.stringify({ isAnswered }),
    }),

  delete: (prayerId: string) =>
    authedFetch<void>(`/prayers/${prayerId}`, { method: "DELETE" }),

  /** 내 기도제목에 오늘 기도했다고 체크 (하루 1회) */
  markPrayed: (prayerId: string) =>
    authedFetch<PrayedResult>(`/prayers/${prayerId}/prayed`, { method: "POST" }),

  /** 오늘 기도 체크 취소 */
  unmarkPrayed: (prayerId: string) =>
    authedFetch<void>(`/prayers/${prayerId}/prayed`, { method: "DELETE" }),

  /** 오늘의 기도: 이번 주(일~토) 모임 기도제목이 있는 소그룹원 (targets[0]이 오늘의 사람) */
  getToday: () => authedFetch<TodayPrayer>("/prayers/today"),

  /** 소그룹원 한 명을 위해 오늘 기도함 (사람당 하루 1번) */
  prayFor: (memberId: string) =>
    authedFetch<void>(`/prayers/today/members/${memberId}/prayed`, { method: "POST" }),

  /** 소그룹원을 위한 오늘 기도 취소 */
  unprayFor: (memberId: string) =>
    authedFetch<void>(`/prayers/today/members/${memberId}/prayed`, { method: "DELETE" }),
};

export const mediaApi = {
  getPresignedUrls: (
    entityType: string,
    entityId: string,
    fileName: string,
    contentType: string,
    fileSize: number
  ) =>
    authedFetch<{
      uploads: Array<{
        mediaType: "THUMBNAIL" | "MEDIUM";
        uploadUrl: string;
        publicUrl: string;
      }>;
    }>("/media/presigned-urls", {
      method: "POST",
      body: JSON.stringify({ entityType, entityId, fileName, contentType, fileSize }),
    }),

  uploadFile: (uploadUrl: string, file: File): Promise<void> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", uploadUrl, true);
      xhr.withCredentials = false;
      xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
      xhr.onload = () =>
        xhr.status >= 200 && xhr.status < 300
          ? resolve()
          : reject(new ApiError(`Upload failed: ${xhr.status}`, xhr.status));
      xhr.onerror = () => reject(new ApiError("Network error during upload", 0));
      xhr.send(file);
    }),

  completeUpload: (
    entityType: string,
    entityId: string,
    uploads: Array<{ mediaType: string; publicUrl: string }>
  ) =>
    authedFetch<{
      medias: Array<{
        mediaId: string;
        mediaType: string;
        publicUrl: string;
        createdAt: string;
      }>;
      totalCount: number;
      completedAt: string;
    }>("/media/complete", {
      method: "POST",
      body: JSON.stringify({ entityType, entityId, uploads }),
    }),

  deleteMediaById: (mediaId: string) =>
    authedFetch<void>(`/media/${mediaId}`, { method: "DELETE" }),

  deleteMediaByEntityId: (entityId: string) =>
    authedFetch<void>(`/media/entity/${entityId}`, { method: "DELETE" }),
};

export const educationApi = {
  getProgram: (groupId: string) =>
    authedFetch<EducationProgram | null>(`/groups/${groupId}/education-program`),

  createProgram: (groupId: string, data: { name: string; description?: string; totalWeeks: number }) =>
    authedFetch<EducationProgram>(`/groups/${groupId}/education-program`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateProgram: (groupId: string, data: { name: string; description?: string; totalWeeks: number }) =>
    authedFetch<EducationProgram>(`/groups/${groupId}/education-program`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  recordProgress: (gatheringId: string, data: { groupMemberId: string; weekNumber: number }) =>
    authedFetch<EducationProgress>(`/gatherings/${gatheringId}/education-progress`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  removeProgress: (gatheringId: string, progressId: string) =>
    authedFetch<void>(`/gatherings/${gatheringId}/education-progress/${progressId}`, {
      method: "DELETE",
    }),

  getProgressByGathering: (gatheringId: string) =>
    authedFetch<EducationProgress[]>(`/gatherings/${gatheringId}/education-progress`),

  graduateMember: (groupId: string, data: { groupMemberId: string; targetGroupId: string }) =>
    authedFetch<void>(`/groups/${groupId}/graduate`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
};

export interface EventItem {
  id: string;
  title: string;
  description?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startTime?: unknown; // string "HH:mm" or array [H, M] depending on backend serialization
  endTime?: unknown;
  location?: string;
  color: string; // PEACOCK, TOMATO, SAGE, TANGERINE, LAVENDER, FLAMINGO, BANANA, GRAPHITE
}

export const sermonNotesApi = {
  getMySermonNotes: () =>
    authedFetch<SermonNote[]>("/sermon-notes/me"),

  getById: (id: string) =>
    authedFetch<SermonNote>(`/sermon-notes/${id}`),

  getServiceTypes: () =>
    authedFetch<string[]>("/sermon-notes/service-types"),

  getPreachers: () =>
    authedFetch<string[]>("/sermon-notes/preachers"),

  create: (data: CreateSermonNoteRequest) =>
    authedFetch<SermonNote>("/sermon-notes", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: string, data: UpdateSermonNoteRequest) =>
    authedFetch<SermonNote>(`/sermon-notes/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    authedFetch<void>(`/sermon-notes/${id}`, { method: "DELETE" }),
};

export const eventsApi = {
  getByMonth: (entityId: string, entityType: string, year: number, month: number) =>
    authedFetch<EventItem[]>(
      `/events?entityId=${entityId}&entityType=${entityType}&year=${year}&month=${month}`,
    ),
};

export interface AnnouncementItem {
  id: string;
  entityType: string;
  entityId: string;
  title: string;
  body: string | null;
  sendAt: string;
  isSent: boolean;
  createdAt: string;
  images?: string[];
}

export const announcementsApi = {
  getRecent2: (entityType: string, entityId: string, type = "ANNOUNCEMENT") =>
    authedFetch<AnnouncementItem[]>(
      `/announcements/recent?entityType=${entityType}&entityId=${entityId}&type=${type}`,
    ),

  getList: (entityType: string, entityId: string, type = "ANNOUNCEMENT") =>
    authedFetch<AnnouncementItem[]>(
      `/announcements?entityType=${entityType}&entityId=${entityId}&type=${type}`,
    ),

  getById: (id: string) =>
    authedFetch<AnnouncementItem>(`/announcements/${id}`),

  getBulletins: (departmentId: string) =>
    authedFetch<AnnouncementItem[]>(
      `/announcements?entityType=DEPARTMENT&entityId=${departmentId}&type=BULLETIN`,
    ),
};

export interface AppNoticeItem {
  id: string;
  title: string;
  isPopup: boolean;
  publishedAt: string;
  isRead: boolean;
}

export interface AppNoticeDetail {
  id: string;
  title: string;
  body: string;
  publishedAt: string;
}

export interface AppNoticeStatus {
  popup: AppNoticeDetail | null;
  unreadCount: number;
}

export type AppNoticeReadAction = "POPUP_CLOSED" | "POPUP_DETAIL" | "DETAIL";

/** 업데이트 소식 (운영자가 모든 사용자에게 보내는 앱 공지) */
export const appNoticesApi = {
  getList: () => authedFetch<AppNoticeItem[]>("/app-notices"),

  getStatus: () => authedFetch<AppNoticeStatus>("/app-notices/status"),

  getById: (id: string) => authedFetch<AppNoticeDetail>(`/app-notices/${id}`),

  markRead: (id: string, action: AppNoticeReadAction) =>
    authedFetch<void>(`/app-notices/${id}/read`, {
      method: "POST",
      body: JSON.stringify({ action }),
    }),

  markAllRead: () =>
    authedFetch<void>("/app-notices/read-all", { method: "POST" }),
};

export const readingApi = {
  getStatus: (departmentId: string) =>
    authedFetch<boolean>(`/departments/${departmentId}/reading-plan/status`),

  getToday: (departmentId: string) =>
    authedFetch<TodayReading>(`/departments/${departmentId}/reading-plan/today`),

  getByDate: (departmentId: string, date: string) =>
    authedFetch<TodayReading>(`/departments/${departmentId}/reading-plan/by-date?date=${date}`),

  getAllDays: (departmentId: string) =>
    authedFetch<ReadingPlanDaySummary[]>(`/departments/${departmentId}/reading-plan/days`),

  getMyProgress: (departmentId: string) =>
    authedFetch<MyReadingProgress>(`/departments/${departmentId}/reading-plan/me/progress`),

  getTodayCount: (departmentId: string) =>
    authedFetch<number>(`/departments/${departmentId}/reading-plan/today/count`),

  markComplete: (departmentId: string, dayId: string) =>
    authedFetch<void>(`/departments/${departmentId}/reading-plan-days/${dayId}/completion`, { method: "POST" }),

  unmarkComplete: (departmentId: string, dayId: string) =>
    authedFetch<void>(`/departments/${departmentId}/reading-plan-days/${dayId}/completion`, { method: "DELETE" }),
};

export const pushApi = {
  getVapidPublicKey: () =>
    authedFetch<{ publicKey: string }>("/push/vapid-public-key"),

  subscribe: (body: { endpoint: string; p256dh: string; auth: string; userAgent?: string; timezone?: string }) =>
    authedFetch<void>("/push/subscriptions", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  unsubscribe: (body: { endpoint: string }) =>
    authedFetch<void>("/push/subscriptions", {
      method: "DELETE",
      body: JSON.stringify(body),
    }),

  getTopics: () =>
    authedFetch<string[]>("/push/topics"),

  /** 배포 시 일괄로 켜졌고 지금도 켜져 있는 알림 (새로 추가된 알림 안내용) */
  getAutoEnabledTopics: () =>
    authedFetch<string[]>("/push/topics/auto-enabled"),

  subscribeTopic: (topic: string) =>
    authedFetch<void>(`/push/topics/${topic}`, { method: "POST" }),

  unsubscribeTopic: (topic: string) =>
    authedFetch<void>(`/push/topics/${topic}`, { method: "DELETE" }),

  /** 푸시 알림 클릭 기록 (인증 불필요, 실패해도 무시). 서버는 최초 클릭만 반영한다. */
  recordClick: (deliveryId: string) =>
    fetch(`${API_BASE_URL}/push/deliveries/${encodeURIComponent(deliveryId)}/click`, {
      method: "POST",
      keepalive: true,
    }).catch(() => undefined),
};
