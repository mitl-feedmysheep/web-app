import { useEffect, useState } from "react";
import { useNavigate, useNavigationType, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, Loader2 } from "lucide-react";
import { appNoticesApi, type AppNoticeDetail } from "@/lib/api";
import { useAppNotice } from "./app-notice-context";
import { formatNoticeDate } from "./format";

function AppNoticeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const { refresh } = useAppNotice();
  const [notice, setNotice] = useState<AppNoticeDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const load = async () => {
      try {
        const data = await appNoticesApi.getById(id);
        if (cancelled) return;
        setNotice(data);
        await appNoticesApi.markRead(id, "DETAIL").catch(() => {});
        refresh();
      } catch {
        if (!cancelled) navigate("/my/app-notices", { replace: true });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [id, navigate, refresh]);

  if (loading) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!notice) return null;

  return (
    <div className="min-h-dvh pb-8">
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-border/40 bg-background/95 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={() =>
            navigationType === "PUSH" ? navigate(-1) : navigate("/my/app-notices", { replace: true })
          }
          className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <span className="text-sm text-muted-foreground">업데이트 소식</span>
      </div>

      <div className="px-4 pt-6">
        <h1 className="text-xl font-bold leading-tight">{notice.title}</h1>
        <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          {formatNoticeDate(notice.publishedAt)}
        </div>

        <div className="mt-6 h-px bg-border/50" />

        <p className="mt-6 whitespace-pre-wrap text-[15px] leading-[1.8] text-foreground/85">{notice.body}</p>
      </div>
    </div>
  );
}

export default AppNoticeDetailPage;
