import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Shield, Save } from "lucide-react";
import { toast } from "sonner";

export default function Settings() {
  const [settings, setSettings] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/settings").then(({ data }) => setSettings(data.data || {})).catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.patch("/settings", { settings });
      toast.success("Settings saved");
    } catch (err) { toast.error(err.response?.data?.detail || "Failed to save"); }
    setSaving(false);
  };

  const update = (key, value) => setSettings({ ...settings, [key]: value });

  return (
    <div data-testid="settings-page" className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Configuration</p>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Settings</h1>
        </div>
        <Button onClick={handleSave} disabled={saving} className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="save-settings-btn">
          <Save className="w-4 h-4 mr-1" /> {saving ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      {/* Institute Info */}
      <Card className="border border-border">
        <CardHeader className="pb-3"><CardTitle className="text-sm font-heading uppercase tracking-wider">Institute Information</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div><Label className="text-xs">Academy Name</Label><Input value={settings.app_name || ""} onChange={e => update("app_name", e.target.value)} data-testid="settings-app-name" /></div>
            <div><Label className="text-xs">Short Name</Label><Input value={settings.app_short_name || ""} onChange={e => update("app_short_name", e.target.value)} /></div>
            <div><Label className="text-xs">Phone</Label><Input value={settings.phone || ""} onChange={e => update("phone", e.target.value)} /></div>
            <div><Label className="text-xs">Email</Label><Input value={settings.contact_email || ""} onChange={e => update("contact_email", e.target.value)} /></div>
          </div>
          <div><Label className="text-xs">Address</Label><Input value={settings.address || ""} onChange={e => update("address", e.target.value)} /></div>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card className="border border-border">
        <CardHeader className="pb-3"><CardTitle className="text-sm font-heading uppercase tracking-wider">Appearance</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div><Label className="text-xs">Logo URL</Label><Input value={settings.logo_url || ""} onChange={e => update("logo_url", e.target.value)} placeholder="https://..." /></div>
            <div>
              <Label className="text-xs">Primary Color</Label>
              <div className="flex items-center gap-2 mt-1">
                <input type="color" value={settings.primary_color || "#1a2744"} onChange={e => update("primary_color", e.target.value)} className="w-10 h-9 rounded border border-border cursor-pointer" />
                <Input value={settings.primary_color || "#1a2744"} onChange={e => update("primary_color", e.target.value)} className="flex-1" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Social Media */}
      <Card className="border border-border">
        <CardHeader className="pb-3"><CardTitle className="text-sm font-heading uppercase tracking-wider">Social Media</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div><Label className="text-xs">Facebook URL</Label><Input value={settings.social_facebook || ""} onChange={e => update("social_facebook", e.target.value)} /></div>
            <div><Label className="text-xs">Instagram URL</Label><Input value={settings.social_instagram || ""} onChange={e => update("social_instagram", e.target.value)} /></div>
            <div><Label className="text-xs">YouTube URL</Label><Input value={settings.social_youtube || ""} onChange={e => update("social_youtube", e.target.value)} /></div>
            <div><Label className="text-xs">WhatsApp Number</Label><Input value={settings.social_whatsapp || ""} onChange={e => update("social_whatsapp", e.target.value)} placeholder="919876543210" /></div>
          </div>
        </CardContent>
      </Card>

      {/* Announcement */}
      <Card className="border border-border">
        <CardHeader className="pb-3"><CardTitle className="text-sm font-heading uppercase tracking-wider">Announcement Banner</CardTitle></CardHeader>
        <CardContent>
          <div><Label className="text-xs">Announcement Text (shown on public website)</Label><Input value={settings.announcement || ""} onChange={e => update("announcement", e.target.value)} placeholder="Admissions open for 2025 batch..." /></div>
        </CardContent>
      </Card>
    </div>
  );
}
