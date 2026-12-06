import { useLocation, useNavigate } from "react-router-dom";
import { Home, Users, Heart, BookOpen, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppNotice } from "@/features/app-notices/app-notice-context";

function getGroupLabel(): string {
  const name = localStorage.getItem("departmentName");
  if (!name || name === "전체") return "소그룹";
  return name;
}

const BASE_NAV_ITEMS = [
  { path: "/", icon: Home, label: "홈" },
  { path: "/groups", icon: Users, label: "" },
  { path: "/prayers", icon: Heart, label: "기도" },
  { path: "/sermon-notes", icon: BookOpen, label: "설교노트" },
  { path: "/my", icon: User, label: "MY" },
] as const;

function BottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const groupLabel = getGroupLabel();
  const { unreadCount: noticeUnreadCount } = useAppNotice();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/40 bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-lg items-center justify-around px-2">
        {BASE_NAV_ITEMS.map(({ path, icon: Icon, label }) => {
          const displayLabel = path === "/groups" ? groupLabel : label;
          const isActive =
            path === "/"
              ? pathname === "/"
              : pathname.startsWith(path);

          return (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={cn(
                "relative flex flex-1 flex-col items-center gap-0.5 py-1 transition-colors",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon
                className={cn("h-5 w-5", isActive && "fill-primary/20")}
                strokeWidth={isActive ? 2.5 : 2}
              />
              <span className="text-[11px] font-medium">{displayLabel}</span>
              {path === "/my" && noticeUnreadCount > 0 && (
                <span
                  aria-label="새 업데이트 소식"
                  className="absolute top-0.5 left-1/2 ml-2 h-2 w-2 rounded-full bg-red-500"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export default BottomNav;
