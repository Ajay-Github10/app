import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trophy, Star, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function SuccessWall() {
  const [alumni, setAlumni] = useState([]);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  useEffect(() => {
    api.get("/alumni/public").then(({ data }) => setAlumni(data.data || [])).catch(() => {});
  }, []);

  const years = [...new Set(alumni.map(a => a.selection_year).filter(Boolean))].sort().reverse();
  const filtered = alumni.filter(a => {
    if (filter !== "All" && a.selection_year !== filter) return false;
    if (search && !a.name?.toLowerCase().includes(search.toLowerCase()) && !a.exam_name?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div data-testid="public-success-wall-page">
      {/* Header */}
      <section className="bg-navy-500 py-16">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-accent text-xs tracking-[0.3em] uppercase font-medium mb-2">OUR PRIDE</p>
          <h1 className="font-heading text-3xl md:text-4xl font-black tracking-tighter text-white">Success Wall</h1>
          <p className="text-white/50 text-sm mt-2">यशाची भिंत - आमचे यशस्वी विद्यार्थी</p>
          <div className="mt-6 flex items-center justify-center gap-2">
            <Trophy className="w-6 h-6 text-accent" />
            <span className="font-heading text-3xl font-black text-white">{alumni.length}+</span>
            <span className="text-white/60 text-sm font-body">Selections</span>
          </div>
        </div>
      </section>

      <section className="py-12 md:py-16 bg-background">
        <div className="max-w-7xl mx-auto px-6">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3 mb-8" data-testid="success-wall-filters">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search by name or exam..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-36"><SelectValue placeholder="Year" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Years</SelectItem>
                {years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4" data-testid="success-wall-grid">
            {filtered.map(a => (
              <Card key={a.id} className="border border-border text-center hover:-translate-y-1 transition-transform duration-200 group">
                <CardContent className="p-5">
                  <div className="w-16 h-16 rounded-full bg-primary/10 mx-auto mb-3 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                    <span className="font-heading text-2xl font-bold text-primary">{a.name?.[0]}</span>
                  </div>
                  <h3 className="text-sm font-semibold mb-0.5 truncate">{a.name}</h3>
                  <p className="text-xs text-accent font-medium mb-1">{a.exam_name}</p>
                  {a.rank && <p className="text-xs text-muted-foreground mb-1">{a.rank}</p>}
                  <div className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
                    <Star className="w-3 h-3" />
                    <span>{a.selection_year}</span>
                    {a.batch_year && <span> | Batch {a.batch_year}</span>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">No records found.</div>
          )}
        </div>
      </section>
    </div>
  );
}
