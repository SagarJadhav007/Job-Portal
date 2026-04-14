import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import client from "../../api/client";
import { Button } from "@/components/ui/button.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { LoadingLine, PageShell } from "@/components/PageShell.jsx";
export default function RecruiterJobs() {
  const [jobs, setJobs] = useState([]);
  const [needsOrg, setNeedsOrg] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const { data } = await client.get("/jobs");
      setJobs(data.jobs || []);
      setNeedsOrg(!!data.needsOrganization);
    } catch (e) {
      setError(e.response?.data?.error || "Failed to load jobs");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(id) {
    if (!confirm("Delete this job?")) return;
    try {
      await client.delete(`/jobs/${id}`);
      load();
    } catch (e) {
      setError(e.response?.data?.error || "Delete failed");
    }
  }

  if (loading) {
    return (
      <PageShell title="Jobs">
        <LoadingLine message="Loading jobs…" />
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Jobs"
      description="Create listings, track applicants, and manage status."
      actions={
        needsOrg ? (
          <Button type="button" disabled>
            Post new job
          </Button>
        ) : (
          <Button asChild>
            <Link to="/r/jobs/new" className="no-underline hover:no-underline">
              Post new job
            </Link>
          </Button>
        )
      }
    >
      {needsOrg && (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-200">
          Register your organization on the{" "}
          <Link to="/r/org" className="font-medium underline">
            Organization
          </Link>{" "}
          page before posting.
        </p>
      )}

      {error && (
        <p
          className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-2 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}

      {!jobs.length && !needsOrg ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No jobs yet. Post one to start receiving applications.
          </CardContent>
        </Card>
      ) : jobs.length ? (
        <Card className="overflow-hidden border-border/80 p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Applications</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => (
                  <tr
                    key={j.id}
                    className="border-b border-border/60 transition-colors hover:bg-secondary/20"
                  >
                    <td className="px-4 py-3 font-medium text-foreground">{j.title}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="capitalize">
                        {j.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground tabular-nums">
                      {j.application_count ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button variant="outline" size="sm" asChild>
                          <Link
                            to={`/r/jobs/${j.id}/applications`}
                            className="no-underline hover:no-underline"
                          >
                            Applicants
                          </Link>
                        </Button>
                        <Button variant="secondary" size="sm" asChild>
                          <Link
                            to={`/r/jobs/${j.id}/edit`}
                            className="no-underline hover:no-underline"
                          >
                            Edit
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => remove(j.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
    </PageShell>
  );
}
