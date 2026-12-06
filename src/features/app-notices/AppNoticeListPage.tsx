import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronRight, Loader2 } from "lucide-react";
import { appNoticesApi, type AppNoticeItem } from "@/lib/api";
import { useAppNotice } from "./app-notice-context";
import { formatNoticeDate } from "./format";

/** MY > 업데이트 소식. 들어오면 안 읽은 소식을 모두 읽음 처리하고, 이번에 처음 본 것만 NEW 표시 */
function AppNoticeListPage() {
  const navigate = useNavigate();
  const { refresh } = useAppNotice();
  const [items, setItems] = useState<AppNoticeItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const data = await appNoticesApi.getList();
        if (cancelled) return;
        setItems(data);
        if (data.some((n) => !n.isRead)) {
          await appNoticesApi.markAllRead().catch(() => {});
          refresh();
        }
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  return (
    <div className="min-h-dvh pb-8">
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-border/40 bg-background/95 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-base font-semibold">업데이트 소식</h1>
      </div>

      <div className="px-4 pt-2">
        {loading ? (
          <div className="flex min-h-[40dvh] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : items.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">아직 업데이트 소식이 없어요.</p>
        ) : (
          <div className="divide-y divide-border/50">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                className="-mx-4 flex w-[calc(100%+2rem)] items-start justify-between gap-2 px-4 py-4 text-left transition-colors hover:bg-accent/30"
                onClick={() => navigate(`/my/app-notices/${item.id}`)}
              >
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    <span className="line-clamp-1">{item.title}</span>
                    {!item.isRead && (
                      <span className="shrink-0 rounded-full bg-primary/15 px-1.5 py-px text-[10px] font-semibold text-primary">
                        NEW
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground/70">
                    {formatNoticeDate(item.publishedAt)}
                  </p>
                </div>
                <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AppNoticeListPage;
