import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DollarSign, AlertTriangle, TrendingUp, Receipt, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";

export default function Fees() {
  const [payments, setPayments] = useState([]);
  const [defaulters, setDefaulters] = useState([]);
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [showCollect, setShowCollect] = useState(false);
  const [form, setForm] = useState({ student_id: "", amount: 0, payment_method: "cash", notes: "" });
  const [dailyTotal, setDailyTotal] = useState(0);
  const [tab, setTab] = useState("payments");

  const fetchPayments = useCallback(async () => {
    try {
      const { data } = await api.get(`/fees/payments?page=${page}&limit=10`);
      setPayments(data.data || []);
      setPagination(data.pagination || {});
    } catch { toast.error("Failed to load"); }
  }, [page]);

  const fetchDefaulters = useCallback(async () => {
    try { const { data } = await api.get("/fees/defaulters"); setDefaulters(data.data || []); } catch {}
  }, []);

  const fetchDaily = useCallback(async () => {
    try { const { data } = await api.get("/fees/daily-collection"); setDailyTotal(data.data?.total_collected || 0); } catch {}
  }, []);

  useEffect(() => { fetchPayments(); fetchDefaulters(); fetchDaily(); }, [fetchPayments, fetchDefaulters, fetchDaily]);
  useEffect(() => { api.get("/students?limit=100").then(({ data }) => setStudents(data.data || [])).catch(() => {}); }, []);

  const handleCollect = async (e) => {
    e.preventDefault();
    try {
      await api.post("/fees/collect", form);
      toast.success("Payment recorded");
      setShowCollect(false);
      setForm({ student_id: "", amount: 0, payment_method: "cash", notes: "" });
      fetchPayments(); fetchDefaulters(); fetchDaily();
    } catch (err) { toast.error(err.response?.data?.detail || "Failed"); }
  };

  return (
    <div data-testid="fees-page" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Finance</p>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Fees & Payments</h1>
        </div>
        <Button onClick={() => setShowCollect(true)} className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="collect-fee-btn">
          <DollarSign className="w-4 h-4 mr-1" /> Collect Fee
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="border border-border"><CardContent className="p-4">
          <div className="flex items-center gap-3"><div className="p-2 rounded-md bg-green-50"><TrendingUp className="w-4 h-4 text-green-600" /></div>
          <div><p className="text-xs text-muted-foreground uppercase">Today's Collection</p><p className="text-xl font-heading font-bold">Rs {dailyTotal.toLocaleString("en-IN")}</p></div></div>
        </CardContent></Card>
        <Card className="border border-border"><CardContent className="p-4">
          <div className="flex items-center gap-3"><div className="p-2 rounded-md bg-amber-50"><Receipt className="w-4 h-4 text-amber-600" /></div>
          <div><p className="text-xs text-muted-foreground uppercase">Total Receipts</p><p className="text-xl font-heading font-bold">{pagination.total || 0}</p></div></div>
        </CardContent></Card>
        <Card className="border border-border"><CardContent className="p-4">
          <div className="flex items-center gap-3"><div className="p-2 rounded-md bg-red-50"><AlertTriangle className="w-4 h-4 text-red-600" /></div>
          <div><p className="text-xs text-muted-foreground uppercase">Fee Defaulters</p><p className="text-xl font-heading font-bold text-red-600">{defaulters.length}</p></div></div>
        </CardContent></Card>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList><TabsTrigger value="payments">Payments</TabsTrigger><TabsTrigger value="defaulters">Defaulters ({defaulters.length})</TabsTrigger></TabsList>
        <TabsContent value="payments" className="mt-3">
          <Card className="border border-border"><CardContent className="p-0">
            <Table data-testid="payments-table">
              <TableHeader><TableRow className="bg-muted/50">
                <TableHead className="text-xs uppercase tracking-wider">Receipt</TableHead>
                <TableHead className="text-xs uppercase tracking-wider">Student</TableHead>
                <TableHead className="text-xs uppercase tracking-wider hidden md:table-cell">Method</TableHead>
                <TableHead className="text-xs uppercase tracking-wider">Amount</TableHead>
                <TableHead className="text-xs uppercase tracking-wider hidden md:table-cell">Date</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {payments.map(p => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-xs">{p.receipt_number}</TableCell>
                    <TableCell className="text-sm">{p.student_name}<br /><span className="text-xs text-muted-foreground">{p.student_code}</span></TableCell>
                    <TableCell className="text-sm capitalize hidden md:table-cell">{p.payment_method}</TableCell>
                    <TableCell className="text-sm font-semibold text-green-600">Rs {p.amount?.toLocaleString("en-IN")}</TableCell>
                    <TableCell className="text-xs text-muted-foreground hidden md:table-cell">{p.created_at?.split("T")[0]}</TableCell>
                  </TableRow>
                ))}
                {payments.length === 0 && <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No payments</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent></Card>
          {pagination.total_pages > 1 && (
            <div className="flex items-center justify-between mt-3 text-sm">
              <span className="text-muted-foreground">Page {pagination.page} of {pagination.total_pages}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="w-4 h-4" /></Button>
                <Button variant="outline" size="sm" disabled={page >= pagination.total_pages} onClick={() => setPage(p => p + 1)}><ChevronRight className="w-4 h-4" /></Button>
              </div>
            </div>
          )}
        </TabsContent>
        <TabsContent value="defaulters" className="mt-3">
          <Card className="border border-border"><CardContent className="p-0">
            <Table data-testid="defaulters-table">
              <TableHeader><TableRow className="bg-muted/50">
                <TableHead className="text-xs uppercase tracking-wider">Code</TableHead>
                <TableHead className="text-xs uppercase tracking-wider">Name</TableHead>
                <TableHead className="text-xs uppercase tracking-wider">Total Fee</TableHead>
                <TableHead className="text-xs uppercase tracking-wider">Paid</TableHead>
                <TableHead className="text-xs uppercase tracking-wider">Balance</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {defaulters.map(d => (
                  <TableRow key={d.id}>
                    <TableCell className="font-mono text-xs">{d.student_code}</TableCell>
                    <TableCell className="text-sm font-medium">{d.name}</TableCell>
                    <TableCell className="text-sm">Rs {d.total_fees?.toLocaleString("en-IN")}</TableCell>
                    <TableCell className="text-sm">Rs {d.paid_fees?.toLocaleString("en-IN")}</TableCell>
                    <TableCell className="text-sm font-semibold text-red-600">Rs {((d.total_fees || 0) - (d.paid_fees || 0)).toLocaleString("en-IN")}</TableCell>
                  </TableRow>
                ))}
                {defaulters.length === 0 && <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No defaulters</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>
      </Tabs>

      {/* Collect Fee Dialog */}
      <Dialog open={showCollect} onOpenChange={setShowCollect}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="font-heading">Collect Fee Payment</DialogTitle></DialogHeader>
          <form onSubmit={handleCollect} className="space-y-3" data-testid="collect-fee-form">
            <div>
              <Label className="text-xs">Student *</Label>
              <Select value={form.student_id} onValueChange={v => setForm({...form, student_id: v})}>
                <SelectTrigger><SelectValue placeholder="Select student" /></SelectTrigger>
                <SelectContent>{students.map(s => <SelectItem key={s.id} value={s.id}>{s.student_code} - {s.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">Amount (Rs) *</Label><Input type="number" value={form.amount} onChange={e => setForm({...form, amount: parseFloat(e.target.value) || 0})} required min={1} data-testid="fee-amount-input" /></div>
            <div>
              <Label className="text-xs">Payment Method</Label>
              <Select value={form.payment_method} onValueChange={v => setForm({...form, payment_method: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="cash">Cash</SelectItem><SelectItem value="online">Online</SelectItem><SelectItem value="upi">UPI</SelectItem><SelectItem value="cheque">Cheque</SelectItem></SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">Notes</Label><Input value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowCollect(false)}>Cancel</Button>
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="fee-submit-btn">Record Payment</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
