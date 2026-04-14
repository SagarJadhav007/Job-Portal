import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { postAuthDestination } from "../lib/authRedirect.js";
import { Button } from "@/components/ui/button.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";

const features = [
  {
    title: "For candidates",
    desc: "Build a profile, upload resumes, apply to open roles, and track every application in one place.",
    accent: "text-teal-400",
  },
  {
    title: "For recruiters",
    desc: "Register your org, publish jobs, and move applicants through shortlist, reject, or accept with clarity.",
    accent: "text-violet-400",
  },
  {
    title: "Built for clarity",
    desc: "Simple statuses, resume access for hiring teams, and a focused workflow without the noise.",
    accent: "text-primary",
  },
];

export default function Landing() {
  const { user } = useAuth();
  const dash = user ? postAuthDestination(user) : null;

  return (
    <div className="min-h-screen bg-background">
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div
          className="absolute -left-1/4 top-0 h-[520px] w-[520px] rounded-full bg-primary/20 blur-[120px]"
          aria-hidden
        />
        <div
          className="absolute -right-1/4 top-32 h-[480px] w-[480px] rounded-full bg-violet-600/15 blur-[100px]"
          aria-hidden
        />
        <div
          className="absolute bottom-0 left-1/3 h-64 w-96 rounded-full bg-teal-600/10 blur-[80px]"
          aria-hidden
        />
      </div>

      <header className="border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            to="/"
            className="text-lg font-bold tracking-tight text-foreground no-underline hover:no-underline"
          >
            Job Portal
          </Link>
          <nav className="flex flex-wrap items-center gap-2 sm:gap-3">
            {user ? (
              <Button asChild>
                <Link to={dash} className="no-underline hover:no-underline">
                  {dash?.includes("onboarding") ? "Continue setup" : "Dashboard"}
                </Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link to="/login" className="no-underline hover:no-underline">
                    Log in
                  </Link>
                </Button>
                <Button asChild>
                  <Link to="/signup" className="no-underline hover:no-underline">
                    Sign up
                  </Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center animate-fade-in">
            <Badge variant="secondary" className="mb-6">
              Hiring, without the spreadsheet chaos
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl">
              The calm way to{" "}
              <span className="bg-gradient-to-r from-primary to-violet-400 bg-clip-text text-transparent">
                hire and get hired
              </span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground sm:text-xl">
              One portal for candidates and recruiters—profiles, resumes,
              job posts, and application status in a single, readable flow.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" asChild>
                <Link to="/signup" className="no-underline hover:no-underline">
                  Create free account
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/login" className="no-underline hover:no-underline">
                  I have an account
                </Link>
              </Button>
            </div>
          </div>

          <div className="mx-auto mt-20 grid max-w-5xl gap-6 sm:grid-cols-3">
            {features.map((f) => (
              <Card
                key={f.title}
                className="border-border/80 bg-card/40 backdrop-blur-sm transition-colors hover:border-border"
              >
                <CardHeader>
                  <CardTitle className={`text-base ${f.accent}`}>{f.title}</CardTitle>
                  <CardDescription className="text-sm leading-relaxed">
                    {f.desc}
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>

          <div className="mx-auto mt-16 max-w-3xl">
            <Card className="border-primary/30 bg-gradient-to-br from-card/80 to-secondary/30">
              <CardContent className="flex flex-col items-start gap-4 p-8 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-foreground">
                    Ready in minutes
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Sign up, complete a short role-specific setup, and start
                    browsing jobs or posting roles.
                  </p>
                </div>
                <Button asChild>
                  <Link to="/signup" className="no-underline hover:no-underline">
                    Get started
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </section>

        <footer className="border-t border-border/60 py-8 text-center text-sm text-muted-foreground">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            Job Portal — a focused hiring experience.
          </div>
        </footer>
      </main>
    </div>
  );
}
