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
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function Batches() {
  const [batches, setBatches] = useState([]);
  const [courses, setCourses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", course_id: "", start_date: "", end_date: "", timing: "morning", capacity: 30, teacher_name: "" });

  const fetchBatches = useCallback(async () => {
    try { const { data } = await api.get("/batches?limit=50"); setBatches(data.data || []); } catch { toast.error("Failed to load"); }
  }, []);

  useEffect(() => { fetchBatches(); }, [fetchBatches]);
  useEffect(() => { api.get("/courses?limit=50").then(({ data }) => setCourses(data.data || [])).catch(() => {}); }, []);

  const getCourseName = (id) => courses.find(c => c.id === id)?.name || "—";

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/batches/${editing}`, form); toast.success("Batch updated"); }
      else { await api.post("/batches", form); toast.success("Batch created"); }
      setShowForm(false); setEditing(null); fetchBatches();
    } catch (err) { toast.error(err.response?.data?.detail || "Failed"); }
  };

  const handleEdit = (b) => {
    setForm({ name: b.name, course_id: b.course_id, start_date: b.start_date || "", end_date: b.end_date || "", timing: b.timing || "morning", capacity: b.capacity || 30, teacher_name: b.teacher_name || "" });
    setEditing(b.id); setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this batch?")) return;
    try { await api.delete(`/batches/${id}`); toast.success("Deleted"); fetchBatches(); } catch { toast.error("Failed"); }
  };

  return (
    <div data-testid="batches-page" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Management</p>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Batches</h1>
        </div>
        <Button onClick={() => { setEditing(null); setForm({ name: "", course_id: "", start_date: "", end_date: "", timing: "morning", capacity: 30, teacher_name: "" }); setShowForm(true); }} className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="add-batch-btn">
          <Plus className="w-4 h-4 mr-1" /> Add Batch
        </Button>
      </div>

      <Card className="border border-border">
        <CardContent className="p-0">
          <Table data-testid="batches-table">
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-xs uppercase tracking-wider">Batch Name</TableHead>
                <TableHead className="text-xs uppercase tracking-wider hidden md:table-cell">Course</TableHead>
                <TableHead className="text-xs uppercase tracking-wider">Timing</TableHead>
                <TableHead className="text-xs uppercase tracking-wider">Capacity</TableHead>
                <TableHead className="text-xs uppercase tracking-wider">Enrolled</TableHead>
                <TableHead className="text-xs uppercase tracking-wider text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {batches.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-medium text-sm">{b.name}</TableCell>
                  <TableCell className="text-sm hidden md:table-cell">{getCourseName(b.course_id)}</TableCell>
                  <TableCell><Badge variant="outline" className="text-xs capitalize">{b.timing}</Badge></TableCell>
                  <TableCell className="text-sm">{b.capacity}</TableCell>
                  <TableCell className="text-sm">{b.enrolled_count || 0}</TableCell>
                  <TableCell className="text-right">
                    <button onClick={() => handleEdit(b)} className="p-1.5 rounded hover:bg-muted"><Pencil className="w-4 h-4 text-muted-foreground" /></button>
                    <button onClick={() => handleDelete(b.id)} className="p-1.5 rounded hover:bg-muted"><Trash2 className="w-4 h-4 text-destructive" /></button>
                  </TableCell>
                </TableRow>
              ))}
              {batches.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No batches</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle className="font-heading">{editing ? "Edit Batch" : "Add Batch"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3" data-testid="batch-form">
            <div><Label className="text-xs">Batch Name *</Label><Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required data-testid="batch-name-input" /></div>
            <div>
              <Label className="text-xs">Course *</Label>
              <Select value={form.course_id} onValueChange={v => setForm({...form, course_id: v})}>
                <SelectTrigger><SelectValue placeholder="Select course" /></SelectTrigger>
                <SelectContent>{courses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Start Date</Label><Input type="date" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} /></div>
              <div><Label className="text-xs">End Date</Label><Input type="date" value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} /></div>
              <div>
                <Label className="text-xs">Timing</Label>
                <Select value={form.timing} onValueChange={v => setForm({...form, timing: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="morning">Morning</SelectItem><SelectItem value="evening">Evening</SelectItem><SelectItem value="weekend">Weekend</SelectItem></SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Capacity</Label><Input type="number" value={form.capacity} onChange={e => setForm({...form, capacity: parseInt(e.target.value) || 30})} /></div>
            </div>
            <div><Label className="text-xs">Teacher Name</Label><Input value={form.teacher_name} onChange={e => setForm({...form, teacher_name: e.target.value})} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="batch-submit-btn">{editing ? "Update" : "Create"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
