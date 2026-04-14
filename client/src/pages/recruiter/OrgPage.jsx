import { useEffect, useState } from "react";
import client from "../../api/client";
import { useAuth } from "../../context/AuthContext.jsx";
import { Button } from "@/components/ui/button.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Label } from "@/components/ui/label.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";
import { LoadingLine, PageShell } from "@/components/PageShell.jsx";

export default function OrgPage() {
  const { refreshUser } = useAuth();
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const { data } = await client.get("/orgs/mine");
      setOrg(data.organization);
      if (data.organization) {
        setName(data.organization.name);
        setDescription(data.organization.description || "");
        setWebsite(data.organization.website || "");
      }
    } catch (e) {
      setError(e.response?.data?.error || "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onCreate(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const { data } = await client.post("/orgs/", { name, description, website });
      setOrg(data.organization);
      await refreshUser();
    } catch (e) {
      setError(e.response?.data?.error || "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function onUpdate(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const { data } = await client.patch("/orgs/mine", { name, description, website });
      setOrg(data.organization);
      await refreshUser();
    } catch (e) {
      setError(e.response?.data?.error || "Failed to update");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <PageShell title="Organization">
        <LoadingLine message="Loading organization…" />
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Organization"
      description="One organization per recruiter account. Job posts are tied here."
    >
      {error && (
        <p
          className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-2 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}

      {!org ? (
        <Card className="max-w-xl border-violet-500/20">
          <CardHeader>
            <CardTitle>Register organization</CardTitle>
            <CardDescription>Candidates see this name on your job listings.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={onCreate}>
              <div className="space-y-2">
                <Label htmlFor="oname">Name</Label>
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
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Register organization"}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card className="max-w-xl border-border/80">
          <CardHeader>
            <CardTitle>{org.name}</CardTitle>
            <CardDescription>Update how your company appears to candidates.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={onUpdate}>
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="desc">Description</Label>
                <Textarea
                  id="desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="web">Website</Label>
                <Input id="web" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Update organization"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </PageShell>
  );
}
