import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import client from "../../api/client";
import { useAuth } from "../../context/AuthContext.jsx";
import { needsOnboarding } from "../../lib/authRedirect.js";
import { Button } from "@/components/ui/button.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";

export default function RecruiterHome() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [org, setOrg] = useState(null);
  const [needsOrg, setNeedsOrg] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && needsOnboarding(user)) {
      nav("/r/onboarding", { replace: true });
    }
  }, [user, nav]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [jobsRes, orgRes] = await Promise.all([
          client.get("/jobs"),
          client.get("/orgs/mine"),
        ]);
        setJobs(jobsRes.data.jobs || []);
        setNeedsOrg(!!jobsRes.data.needsOrganization);
        setOrg(orgRes.data.organization);
      } catch {
        setJobs([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const stats = useMemo(() => {
    let open = 0;
    let draft = 0;
    let closed = 0;
    let apps = 0;
    for (const j of jobs) {
      if (j.status === "open") open += 1;
      else if (j.status === "draft") draft += 1;
      else closed += 1;
      apps += Number(j.application_count) || 0;
    }
    return { open, draft, closed, apps, total: jobs.length };
  }, [jobs]);

  const topJobs = [...jobs]
    .sort(
      (a, b) =>
        (Number(b.application_count) || 0) - (Number(a.application_count) || 0)
    )
    .slice(0, 5);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading pipeline…</p>;
  }

  if (needsOrg || !org) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="border-l-4 border-violet-500/70 pl-4">
          <h1 className="text-2xl font-bold text-foreground">
            Register your organization
          </h1>
          <p className="text-muted-foreground">
            You need an organization before posting jobs.
          </p>
        </div>
        <Button asChild>
          <Link to="/r/onboarding" className="no-underline hover:no-underline">
            Complete setup
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col gap-2 border-l-4 border-violet-500/70 pl-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-violet-400">
          Recruiter command center
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {org.name}
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          {org.description?.trim() ||
            "Manage listings and applicants from one place. Open jobs attract candidates; drafts stay internal."}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-violet-500/25 bg-card/50">
          <CardHeader className="pb-2">
            <CardDescription>Live jobs</CardDescription>
            <CardTitle className="text-3xl tabular-nums text-emerald-400">
              {stats.open}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Visible to candidates
          </CardContent>
        </Card>
        <Card className="border-border/80 bg-card/50">
          <CardHeader className="pb-2">
            <CardDescription>Drafts</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{stats.draft}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Not yet published
          </CardContent>
        </Card>
        <Card className="border-border/80 bg-card/50">
          <CardHeader className="pb-2">
            <CardDescription>Closed</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{stats.closed}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Archived listings
          </CardContent>
        </Card>
        <Card className="border-border/80 bg-card/50">
          <CardHeader className="pb-2">
            <CardDescription>Total applications</CardDescription>
            <CardTitle className="text-3xl tabular-nums text-violet-300">
              {stats.apps}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Across {stats.total} job{stats.total === 1 ? "" : "s"}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/80 bg-card/50 lg:col-span-2">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
            <div>
              <CardTitle>Hiring pipeline</CardTitle>
              <CardDescription>Jobs with the most inbound applications</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/r/jobs" className="no-underline hover:no-underline">
                Manage jobs
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {!topJobs.length ? (
              <p className="text-sm text-muted-foreground">
                No jobs yet. Create your first role to start collecting applicants.
              </p>
            ) : (
              <ul className="space-y-2">
                {topJobs.map((j) => (
                  <li key={j.id}>
                    <Link
                      to={`/r/jobs/${j.id}/applications`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-secondary/30 px-3 py-3 no-underline transition-colors hover:border-violet-500/40 hover:bg-secondary/50"
                    >
                      <div>
                        <p className="font-medium text-foreground">{j.title}</p>
                        <p className="text-xs text-muted-foreground capitalize">
                          {j.status.replace("_", " ")} · {j.location || "Any location"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="tabular-nums">
                          {j.application_count ?? 0} applicants
                        </Badge>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="border-violet-500/25 bg-gradient-to-b from-card/80 to-violet-950/25">
          <CardHeader>
            <CardTitle>Next steps</CardTitle>
            <CardDescription>Keep momentum on hiring</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button className="w-full justify-start" asChild>
              <Link to="/r/jobs/new" className="no-underline hover:no-underline">
                Post a new job
              </Link>
            </Button>
            <Button variant="secondary" className="w-full justify-start" asChild>
              <Link to="/r/org" className="no-underline hover:no-underline">
                Organization settings
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link to="/r/jobs" className="no-underline hover:no-underline">
                All listings
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
