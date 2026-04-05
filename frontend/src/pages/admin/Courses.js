import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", slug: "", description: "", duration_months: 6, fee_amount: 0, category: "", syllabus: "", is_active: true });

  const fetchCourses = useCallback(async () => {
    try { const { data } = await api.get("/courses?limit=50"); setCourses(data.data || []); } catch { toast.error("Failed to load courses"); }
  }, []);

  useEffect(() => { fetchCourses(); }, [fetchCourses]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/courses/${editing}`, form); toast.success("Course updated"); }
      else { await api.post("/courses", form); toast.success("Course created"); }
      setShowForm(false); setEditing(null); fetchCourses();
    } catch (err) { toast.error(err.response?.data?.detail || "Failed"); }
  };

  const handleEdit = (c) => {
    setForm({ name: c.name, slug: c.slug || "", description: c.description || "", duration_months: c.duration_months || 6, fee_amount: c.fee_amount || 0, category: c.category || "", syllabus: c.syllabus || "", is_active: c.is_active !== false });
    setEditing(c.id); setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this course?")) return;
    try { await api.delete(`/courses/${id}`); toast.success("Deleted"); fetchCourses(); } catch { toast.error("Failed"); }
  };

  return (
    <div data-testid="courses-page" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Management</p>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Courses</h1>
        </div>
        <Button onClick={() => { setEditing(null); setForm({ name: "", slug: "", description: "", duration_months: 6, fee_amount: 0, category: "", syllabus: "", is_active: true }); setShowForm(true); }} className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="add-course-btn">
          <Plus className="w-4 h-4 mr-1" /> Add Course
        </Button>
      </div>

      <Card className="border border-border">
        <CardContent className="p-0">
          <Table data-testid="courses-table">
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-xs uppercase tracking-wider">Name</TableHead>
                <TableHead className="text-xs uppercase tracking-wider hidden md:table-cell">Category</TableHead>
                <TableHead className="text-xs uppercase tracking-wider">Duration</TableHead>
                <TableHead className="text-xs uppercase tracking-wider">Fee</TableHead>
                <TableHead className="text-xs uppercase tracking-wider">Status</TableHead>
                <TableHead className="text-xs uppercase tracking-wider text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {courses.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium text-sm">{c.name}</TableCell>
                  <TableCell className="text-sm hidden md:table-cell">{c.category}</TableCell>
                  <TableCell className="text-sm">{c.duration_months}m</TableCell>
                  <TableCell className="text-sm">Rs {c.fee_amount?.toLocaleString("en-IN")}</TableCell>
                  <TableCell><Badge className={c.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}>{c.is_active ? "Active" : "Inactive"}</Badge></TableCell>
                  <TableCell className="text-right">
                    <button onClick={() => handleEdit(c)} className="p-1.5 rounded hover:bg-muted"><Pencil className="w-4 h-4 text-muted-foreground" /></button>
                    <button onClick={() => handleDelete(c.id)} className="p-1.5 rounded hover:bg-muted"><Trash2 className="w-4 h-4 text-destructive" /></button>
                  </TableCell>
                </TableRow>
              ))}
              {courses.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No courses</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle className="font-heading">{editing ? "Edit Course" : "Add Course"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3" data-testid="course-form">
            <div><Label className="text-xs">Name *</Label><Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required data-testid="course-name-input" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Category</Label><Input value={form.category} onChange={e => setForm({...form, category: e.target.value})} placeholder="Army, Navy, Police..." /></div>
              <div><Label className="text-xs">Slug</Label><Input value={form.slug} onChange={e => setForm({...form, slug: e.target.value})} placeholder="auto-generated" /></div>
              <div><Label className="text-xs">Duration (months)</Label><Input type="number" value={form.duration_months} onChange={e => setForm({...form, duration_months: parseInt(e.target.value) || 0})} /></div>
              <div><Label className="text-xs">Fee Amount (Rs)</Label><Input type="number" value={form.fee_amount} onChange={e => setForm({...form, fee_amount: parseFloat(e.target.value) || 0})} data-testid="course-fee-input" /></div>
            </div>
            <div><Label className="text-xs">Description</Label><Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={3} /></div>
            <div className="flex items-center gap-2">
              <Switch checked={form.is_active} onCheckedChange={v => setForm({...form, is_active: v})} />
              <Label className="text-xs">Active</Label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="course-submit-btn">{editing ? "Update" : "Create"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
