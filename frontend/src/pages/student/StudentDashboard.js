import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarCheck, DollarSign, FileText, Award, Clock, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/student-portal/dashboard").then(({ data: res }) => setData(res.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>;
  if (!data) return <div className="text-center py-12 text-muted-foreground">Failed to load dashboard</div>;

  const kpis = [
    { label: "Attendance", value: `${data.attendance?.percentage || 0}%`, sub: `${data.attendance?.present || 0}/${data.attendance?.total_days || 0} days`, icon: CalendarCheck, color: data.attendance?.percentage >= 75 ? "text-green-600 bg-green-50" : "text-red-600 bg-red-50" },
    { label: "Fee Balance", value: `Rs ${(data.fees?.balance || 0).toLocaleString("en-IN")}`, sub: `Paid: Rs ${(data.fees?.paid || 0).toLocaleString("en-IN")}`, icon: DollarSign, color: data.fees?.balance <= 0 ? "text-green-600 bg-green-50" : "text-amber-600 bg-amber-50" },
    { label: "Exams Taken", value: data.recent_results?.length || 0, sub: "Total attempts", icon: FileText, color: "text-blue-600 bg-blue-50" },
    { label: "DPS Streak", value: `${data.dps_streak || 0} days`, sub: "Keep it up!", icon: Award, color: "text-purple-600 bg-purple-50" },
  ];

  return (
    <div data-testid="student-dashboard" className="space-y-6">
      <div>
        <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Welcome back</p>
        <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight">{data.student?.name}</h1>
        <p className="text-sm text-muted-foreground">{data.student?.student_code} | {data.student?.target_exam}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map(({ label, value, sub, icon: Icon, color }) => (
          <Card key={label} className="border border-border">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
                  <p className="text-xl font-heading font-bold mt-1">{value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
                </div>
                <div className={`p-2 rounded-md ${color}`}><Icon className="w-4 h-4" /></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Results */}
        <Card className="border border-border">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading text-sm uppercase tracking-wider">Recent Exam Results</h3>
              <Link to="/student/results"><Button variant="outline" size="sm" className="text-xs">View All</Button></Link>
            </div>
            {data.recent_results?.length > 0 ? (
              <div className="space-y-2">
                {data.recent_results.map(r => (
                  <div key={r.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="text-sm font-medium">{r.exam_title || "Exam"}</p>
                      <p className="text-xs text-muted-foreground">{r.submitted_at?.split("T")[0]}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{r.total_score}/{r.total_marks}</p>
                      <Badge className={r.passed ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>{r.passed ? "Passed" : "Failed"}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-muted-foreground text-center py-4">No exam results yet</p>}
          </CardContent>
        </Card>

        {/* Upcoming Exams */}
        <Card className="border border-border">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading text-sm uppercase tracking-wider">Upcoming Exams</h3>
              <Link to="/student/exams"><Button variant="outline" size="sm" className="text-xs">Take Exam</Button></Link>
            </div>
            {data.upcoming_exams?.length > 0 ? (
              <div className="space-y-2">
                {data.upcoming_exams.map(e => (
                  <div key={e.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="text-sm font-medium">{e.title}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" />{e.duration_minutes} min | {e.total_marks} marks</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{e.scheduled_date}</span>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-muted-foreground text-center py-4">No upcoming exams</p>}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        <Link to="/student/dps"><Button className="bg-accent text-accent-foreground hover:bg-accent/90 text-xs font-heading tracking-wider uppercase" data-testid="dps-quick-action"><Award className="w-4 h-4 mr-1" /> Today's DPS</Button></Link>
        <Link to="/student/exams"><Button variant="outline" className="text-xs font-heading tracking-wider uppercase"><FileText className="w-4 h-4 mr-1" /> Take Exam</Button></Link>
        <Link to="/student/attendance"><Button variant="outline" className="text-xs font-heading tracking-wider uppercase"><CalendarCheck className="w-4 h-4 mr-1" /> Attendance</Button></Link>
      </div>
    </div>
  );
}
