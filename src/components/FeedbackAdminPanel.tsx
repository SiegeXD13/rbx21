import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { RefreshCw, X } from "lucide-react";
import { Button } from "./ui/button";
import { getAdminFeedback, updateFeedbackStatus } from "@/lib/feedback.functions";

type Report = {
  id: string;
  report_type: "Bug report" | "Recommendation";
  message: string;
  status: "New" | "Reviewed" | "Fixed";
  created_at: string;
};

export default function FeedbackAdminPanel({ onClose }: { onClose: () => void }) {
  const loadReports = useServerFn(getAdminFeedback);
  const saveStatus = useServerFn(updateFeedbackStatus);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await loadReports();
      setReports(result as Report[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load reports.");
    } finally {
      setLoading(false);
    }
  }, [loadReports]);

  useEffect(() => { void refresh(); }, [refresh]);

  const changeStatus = async (id: string, status: Report["status"]) => {
    try {
      await saveStatus({ data: { id, status } });
      setReports((items) => items.map((item) => item.id === id ? { ...item, status } : item));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't update report.");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm" onClick={onClose} role="presentation">
      <section role="dialog" aria-modal="true" aria-labelledby="admin-feedback-title" className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#b99a5c] bg-[#171411] text-[#ead9b5] shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <header className="flex items-center justify-between gap-3 border-b border-[#8e7448]/50 p-4">
          <div>
            <h2 id="admin-feedback-title" className="text-xl text-[#e2bd78]" style={{ fontFamily: '"Rye", Georgia, serif' }}>Admin Reports</h2>
            <p className="mt-1 text-xs text-[#b8a98d]">Private bug reports and recommendations</p>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="icon" aria-label="Refresh reports" onClick={() => void refresh()} disabled={loading}><RefreshCw className={loading ? "animate-spin" : ""} /></Button>
            <Button type="button" variant="ghost" size="icon" aria-label="Close admin reports" onClick={onClose}><X /></Button>
          </div>
        </header>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          {error && <p role="alert" className="rounded-md border border-red-900 bg-red-950/50 p-3 text-sm text-red-200">{error}</p>}
          {loading ? <p className="py-8 text-center text-sm text-[#b8a98d]">Loading reports…</p>
            : reports.length === 0 ? <p className="py-10 text-center text-sm text-[#b8a98d]">No reports yet.</p>
            : reports.map((report) => (
              <article key={report.id} className="rounded-lg border border-[#8e7448]/60 bg-[#29231b] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#e2bd78]">{report.report_type}</span>
                  <span className="text-xs text-[#b8a98d]">{new Date(report.created_at).toLocaleString()}</span>
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#f4e7ca]">{report.message}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#8e7448]/30 pt-3">
                  <label className="text-xs uppercase tracking-wider text-[#b8a98d]" htmlFor={`report-status-${report.id}`}>Status</label>
                  <select id={`report-status-${report.id}`} value={report.status} onChange={(event) => void changeStatus(report.id, event.target.value as Report["status"])} className="rounded-md border border-[#8e7448] bg-[#171411] px-3 py-2 text-sm text-[#f4e7ca]">
                    <option>New</option><option>Reviewed</option><option>Fixed</option>
                  </select>
                </div>
              </article>
            ))}
        </div>
        <footer className="flex justify-end border-t border-[#8e7448]/50 p-3">
          <Button type="button" variant="menuGold" onClick={onClose}>Close</Button>
        </footer>
      </section>
    </div>
  );
}
