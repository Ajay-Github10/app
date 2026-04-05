import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Shield, Clock, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

const CATEGORIES = ["All", "Army", "Navy", "Air Force", "Paramilitary", "Police", "Government"];

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [category, setCategory] = useState("All");

  useEffect(() => {
    api.get("/courses/public").then(({ data }) => setCourses(data.data || [])).catch(() => {});
  }, []);

  const filtered = category === "All" ? courses : courses.filter(c => c.category === category);

  return (
    <div data-testid="public-courses-page">
      {/* Header */}
      <section className="bg-navy-500 py-16">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-accent text-xs tracking-[0.3em] uppercase font-medium mb-2">OUR PROGRAMS</p>
          <h1 className="font-heading text-3xl md:text-4xl font-black tracking-tighter text-white">Courses & Training Programs</h1>
          <p className="text-white/50 text-sm mt-2">अभ्यासक्रम आणि प्रशिक्षण कार्यक्रम</p>
        </div>
      </section>

      <section className="py-12 md:py-16 bg-background">
        <div className="max-w-7xl mx-auto px-6">
          {/* Filter */}
          <div className="flex flex-wrap gap-2 mb-8" data-testid="course-category-filter">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${category === cat ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="public-courses-grid">
            {filtered.map(c => (
              <Card key={c.id} className="border border-border hover:-translate-y-1 transition-transform duration-200 group">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                      <Shield className="w-6 h-6 text-primary" />
                    </div>
                    <span className="text-xs bg-muted px-2 py-1 rounded text-muted-foreground">{c.category}</span>
                  </div>
                  <h3 className="font-heading text-lg font-bold mb-2">{c.name}</h3>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-3">{c.description}</p>
                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <div className="flex items-center gap-3 text-sm">
                      <span className="flex items-center gap-1 text-muted-foreground"><Clock className="w-3.5 h-3.5" />{c.duration_months}m</span>
                      <span className="font-semibold">Rs {c.fee_amount?.toLocaleString("en-IN")}</span>
                    </div>
                    <Link to="/contact">
                      <Button size="sm" variant="outline" className="text-xs">Enquire <ChevronRight className="w-3 h-3 ml-1" /></Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">No courses found in this category.</div>
          )}
        </div>
      </section>
    </div>
  );
}
