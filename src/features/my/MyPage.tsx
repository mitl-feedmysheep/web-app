import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  UserPen,
  KeyRound,
  Church,
  Building2,
  Bell,
  ChevronRight,
  LogOut,
  Loader2,
  CircleHelp,
  MessageSquareWarning,
  Megaphone,
} from "lucide-react";
import { authApi, membersApi } from "@/lib/api";
import { unsubscribe as pushUnsubscribe } from "@/lib/push";
import type { User } from "@/types";
import OnboardingModal from "@/features/onboarding/OnboardingModal";
import { useOnboarding } from "@/features/onboarding/useOnboarding";
import { useAppNotice } from "@/features/app-notices/app-notice-context";

function MyPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const { isOpen: onboardingOpen, open: openOnboarding, close: closeOnboarding } = useOnboarding();
  const { unreadCount: noticeUnreadCount } = useAppNotice();

  useEffect(() => {
    const load = async () => {
      try {
        const me = await membersApi.getMyInfo();
        setUser(me);
      } catch {
        // silently handle
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleLogout = async () => {
    try {
      await Promise.race([
        pushUnsubscribe(),
        new Promise<void>((resolve) => setTimeout(resolve, 2000)),
      ]);
    } catch {}
    authApi.logout();
    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const MENU_ITEMS = [
    { icon: UserPen, label: "내 정보 수정", onClick: () => navigate("/my/account") },
    { icon: KeyRound, label: "비밀번호 변경", onClick: () => navigate("/my/password") },
    { icon: Church, label: "교회 전환", onClick: () => navigate("/select-church") },
    { icon: Building2, label: "부서 전환", onClick: () => navigate("/my/department") },
    { icon: Bell, label: "알림 설정", onClick: () => navigate("/my/notifications") },
    { icon: MessageSquareWarning, label: "버그 신고 · 기능 요청 · 질문사항", onClick: () => navigate("/my/report") },
    { icon: Megaphone, label: "업데이트 소식", onClick: () => navigate("/my/app-notices"), dot: noticeUnreadCount > 0 },
    { icon: CircleHelp, label: "앱 사용법 보기", onClick: openOnboarding },
  ];

  return (
    <div className="space-y-6 px-4 py-6">
      <section className="flex items-center gap-4">
        <Avatar className="h-16 w-16 bg-primary/10">
          <AvatarFallback className="bg-primary/10 text-lg font-semibold text-primary">
            {user?.name?.slice(-2) ?? "?"}
          </AvatarFallback>
        </Avatar>
        <div>
          <h2 className="text-lg font-bold">{user?.name ?? ""}</h2>
          <p className="text-sm text-muted-foreground">
            {user?.email ?? ""}
          </p>
          {localStorage.getItem("departmentName") && (
            <p className="mt-0.5 text-xs text-primary font-medium">
              {localStorage.getItem("departmentName")}
            </p>
          )}
        </div>
      </section>

      <Card className="border-0 shadow-md shadow-primary/5">
        <CardContent className="p-0">
          {MENU_ITEMS.map(({ icon: Icon, label, onClick, dot }, index) => (
            <div key={label}>
              <button
                onClick={onClick}
                className="flex w-full items-center gap-3 px-4 py-3.5 transition-colors hover:bg-accent"
              >
                <Icon className="h-5 w-5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 text-left text-sm font-medium">
                  {label}
                  {dot && (
                    <span aria-label="새 소식" className="ml-1.5 inline-block h-1.5 w-1.5 -translate-y-1.5 rounded-full bg-red-500" />
                  )}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
              {index < MENU_ITEMS.length - 1 && (
                <div className="px-4">
                  <Separator />
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Button
        variant="ghost"
        className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => setShowLogoutDialog(true)}
      >
        <LogOut className="mr-2 h-4 w-4" />
        로그아웃
      </Button>

      <Dialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <DialogContent showCloseButton={false} className="max-w-xs">
          <DialogHeader>
            <DialogTitle>로그아웃</DialogTitle>
            <DialogDescription>정말 로그아웃 하시겠습니까?</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row justify-end gap-2 sm:flex-row">
            <Button variant="outline" onClick={() => setShowLogoutDialog(false)}>
              취소
            </Button>
            <Button variant="destructive" onClick={handleLogout}>
              로그아웃
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <OnboardingModal isOpen={onboardingOpen} onClose={closeOnboarding} />
    </div>
  );
}

export default MyPage;
