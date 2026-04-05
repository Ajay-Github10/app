import { useState } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Phone, Mail, MapPin, Clock, CheckCircle } from "lucide-react";
import { toast } from "sonner";

export default function Contact() {
  const [form, setForm] = useState({ name: "", mobile: "", interested_course: "", source: "website", notes: "" });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.mobile) { toast.error("Name and mobile are required"); return; }
    setLoading(true);
    try {
      await api.post("/leads", form);
      setSubmitted(true);
      toast.success("Inquiry submitted successfully!");
    } catch { toast.error("Failed to submit. Please try again."); }
    setLoading(false);
  };

  return (
    <div data-testid="public-contact-page">
      {/* Header */}
      <section className="bg-navy-500 py-16">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-accent text-xs tracking-[0.3em] uppercase font-medium mb-2">GET IN TOUCH</p>
          <h1 className="font-heading text-3xl md:text-4xl font-black tracking-tighter text-white">Contact Us</h1>
          <p className="text-white/50 text-sm mt-2">आमच्याशी संपर्क साधा</p>
        </div>
      </section>

      <section className="py-12 md:py-16 bg-background">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Contact Info */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <h2 className="font-heading text-xl font-bold mb-4">Lakshya Defence Academy</h2>
                <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                  Visit us or reach out for any queries regarding admissions, courses, or training programs.
                  आमच्याकडे प्रवेश, अभ्यासक्रम किंवा प्रशिक्षण कार्यक्रमांबद्दल कोणत्याही प्रश्नांसाठी भेट द्या.
                </p>
              </div>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-md bg-accent/10"><MapPin className="w-4 h-4 text-accent" /></div>
                  <div><p className="text-sm font-medium">Address / पत्ता</p><p className="text-xs text-muted-foreground">Near Bus Stand, Station Road, Jalgaon, Maharashtra 425001</p></div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-md bg-accent/10"><Phone className="w-4 h-4 text-accent" /></div>
                  <div><p className="text-sm font-medium">Phone / फोन</p><p className="text-xs text-muted-foreground">+91 98765 43210</p></div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-md bg-accent/10"><Mail className="w-4 h-4 text-accent" /></div>
                  <div><p className="text-sm font-medium">Email / ईमेल</p><p className="text-xs text-muted-foreground">info@lakshyadefence.com</p></div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-md bg-accent/10"><Clock className="w-4 h-4 text-accent" /></div>
                  <div><p className="text-sm font-medium">Hours / वेळ</p><p className="text-xs text-muted-foreground">Mon-Sat: 6:00 AM - 8:00 PM<br />Sunday: 7:00 AM - 12:00 PM</p></div>
                </div>
              </div>

              {/* Map */}
              <div className="rounded-md overflow-hidden border border-border aspect-video">
                <iframe
                  title="Lakshya Defence Academy Location"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d29965.82959937684!2d75.54!3d21.00!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bd90f!2sJalgaon%2C+Maharashtra!5e0!3m2!1sen!2sin!4v1"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen=""
                  loading="lazy"
                />
              </div>
            </div>

            {/* Inquiry Form */}
            <div className="lg:col-span-7">
              <Card className="border border-border">
                <CardContent className="p-6 md:p-8">
                  {submitted ? (
                    <div className="text-center py-12" data-testid="inquiry-success">
                      <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                      <h3 className="font-heading text-xl font-bold mb-2">Thank You!</h3>
                      <p className="text-sm text-muted-foreground mb-1">Your inquiry has been submitted successfully.</p>
                      <p className="text-sm text-muted-foreground mb-6">तुमची चौकशी यशस्वीरित्या सबमिट केली गेली आहे.</p>
                      <p className="text-xs text-muted-foreground">Our team will contact you within 24 hours.</p>
                      <Button onClick={() => { setSubmitted(false); setForm({ name: "", mobile: "", interested_course: "", source: "website", notes: "" }); }} variant="outline" className="mt-4">
                        Submit Another Inquiry
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="mb-6">
                        <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium mb-1">INQUIRY FORM</p>
                        <h3 className="font-heading text-xl font-bold">Get In Touch / संपर्क साधा</h3>
                        <p className="text-xs text-muted-foreground mt-1">Fill the form below and our team will reach out to you.</p>
                      </div>
                      <form onSubmit={handleSubmit} className="space-y-4" data-testid="inquiry-form">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label className="text-xs">Full Name / पूर्ण नाव *</Label>
                            <Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required placeholder="Enter your name" data-testid="inquiry-name-input" />
                          </div>
                          <div>
                            <Label className="text-xs">Mobile Number / मोबाईल नंबर *</Label>
                            <Input value={form.mobile} onChange={e => setForm({...form, mobile: e.target.value})} required placeholder="+91 9876543210" data-testid="inquiry-mobile-input" />
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs">Interested Course / स्वारस्य असलेला अभ्यासक्रम</Label>
                          <Input value={form.interested_course} onChange={e => setForm({...form, interested_course: e.target.value})} placeholder="e.g. Army GD, Navy SSR, CISF..." />
                        </div>
                        <div>
                          <Label className="text-xs">Message / संदेश</Label>
                          <Textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} rows={4} placeholder="Tell us about yourself and your goals..." />
                        </div>
                        <Button type="submit" disabled={loading} className="w-full bg-accent text-accent-foreground hover:bg-accent/90 font-heading tracking-wider uppercase" data-testid="inquiry-submit-btn">
                          {loading ? "Submitting..." : "Submit Inquiry / चौकशी सबमिट करा"}
                        </Button>
                      </form>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
