import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function Alumni() {
  const [alumni, setAlumni] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", exam_name: "", selection_year: "", rank: "", batch_year: "", photo_url: "" });

  const fetchAlumni = useCallback(async () => {
    try { const { data } = await api.get("/alumni?limit=50"); setAlumni(data.data || []); } catch { toast.error("Failed to load"); }
  }, []);

  useEffect(() => { fetchAlumni(); }, [fetchAlumni]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/alumni/${editing}`, form); toast.success("Updated"); }
      else { await api.post("/alumni", form); toast.success("Created"); }
      setShowForm(false); setEditing(null); fetchAlumni();
    } catch (err) { toast.error(err.response?.data?.detail || "Failed"); }
  };

  const handleEdit = (a) => {
    setForm({ name: a.name, exam_name: a.exam_name, selection_year: a.selection_year || "", rank: a.rank || "", batch_year: a.batch_year || "", photo_url: a.photo_url || "" });
    setEditing(a.id); setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete?")) return;
    try { await api.delete(`/alumni/${id}`); toast.success("Deleted"); fetchAlumni(); } catch { toast.error("Failed"); }
  };

  return (
    <div data-testid="alumni-page" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Records</p>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Alumni / Success Wall</h1>
        </div>
        <Button onClick={() => { setEditing(null); setForm({ name: "", exam_name: "", selection_year: "", rank: "", batch_year: "", photo_url: "" }); setShowForm(true); }} className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="add-alumni-btn">
          <Plus className="w-4 h-4 mr-1" /> Add Record
        </Button>
      </div>

      <Card className="border border-border"><CardContent className="p-0">
        <Table data-testid="alumni-table">
          <TableHeader><TableRow className="bg-muted/50">
            <TableHead className="text-xs uppercase tracking-wider">Name</TableHead>
            <TableHead className="text-xs uppercase tracking-wider">Exam</TableHead>
            <TableHead className="text-xs uppercase tracking-wider">Year</TableHead>
            <TableHead className="text-xs uppercase tracking-wider">Rank</TableHead>
            <TableHead className="text-xs uppercase tracking-wider text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {alumni.map(a => (
              <TableRow key={a.id}>
                <TableCell className="font-medium text-sm">{a.name}</TableCell>
                <TableCell className="text-sm">{a.exam_name}</TableCell>
                <TableCell className="text-sm">{a.selection_year}</TableCell>
                <TableCell className="text-sm">{a.rank || "—"}</TableCell>
                <TableCell className="text-right">
                  <button onClick={() => handleEdit(a)} className="p-1.5 rounded hover:bg-muted"><Pencil className="w-4 h-4 text-muted-foreground" /></button>
                  <button onClick={() => handleDelete(a.id)} className="p-1.5 rounded hover:bg-muted"><Trash2 className="w-4 h-4 text-destructive" /></button>
                </TableCell>
              </TableRow>
            ))}
            {alumni.length === 0 && <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No alumni records</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent></Card>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="font-heading">{editing ? "Edit" : "Add"} Alumni Record</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3" data-testid="alumni-form">
            <div><Label className="text-xs">Name *</Label><Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required data-testid="alumni-name-input" /></div>
            <div><Label className="text-xs">Exam Name *</Label><Input value={form.exam_name} onChange={e => setForm({...form, exam_name: e.target.value})} required placeholder="e.g. Indian Army GD" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Selection Year</Label><Input value={form.selection_year} onChange={e => setForm({...form, selection_year: e.target.value})} placeholder="2024" /></div>
              <div><Label className="text-xs">Rank</Label><Input value={form.rank} onChange={e => setForm({...form, rank: e.target.value})} placeholder="Merit / AIR 156" /></div>
            </div>
            <div><Label className="text-xs">Batch Year</Label><Input value={form.batch_year} onChange={e => setForm({...form, batch_year: e.target.value})} placeholder="2023-24" /></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="alumni-submit-btn">{editing ? "Update" : "Create"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
