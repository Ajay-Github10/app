import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarCheck, Check, X as XIcon, Clock } from "lucide-react";

export default function StudentAttendance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/student-portal/attendance").then(({ data: res }) => setData(res.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>;

  const statusConfig = {
    present: { color: "bg-green-100 text-green-700", icon: Check, label: "Present" },
    absent: { color: "bg-red-100 text-red-700", icon: XIcon, label: "Absent" },
    leave: { color: "bg-amber-100 text-amber-700", icon: Clock, label: "Leave" },
    half_day: { color: "bg-blue-100 text-blue-700", icon: Clock, label: "Half Day" },
  };

  return (
    <div data-testid="student-attendance-page" className="space-y-4">
      <div>
        <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">My Records</p>
        <h1 className="font-heading text-2xl font-bold tracking-tight">Attendance / उपस्थिती</h1>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border"><CardContent className="p-4 text-center">
          <p className="text-2xl font-heading font-bold">{data?.total_days || 0}</p>
          <p className="text-xs text-muted-foreground">Total Days</p>
        </CardContent></Card>
        <Card className="border"><CardContent className="p-4 text-center">
          <p className="text-2xl font-heading font-bold text-green-600">{data?.present || 0}</p>
          <p className="text-xs text-muted-foreground">Present</p>
        </CardContent></Card>
        <Card className="border"><CardContent className="p-4 text-center">
          <p className={`text-2xl font-heading font-bold ${(data?.percentage || 0) >= 75 ? "text-green-600" : "text-red-600"}`}>{data?.percentage || 0}%</p>
          <p className="text-xs text-muted-foreground">Attendance</p>
        </CardContent></Card>
      </div>

      {(data?.percentage || 0) < 75 && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
          Your attendance is below 75%. Please attend classes regularly. / तुमची उपस्थिती ७५% पेक्षा कमी आहे.
        </div>
      )}

      {/* Records */}
      <Card className="border border-border">
        <CardContent className="p-0 divide-y divide-border">
          {(data?.records || []).map((r, i) => {
            const config = statusConfig[r.status] || statusConfig.absent;
            const Icon = config.icon;
            return (
              <div key={i} className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                  <CalendarCheck className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">{r.date}</span>
                </div>
                <Badge className={`${config.color} text-xs`}>
                  <Icon className="w-3 h-3 mr-1" />{config.label}
                </Badge>
              </div>
            );
          })}
          {(!data?.records || data.records.length === 0) && (
            <div className="text-center py-8 text-muted-foreground text-sm">No attendance records yet</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
