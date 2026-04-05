import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Clock, Check, ChevronRight, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export default function StudentExams() {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeExam, setActiveExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    api.get("/student-portal/exams").then(({ data }) => setExams(data.data || [])).catch(console.error).finally(() => setLoading(false));
  }, []);

  // Timer
  useEffect(() => {
    if (!activeExam || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { handleSubmit(); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam, timeLeft]);

  const startExam = async (examId) => {
    try {
      const { data } = await api.get(`/exams/${examId}/take`);
      setActiveExam(data.data.exam);
      setQuestions(data.data.questions);
      setAnswers({});
      setResult(null);
      setTimeLeft(data.data.exam.duration_minutes * 60);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Cannot start exam");
    }
  };

  const handleSubmit = async () => {
    if (!activeExam || submitting) return;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/exams/${activeExam.id}/submit`, { answers });
      setResult(data.data);
      setActiveExam(null);
      setQuestions([]);
      toast.success("Exam submitted!");
      // Refresh list
      api.get("/student-portal/exams").then(({ data }) => setExams(data.data || []));
    } catch (err) {
      toast.error(err.response?.data?.detail || "Submit failed");
    }
    setSubmitting(false);
  };

  const formatTime = (s) => `${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`;

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>;

  // Show result
  if (result) return (
    <div data-testid="exam-result-page" className="space-y-4 max-w-xl mx-auto">
      <Card className="border border-border">
        <CardContent className="p-6 text-center">
          <div className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${result.passed ? "bg-green-100" : "bg-red-100"}`}>
            {result.passed ? <Check className="w-8 h-8 text-green-600" /> : <AlertTriangle className="w-8 h-8 text-red-600" />}
          </div>
          <h2 className="font-heading text-2xl font-bold mb-1">{result.passed ? "Congratulations!" : "Keep Trying!"}</h2>
          <p className="text-sm text-muted-foreground mb-4">{result.passed ? "You passed the exam!" : "You didn't pass this time. Review and try again."}</p>
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="p-3 bg-muted/50 rounded-md"><p className="text-2xl font-heading font-bold">{result.total_score}/{result.total_marks}</p><p className="text-xs text-muted-foreground">Score</p></div>
            <div className="p-3 bg-muted/50 rounded-md"><p className="text-2xl font-heading font-bold">{result.percentage}%</p><p className="text-xs text-muted-foreground">Percentage</p></div>
            <div className="p-3 bg-muted/50 rounded-md"><p className="text-2xl font-heading font-bold text-green-600">{result.correct_count}</p><p className="text-xs text-muted-foreground">Correct</p></div>
          </div>
          <Button onClick={() => setResult(null)} variant="outline">Back to Exams</Button>
        </CardContent>
      </Card>
    </div>
  );

  // Active exam
  if (activeExam) return (
    <div data-testid="take-exam-page" className="space-y-4">
      <div className="flex items-center justify-between sticky top-0 bg-background z-10 py-2">
        <div>
          <h1 className="font-heading text-xl font-bold">{activeExam.title}</h1>
          <p className="text-xs text-muted-foreground">{questions.length} questions | {activeExam.total_marks} marks</p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`px-3 py-1.5 rounded-md font-mono text-sm font-bold ${timeLeft < 60 ? "bg-red-100 text-red-700" : "bg-muted"}`} data-testid="exam-timer">
            <Clock className="w-3.5 h-3.5 inline mr-1" />{formatTime(timeLeft)}
          </div>
          <Button onClick={handleSubmit} disabled={submitting} className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="submit-exam-btn">
            {submitting ? "Submitting..." : "Submit Exam"}
          </Button>
        </div>
      </div>
      <div className="space-y-4">
        {questions.map((q, idx) => (
          <Card key={q.id} className="border border-border">
            <CardContent className="p-4">
              <div className="flex items-start gap-3 mb-3">
                <span className="text-xs font-bold text-accent bg-accent/10 px-2 py-1 rounded">Q{idx + 1}</span>
                <div>
                  <p className="text-sm font-medium">{q.text}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{q.subject} | {q.marks} mark(s)</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 ml-8">
                {["a", "b", "c", "d"].map(opt => (
                  <button
                    key={opt}
                    onClick={() => setAnswers({...answers, [q.id]: opt})}
                    className={`text-left p-3 rounded-md border text-sm transition-colors ${
                      answers[q.id] === opt ? "border-accent bg-accent/10 font-medium" : "border-border hover:border-accent/50"
                    }`}
                    data-testid={`q${idx+1}-option-${opt}`}
                  >
                    <span className="font-bold mr-2 uppercase">{opt}.</span>{q[`option_${opt}`]}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="text-center py-4">
        <p className="text-xs text-muted-foreground mb-2">Answered: {Object.keys(answers).length}/{questions.length}</p>
        <Button onClick={handleSubmit} disabled={submitting} className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="submit-exam-bottom-btn">
          Submit Exam
        </Button>
      </div>
    </div>
  );

  // Exam list
  return (
    <div data-testid="student-exams-page" className="space-y-4">
      <div>
        <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Exams</p>
        <h1 className="font-heading text-2xl font-bold tracking-tight">Available Exams / उपलब्ध परीक्षा</h1>
      </div>
      {exams.length > 0 ? (
        <div className="space-y-3">
          {exams.map(e => (
            <Card key={e.id} className="border border-border">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-md bg-primary/10"><BookOpen className="w-5 h-5 text-primary" /></div>
                  <div>
                    <h3 className="text-sm font-medium">{e.title}</h3>
                    <p className="text-xs text-muted-foreground">
                      <Clock className="w-3 h-3 inline mr-1" />{e.duration_minutes} min | {e.total_marks} marks | {e.scheduled_date}
                    </p>
                  </div>
                </div>
                {e.already_attempted ? (
                  <div className="text-right">
                    <Badge className="bg-green-100 text-green-700 mb-1">Completed</Badge>
                    <p className="text-xs text-muted-foreground">{e.my_result?.score}/{e.total_marks} ({e.my_result?.percentage}%)</p>
                  </div>
                ) : (
                  <Button onClick={() => startExam(e.id)} size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid={`start-exam-${e.id}`}>
                    Start <ChevronRight className="w-3 h-3 ml-1" />
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border border-border"><CardContent className="py-12 text-center text-muted-foreground text-sm">No exams available</CardContent></Card>
      )}
    </div>
  );
}
