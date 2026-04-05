import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Plus, Eye, Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";

const FEE_BADGE = { paid: "bg-green-100 text-green-700", partial: "bg-amber-100 text-amber-700", pending: "bg-red-100 text-red-700" };

export default function Students() {
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({});
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [showView, setShowView] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", mobile: "", email: "", dob: "", gender: "", parent_name: "", parent_mobile: "", blood_group: "", target_exam: "", qualification: "", address: "", course_id: "", batch_id: "" });
  const [loading, setLoading] = useState(true);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/students?page=${page}&limit=10&search=${search}`);
      setStudents(data.data || []);
      setPagination(data.pagination || {});
    } catch { toast.error("Failed to load students"); }
    setLoading(false);
  }, [page, search]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);
  useEffect(() => {
    api.get("/courses?limit=50").then(({ data }) => setCourses(data.data || [])).catch(() => {});
    api.get("/batches?limit=50").then(({ data }) => setBatches(data.data || [])).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/students/${editing}`, form);
        toast.success("Student updated");
      } else {
        await api.post("/students", form);
        toast.success("Student created");
      }
      setShowForm(false);
      setEditing(null);
      setForm({ name: "", mobile: "", email: "", dob: "", gender: "", parent_name: "", parent_mobile: "", blood_group: "", target_exam: "", qualification: "", address: "", course_id: "", batch_id: "" });
      fetchStudents();
    } catch (err) { toast.error(err.response?.data?.detail || "Failed"); }
  };

  const handleEdit = (s) => {
    setForm({ name: s.name, mobile: s.mobile, email: s.email || "", dob: s.dob || "", gender: s.gender || "", parent_name: s.parent_name || "", parent_mobile: s.parent_mobile || "", blood_group: s.blood_group || "", target_exam: s.target_exam || "", qualification: s.qualification || "", address: s.address || "", course_id: s.course_id || "", batch_id: s.batch_id || "" });
    setEditing(s.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this student?")) return;
    try { await api.delete(`/students/${id}`); toast.success("Deleted"); fetchStudents(); } catch { toast.error("Failed"); }
  };

  const handleView = async (id) => {
    try { const { data } = await api.get(`/students/${id}`); setShowView(data.data); } catch { toast.error("Failed to load"); }
  };

  return (
    <div data-testid="students-page" className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Management</p>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Students</h1>
        </div>
        <Button onClick={() => { setEditing(null); setForm({ name: "", mobile: "", email: "", dob: "", gender: "", parent_name: "", parent_mobile: "", blood_group: "", target_exam: "", qualification: "", address: "", course_id: "", batch_id: "" }); setShowForm(true); }} className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="add-student-btn">
          <Plus className="w-4 h-4 mr-1" /> Add Student
        </Button>
      </div>

      {/* Search */}
      <div className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search students..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="pl-9" data-testid="student-search" />
        </div>
      </div>

      {/* Table */}
      <Card className="border border-border">
        <CardContent className="p-0">
          <Table data-testid="students-table">
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-xs uppercase tracking-wider">Code</TableHead>
                <TableHead className="text-xs uppercase tracking-wider">Name</TableHead>
                <TableHead className="text-xs uppercase tracking-wider hidden md:table-cell">Mobile</TableHead>
                <TableHead className="text-xs uppercase tracking-wider hidden lg:table-cell">Target Exam</TableHead>
                <TableHead className="text-xs uppercase tracking-wider">Fee Status</TableHead>
                <TableHead className="text-xs uppercase tracking-wider text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((s) => (
                <TableRow key={s.id} className="hover:bg-muted/30">
                  <TableCell className="text-xs font-mono">{s.student_code}</TableCell>
                  <TableCell className="font-medium text-sm">{s.name}</TableCell>
                  <TableCell className="text-sm hidden md:table-cell">{s.mobile}</TableCell>
                  <TableCell className="text-sm hidden lg:table-cell">{s.target_exam}</TableCell>
                  <TableCell>
                    <Badge className={`text-xs ${FEE_BADGE[s.fee_status] || FEE_BADGE.pending}`}>{s.fee_status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => handleView(s.id)} className="p-1.5 rounded hover:bg-muted" data-testid={`view-student-${s.student_code}`}><Eye className="w-4 h-4 text-muted-foreground" /></button>
                      <button onClick={() => handleEdit(s)} className="p-1.5 rounded hover:bg-muted" data-testid={`edit-student-${s.student_code}`}><Pencil className="w-4 h-4 text-muted-foreground" /></button>
                      <button onClick={() => handleDelete(s.id)} className="p-1.5 rounded hover:bg-muted" data-testid={`delete-student-${s.student_code}`}><Trash2 className="w-4 h-4 text-destructive" /></button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && students.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No students found</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pagination */}
      {pagination.total_pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Page {pagination.page} of {pagination.total_pages} ({pagination.total} total)</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)} data-testid="prev-page"><ChevronLeft className="w-4 h-4" /></Button>
            <Button variant="outline" size="sm" disabled={page >= pagination.total_pages} onClick={() => setPage(p => p + 1)} data-testid="next-page"><ChevronRight className="w-4 h-4" /></Button>
          </div>
        </div>
      )}

      {/* Add/Edit Form Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading">{editing ? "Edit Student" : "Add New Student"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3" data-testid="student-form">
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Name *</Label><Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required data-testid="student-name-input" /></div>
              <div><Label className="text-xs">Mobile *</Label><Input value={form.mobile} onChange={e => setForm({...form, mobile: e.target.value})} required data-testid="student-mobile-input" /></div>
              <div><Label className="text-xs">Email</Label><Input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></div>
              <div><Label className="text-xs">Date of Birth</Label><Input type="date" value={form.dob} onChange={e => setForm({...form, dob: e.target.value})} /></div>
              <div>
                <Label className="text-xs">Gender</Label>
                <Select value={form.gender} onValueChange={v => setForm({...form, gender: v})}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Blood Group</Label><Input value={form.blood_group} onChange={e => setForm({...form, blood_group: e.target.value})} /></div>
              <div><Label className="text-xs">Parent Name</Label><Input value={form.parent_name} onChange={e => setForm({...form, parent_name: e.target.value})} /></div>
              <div><Label className="text-xs">Parent Mobile</Label><Input value={form.parent_mobile} onChange={e => setForm({...form, parent_mobile: e.target.value})} /></div>
              <div><Label className="text-xs">Target Exam</Label><Input value={form.target_exam} onChange={e => setForm({...form, target_exam: e.target.value})} /></div>
              <div><Label className="text-xs">Qualification</Label><Input value={form.qualification} onChange={e => setForm({...form, qualification: e.target.value})} /></div>
              <div>
                <Label className="text-xs">Course</Label>
                <Select value={form.course_id} onValueChange={v => setForm({...form, course_id: v})}>
                  <SelectTrigger><SelectValue placeholder="Select course" /></SelectTrigger>
                  <SelectContent>{courses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Batch</Label>
                <Select value={form.batch_id} onValueChange={v => setForm({...form, batch_id: v})}>
                  <SelectTrigger><SelectValue placeholder="Select batch" /></SelectTrigger>
                  <SelectContent>{batches.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div><Label className="text-xs">Address</Label><Input value={form.address} onChange={e => setForm({...form, address: e.target.value})} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="student-submit-btn">{editing ? "Update" : "Create"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Dialog */}
      <Dialog open={!!showView} onOpenChange={() => setShowView(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading">{showView?.name} — {showView?.student_code}</DialogTitle>
          </DialogHeader>
          {showView && (
            <Tabs defaultValue="profile">
              <TabsList><TabsTrigger value="profile">Profile</TabsTrigger><TabsTrigger value="fees">Fees</TabsTrigger><TabsTrigger value="attendance">Attendance</TabsTrigger></TabsList>
              <TabsContent value="profile" className="space-y-3 pt-3">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-muted-foreground text-xs block">Mobile</span>{showView.mobile}</div>
                  <div><span className="text-muted-foreground text-xs block">Email</span>{showView.email || "—"}</div>
                  <div><span className="text-muted-foreground text-xs block">DOB</span>{showView.dob || "—"}</div>
                  <div><span className="text-muted-foreground text-xs block">Gender</span>{showView.gender || "—"}</div>
                  <div><span className="text-muted-foreground text-xs block">Parent</span>{showView.parent_name || "—"}</div>
                  <div><span className="text-muted-foreground text-xs block">Target Exam</span>{showView.target_exam || "—"}</div>
                  <div><span className="text-muted-foreground text-xs block">Qualification</span>{showView.qualification || "—"}</div>
                  <div><span className="text-muted-foreground text-xs block">Blood Group</span>{showView.blood_group || "—"}</div>
                  <div className="col-span-2"><span className="text-muted-foreground text-xs block">Address</span>{showView.address || "—"}</div>
                  <div><span className="text-muted-foreground text-xs block">Total Fees</span>Rs {showView.total_fees?.toLocaleString("en-IN")}</div>
                  <div><span className="text-muted-foreground text-xs block">Paid</span>Rs {showView.paid_fees?.toLocaleString("en-IN")}</div>
                </div>
              </TabsContent>
              <TabsContent value="fees" className="pt-3">
                {showView.fees?.length > 0 ? (
                  <div className="space-y-2">{showView.fees.map(f => (
                    <div key={f.id} className="flex justify-between items-center p-3 border rounded-md text-sm">
                      <div><span className="font-mono text-xs">{f.receipt_number}</span><span className="ml-2 text-muted-foreground">{f.payment_method}</span></div>
                      <span className="font-semibold text-green-600">Rs {f.amount?.toLocaleString("en-IN")}</span>
                    </div>
                  ))}</div>
                ) : <p className="text-sm text-muted-foreground text-center py-4">No fee records</p>}
              </TabsContent>
              <TabsContent value="attendance" className="pt-3">
                {showView.attendance?.length > 0 ? (
                  <div className="space-y-1">{showView.attendance.slice(0, 20).map(a => (
                    <div key={a.id || a.date} className="flex justify-between items-center p-2 text-sm">
                      <span>{a.date}</span>
                      <Badge className={a.status === "present" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>{a.status}</Badge>
                    </div>
                  ))}</div>
                ) : <p className="text-sm text-muted-foreground text-center py-4">No attendance records</p>}
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
