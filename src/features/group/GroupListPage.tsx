import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Loader2, HandHeart, ChevronDown, ChevronRight } from "lucide-react";
import { groupsApi, departmentsApi } from "@/lib/api";
import { todayKst } from "@/features/prayer/prayer-utils";
import type { Group, GroupType } from "@/types";

interface GroupLeaderInfo {
  groupId: string;
  groupName: string;
  leaderName: string | null;
}

function getGroupTypeConfig(type?: GroupType) {
  switch (type) {
    case "NEWCOMER":
      return {
        icon: HandHeart,
        bgColor: "bg-rose-100 dark:bg-rose-100",
        iconColor: "text-rose-500 dark:text-rose-500",
        label: "새가족부",
        badgeClass: "bg-rose-100 text-rose-700 dark:bg-rose-100 dark:text-rose-700 border-rose-200 dark:border-rose-200",
      };
    default:
      return {
        icon: Users,
        bgColor: "bg-primary/10",
        iconColor: "text-primary",
        label: "소모임",
        badgeClass: "bg-sky-100 text-sky-700 dark:bg-sky-100 dark:text-sky-700 border-sky-200 dark:border-sky-200",
      };
  }
}

function GroupListPage() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<Group[]>([]);
  const [allGroups, setAllGroups] = useState<GroupLeaderInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [pastOpen, setPastOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const departmentId = localStorage.getItem("departmentId");
        if (!departmentId) return;
        const [myGroups, churchGroups] = await Promise.all([
          groupsApi.getGroupsByDepartment(departmentId),
          departmentsApi.getGroupsWithLeaders(departmentId),
        ]);
        setGroups(myGroups);
        setAllGroups(churchGroups);
      } catch {
        // silently handle
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  // 종료일 당일까지는 진행 중으로 본다 (종료일이 없으면 계속 진행 중)
  const today = todayKst();
  const isEnded = (group: Group) => !!group.endDate && group.endDate < today;
  const currentGroups = groups.filter((group) => !isEnded(group));
  const pastGroups = groups.filter(isEnded);

  return (
    <div className="space-y-4 px-4 py-6">
      <h1 className="text-lg font-bold">소그룹</h1>

      {allGroups.length > 0 && (
        <div className="rounded-xl border border-border/60 bg-card p-3.5">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold">
              우리 교회 소모임 {allGroups.length}개
            </span>
          </div>
          <div className="mt-2.5 max-h-[152px] overflow-y-auto space-y-1.5 pr-1">
            {allGroups.map((g) => (
              <div
                key={g.groupId}
                className="flex w-full items-center gap-1.5 rounded-full bg-accent/60 px-2.5 py-1"
              >
                <span className="text-xs font-medium truncate flex-1">{g.groupName}</span>
                {g.leaderName && (
                  <span className="flex items-center gap-1 shrink-0">
                    <span className="text-[11px] text-muted-foreground">{g.leaderName}</span>
                    <span className="rounded-sm bg-primary/15 px-1 py-px text-[9px] font-semibold leading-normal text-primary translate-y-px">리더</span>
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-sm text-muted-foreground">
        나의 소그룹 {currentGroups.length}개
      </p>

      {currentGroups.map((group) => {
        const typeConfig = getGroupTypeConfig(group.type);
        return (
          <Card
            key={group.id}
            className="cursor-pointer border-0 shadow-md shadow-primary/5 transition-all hover:shadow-lg active:scale-[0.98]"
            onClick={() => navigate(`/groups/${group.id}`)}
          >
            <CardContent className="flex items-center gap-4 py-4">
              {group.imageUrl ? (
                <img
                  src={group.imageUrl}
                  alt={group.name}
                  className="h-14 w-14 rounded-2xl object-cover"
                  crossOrigin="anonymous"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${typeConfig.bgColor}`}>
                  <typeConfig.icon className={`h-7 w-7 ${typeConfig.iconColor}`} />
                </div>
              )}
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold">{group.name}</h3>
                  <Badge variant="outline" className={`text-[10px] ${typeConfig.badgeClass}`}>
                    {typeConfig.label}
                  </Badge>
                </div>
                <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {group.groupMemberCount}명
                  </span>
                  {group.description && (
                    <span className="line-clamp-1">{group.description}</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}

      {currentGroups.length === 0 && (
        <div className="py-20 text-center">
          <Users className="mx-auto mb-3 h-10 w-10 text-muted-foreground/30" />
          <p className="text-sm text-muted-foreground">
            소속된 소그룹이 없어요
          </p>
        </div>
      )}

      {pastGroups.length > 0 && (
        <div>
          <button
            type="button"
            aria-expanded={pastOpen}
            onClick={() => setPastOpen((open) => !open)}
            className="flex w-full items-center justify-between py-2 text-sm text-muted-foreground"
          >
            <span>지난 소그룹 {pastGroups.length}개</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${pastOpen ? "rotate-180" : ""}`} />
          </button>
          {pastOpen && (
            <div className="mt-1 divide-y divide-border/60 rounded-xl border border-border/60 bg-card">
              {pastGroups.map((group) => (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => navigate(`/groups/${group.id}`)}
                  className="flex w-full items-center gap-2 px-3.5 py-3 text-left text-sm text-muted-foreground"
                >
                  <span className="min-w-0 truncate">{group.name}</span>
                  <span className="shrink-0 text-xs">· {group.endDate?.slice(0, 4)}년</span>
                  <ChevronRight className="ml-auto h-4 w-4 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default GroupListPage;
