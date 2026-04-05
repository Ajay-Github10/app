import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Award, Flame, Trophy, Check, CheckCircle } from "lucide-react";
import { toast } from "sonner";

export default function StudentDPS() {
  const { user } = useAuth();
  const [dps, setDps] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    api.get("/dps/today").then(({ data }) => {
      setDps(data.data);
      if (data.data?.my_submission) setResult(data.data.my_submission);
    }).catch(console.error).finally(() => setLoading(false));
    api.get(`/dps/streak/${user?.id || ""}`).then(({ data }) => setStreak(data.data?.current_streak || 0)).catch(() => {});
  }, [user]);

  const handleSubmit = async () => {
    if (!dps || submitting) return;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/dps/${dps.id}/submit`, { answers });
      setResult(data.data);
      toast.success("DPS submitted! Check your score.");
      setStreak(prev => prev + 1);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Submit failed");
    }
    setSubmitting(false);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div data-testid="student-dps-page" className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Daily Practice</p>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Today's DPS / दैनिक सराव</h1>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-accent/10 rounded-md" data-testid="dps-streak">
          <Flame className="w-4 h-4 text-accent" />
          <span className="text-sm font-bold">{streak} day streak</span>
        </div>
      </div>

      {!dps ? (
        <Card className="border border-border">
          <CardContent className="py-12 text-center">
            <Award className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-30" />
            <p className="text-sm text-muted-foreground">No DPS available today. Check back tomorrow!</p>
            <p className="text-xs text-muted-foreground mt-1">आज कोणताही DPS उपलब्ध नाही.</p>
          </CardContent>
        </Card>
      ) : result ? (
        <div className="space-y-4">
          <Card className="border border-border">
            <CardContent className="p-6 text-center">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
              <h2 className="font-heading text-xl font-bold mb-1">DPS Completed!</h2>
              <p className="text-sm text-muted-foreground mb-4">तुमचे दैनिक सराव सत्र पूर्ण झाले!</p>
              <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
                <div className="p-3 bg-muted/50 rounded-md"><p className="text-xl font-heading font-bold">{result.score}</p><p className="text-[10px] text-muted-foreground">Score</p></div>
                <div className="p-3 bg-green-50 rounded-md"><p className="text-xl font-heading font-bold text-green-600">{result.correct_count}</p><p className="text-[10px] text-muted-foreground">Correct</p></div>
                <div className="p-3 bg-muted/50 rounded-md"><p className="text-xl font-heading font-bold">{result.percentage}%</p><p className="text-[10px] text-muted-foreground">Accuracy</p></div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <>
          <Card className="border border-border">
            <CardContent className="p-4">
              <h2 className="font-heading text-base font-bold">{dps.title}</h2>
              <p className="text-xs text-muted-foreground">{dps.subject} | {dps.questions?.length || 0} questions</p>
            </CardContent>
          </Card>
          <div className="space-y-3">
            {(dps.questions || []).map((q, idx) => (
              <Card key={q.id} className="border border-border">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3 mb-3">
                    <span className="text-xs font-bold text-accent bg-accent/10 px-2 py-1 rounded">Q{idx + 1}</span>
                    <p className="text-sm font-medium">{q.text}</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 ml-8">
                    {["a", "b", "c", "d"].map(opt => (
                      <button
                        key={opt}
                        onClick={() => setAnswers({...answers, [q.id]: opt})}
                        className={`text-left p-2.5 rounded-md border text-sm transition-colors ${
                          answers[q.id] === opt ? "border-accent bg-accent/10 font-medium" : "border-border hover:border-accent/50"
                        }`}
                        data-testid={`dps-q${idx+1}-${opt}`}
                      >
                        <span className="font-bold mr-2 uppercase">{opt}.</span>{q[`option_${opt}`]}
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="text-center py-3">
            <p className="text-xs text-muted-foreground mb-2">Answered: {Object.keys(answers).length}/{dps.questions?.length || 0}</p>
            <Button onClick={handleSubmit} disabled={submitting} className="bg-accent text-accent-foreground hover:bg-accent/90 px-8" data-testid="submit-dps-btn">
              {submitting ? "Submitting..." : "Submit DPS"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
