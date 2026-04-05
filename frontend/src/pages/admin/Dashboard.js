import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, BookOpen, Layers, DollarSign, Trophy, UserPlus, TrendingUp, CalendarCheck } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";

const CHART_COLORS = ["hsl(216,65%,11%)", "hsl(80,45%,25%)", "hsl(29,100%,60%)", "hsl(43,74%,66%)", "hsl(0,84%,60%)"];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/analytics/dashboard").then(({ data }) => {
      setStats(data.data);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const kpis = [
    { label: "Total Students", value: stats?.total_students || 0, icon: Users, color: "text-blue-600 bg-blue-50" },
    { label: "Active Courses", value: stats?.total_courses || 0, icon: BookOpen, color: "text-green-700 bg-green-50" },
    { label: "Active Batches", value: stats?.active_batches || 0, icon: Layers, color: "text-purple-600 bg-purple-50" },
    { label: "Total Revenue", value: `Rs ${(stats?.total_revenue || 0).toLocaleString("en-IN")}`, icon: DollarSign, color: "text-amber-600 bg-amber-50" },
    { label: "Alumni Selected", value: stats?.total_alumni || 0, icon: Trophy, color: "text-orange-600 bg-orange-50" },
    { label: "Pending Leads", value: stats?.pending_leads || 0, icon: UserPlus, color: "text-red-600 bg-red-50" },
    { label: "Today Revenue", value: `Rs ${(stats?.today_revenue || 0).toLocaleString("en-IN")}`, icon: TrendingUp, color: "text-emerald-600 bg-emerald-50" },
    { label: "Attendance Today", value: `${stats?.attendance_today || 0}%`, icon: CalendarCheck, color: "text-cyan-600 bg-cyan-50" },
  ];

  return (
    <div data-testid="admin-dashboard" className="space-y-6">
      <div>
        <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Overview</p>
        <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight">Dashboard</h1>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        {kpis.map(({ label, value, icon: Icon, color }, i) => (
          <Card key={label} className="border border-border bg-card" data-testid={`kpi-${label.toLowerCase().replace(/\s+/g, '-')}`}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
                  <p className="text-xl md:text-2xl font-heading font-bold mt-1">{value}</p>
                </div>
                <div className={`p-2 rounded-md ${color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Monthly Revenue */}
        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-heading tracking-wide uppercase">Monthly Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats?.monthly_revenue || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,32%,91%)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [`Rs ${v.toLocaleString("en-IN")}`, "Revenue"]} />
                  <Bar dataKey="revenue" fill="hsl(29,100%,60%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Course Distribution */}
        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-heading tracking-wide uppercase">Students by Course</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {(stats?.course_stats || []).length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.course_stats}
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      dataKey="students"
                      nameKey="name"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {stats.course_stats.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm">No data yet</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-heading tracking-wide uppercase">Recent Enrollments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(stats?.recent_students || []).map((s) => (
                <div key={s.student_code || s.name} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div>
                    <p className="text-sm font-medium">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.student_code}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{s.created_at?.split("T")[0]}</span>
                </div>
              ))}
              {(!stats?.recent_students || stats.recent_students.length === 0) && (
                <p className="text-sm text-muted-foreground py-4 text-center">No recent enrollments</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-heading tracking-wide uppercase">Recent Payments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(stats?.recent_payments || []).map((p) => (
                <div key={p.receipt_number || p.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div>
                    <p className="text-sm font-medium">{p.student_name}</p>
                    <p className="text-xs text-muted-foreground">{p.receipt_number} &middot; {p.payment_method}</p>
                  </div>
                  <span className="text-sm font-semibold text-green-600">Rs {p.amount?.toLocaleString("en-IN")}</span>
                </div>
              ))}
              {(!stats?.recent_payments || stats.recent_payments.length === 0) && (
                <p className="text-sm text-muted-foreground py-4 text-center">No recent payments</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
