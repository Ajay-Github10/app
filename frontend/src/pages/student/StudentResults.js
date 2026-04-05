import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, Award, TrendingDown } from "lucide-react";

export default function StudentResults() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/student-portal/results").then(({ data }) => setResults(data.data || [])).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div data-testid="student-results-page" className="space-y-4">
      <div>
        <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Academic</p>
        <h1 className="font-heading text-2xl font-bold tracking-tight">Exam Results / परीक्षा निकाल</h1>
      </div>

      {results.length > 0 ? (
        <div className="space-y-3">
          {results.map(r => (
            <Card key={r.id} className="border border-border">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-heading text-base font-bold">{r.exam_title || "Exam"}</h3>
                    <p className="text-xs text-muted-foreground capitalize">{r.exam_type?.replace("_", " ")} | {r.submitted_at?.split("T")[0]}</p>
                  </div>
                  <Badge className={r.passed ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                    {r.passed ? "Passed" : "Failed"}
                  </Badge>
                </div>
                <div className="grid grid-cols-4 gap-3">
                  <div className="text-center p-2 bg-muted/50 rounded-md">
                    <p className="text-lg font-heading font-bold">{r.total_score}/{r.total_marks}</p>
                    <p className="text-[10px] text-muted-foreground">Score</p>
                  </div>
                  <div className="text-center p-2 bg-muted/50 rounded-md">
                    <p className="text-lg font-heading font-bold">{r.percentage}%</p>
                    <p className="text-[10px] text-muted-foreground">Percentage</p>
                  </div>
                  <div className="text-center p-2 bg-green-50 rounded-md">
                    <p className="text-lg font-heading font-bold text-green-600">{r.correct_count}</p>
                    <p className="text-[10px] text-muted-foreground">Correct</p>
                  </div>
                  <div className="text-center p-2 bg-red-50 rounded-md">
                    <p className="text-lg font-heading font-bold text-red-600">{r.wrong_count}</p>
                    <p className="text-[10px] text-muted-foreground">Wrong</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border border-border">
          <CardContent className="py-12 text-center text-muted-foreground">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No exam results yet. Take an exam to see your results here.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
