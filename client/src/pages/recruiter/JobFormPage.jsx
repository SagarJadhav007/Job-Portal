import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import client from "../../api/client";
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
import { SelectNative } from "@/components/ui/select-native.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";
import { LoadingLine, PageShell } from "@/components/PageShell.jsx";

export default function JobFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const nav = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [employment_type, setEmploymentType] = useState("full_time");
  const [salary_min, setSalaryMin] = useState("");
  const [salary_max, setSalaryMax] = useState("");
  const [status, setStatus] = useState("open");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(isEdit);

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const { data } = await client.get("/jobs");
        const job = (data.jobs || []).find((j) => j.id === id);
        if (!job) {
          setError("Job not found");
          return;
        }
        setTitle(job.title);
        setDescription(job.description || "");
        setLocation(job.location || "");
        setEmploymentType(job.employment_type || "full_time");
        setSalaryMin(job.salary_min != null ? String(job.salary_min) : "");
        setSalaryMax(job.salary_max != null ? String(job.salary_max) : "");
        setRequiredSkills(job.required_skills || "");
        setStatus(job.status || "open");
      } catch (e) {
        setError(e.response?.data?.error || "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    const payload = {
      title,
      description,
      location,
      employment_type,
      salary_min: salary_min === "" ? null : Number(salary_min),
      salary_max: salary_max === "" ? null : Number(salary_max),
      required_skills: requiredSkills,
      status,
    };
    try {
      if (isEdit) {
        await client.patch(`/jobs/${id}`, payload);
      } else {
        await client.post("/jobs", payload);
      }
      nav("/r/jobs");
    } catch (e) {
      setError(e.response?.data?.error || "Save failed");
    }
  }

  if (loading) {
    return (
      <PageShell title={isEdit ? "Edit job" : "Post a job"} backTo="/r/jobs" backLabel="Jobs">
        <LoadingLine />
      </PageShell>
    );
  }

  return (
    <PageShell
      title={isEdit ? "Edit job" : "Post a job"}
      description="Open listings are visible to candidates unless a hire is already accepted for this role."
      backTo="/r/jobs"
      backLabel="Jobs"
    >
      <Card className="max-w-2xl border-border/80">
        <CardHeader>
          <CardTitle className="text-lg">Job details</CardTitle>
          <CardDescription>Required fields are marked in the form.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={onSubmit}>
            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                rows={8}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Responsibilities, requirements, team, benefits…"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City or Remote"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="required_skills">Required skills</Label>
              <Textarea
                id="required_skills"
                rows={2}
                value={requiredSkills}
                onChange={(e) => setRequiredSkills(e.target.value)}
                placeholder="List required skills separated by commas: React, PostgreSQL, leadership"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="et">Employment type</Label>
              <SelectNative
                id="et"
                value={employment_type}
                onChange={(e) => setEmploymentType(e.target.value)}
              >
                <option value="full_time">Full time</option>
                <option value="part_time">Part time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </SelectNative>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="smin">Salary min (optional)</Label>
                <Input
                  id="smin"
                  type="number"
                  min={0}
                  value={salary_min}
                  onChange={(e) => setSalaryMin(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="smax">Salary max (optional)</Label>
                <Input
                  id="smax"
                  type="number"
                  min={0}
                  value={salary_max}
                  onChange={(e) => setSalaryMax(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Listing status</Label>
              <SelectNative id="status" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="open">Open (visible to candidates if no hire accepted)</option>
                <option value="draft">Draft</option>
                <option value="closed">Closed</option>
              </SelectNative>
            </div>
            <Button type="submit">{isEdit ? "Save changes" : "Publish job"}</Button>
          </form>
        </CardContent>
      </Card>
    </PageShell>
  );
}
