import { useEffect, useState } from "react";
import client from "../../api/client";
import { Button } from "@/components/ui/button.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import { LoadingLine, PageShell } from "@/components/PageShell.jsx";

function isFinalStatus(status) {
  return status === "accepted" || status === "rejected";
}

export default function RecruiterApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [updating, setUpdating] = useState(null);

  async function loadApplications() {
    setLoading(true);
    setError("");
    try {
      const { data } = await client.get("/recruiter/applications");
      setApplications(data.applications || []);
    } catch (e) {
      setError(e.response?.data?.error || "Failed to load applications");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();
  }, []);

  async function setStatus(applicationId, status) {
    setUpdating(applicationId);
    try {
      await client.patch(`/recruiter/applications/${applicationId}`, { status });
      await loadApplications();
    } catch (e) {
      setError(e.response?.data?.error || "Update failed");
    } finally {
      setUpdating(null);
    }
  }

  if (loading) {
    return (
      <PageShell title="Applications" backTo="/r" backLabel="Dashboard">
        <LoadingLine message="Loading applications…" />
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Applications"
      description="Applicants are shown with a minimal summary. Click one to expand details and take action."
      backTo="/r"
      backLabel="Dashboard"
    >
      {error && (
        <p
          className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-2 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}

      {!applications.length ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No applications found yet. Candidates will appear here once they apply.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => {
            const expanded = expandedId === app.id;
            return (
              <Card
                key={app.id}
                className="border-border/80 transition-shadow hover:shadow-lg"
              >
                <button
                  type="button"
                  className="w-full text-left"
                  onClick={() => setExpandedId(expanded ? null : app.id)}
                >
                  <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-lg">{app.full_name || app.candidate_email}</CardTitle>
                        <Badge variant="outline" className="capitalize">
                          {app.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {app.headline || app.skills || "Candidate summary not available."}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Job: {app.job_title || "Unknown"} · {app.job_location || "Any location"}
                      </p>
                    </div>
                    <div className="flex flex-col items-start gap-2 sm:items-end">
                      {app.match_score != null && (
                        <Badge variant={app.match_score >= 70 ? "success" : "secondary"}>
                          {app.match_score}% fit
                        </Badge>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Applied {new Date(app.applied_at).toLocaleDateString()}
                      </p>
                      <span className="text-xs text-primary">
                        {expanded ? "Hide details" : "View details"}
                      </span>
                    </div>
                  </CardHeader>
                </button>

                {expanded && (
                  <CardContent className="space-y-4 border-t border-border/60 pt-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-sm font-medium text-foreground">Skills</p>
                        <p className="mt-1 text-sm text-muted-foreground">{app.skills || "—"}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">Location</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {app.profile_location || "—"}
                        </p>
                      </div>
                    </div>

                    {app.bio && (
                      <div>
                        <p className="text-sm font-medium text-foreground">About candidate</p>
                        <p className="mt-1 text-sm text-muted-foreground whitespace-pre-wrap">
                          {app.bio}
                        </p>
                      </div>
                    )}

                    {app.cover_letter && (
                      <div>
                        <p className="text-sm font-medium text-foreground">Cover letter</p>
                        <p className="mt-1 text-sm text-muted-foreground whitespace-pre-wrap">
                          {app.cover_letter}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={updating === app.id || isFinalStatus(app.status)}
                        onClick={() => setStatus(app.id, "shortlisted")}
                      >
                        Shortlist
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={updating === app.id || isFinalStatus(app.status)}
                        onClick={() => setStatus(app.id, "accepted")}
                      >
                        Accept
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={updating === app.id || isFinalStatus(app.status)}
                        onClick={() => setStatus(app.id, "rejected")}
                      >
                        Reject
                      </Button>
                      {isFinalStatus(app.status) && (
                        <p className="text-sm text-muted-foreground mt-2">
                          Final decision: {app.status}.
                        </p>
                      )}
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
