import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Cake, Loader2, MessageSquareHeart, Mail, Bell, BookUser, Megaphone, ChevronRight, BookMarked, Newspaper } from "lucide-react";
import { membersApi, departmentsApi, messagesApi, notificationsApi, announcementsApi, readingApi, type AnnouncementItem } from "@/lib/api";
import { parseServerDateTime } from "@/lib/utils";
import type { User, HomeSummary } from "@/types";
import WeeklySummaryCard from "./WeeklySummaryCard";
import MyPrayerCard, { MyPrayerEmptyCard } from "./MyPrayerCard";
import SendMessageModal from "./SendMessageModal";
import MemberSearchModal from "./MemberSearchModal";
import MiniCalendar from "./MiniCalendar";
import TodayPrayerBanner from "@/features/prayer/TodayPrayerBanner";

interface BirthdayMember {
  memberId: string;
  name: string;
  birthday: string;
  sex: "M" | "F" | null;
}

/** WeeklySummaryCard가 실제로 그려지는지 (목표 또는 미응답 모임 기도제목) */
function hasWeeklyContent(summary: HomeSummary): boolean {
  return summary.goals.length > 0 || summary.prayers.some((p) => !p.isAnswered);
}

function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [birthdays, setBirthdays] = useState<BirthdayMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [messageTarget, setMessageTarget] = useState<{ id: string; name: string } | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifUnreadCount, setNotifUnreadCount] = useState(0);
  const [homeSummary, setHomeSummary] = useState<HomeSummary | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [thisWeekBulletin, setThisWeekBulletin] = useState<AnnouncementItem | null>(null);
  const [readingEnabled, setReadingEnabled] = useState(false);
  const [readingUnread, setReadingUnread] = useState(false);
  const [memberSearchOpen, setMemberSearchOpen] = useState(false);
  const navigate = useNavigate();

  const currentMonth = new Date().getMonth() + 1;

  const fetchUnread = useCallback(async () => {
    try {
      const departmentId = localStorage.getItem("departmentId") ?? undefined;
      const [msgResult, notifResult] = await Promise.allSettled([
        messagesApi.getUnreadCount(),
        notificationsApi.getUnreadCount(departmentId),
      ]);
      if (msgResult.status === "fulfilled") setUnreadCount(msgResult.value.count);
      if (notifResult.status === "fulfilled") setNotifUnreadCount(notifResult.value.count);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const me = await membersApi.getMyInfo();
        setUser(me);
      } catch {
        // ignore
      }

      const churchId = localStorage.getItem("churchId");
      if (!churchId) {
        setLoading(false);
        return;
      }

      try {
        const summary = await membersApi.getHomeSummary();
        setHomeSummary(summary);
      } catch {
        // ignore - fallback to greeting
      }

      try {
        const departmentId = localStorage.getItem("departmentId");
        if (!departmentId) throw new Error("no departmentId");
        const birthdayMembers = await departmentsApi.getBirthdayMembers(departmentId, currentMonth);
        setBirthdays(birthdayMembers);
      } catch {
        setBirthdays([]);
      }

      try {
        const departmentId = localStorage.getItem("departmentId");
        if (departmentId) {
          const items = await announcementsApi.getRecent2("DEPARTMENT", departmentId);
          setAnnouncements(items);
        }
      } catch {
        setAnnouncements([]);
      }

      try {
        const departmentId = localStorage.getItem("departmentId");
        if (departmentId) {
          const bulletins = await announcementsApi.getBulletins(departmentId);
          const now = new Date();
          const day = now.getDay();
          const diffToMonday = (day === 0 ? -6 : 1 - day);
          const monday = new Date(now);
          monday.setHours(0, 0, 0, 0);
          monday.setDate(now.getDate() + diffToMonday);
          const sunday = new Date(monday);
          sunday.setDate(monday.getDate() + 6);
          sunday.setHours(23, 59, 59, 999);
          const thisWeek = bulletins.find((b) => {
            const created = parseServerDateTime(b.createdAt);
            return created >= monday && created <= sunday;
          });
          setThisWeekBulletin(thisWeek ?? null);
        }
      } catch {
        setThisWeekBulletin(null);
      }

      try {
        const departmentId = localStorage.getItem("departmentId");
        if (departmentId) {
          const isEnabled = await readingApi.getStatus(departmentId);
          setReadingEnabled(isEnabled);
          if (isEnabled) {
            const today = await readingApi.getToday(departmentId);
            setReadingUnread(today != null && !today.completed);
          }
        }
      } catch {
        setReadingEnabled(false);
      }

      setLoading(false);
    };
    load();
    fetchUnread();
  }, [currentMonth, fetchUnread]);

  if (loading) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-5 px-4 py-6">
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">
            {user?.name ?? "사용자"}님, 반가워요! 👋
          </h2>
          <div className="flex items-center gap-1">
            {readingEnabled && (
              <button
                type="button"
                className="relative shrink-0 p-1.5 text-primary/70 hover:text-primary transition-colors"
                onClick={() => navigate("/reading")}
              >
                <BookMarked className="h-5 w-5" />
                {readingUnread && (
                  <span className="absolute top-0.5 right-0.5 h-2 w-2 rounded-full bg-red-500" />
                )}
              </button>
            )}
            <button
              type="button"
              className="relative shrink-0 p-1.5 text-primary/70 hover:text-primary transition-colors"
              onClick={() => setMemberSearchOpen(true)}
            >
              <BookUser className="h-5 w-5" />
            </button>
            <button
              type="button"
              className="relative shrink-0 p-1.5 text-primary/70 hover:text-primary transition-colors"
              onClick={() => navigate("/notifications")}
            >
              <Bell className="h-5 w-5" />
              {notifUnreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {notifUnreadCount > 99 ? "99+" : notifUnreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              className="relative shrink-0 p-1.5 text-primary/70 hover:text-primary transition-colors"
              onClick={() => navigate("/messages")}
            >
              <Mail className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
        <TodayPrayerBanner className="mt-2" />
        {homeSummary && homeSummary.myPrayers?.length > 0 && (
          <div className="mt-2">
            <MyPrayerCard prayers={homeSummary.myPrayers} totalCount={homeSummary.myPrayerCount} />
          </div>
        )}
        {homeSummary && hasWeeklyContent(homeSummary) ? (
          <div className="mt-2">
            <WeeklySummaryCard goals={homeSummary.goals} prayers={homeSummary.prayers} />
          </div>
        ) : homeSummary && !(homeSummary.myPrayers?.length > 0) ? (
          // 이번 주 모임 기도제목/목표도, 나의 기도도 없을 때만 "적어볼까요"
          <div className="mt-2">
            <MyPrayerEmptyCard />
          </div>
        ) : !homeSummary ? (
          <p className="mt-1 text-sm text-muted-foreground">
            오늘도 하나님의 은혜 안에서 좋은 하루 되세요
          </p>
        ) : null}
      </section>

      {thisWeekBulletin && (
        <section>
          <div className="mb-2 flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold">이번 주 주보</h3>
          </div>
          <button
            type="button"
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-border/60 bg-accent/30 px-4 py-3 text-left transition-colors hover:bg-accent/50"
            onClick={() => navigate(`/bulletins/${thisWeekBulletin.id}`)}
          >
            <div className="flex items-center gap-2.5">
              <Newspaper className="h-5 w-5 shrink-0 text-primary/70" />
              <span className="text-sm font-medium">{thisWeekBulletin.title}</span>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/50" />
          </button>
        </section>
      )}

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold">공지사항</h3>
          </div>
          <button
            type="button"
            className="flex items-center gap-0.5 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => navigate("/announcements")}
          >
            더보기 <ChevronRight className="h-3 w-3" />
          </button>
        </div>
        {announcements.length > 0 ? (
          <div className="space-y-1">
            {announcements.map((item) => (
              <button
                key={item.id}
                type="button"
                className="flex w-full items-center gap-2 rounded-md border border-primary/20 px-3 py-2 text-left hover:bg-accent/50 transition-colors"
                onClick={() => navigate(`/announcements/${item.id}`)}
              >
                <span className="min-w-0 flex-1 truncate text-xs font-medium">{item.title}</span>
                <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground/50" />
              </button>
            ))}
          </div>
        ) : (
          <p className="py-1.5 text-center text-sm text-muted-foreground">
            공지사항이 없습니다.
          </p>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <div className="flex items-center gap-2">
            <Cake className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold">{currentMonth}월 생일자 ({birthdays.length}명)</h3>
          </div>
          {birthdays.length > 0 && (
            <span className="flex items-center gap-0.5 pr-1 text-[11px] text-muted-foreground">
              아래의 <MessageSquareHeart className="inline h-3 w-3 text-pink-400" />을 눌러 생일을 축하해주세요!
            </span>
          )}
        </div>

        {birthdays.length > 0 ? (
          <div className="max-h-[125px] space-y-1 overflow-y-auto pr-1">
            {(() => {
              const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
              const today = new Date();
              const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

              const withDDay = birthdays.map((person) => {
                if (!person.birthday) return { ...person, dDay: null, bdDate: null };
                const [, m, d] = person.birthday.split("-").map(Number);
                const bd = new Date(today.getFullYear(), m - 1, d);
                const diff = Math.ceil((bd.getTime() - todayStart.getTime()) / 86400000);
                return { ...person, dDay: diff, bdDate: bd };
              });

              const sorted = withDDay.sort((a, b) => {
                const rank = (d: number | null) => {
                  if (d === 0) return 0;
                  if (d !== null && d > 0) return 1;
                  return 2;
                };
                const ra = rank(a.dDay);
                const rb = rank(b.dDay);
                if (ra !== rb) return ra - rb;
                if (a.dDay === null || b.dDay === null) return 0;
                if (ra === 1) return a.dDay - b.dDay;
                if (ra === 2) return Math.abs(a.dDay) - Math.abs(b.dDay);
                return 0;
              });

              return sorted.map((person) => {
                const dateLabel = person.bdDate
                  ? `${person.bdDate.getMonth() + 1}월 ${person.bdDate.getDate()}일(${DAYS[person.bdDate.getDay()]})`
                  : "";

                const dDayLabel = (() => {
                  if (person.dDay === null) return null;
                  if (person.dDay === 0) return "🎂 TODAY";
                  if (person.dDay > 0) return `D-${person.dDay}`;
                  return `D+${Math.abs(person.dDay)}`;
                })();

                return (
                  <div
                    key={person.memberId}
                    className="flex items-center gap-2 rounded-md bg-accent/50 px-3 py-2"
                  >
                    {person.sex && (
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                          person.sex === "M"
                            ? "bg-blue-100 text-blue-600"
                            : "bg-pink-100 text-pink-600"
                        }`}
                      >
                        {person.sex === "M" ? "남" : "여"}
                      </span>
                    )}
                    <span className="text-xs font-medium">{person.name}</span>
                    <span className="text-[11px] text-muted-foreground">{dateLabel}</span>
                    {dDayLabel && (
                      <span
                        className={`ml-auto shrink-0 text-[11px] font-semibold ${
                          person.dDay === 0 ? "text-red-500" : "text-primary/70"
                        }`}
                      >
                        {dDayLabel}
                      </span>
                    )}
                    {(() => {
                      const isSelf = user && person.memberId === user.id;
                      return (
                        <button
                          type="button"
                          disabled={!!isSelf}
                          className={`shrink-0 transition-colors ${
                            isSelf
                              ? "cursor-not-allowed text-gray-300"
                              : "text-pink-400 hover:text-pink-600"
                          }`}
                          onClick={() => !isSelf && setMessageTarget({ id: person.memberId, name: person.name })}
                        >
                          <MessageSquareHeart className="h-3.5 w-3.5" />
                        </button>
                      );
                    })()}
                  </div>
                );
              });
            })()}
          </div>
        ) : (
          <p className="py-4 text-center text-sm text-muted-foreground">
            이번 달 생일자가 없어요 🎂
          </p>
        )}
      </section>

      <MiniCalendar />

      <MemberSearchModal
        open={memberSearchOpen}
        onClose={() => setMemberSearchOpen(false)}
      />

      <SendMessageModal
        open={!!messageTarget}
        onClose={() => setMessageTarget(null)}
        receiverId={messageTarget?.id ?? ""}
        receiverName={messageTarget?.name ?? ""}
      />
    </div>
  );
}

export default HomePage;
