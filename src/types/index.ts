export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  isProvisioned?: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  sex: string;
  birthday: string;
  phone: string;
  profileUrl: string;
  address?: string;
  occupation?: string;
  baptismStatus?: "BAPTIZED" | "NOT_BAPTIZED" | "PAEDOBAPTISM" | null;
  mbti?: string;
  role?: string;
  isSystemAdmin?: boolean;
  /** 소그룹 멤버 조회 시: 회원 아이디 (id는 그룹 멤버 아이디) */
  memberId?: string;
  /** 소그룹 멤버 조회 시: 부부 연결 아이디 (배우자가 같은 소그룹에 있을 때만) */
  coupleId?: string | null;
  /** 소그룹 내 정보 조회 시: 종료일이 지나 보기만 가능한 소그룹인지 */
  groupEnded?: boolean | null;
}

export type ReportType = "BUG" | "FEATURE_REQUEST" | "QUESTION";
export type ReportStatus = "RECEIVED" | "CONFIRMED" | "IN_PROGRESS" | "RESOLVED";

export interface ReportSummary {
  id: string;
  type: ReportType;
  status: ReportStatus;
  content: string;
  reporterName: string;
  reporterAffiliation?: string | null;
  createdAt: string;
}

export interface ReportComment {
  id: string;
  authorId: string;
  authorName: string;
  content: string;
  isMine: boolean;
  createdAt: string;
}

export interface ReportDetail {
  id: string;
  type: ReportType;
  status: ReportStatus;
  content: string;
  reporterId: string;
  reporterName: string;
  reporterAffiliation?: string | null;
  createdAt: string;
  comments: ReportComment[];
  mediaUrls: string[];
}

export interface Church {
  id: string;
  name: string;
  location: string;
  number: string;
  homepageUrl: string;
  description: string;
  createdAt: string;
}

export type GroupType = "NORMAL" | "NEWCOMER";

export interface Group {
  id: string;
  name: string;
  description: string;
  churchId: string;
  type: GroupType;
  startDate: string | null;
  endDate: string | null;
  groupMemberCount: number;
  imageUrl?: string;
}

export interface EducationProgram {
  id: string;
  groupId: string;
  name: string;
  description: string;
  totalWeeks: number;
  graduatedCount: number;
  memberProgress: EducationMemberProgress[];
}

export interface EducationMemberProgress {
  groupMemberId: string;
  completedWeeks: number[];
  completedCount: number;
}

export interface EducationProgress {
  id: string;
  groupMemberId: string;
  gatheringId: string;
  weekNumber: number;
  completedDate: string;
}

export interface Gathering {
  id: string;
  name: string;
  description?: string;
  date: string;
  place: string;
  totalWorshipAttendanceCount: number;
  totalGatheringAttendanceCount: number;
  totalPrayerRequestCount: number;
  leaderComment?: string;
  adminComment?: string;
}

export interface CreateGatheringRequest {
  groupId: string;
  name: string;
  description: string;
  date: string;
  startedAt: string;
  endedAt: string;
  place: string;
}

export interface GatheringResponse {
  id: string;
  name: string;
  description: string;
  date: string;
  startedAt: string;
  endedAt: string;
  place: string;
  leaderComment?: string;
  adminComment?: string;
}

export interface GatheringDetail {
  id: string;
  name: string;
  description: string;
  date: string;
  startedAt: string;
  endedAt: string;
  place: string;
  gatheringMembers: GatheringMember[];
  leaderComment?: string;
  adminComment?: string;
  medias?: Array<{
    id: string;
    mediaType: "THUMBNAIL" | "MEDIUM";
    entityType: string;
    entityId: string;
    url: string;
    createdAt: string;
  }>;
}

export type AbsenceReasonType = "WORK" | "TRAVEL" | "SICK" | "EXAM" | "FAMILY" | "ETC";

export interface GatheringMember {
  memberId: string;
  groupMemberId: string;
  name: string;
  birthday?: string;
  role?: string;
  /** 부부 연결 아이디 (배우자가 같은 모임에 있을 때만) */
  coupleId?: string | null;
  worshipAttendance: boolean;
  gatheringAttendance: boolean;
  /** 모임 결석 사유 유형 (리더/부리더에게만 내려옴) */
  absenceReasonType?: AbsenceReasonType | null;
  /** 모임 결석 사유 메모 (리더/부리더에게만 내려옴) */
  absenceMemo?: string | null;
  story: string;
  goal?: string;
  prayerTopics?: string;
  prayers: Prayer[];
}

export interface Prayer {
  id: string;
  prayerRequest: string;
  description: string;
  answered: boolean;
}

export interface MyPrayer {
  id: string;
  prayerRequest: string;
  description: string | null;
  isAnswered: boolean;
  groupName: string | null;
  gatheringDate: string | null;
  createdAt: string;
  /** MY: 나의 기도(직접 작성), GATHERING: 모임 기도제목 */
  source: "MY" | "GATHERING";
  /** 기도제목 작성일부터 며칠째 (작성일 = 1일째) */
  prayingDays: number;
  /** 본인 누적 기도 횟수 */
  prayCount: number;
  /** 오늘 기도 체크 여부 */
  prayedToday: boolean;
  /** 최근 7일(오늘 포함) 중 기도한 날짜 (YYYY-MM-DD, KST) */
  recentPrayedDates: string[];
  /** 함께 기도한 사람 이름 (본인 제외, 최근에 기도한 사람 먼저) */
  supporterNames: string[];
}

/** 오늘의 기도 - 함께 기도할 소그룹원 (targets[0]이 오늘의 사람) */
export interface TodayPrayer {
  date: string;
  weekStart: string;
  weekEnd: string;
  todayMemberId: string | null;
  targets: TodayPrayerTarget[];
  prayedCount: number;
}

export interface TodayPrayerTarget {
  memberId: string;
  name: string;
  groupName: string;
  gatheringDate: string;
  prayedToday: boolean;
  prayers: Array<{ id: string; prayerRequest: string; description: string | null }>;
}

export interface PrayedResult {
  prayingDays: number;
  prayCount: number;
  recentPrayedDates: string[];
}

export interface SignupRequest {
  password: string;
  name: string;
  email: string;
  birthdate: string;
  sex: "M" | "F";
  phone: string;
  address: string;
  verificationCode: string;
}

export interface SignupResponse {
  memberId: string;
  message: string;
}

export interface JoinRequest {
  id: string;
  churchId: string;
  churchName: string;
  departmentName: string | null;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  createdAt: string;
}

export interface SermonNote {
  id: string;
  title: string;
  sermonDate: string;
  preacher: string | null;
  serviceType: string | null;
  scripture: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSermonNoteRequest {
  title: string;
  sermonDate: string;
  preacher?: string;
  serviceType?: string;
  scripture?: string;
  content?: string;
}

export interface UpdateSermonNoteRequest {
  title: string;
  sermonDate: string;
  preacher?: string;
  serviceType?: string;
  scripture?: string;
  content?: string;
}

export interface HomeSummaryGoal {
  groupName: string;
  goal: string;
}

export interface HomeSummaryPrayer {
  groupName: string;
  prayerRequest: string;
  description: string;
  isAnswered: boolean;
}

export interface HomeMyPrayer {
  id: string;
  prayerRequest: string;
  createdAt: string;
}

export interface HomeSummary {
  goals: HomeSummaryGoal[];
  prayers: HomeSummaryPrayer[];
  /** 미응답 나의 기도 (최근순 최대 3개) */
  myPrayers: HomeMyPrayer[];
  /** 미응답 나의 기도 전체 개수 */
  myPrayerCount: number;
}

export interface Department {
  id: string;
  name: string;
  description: string | null;
  churchId: string;
  isDefault: boolean;
}

export interface DepartmentMember {
  id: string;
  departmentId: string;
  departmentName: string | null;
  memberId: string;
  memberName: string;
  role: "MEMBER" | "LEADER" | "ADMIN";
  status: "ACTIVE" | "GRADUATED";
}

export interface MemberSearchResult {
  memberId: string;
  name: string;
  sex: "M" | "F" | null;
  birthday: string | null;
  groups: Array<{ groupId: string; groupName: string; role: string }>;
  phone: string | null;
  address: string | null;
  occupation: string | null;
  baptismStatus: "BAPTIZED" | "NOT_BAPTIZED" | "PAEDOBAPTISM" | null;
  mbti: string | null;
  description: string | null;
}

export interface TodayReading {
  dayId: string;
  dayNumber: number;
  planTitle: string | null;
  readingRange: string;
  youtubeUrl: string | null;
  audioUrl: string | null;
  videoUrl: string | null;
  description: string | null;
  medias: Array<{ url: string; mediaType: string }>;
  completed: boolean;
}

export interface ReadingPlanDaySummary {
  dayId: string;
  readingDate: string;
  dayNumber: number;
  readingRange: string;
  youtubeUrl: string | null;
}

export interface MyReadingProgress {
  completedCount: number;
  totalDays: number;
  progressPercent: number;
  streak: number;
  completedDates: string[];
  scheduledDates: string[];
  /** 운영 기간 중 적용되는 교회 쉬는 날 */
  skipDates?: { date: string; reason: string }[];
  /** 오늘이 쉬는 날이면 사유 */
  todaySkipReason?: string | null;
  /** 오늘 이후 첫 읽는 날 (없으면 null) */
  nextReadingDate?: string | null;
  /** nextReadingDate의 일차 (없으면 0) */
  nextDayNumber?: number;
}
