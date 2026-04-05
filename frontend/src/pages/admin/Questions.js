import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";

export default function Questions() {
  const [questions, setQuestions] = useState([]);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [subjectFilter, setSubjectFilter] = useState("");
  const [form, setForm] = useState({ text: "", option_a: "", option_b: "", option_c: "", option_d: "", correct_option: "a", marks: 1, negative_marks: 0.25, difficulty: "medium", subject: "", topic: "" });

  const fetchQuestions = useCallback(async () => {
    try {
      const { data } = await api.get(`/questions?page=${page}&limit=15&subject=${subjectFilter}`);
      setQuestions(data.data || []);
      setPagination(data.pagination || {});
    } catch { toast.error("Failed to load"); }
  }, [page, subjectFilter]);

  useEffect(() => { fetchQuestions(); }, [fetchQuestions]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/questions/${editing}`, form); toast.success("Updated"); }
      else { await api.post("/questions", form); toast.success("Created"); }
      setShowForm(false); setEditing(null); fetchQuestions();
    } catch (err) { toast.error(err.response?.data?.detail || "Failed"); }
  };

  const handleEdit = (q) => {
    setForm({ text: q.text, option_a: q.option_a, option_b: q.option_b, option_c: q.option_c, option_d: q.option_d, correct_option: q.correct_option, marks: q.marks || 1, negative_marks: q.negative_marks || 0, difficulty: q.difficulty || "medium", subject: q.subject || "", topic: q.topic || "" });
    setEditing(q.id); setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete?")) return;
    try { await api.delete(`/questions/${id}`); toast.success("Deleted"); fetchQuestions(); } catch { toast.error("Failed"); }
  };

  const DIFF_COLOR = { easy: "bg-green-100 text-green-700", medium: "bg-amber-100 text-amber-700", hard: "bg-red-100 text-red-700" };

  return (
    <div data-testid="questions-page" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Exam Engine</p>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Question Bank</h1>
        </div>
        <Button onClick={() => { setEditing(null); setForm({ text: "", option_a: "", option_b: "", option_c: "", option_d: "", correct_option: "a", marks: 1, negative_marks: 0.25, difficulty: "medium", subject: "", topic: "" }); setShowForm(true); }} className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="add-question-btn">
          <Plus className="w-4 h-4 mr-1" /> Add Question
        </Button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {["", "General Knowledge", "Mathematics", "English", "Science", "Reasoning"].map(s => (
          <button key={s} onClick={() => { setSubjectFilter(s); setPage(1); }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${subjectFilter === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}>
            {s || "All"}
          </button>
        ))}
      </div>

      <Card className="border border-border"><CardContent className="p-0">
        <Table data-testid="questions-table">
          <TableHeader><TableRow className="bg-muted/50">
            <TableHead className="text-xs uppercase tracking-wider w-1/2">Question</TableHead>
            <TableHead className="text-xs uppercase tracking-wider">Subject</TableHead>
            <TableHead className="text-xs uppercase tracking-wider">Difficulty</TableHead>
            <TableHead className="text-xs uppercase tracking-wider">Marks</TableHead>
            <TableHead className="text-xs uppercase tracking-wider text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {questions.map(q => (
              <TableRow key={q.id}>
                <TableCell className="text-sm max-w-xs truncate">{q.text}</TableCell>
                <TableCell className="text-xs">{q.subject}</TableCell>
                <TableCell><Badge className={`text-xs ${DIFF_COLOR[q.difficulty] || ""}`}>{q.difficulty}</Badge></TableCell>
                <TableCell className="text-sm">{q.marks}</TableCell>
                <TableCell className="text-right">
                  <button onClick={() => handleEdit(q)} className="p-1.5 rounded hover:bg-muted"><Pencil className="w-4 h-4 text-muted-foreground" /></button>
                  <button onClick={() => handleDelete(q.id)} className="p-1.5 rounded hover:bg-muted"><Trash2 className="w-4 h-4 text-destructive" /></button>
                </TableCell>
              </TableRow>
            ))}
            {questions.length === 0 && <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No questions</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent></Card>

      {pagination.total_pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Page {pagination.page} of {pagination.total_pages} ({pagination.total} total)</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p-1)}><ChevronLeft className="w-4 h-4" /></Button>
            <Button variant="outline" size="sm" disabled={page >= pagination.total_pages} onClick={() => setPage(p => p+1)}><ChevronRight className="w-4 h-4" /></Button>
          </div>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-heading">{editing ? "Edit" : "Add"} Question</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3" data-testid="question-form">
            <div><Label className="text-xs">Question Text *</Label><Input value={form.text} onChange={e => setForm({...form, text: e.target.value})} required data-testid="question-text-input" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Option A *</Label><Input value={form.option_a} onChange={e => setForm({...form, option_a: e.target.value})} required /></div>
              <div><Label className="text-xs">Option B *</Label><Input value={form.option_b} onChange={e => setForm({...form, option_b: e.target.value})} required /></div>
              <div><Label className="text-xs">Option C *</Label><Input value={form.option_c} onChange={e => setForm({...form, option_c: e.target.value})} required /></div>
              <div><Label className="text-xs">Option D *</Label><Input value={form.option_d} onChange={e => setForm({...form, option_d: e.target.value})} required /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Correct Answer *</Label>
                <Select value={form.correct_option} onValueChange={v => setForm({...form, correct_option: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="a">A</SelectItem><SelectItem value="b">B</SelectItem><SelectItem value="c">C</SelectItem><SelectItem value="d">D</SelectItem></SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Marks</Label><Input type="number" step="0.5" value={form.marks} onChange={e => setForm({...form, marks: parseFloat(e.target.value) || 1})} /></div>
              <div><Label className="text-xs">Negative Marks</Label><Input type="number" step="0.25" value={form.negative_marks} onChange={e => setForm({...form, negative_marks: parseFloat(e.target.value) || 0})} /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Difficulty</Label>
                <Select value={form.difficulty} onValueChange={v => setForm({...form, difficulty: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="easy">Easy</SelectItem><SelectItem value="medium">Medium</SelectItem><SelectItem value="hard">Hard</SelectItem></SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Subject</Label><Input value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} placeholder="GK, Math..." /></div>
              <div><Label className="text-xs">Topic</Label><Input value={form.topic} onChange={e => setForm({...form, topic: e.target.value})} /></div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="question-submit-btn">{editing ? "Update" : "Create"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
