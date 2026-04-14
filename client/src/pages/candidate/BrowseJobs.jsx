import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import client from "../../api/client";
import { Badge } from "@/components/ui/badge.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import { LoadingLine, PageShell } from "@/components/PageShell.jsx";

function formatEmployment(t) {
  return String(t || "").replace(/_/g, " ");
}

export default function BrowseJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [aiMessage, setAiMessage] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const { data } = await client.get("/candidate/match-jobs");
        setJobs(data.jobs || []);
        setAiMessage(data.ai_message || "");
      } catch (e) {
        setError(e.response?.data?.error || "Failed to load jobs");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const recommendedJobs = jobs.filter(j => j.match_score != null && j.match_score >= 60);
  const allJobs = jobs;

  if (loading) {
    return (
      <PageShell title="Open jobs" description="Roles you can apply to today.">
        <LoadingLine message="Loading open roles and match scores…" />
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Open jobs"
      description="Recommended jobs appear at the top based on your profile and resume. All open positions are listed below."
    >
      {error && (
        <p
          className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-2 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}

      {aiMessage && (
        <p className="rounded-lg border border-border/80 bg-secondary/40 px-4 py-2 text-sm text-muted-foreground">
          {aiMessage}
        </p>
      )}

      {!jobs.length ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No open listings right now. Check back soon.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {recommendedJobs.length > 0 && (
            <div>
              <h2 className="mb-4 text-xl font-semibold text-foreground">
                Recommended for you
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {recommendedJobs.map((j) => (
                  <Link
                    key={j.id}
                    to={`/c/jobs/${j.id}`}
                    className="group block no-underline hover:no-underline"
                  >
                    <Card className="h-full border-border/80 transition-colors group-hover:border-primary/40 group-hover:bg-card/90">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle className="text-lg leading-snug group-hover:text-primary">
                            {j.title}
                          </CardTitle>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            {j.match_score != null && (
                              <Badge
                                variant={j.match_score >= 70 ? "success" : "secondary"}
                                className="tabular-nums"
                              >
                                {j.match_score}% match
                              </Badge>
                            )}
                            <Badge variant="outline" className="capitalize">
                              {formatEmployment(j.employment_type)}
                            </Badge>
                          </div>
                        </div>
                        <CardDescription className="line-clamp-2">{j.org_name}</CardDescription>
                        {j.match_reason && (
                          <p className="text-xs leading-snug text-muted-foreground line-clamp-3">
                            {j.match_reason}
                          </p>
                        )}
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">
                          {j.location || "Remote / location TBD"}
                        </p>
                        <p className="mt-3 text-xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                          View role →
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div>
            <h2 className="mb-4 text-xl font-semibold text-foreground">
              All open jobs
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {allJobs.map((j) => (
                <Link
                  key={j.id}
                  to={`/c/jobs/${j.id}`}
                  className="group block no-underline hover:no-underline"
                >
                  <Card className="h-full border-border/80 transition-colors group-hover:border-primary/40 group-hover:bg-card/90">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-lg leading-snug group-hover:text-primary">
                          {j.title}
                        </CardTitle>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          {j.match_score != null && (
                            <Badge
                              variant={j.match_score >= 70 ? "success" : "secondary"}
                              className="tabular-nums"
                            >
                              {j.match_score}% match
                            </Badge>
                          )}
                          <Badge variant="outline" className="capitalize">
                            {formatEmployment(j.employment_type)}
                          </Badge>
                        </div>
                      </div>
                      <CardDescription className="line-clamp-2">{j.org_name}</CardDescription>
                      {j.match_reason && (
                        <p className="text-xs leading-snug text-muted-foreground line-clamp-3">
                          {j.match_reason}
                        </p>
                      )}
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">
                        {j.location || "Remote / location TBD"}
                      </p>
                      <p className="mt-3 text-xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                        View role →
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
}
