import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import client from "../../api/client";
import { ApplicationStatusBadge } from "@/components/ApplicationStatusBadge.jsx";
import { Button } from "@/components/ui/button.jsx";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import { LoadingLine, PageShell } from "@/components/PageShell.jsx";

async function downloadResume(resumeId, filename) {
  const res = await client.get(`resumes/download/${resumeId}`, { responseType: "blob" });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "resume";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function isFinalStatus(status) {
  return status === "accepted" || status === "rejected";
}

export default function JobApplicationsPage() {
  const { jobId } = useParams();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [updating, setUpdating] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const { data } = await client.get(`/recruiter/applications/job/${jobId}`);
      setApplications(data.applications || []);
    } catch (e) {
      setError(e.response?.data?.error || "Failed to load applications");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [jobId]);

  async function setStatus(applicationId, status) {
    setUpdating(applicationId);
    setError("");
    try {
      await client.patch(`/recruiter/applications/${applicationId}`, { status });
      await load();
    } catch (e) {
      setError(e.response?.data?.error || "Update failed");
    } finally {
      setUpdating(null);
    }
  }

  if (loading) {
    return (
      <PageShell title="Applications" backTo="/r/jobs" backLabel="Jobs">
        <LoadingLine message="Loading applications…" />
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Applications"
      description="Applications are sorted by AI-driven fit when available. Shortlist the best candidates first."
      backTo="/r/jobs"
      backLabel="Jobs"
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
        <Card className="border-dashed border-border/80">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No applications yet for this job.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {applications.map((a) => {
            const expanded = expandedId === a.id;
            const locked = isFinalStatus(a.status);
            return (
              <Card key={a.id} className="border-border/80 transition-shadow hover:shadow-lg">
                <button
                  type="button"
                  className="w-full text-left"
                  onClick={() => setExpandedId(expanded ? null : a.id)}
                >
                  <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-lg">{a.full_name || a.candidate_email}</CardTitle>
                        <ApplicationStatusBadge status={a.status} />
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {a.headline || a.skills || "Candidate summary not available."}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Applied {new Date(a.applied_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-col items-start gap-2 sm:items-end">
                      {a.match_score != null && (
                        <Badge variant={a.match_score >= 70 ? "success" : "secondary"}>
                          {a.match_score}% fit
                        </Badge>
                      )}
                      <span className="text-xs text-primary">
                        {expanded ? "Hide details" : "View details"}
                      </span>
                    </div>
                  </CardHeader>
                </button>
                {expanded && (
                  <CardContent className="space-y-4 border-t border-border/60 pt-4">
                    <div className="grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <p className="font-medium text-foreground">Phone</p>
                        <p className="mt-1 text-muted-foreground">{a.phone || "—"}</p>
                      </div>
                      <div>
                        <p className="font-medium text-foreground">Location</p>
                        <p className="mt-1 text-muted-foreground">{a.profile_location || "—"}</p>
                      </div>
                      <div className="sm:col-span-2">
                        <p className="font-medium text-foreground">Skills</p>
                        <p className="mt-1 text-muted-foreground">{a.skills || "—"}</p>
                      </div>
                    </div>

                    {a.bio && (
                      <div>
                        <p className="text-sm font-medium text-foreground">Bio</p>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                          {a.bio}
                        </p>
                      </div>
                    )}
                    {a.cover_letter && (
                      <div>
                        <p className="text-sm font-medium text-foreground">Cover letter</p>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                          {a.cover_letter}
                        </p>
                      </div>
                    )}
                    {a.resume_id && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => downloadResume(a.resume_id, a.resume_name)}
                      >
                        Download resume ({a.resume_name})
                      </Button>
                    )}
                    <div className="flex flex-wrap gap-2 border-t border-border/60 pt-4">
                      {locked ? (
                        <p className="text-sm text-muted-foreground">
                          Decision is final for this candidate — status cannot be changed.
                        </p>
                      ) : (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            disabled={updating === a.id}
                            onClick={() => setStatus(a.id, "shortlisted")}
                          >
                            Shortlist
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={updating === a.id}
                            onClick={() => setStatus(a.id, "accepted")}
                          >
                            Accept
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            disabled={updating === a.id}
                            onClick={() => setStatus(a.id, "rejected")}
                          >
                            Reject
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={updating === a.id || a.status === "pending"}
                            onClick={() => setStatus(a.id, "pending")}
                          >
                            Mark pending
                          </Button>
                        </>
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
