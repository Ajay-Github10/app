import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { CalendarCheck, Check, X as XIcon, Clock } from "lucide-react";
import { toast } from "sonner";

export default function Attendance() {
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState("");
  const [students, setStudents] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [records, setRecords] = useState({});
  const [existing, setExisting] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => { api.get("/batches?limit=50").then(({ data }) => setBatches(data.data || [])).catch(() => {}); }, []);

  const loadBatchData = useCallback(async () => {
    if (!selectedBatch) return;
    try {
      const [batchRes, attRes] = await Promise.all([
        api.get(`/batches/${selectedBatch}`),
        api.get(`/attendance/batch/${selectedBatch}?date=${date}`)
      ]);
      const batchStudents = batchRes.data.data?.students || [];
      setStudents(batchStudents);
      const attRecords = attRes.data.data || [];
      setExisting(attRecords);
      const map = {};
      batchStudents.forEach(s => {
        const rec = attRecords.find(r => r.student_id === s.id);
        map[s.id] = rec?.status || "present";
      });
      setRecords(map);
    } catch { toast.error("Failed to load batch data"); }
  }, [selectedBatch, date]);

  useEffect(() => { loadBatchData(); }, [loadBatchData]);

  const toggleStatus = (studentId) => {
    const order = ["present", "absent", "leave", "half_day"];
    const current = records[studentId] || "present";
    const next = order[(order.indexOf(current) + 1) % order.length];
    setRecords({ ...records, [studentId]: next });
  };

  const handleSave = async () => {
    if (!selectedBatch || students.length === 0) return;
    setSaving(true);
    try {
      const body = {
        batch_id: selectedBatch,
        date,
        records: Object.entries(records).map(([student_id, status]) => ({ student_id, status })),
      };
      await api.post("/attendance/mark", body);
      toast.success("Attendance saved");
    } catch { toast.error("Failed to save"); }
    setSaving(false);
  };

  const statusConfig = {
    present: { color: "bg-green-100 text-green-700 border-green-200", icon: Check },
    absent: { color: "bg-red-100 text-red-700 border-red-200", icon: XIcon },
    leave: { color: "bg-amber-100 text-amber-700 border-amber-200", icon: Clock },
    half_day: { color: "bg-blue-100 text-blue-700 border-blue-200", icon: Clock },
  };

  const counts = Object.values(records);
  const presentCount = counts.filter(s => s === "present").length;

  return (
    <div data-testid="attendance-page" className="space-y-4">
      <div>
        <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Daily</p>
        <h1 className="font-heading text-2xl font-bold tracking-tight">Attendance</h1>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="w-64">
          <Select value={selectedBatch} onValueChange={setSelectedBatch}>
            <SelectTrigger data-testid="batch-select"><SelectValue placeholder="Select Batch" /></SelectTrigger>
            <SelectContent>{batches.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-44" data-testid="date-input" />
        {students.length > 0 && (
          <Button onClick={handleSave} disabled={saving} className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="save-attendance-btn">
            <CalendarCheck className="w-4 h-4 mr-1" /> {saving ? "Saving..." : "Save Attendance"}
          </Button>
        )}
      </div>

      {students.length > 0 && (
        <div className="flex gap-4 text-sm">
          <span className="text-muted-foreground">Total: <strong>{students.length}</strong></span>
          <span className="text-green-600">Present: <strong>{presentCount}</strong></span>
          <span className="text-red-600">Absent: <strong>{counts.filter(s => s === "absent").length}</strong></span>
        </div>
      )}

      {selectedBatch && students.length > 0 ? (
        <Card className="border border-border">
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {students.map((s, i) => {
                const status = records[s.id] || "present";
                const config = statusConfig[status] || statusConfig.present;
                const Icon = config.icon;
                return (
                  <div key={s.id} className="flex items-center justify-between px-4 py-3 hover:bg-muted/30">
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-6">{i + 1}</span>
                      <div>
                        <p className="text-sm font-medium">{s.name}</p>
                        <p className="text-xs text-muted-foreground">{s.student_code}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => toggleStatus(s.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors ${config.color}`}
                      data-testid={`attendance-toggle-${s.student_code}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="capitalize">{status.replace("_", " ")}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border border-border">
          <CardContent className="py-12 text-center text-muted-foreground">
            {selectedBatch ? "No students in this batch" : "Select a batch to mark attendance"}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
