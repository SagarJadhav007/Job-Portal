import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import client from "../../api/client";
import { useAuth } from "../../context/AuthContext.jsx";
import { needsOnboarding } from "../../lib/authRedirect.js";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Label } from "@/components/ui/label.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import { Progress } from "@/components/ui/progress.jsx";

export default function RecruiterOnboarding() {
  const { user, refreshUser } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user && !needsOnboarding(user)) {
      nav("/r", { replace: true });
    }
  }, [user, nav]);

  async function onCreate(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await client.post("/orgs/", { name, description, website });
      await refreshUser();
      nav("/r", { replace: true });
    } catch (e) {
      setError(e.response?.data?.error || "Failed to register organization");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6 animate-fade-in">
      <div className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wider text-violet-400">
          Recruiter setup
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Register your organization
        </h1>
        <p className="text-sm text-muted-foreground">
          Job posts are tied to one organization per account. You can edit
          details anytime.
        </p>
        <Progress value={40} className="mt-4" />
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <Card className="border-violet-500/20 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle>Company</CardTitle>
          <CardDescription>
            Signed in as {user?.email}. Candidates will see this name on your
            listings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={onCreate}>
            <div className="space-y-2">
              <Label htmlFor="oname">Organization name</Label>
              <Input
                id="oname"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="odesc">Description</Label>
              <Textarea
                id="odesc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="oweb">Website</Label>
              <Input
                id="oweb"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://"
              />
            </div>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? "Saving…" : "Create organization & continue"}
            </Button>
            <Button variant="ghost" className="w-full" asChild>
              <Link to="/r/org">Use the full organization page</Link>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
