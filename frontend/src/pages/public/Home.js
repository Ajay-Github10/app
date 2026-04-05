import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Shield, Target, Award, Users, BookOpen, Dumbbell,
  GraduationCap, ChevronRight, Star, Clock, MapPin
} from "lucide-react";
import { motion } from "framer-motion";

const fadeUp = { hidden: { opacity: 0, y: 30 }, visible: { opacity: 1, y: 0 } };

export default function Home() {
  const [courses, setCourses] = useState([]);
  const [alumni, setAlumni] = useState([]);

  useEffect(() => {
    api.get("/courses/public").then(({ data }) => setCourses(data.data || [])).catch(() => {});
    api.get("/alumni/public").then(({ data }) => setAlumni(data.data || [])).catch(() => {});
  }, []);

  const stats = [
    { value: "500+", label: "Selections", labelMr: "निवड" },
    { value: "8+", label: "Years Experience", labelMr: "वर्षांचा अनुभव" },
    { value: "30+", label: "Active Batches", labelMr: "सक्रिय बॅच" },
    { value: "100%", label: "Dedication", labelMr: "समर्पण" },
  ];

  const features = [
    { icon: Target, title: "Focused Training", titleMr: "लक्ष्यवेधी प्रशिक्षण", desc: "Targeted preparation for Army, Navy, Air Force, Police & Paramilitary forces." },
    { icon: Dumbbell, title: "Physical Training", titleMr: "शारीरिक प्रशिक्षण", desc: "Daily PT sessions including running, push-ups, sit-ups and obstacle courses." },
    { icon: BookOpen, title: "Written Exam Prep", titleMr: "लेखी परीक्षा तयारी", desc: "Comprehensive study material, daily tests and mock exams for all subjects." },
    { icon: GraduationCap, title: "Expert Faculty", titleMr: "तज्ज्ञ शिक्षक", desc: "Ex-servicemen and experienced educators with proven track record." },
    { icon: Award, title: "Proven Results", titleMr: "सिद्ध निकाल", desc: "500+ selections across Army, Navy, CISF, BSF, Police and more." },
    { icon: Users, title: "Personal Guidance", titleMr: "वैयक्तिक मार्गदर्शन", desc: "Individual attention, mentoring and career counseling for every student." },
  ];

  return (
    <div data-testid="public-home-page">
      {/* Hero Section */}
      <section className="relative min-h-[85vh] flex items-center bg-navy-500 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1759872139708-621b09991ab4?w=1600&q=80"
            alt="Cadets training"
            className="w-full h-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy-500/95 via-navy-500/80 to-navy-500/60" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-20 w-full">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.15 } } }}
            className="max-w-2xl"
          >
            <motion.p variants={fadeUp} className="text-accent text-xs tracking-[0.3em] uppercase font-medium mb-3">
              JALGAON, MAHARASHTRA
            </motion.p>
            <motion.h1 variants={fadeUp} className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter text-white leading-none mb-3">
              MAHARASHTRA'S #1<br />DEFENCE ACADEMY
            </motion.h1>
            <motion.p variants={fadeUp} className="font-heading text-lg sm:text-xl text-white/60 mb-2 tracking-tight">
              महाराष्ट्रातील अग्रगण्य संरक्षण प्रशिक्षण संस्था
            </motion.p>
            <motion.p variants={fadeUp} className="text-white/50 text-sm font-body leading-relaxed max-w-lg mb-8">
              Comprehensive training for Indian Army, Navy, Air Force, CISF, BSF, ITBP, SSB, Police and MPSC exams. Join the legacy of 500+ successful selections.
            </motion.p>
            <motion.div variants={fadeUp} className="flex flex-wrap gap-3">
              <Link to="/contact">
                <Button size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 font-heading tracking-wider uppercase text-sm px-8" data-testid="hero-enroll-btn">
                  Enroll Now
                </Button>
              </Link>
              <Link to="/courses">
                <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10 font-heading tracking-wider uppercase text-sm px-8" data-testid="hero-courses-btn">
                  View Courses <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="bg-accent py-6">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-6" data-testid="stats-bar">
          {stats.map(({ value, label, labelMr }) => (
            <div key={label} className="text-center">
              <p className="font-heading text-3xl md:text-4xl font-black text-accent-foreground">{value}</p>
              <p className="text-xs md:text-sm text-accent-foreground/80 font-body font-medium">{label}</p>
              <p className="text-[10px] text-accent-foreground/60">{labelMr}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Courses Preview */}
      <section className="py-16 md:py-20 bg-background">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-10">
            <p className="text-xs tracking-[0.3em] uppercase text-accent font-medium mb-2">OUR PROGRAMS</p>
            <h2 className="font-heading text-2xl md:text-3xl font-bold tracking-tight">Courses We Offer</h2>
            <p className="text-sm text-muted-foreground mt-2">आम्ही देत असलेले अभ्यासक्रम</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" data-testid="courses-grid">
            {courses.slice(0, 8).map((c) => (
              <Card key={c.id} className="border border-border hover:-translate-y-1 transition-transform duration-200 group">
                <CardContent className="p-5">
                  <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center mb-3 group-hover:bg-accent/20 transition-colors">
                    <Shield className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="font-heading text-base font-bold mb-1">{c.name}</h3>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{c.duration_months} months</span>
                    <span className="font-medium text-foreground">Rs {c.fee_amount?.toLocaleString("en-IN")}</span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{c.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="text-center mt-8">
            <Link to="/courses">
              <Button variant="outline" className="font-heading text-xs tracking-wider uppercase">
                View All Courses <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-16 md:py-20 bg-muted/50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-10">
            <p className="text-xs tracking-[0.3em] uppercase text-accent font-medium mb-2">WHY LAKSHYA?</p>
            <h2 className="font-heading text-2xl md:text-3xl font-bold tracking-tight">Why Choose Us</h2>
            <p className="text-sm text-muted-foreground mt-2">आम्हाला का निवडावे?</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map(({ icon: Icon, title, titleMr, desc }) => (
              <div key={title} className="p-6 bg-card rounded-md border border-border hover:border-accent/40 transition-colors">
                <div className="w-10 h-10 rounded-md bg-accent/10 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-accent" />
                </div>
                <h3 className="font-heading text-base font-bold mb-0.5">{title}</h3>
                <p className="text-xs text-accent mb-2">{titleMr}</p>
                <p className="text-sm text-muted-foreground font-body leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Success Wall Preview */}
      <section className="py-16 md:py-20 bg-background">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-10">
            <p className="text-xs tracking-[0.3em] uppercase text-accent font-medium mb-2">OUR PRIDE</p>
            <h2 className="font-heading text-2xl md:text-3xl font-bold tracking-tight">Success Wall</h2>
            <p className="text-sm text-muted-foreground mt-2">आमचा अभिमान - यशस्वी विद्यार्थी</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3" data-testid="success-wall-preview">
            {alumni.slice(0, 10).map((a) => (
              <Card key={a.id} className="border border-border text-center hover:-translate-y-1 transition-transform">
                <CardContent className="p-4">
                  <div className="w-14 h-14 rounded-full bg-primary/10 mx-auto mb-2 flex items-center justify-center">
                    <span className="font-heading text-lg font-bold text-primary">{a.name?.[0]}</span>
                  </div>
                  <p className="text-sm font-medium truncate">{a.name}</p>
                  <p className="text-xs text-accent font-medium">{a.exam_name}</p>
                  <p className="text-[10px] text-muted-foreground">{a.selection_year}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          {alumni.length > 0 && (
            <div className="text-center mt-8">
              <Link to="/success-wall">
                <Button variant="outline" className="font-heading text-xs tracking-wider uppercase">
                  View All Selections <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-20 bg-navy-500 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.pexels.com/photos/18502968/pexels-photo-18502968.jpeg?auto=compress&w=1200"
            alt="Training ground"
            className="w-full h-full object-cover opacity-15"
          />
        </div>
        <div className="relative z-10 max-w-3xl mx-auto px-6 text-center">
          <p className="text-accent text-xs tracking-[0.3em] uppercase font-medium mb-3">ADMISSIONS OPEN</p>
          <h2 className="font-heading text-3xl md:text-4xl font-black tracking-tighter text-white leading-tight mb-3">
            YOUR DEFENCE CAREER<br />STARTS HERE
          </h2>
          <p className="text-white/50 text-sm font-body mb-2">तुमच्या संरक्षण करिअरची सुरुवात इथून होते</p>
          <p className="text-white/40 text-sm font-body mb-8 max-w-md mx-auto">
            Join Lakshya Defence Academy today and take the first step towards serving your nation.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/contact">
              <Button size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 font-heading tracking-wider uppercase text-sm px-8" data-testid="cta-enroll-btn">
                Apply Now
              </Button>
            </Link>
            <a href="tel:+919876543210">
              <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10 font-heading tracking-wider uppercase text-sm px-8">
                Call Us
              </Button>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
