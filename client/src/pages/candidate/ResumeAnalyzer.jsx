import { useEffect, useState } from "react";
import client from "../../api/client";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Progress } from "@/components/ui/progress.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { LoadingLine, PageShell } from "@/components/PageShell.jsx";

export default function ResumeAnalyzer() {
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadResumes();
  }, []);

  async function loadResumes() {
    try {
      const { data } = await client.get("/resumes");
      setResumes(data.resumes || []);
    } catch (e) {
      setError(e.response?.data?.error || "Failed to load resumes");
    } finally {
      setLoading(false);
    }
  }

  async function analyzeResume(resumeId) {
    setError("");
    setAnalyzing(true);
    setAnalysis(null);
    try {
      const { data } = await client.get(`/resumes/${resumeId}/ats-analyze`);
      setAnalysis(data.analysis);
      setSelectedResume(resumeId);
    } catch (e) {
      setError(e.response?.data?.error || "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  }

  if (loading) {
    return (
      <PageShell title="Resume Analyzer">
        <LoadingLine message="Loading resumes…" />
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Resume Analyzer"
      description="Analyze your resume for ATS compatibility, get scores, and receive improvement suggestions."
    >
      {error && (
        <p
          className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-2 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}

      {!resumes.length ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No resumes uploaded yet. Go to your{" "}
            <a href="/c/profile" className="text-primary underline">
              profile
            </a>{" "}
            to upload a resume first.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Select Resume</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {resumes.map((r) => (
                  <div
                    key={r.id}
                    className={`cursor-pointer rounded-lg border p-3 transition-colors ${
                      selectedResume === r.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                    onClick={() => analyzeResume(r.id)}
                  >
                    <p className="text-sm font-medium">{r.original_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(r.created_at).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2">
            {analyzing ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <LoadingLine message="Analyzing resume for ATS compatibility…" />
                </CardContent>
              </Card>
            ) : analysis ? (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      ATS Score
                      <Badge variant={analysis.ats_score >= 70 ? "success" : analysis.ats_score >= 50 ? "secondary" : "destructive"}>
                        {analysis.ats_score}/100
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Progress value={analysis.ats_score} className="mb-4" />
                    <p className="text-sm text-muted-foreground">
                      {analysis.ats_score >= 80
                        ? "Excellent! Your resume should perform well in most ATS systems."
                        : analysis.ats_score >= 60
                        ? "Good score. Some improvements could help with ATS compatibility."
                        : "Your resume needs significant improvements for better ATS performance."}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg text-green-700">Strengths</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {analysis.strengths.map((strength, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="text-green-600 mt-1">✓</span>
                          {strength}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg text-orange-700">Areas for Improvement</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {analysis.weaknesses.map((weakness, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="text-orange-600 mt-1">⚠</span>
                          {weakness}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg text-blue-700">Suggestions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {analysis.suggestions.map((suggestion, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="text-blue-600 mt-1">💡</span>
                          {suggestion}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card className="border-dashed">
                <CardContent className="py-12 text-center text-sm text-muted-foreground">
                  Select a resume from the left to analyze its ATS compatibility.
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </PageShell>
  );
}