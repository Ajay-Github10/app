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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Eye, Trash2, BookOpen, Clock, Users } from "lucide-react";
import { toast } from "sonner";

export default function Exams() {
  const [exams, setExams] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [showResults, setShowResults] = useState(null);
  const [results, setResults] = useState([]);
  const [form, setForm] = useState({ title: "", exam_type: "mock_exam", duration_minutes: 60, passing_marks: 0, question_ids: [], is_active: true, scheduled_date: "" });
  const [selectedSubject, setSelectedSubject] = useState("");

  const fetchExams = useCallback(async () => {
    try { const { data } = await api.get("/exams"); setExams(data.data || []); } catch { toast.error("Failed"); }
  }, []);

  useEffect(() => { fetchExams(); }, [fetchExams]);

  const loadQuestions = async () => {
    const { data } = await api.get(`/questions?limit=100&subject=${selectedSubject}`);
    setQuestions(data.data || []);
  };

  const handleCreate = async () => {
    setForm({ title: "", exam_type: "mock_exam", duration_minutes: 60, passing_marks: 0, question_ids: [], is_active: true, scheduled_date: "" });
    await loadQuestions();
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
    if (form.question_ids.length === 0) { toast.error("Select at least one question"); return; }
    try {
      await api.post("/exams", form);
      toast.success("Exam created");
      setShowForm(false); fetchExams();
    } catch (err) { toast.error(err.response?.data?.detail || "Failed"); }
  };

  const viewResults = async (examId) => {
    try {
      const { data } = await api.get(`/exams/${examId}/results`);
      setResults(data.data || []);
      setShowResults(examId);
    } catch { toast.error("Failed"); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this exam and all results?")) return;
    try { await api.delete(`/exams/${id}`); toast.success("Deleted"); fetchExams(); } catch { toast.error("Failed"); }
  };

  const TYPE_LABELS = { weekly_test: "Weekly", monthly_test: "Monthly", mock_exam: "Mock", unit_test: "Unit", speed_test: "Speed", final_exam: "Final" };

  return (
    <div data-testid="exams-page" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Exam Engine</p>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Exams</h1>
        </div>
        <Button onClick={handleCreate} className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="create-exam-btn">
          <Plus className="w-4 h-4 mr-1" /> Create Exam
        </Button>
      </div>

      <div className="space-y-3">
        {exams.map(e => (
          <Card key={e.id} className="border border-border">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-primary/10"><BookOpen className="w-5 h-5 text-primary" /></div>
                <div>
                  <h3 className="text-sm font-medium">{e.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    <Badge variant="outline" className="text-xs mr-2">{TYPE_LABELS[e.exam_type] || e.exam_type}</Badge>
                    <Clock className="w-3 h-3 inline mr-1" />{e.duration_minutes}min |
                    {e.total_marks} marks | {e.question_ids?.length || 0} Qs | {e.scheduled_date}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => viewResults(e.id)} data-testid={`view-results-${e.id}`}>
                  <Users className="w-3.5 h-3.5 mr-1" /> Results
                </Button>
                <button onClick={() => handleDelete(e.id)} className="p-1.5 rounded hover:bg-muted"><Trash2 className="w-4 h-4 text-destructive" /></button>
              </div>
            </CardContent>
          </Card>
        ))}
        {exams.length === 0 && <Card className="border"><CardContent className="py-8 text-center text-muted-foreground text-sm">No exams created yet</CardContent></Card>}
      </div>

      {/* Create Exam Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-heading">Create Exam</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4" data-testid="exam-form">
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Title *</Label><Input value={form.title} onChange={e => setForm({...form, title: e.target.value})} required data-testid="exam-title-input" /></div>
              <div>
                <Label className="text-xs">Type</Label>
                <Select value={form.exam_type} onValueChange={v => setForm({...form, exam_type: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly_test">Weekly Test</SelectItem>
                    <SelectItem value="monthly_test">Monthly Test</SelectItem>
                    <SelectItem value="mock_exam">Mock Exam</SelectItem>
                    <SelectItem value="unit_test">Unit Test</SelectItem>
                    <SelectItem value="final_exam">Final Exam</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Duration (min)</Label><Input type="number" value={form.duration_minutes} onChange={e => setForm({...form, duration_minutes: parseInt(e.target.value) || 60})} /></div>
              <div><Label className="text-xs">Passing Marks</Label><Input type="number" value={form.passing_marks} onChange={e => setForm({...form, passing_marks: parseFloat(e.target.value) || 0})} /></div>
              <div><Label className="text-xs">Scheduled Date</Label><Input type="date" value={form.scheduled_date} onChange={e => setForm({...form, scheduled_date: e.target.value})} /></div>
            </div>

            <div>
              <Label className="text-xs mb-2 block">Select Questions ({form.question_ids.length} selected)</Label>
              <div className="flex gap-2 mb-2">
                {["", "General Knowledge", "Mathematics", "English"].map(s => (
                  <button key={s} type="button" onClick={() => { setSelectedSubject(s); loadQuestions(); }}
                    className={`px-2 py-1 text-xs rounded ${selectedSubject === s ? "bg-accent text-accent-foreground" : "bg-muted"}`}>{s || "All"}</button>
                ))}
              </div>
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
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="exam-submit-btn">Create Exam</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Results Dialog */}
      <Dialog open={!!showResults} onOpenChange={() => setShowResults(null)}>
        <DialogContent className="max-w-xl max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-heading">Exam Results</DialogTitle></DialogHeader>
          {results.length > 0 ? (
            <Table>
              <TableHeader><TableRow>
                <TableHead className="text-xs">Rank</TableHead>
                <TableHead className="text-xs">Student</TableHead>
                <TableHead className="text-xs">Score</TableHead>
                <TableHead className="text-xs">%</TableHead>
                <TableHead className="text-xs">Status</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {results.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-bold text-accent">#{r.rank}</TableCell>
                    <TableCell className="text-sm">{r.student_name}</TableCell>
                    <TableCell className="text-sm">{r.total_score}/{r.total_marks}</TableCell>
                    <TableCell className="text-sm">{r.percentage}%</TableCell>
                    <TableCell><Badge className={r.passed ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>{r.passed ? "Pass" : "Fail"}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <p className="text-sm text-muted-foreground text-center py-4">No submissions yet</p>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
