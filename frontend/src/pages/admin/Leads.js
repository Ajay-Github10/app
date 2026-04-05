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
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

const STATUS_COLORS = { new: "bg-blue-100 text-blue-700", contacted: "bg-amber-100 text-amber-700", demo_scheduled: "bg-purple-100 text-purple-700", enrolled: "bg-green-100 text-green-700", lost: "bg-red-100 text-red-700" };

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [editLead, setEditLead] = useState(null);

  const fetchLeads = useCallback(async () => {
    try { const { data } = await api.get(`/leads?page=${page}&limit=10`); setLeads(data.data || []); setPagination(data.pagination || {}); } catch { toast.error("Failed"); }
  }, [page]);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  const updateStatus = async (id, status) => {
    try { await api.put(`/leads/${id}?status=${status}`); toast.success("Updated"); fetchLeads(); } catch { toast.error("Failed"); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete?")) return;
    try { await api.delete(`/leads/${id}`); toast.success("Deleted"); fetchLeads(); } catch { toast.error("Failed"); }
  };

  return (
    <div data-testid="leads-page" className="space-y-4">
      <div>
        <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">CRM</p>
        <h1 className="font-heading text-2xl font-bold tracking-tight">Leads & Inquiries</h1>
      </div>

      <Card className="border border-border"><CardContent className="p-0">
        <Table data-testid="leads-table">
          <TableHeader><TableRow className="bg-muted/50">
            <TableHead className="text-xs uppercase tracking-wider">Name</TableHead>
            <TableHead className="text-xs uppercase tracking-wider">Mobile</TableHead>
            <TableHead className="text-xs uppercase tracking-wider hidden md:table-cell">Interested In</TableHead>
            <TableHead className="text-xs uppercase tracking-wider hidden md:table-cell">Source</TableHead>
            <TableHead className="text-xs uppercase tracking-wider">Status</TableHead>
            <TableHead className="text-xs uppercase tracking-wider text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {leads.map(l => (
              <TableRow key={l.id}>
                <TableCell className="font-medium text-sm">{l.name}</TableCell>
                <TableCell className="text-sm">{l.mobile}</TableCell>
                <TableCell className="text-sm hidden md:table-cell">{l.interested_course}</TableCell>
                <TableCell className="text-sm capitalize hidden md:table-cell">{l.source?.replace("_", " ")}</TableCell>
                <TableCell>
                  <Select value={l.status} onValueChange={v => updateStatus(l.id, v)}>
                    <SelectTrigger className="h-7 w-32"><Badge className={`text-xs ${STATUS_COLORS[l.status] || ""}`}>{l.status?.replace("_", " ")}</Badge></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">New</SelectItem>
                      <SelectItem value="contacted">Contacted</SelectItem>
                      <SelectItem value="demo_scheduled">Demo Scheduled</SelectItem>
                      <SelectItem value="enrolled">Enrolled</SelectItem>
                      <SelectItem value="lost">Lost</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-right">
                  <button onClick={() => handleDelete(l.id)} className="p-1.5 rounded hover:bg-muted"><Trash2 className="w-4 h-4 text-destructive" /></button>
                </TableCell>
              </TableRow>
            ))}
            {leads.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No leads</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent></Card>

      {pagination.total_pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Page {pagination.page} of {pagination.total_pages}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="w-4 h-4" /></Button>
            <Button variant="outline" size="sm" disabled={page >= pagination.total_pages} onClick={() => setPage(p => p + 1)}><ChevronRight className="w-4 h-4" /></Button>
          </div>
        </div>
      )}
    </div>
  );
}
