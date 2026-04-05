import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Award, Flame } from "lucide-react";
import { toast } from "sonner";

export default function DPSAdmin() {
  const [sessions, setSessions] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [batches, setBatches] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [form, setForm] = useState({ title: "", subject: "", batch_id: "", question_ids: [], date: "" });

  const fetchSessions = useCallback(async () => {
    try { const { data } = await api.get("/dps"); setSessions(data.data || []); } catch { toast.error("Failed"); }
  }, []);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  const handleCreate = async () => {
    const today = new Date().toISOString().split("T")[0];
    setForm({ title: `Daily Practice - ${today}`, subject: "", batch_id: "", question_ids: [], date: today });
    try {
      const [qRes, bRes] = await Promise.all([api.get("/questions?limit=100"), api.get("/batches?limit=50")]);
      setQuestions(qRes.data.data || []);
      setBatches(bRes.data.data || []);
    } catch {}
    setShowForm(true);
  };

  const toggleQuestion = (qid) => {
    setForm(prev => ({
      ...prev,
      question_ids: prev.question_ids.includes(qid) ? prev.question_ids.filter(id => id !== qid) : [...prev.question_ids, qid]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.question_ids.length === 0) { toast.error("Select questions"); return; }
    try {
      await api.post("/dps", form);
      toast.success("DPS session created");
      setShowForm(false); fetchSessions();
    } catch (err) { toast.error(err.response?.data?.detail || "Failed"); }
  };

  const viewLeaderboard = async (batchId) => {
    try {
      const { data } = await api.get(`/dps/leaderboard/${batchId}`);
      setLeaderboard(data.data || []);
      setShowLeaderboard(batchId);
    } catch { toast.error("Failed"); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete?")) return;
    try { await api.delete(`/dps/${id}`); toast.success("Deleted"); fetchSessions(); } catch { toast.error("Failed"); }
  };

  return (
    <div data-testid="dps-admin-page" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Daily Practice</p>
          <h1 className="font-heading text-2xl font-bold tracking-tight">DPS Sessions</h1>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleCreate} className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="create-dps-btn">
            <Plus className="w-4 h-4 mr-1" /> Create DPS
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        {sessions.map(s => (
          <Card key={s.id} className="border border-border">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-accent/10"><Award className="w-5 h-5 text-accent" /></div>
                <div>
                  <h3 className="text-sm font-medium">{s.title}</h3>
                  <p className="text-xs text-muted-foreground">{s.date} | {s.subject || "Mixed"} | {s.question_ids?.length || 0} Qs | {s.submissions_count || 0} submissions</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => handleDelete(s.id)} className="p-1.5 rounded hover:bg-muted"><Trash2 className="w-4 h-4 text-destructive" /></button>
              </div>
            </CardContent>
          </Card>
        ))}
        {sessions.length === 0 && <Card className="border"><CardContent className="py-8 text-center text-muted-foreground text-sm">No DPS sessions</CardContent></Card>}
      </div>

      {/* Leaderboard by batch */}
      {batches.length > 0 && (
        <div>
          <h2 className="font-heading text-sm uppercase tracking-wider mb-2">Batch Leaderboards</h2>
          <div className="flex flex-wrap gap-2">
            {batches.map(b => (
              <Button key={b.id} variant="outline" size="sm" onClick={() => viewLeaderboard(b.id)} className="text-xs">{b.name}</Button>
            ))}
          </div>
        </div>
      )}

      {/* Create DPS Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-heading">Create DPS Session</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3" data-testid="dps-form">
            <div><Label className="text-xs">Title *</Label><Input value={form.title} onChange={e => setForm({...form, title: e.target.value})} required /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Date</Label><Input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} /></div>
              <div><Label className="text-xs">Subject</Label><Input value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} placeholder="Mixed, GK..." /></div>
            </div>
            <div>
              <Label className="text-xs mb-2 block">Select Questions ({form.question_ids.length})</Label>
              <div className="max-h-48 overflow-y-auto border rounded-md divide-y">
                {questions.map(q => (
                  <label key={q.id} className="flex items-center gap-2 px-3 py-2 hover:bg-muted/50 cursor-pointer text-sm">
                    <input type="checkbox" checked={form.question_ids.includes(q.id)} onChange={() => toggleQuestion(q.id)} className="rounded" />
                    <span className="flex-1 truncate">{q.text}</span>
                    <Badge className="text-[10px]">{q.subject}</Badge>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="dps-submit-btn">Create</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Leaderboard Dialog */}
      <Dialog open={!!showLeaderboard} onOpenChange={() => setShowLeaderboard(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="font-heading">DPS Leaderboard</DialogTitle></DialogHeader>
          {leaderboard.length > 0 ? (
            <div className="space-y-2">
              {leaderboard.map(l => (
                <div key={l.student_id} className="flex items-center justify-between p-2 border-b">
                  <div className="flex items-center gap-2">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${l.rank <= 3 ? "bg-accent text-accent-foreground" : "bg-muted"}`}>{l.rank}</span>
                    <div>
                      <p className="text-sm font-medium">{l.name}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1"><Flame className="w-3 h-3" />{l.current_streak} streak | {l.attempts} attempts</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold">{l.total_score} pts</span>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-muted-foreground text-center py-4">No leaderboard data</p>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
