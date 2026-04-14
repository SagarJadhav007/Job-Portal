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

function countByStatus(apps) {
  const m = { pending: 0, shortlisted: 0, rejected: 0, accepted: 0 };
  for (const a of apps) {
    if (m[a.status] !== undefined) m[a.status] += 1;
  }
  return m;
}

export default function CandidateHome() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [applications, setApplications] = useState([]);
  const [openJobsCount, setOpenJobsCount] = useState(null);
  const [resumeCount, setResumeCount] = useState(0);
  const [profileName, setProfileName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && needsOnboarding(user)) {
      nav("/c/onboarding", { replace: true });
    }
  }, [user, nav]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [appsRes, jobsRes, profRes, resRes] = await Promise.all([
          client.get("/applications/mine"),
          client.get("/jobs/public"),
          client.get("/profile"),
          client.get("/resumes"),
        ]);
        setApplications(appsRes.data.applications || []);
        setOpenJobsCount((jobsRes.data.jobs || []).length);
        setProfileName(profRes.data.profile?.full_name || "");
        setResumeCount((resRes.data.resumes || []).length);
      } catch {
        setApplications([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const statusCounts = useMemo(() => countByStatus(applications), [applications]);
  const recent = applications.slice(0, 4);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading your dashboard…</p>;
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col gap-2 border-l-4 border-teal-500/70 pl-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-400/90">
          Candidate workspace
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Hi{profileName ? `, ${profileName.split(" ")[0]}` : ""}
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Track applications, keep your profile sharp, and explore{" "}
          {openJobsCount != null ? (
            <strong className="text-foreground">{openJobsCount} open roles</strong>
          ) : (
            "open roles"
          )}{" "}
          right now.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-teal-500/20 bg-card/50">
          <CardHeader className="pb-2">
            <CardDescription>Applications</CardDescription>
            <CardTitle className="text-3xl tabular-nums">
              {applications.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Total submitted
          </CardContent>
        </Card>
        <Card className="border-border/80 bg-card/50">
          <CardHeader className="pb-2">
            <CardDescription>In progress</CardDescription>
            <CardTitle className="text-3xl tabular-nums text-amber-400">
              {statusCounts.pending + statusCounts.shortlisted}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Pending + shortlisted
          </CardContent>
        </Card>
        <Card className="border-border/80 bg-card/50">
          <CardHeader className="pb-2">
            <CardDescription>Outcomes</CardDescription>
            <CardTitle className="text-3xl tabular-nums">
              <span className="text-emerald-400">{statusCounts.accepted}</span>
              <span className="text-muted-foreground"> / </span>
              <span className="text-destructive">{statusCounts.rejected}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Accepted · Rejected
          </CardContent>
        </Card>
        <Card className="border-border/80 bg-card/50">
          <CardHeader className="pb-2">
            <CardDescription>Resumes on file</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{resumeCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Upload more anytime
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/80 bg-card/50 lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recent activity</CardTitle>
              <CardDescription>Latest applications you&apos;ve sent</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/c/applications" className="no-underline hover:no-underline">
                View all
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {!recent.length ? (
              <p className="text-sm text-muted-foreground">
                No applications yet. Browse open jobs and send your first one.
              </p>
            ) : (
              <ul className="space-y-3">
                {recent.map((a) => (
                  <li
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-secondary/30 px-3 py-2"
                  >
                    <div>
                      <p className="font-medium text-foreground">{a.job_title}</p>
                      <p className="text-xs text-muted-foreground">{a.org_name}</p>
                    </div>
                    <Badge
                      variant={
                        a.status === "accepted"
                          ? "success"
                          : a.status === "rejected"
                            ? "destructive"
                            : "secondary"
                      }
                      className="capitalize"
                    >
                      {a.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="border-teal-500/25 bg-gradient-to-b from-card/80 to-teal-950/20">
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
            <CardDescription>Shortcuts for your search</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button className="w-full justify-start" asChild>
              <Link to="/c/jobs" className="no-underline hover:no-underline">
                Browse open jobs
              </Link>
            </Button>
            <Button variant="secondary" className="w-full justify-start" asChild>
              <Link to="/c/profile" className="no-underline hover:no-underline">
                Edit profile & resumes
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link
                to="/c/applications"
                className="no-underline hover:no-underline"
              >
                Application history
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
