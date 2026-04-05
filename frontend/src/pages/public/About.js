import { Shield, Target, Award, Users, BookOpen, Dumbbell, MapPin } from "lucide-react";

const team = [
  { name: "Major (Retd.) Rajendra Patil", role: "Director & Chief Instructor", desc: "20+ years of military experience. Expert in physical and written exam training.", roleMarathi: "संचालक आणि मुख्य प्रशिक्षक" },
  { name: "Prof. Sunil Deshmukh", role: "Academic Head", desc: "15 years teaching experience in GK, Maths & English for defence exams.", roleMarathi: "शैक्षणिक प्रमुख" },
  { name: "Subedar (Retd.) Ashok More", role: "Physical Training Instructor", desc: "Ex-Army fitness trainer. Specializes in endurance and strength training.", roleMarathi: "शारीरिक प्रशिक्षण प्रशिक्षक" },
  { name: "Dr. Priya Jadhav", role: "Counselor & Career Guide", desc: "Guides students in choosing the right defence career path.", roleMarathi: "समुपदेशक आणि करिअर मार्गदर्शक" },
];

export default function About() {
  return (
    <div data-testid="public-about-page">
      {/* Header */}
      <section className="bg-navy-500 py-16">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-accent text-xs tracking-[0.3em] uppercase font-medium mb-2">ABOUT US</p>
          <h1 className="font-heading text-3xl md:text-4xl font-black tracking-tighter text-white">Lakshya Defence Academy</h1>
          <p className="text-white/50 text-sm mt-2">लक्ष्य संरक्षण अकादमी बद्दल</p>
        </div>
      </section>

      {/* Director's Message */}
      <section className="py-12 md:py-16 bg-background">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-5">
              <div className="aspect-[4/5] rounded-md overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1600534446672-97febfec521e?w=600&q=80"
                  alt="Defence Academy"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="md:col-span-7">
              <p className="text-xs tracking-[0.3em] uppercase text-accent font-medium mb-2">DIRECTOR'S MESSAGE</p>
              <h2 className="font-heading text-2xl md:text-3xl font-bold tracking-tight mb-4">संचालकांचे संदेश</h2>
              <div className="space-y-3 text-sm text-muted-foreground font-body leading-relaxed">
                <p>
                  Welcome to Lakshya Defence Academy, Jalgaon's premier defence training institute.
                  For over 8 years, we have been dedicatedly preparing young aspirants from Maharashtra
                  for careers in the Indian Armed Forces, Paramilitary Forces, and State Police.
                </p>
                <p>
                  लक्ष्य डिफेन्स अकादमीमध्ये आपले स्वागत आहे. गेल्या ८ वर्षांपासून आम्ही जळगाव आणि
                  महाराष्ट्रातील तरुणांना भारतीय सशस्त्र दल, निमलष्करी दल आणि राज्य पोलीस दलात
                  करिअर करण्यासाठी समर्पितपणे तयार करत आहोत.
                </p>
                <p>
                  Our approach combines rigorous physical training, comprehensive academic preparation,
                  and personal mentoring to ensure every student reaches their full potential. We believe
                  that with the right guidance and dedication, every aspirant can achieve their dream of
                  serving the nation.
                </p>
              </div>
              <div className="mt-6 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Major (Retd.) Rajendra Patil</p>
                  <p className="text-xs text-muted-foreground">Director, Lakshya Defence Academy</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Faculty */}
      <section className="py-12 md:py-16 bg-muted/50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-10">
            <p className="text-xs tracking-[0.3em] uppercase text-accent font-medium mb-2">OUR TEAM</p>
            <h2 className="font-heading text-2xl md:text-3xl font-bold tracking-tight">Expert Faculty</h2>
            <p className="text-sm text-muted-foreground mt-2">आमचे तज्ज्ञ शिक्षक</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {team.map(t => (
              <div key={t.name} className="bg-card border border-border rounded-md p-5 text-center hover:-translate-y-1 transition-transform">
                <div className="w-16 h-16 rounded-full bg-primary/10 mx-auto mb-3 flex items-center justify-center">
                  <span className="font-heading text-xl font-bold text-primary">{t.name.split(" ").pop()[0]}</span>
                </div>
                <h3 className="font-heading text-sm font-bold mb-0.5">{t.name}</h3>
                <p className="text-xs text-accent font-medium mb-0.5">{t.role}</p>
                <p className="text-[10px] text-muted-foreground mb-2">{t.roleMarathi}</p>
                <p className="text-xs text-muted-foreground">{t.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Infrastructure */}
      <section className="py-12 md:py-16 bg-background">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-10">
            <p className="text-xs tracking-[0.3em] uppercase text-accent font-medium mb-2">INFRASTRUCTURE</p>
            <h2 className="font-heading text-2xl md:text-3xl font-bold tracking-tight">Our Facilities</h2>
            <p className="text-sm text-muted-foreground mt-2">आमच्या सुविधा</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="aspect-video rounded-md overflow-hidden">
              <img src="https://images.pexels.com/photos/18502968/pexels-photo-18502968.jpeg?auto=compress&w=600" alt="Running Track" className="w-full h-full object-cover" />
            </div>
            <div className="aspect-video rounded-md overflow-hidden">
              <img src="https://images.unsplash.com/photo-1758270704384-9df36d94a29d?w=600&q=80" alt="Classroom" className="w-full h-full object-cover" />
            </div>
            <div className="aspect-video rounded-md overflow-hidden">
              <img src="https://images.unsplash.com/photo-1737735509071-fa5c5f8a6e99?w=600&q=80" alt="Students" className="w-full h-full object-cover" />
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            {[
              { icon: Dumbbell, label: "Outdoor PT Ground" },
              { icon: BookOpen, label: "AC Classrooms" },
              { icon: Target, label: "Mock Test Center" },
              { icon: MapPin, label: "Central Location" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 p-4 bg-muted/50 rounded-md">
                <Icon className="w-5 h-5 text-accent shrink-0" />
                <span className="text-sm font-medium">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
