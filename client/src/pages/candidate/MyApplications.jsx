import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import client from "../../api/client";
import { ApplicationStatusBadge } from "@/components/ApplicationStatusBadge.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import { LoadingLine, PageShell } from "@/components/PageShell.jsx";

export default function MyApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const { data } = await client.get("/applications/mine");
        setApplications(data.applications || []);
      } catch (e) {
        setError(e.response?.data?.error || "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <PageShell title="My applications">
        <LoadingLine message="Loading applications…" />
      </PageShell>
    );
  }

  return (
    <PageShell
      title="My applications"
      description="Track where you are in each hiring process."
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
          <CardContent className="py-12 text-center">
            <p className="text-sm text-muted-foreground">
              You haven&apos;t applied yet.{" "}
              <Link to="/c/jobs" className="font-medium text-primary hover:underline">
                Browse open jobs
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {applications.map((a) => (
            <Card key={a.id} className="border-border/80">
              <CardHeader className="flex flex-col gap-2 pb-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">
                    <Link
                      to={`/c/jobs/${a.job_id}`}
                      className="text-foreground hover:text-primary hover:underline"
                    >
                      {a.job_title}
                    </Link>
                  </CardTitle>
                  <CardDescription>{a.org_name}</CardDescription>
                </div>
                <ApplicationStatusBadge status={a.status} />
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span>Applied {new Date(a.applied_at).toLocaleDateString()}</span>
                {a.job_location && <span>{a.job_location}</span>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageShell>
  );
}
