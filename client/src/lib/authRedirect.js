/** @param {{ role: string; onboarding?: Record<string, boolean> } | null} user */
export function postAuthDestination(user) {
  if (!user) return "/";
  const o = user.onboarding;
  if (user.role === "recruiter" && o?.needs_organization) return "/r/onboarding";
  if (
    user.role === "candidate" &&
    (o?.needs_profile || o?.needs_resume)
  ) {
    return "/c/onboarding";
  }
  return user.role === "recruiter" ? "/r" : "/c";
}

/** True if candidate still needs profile or resume, or recruiter needs org */
export function needsOnboarding(user) {
  if (!user?.onboarding) return false;
  const o = user.onboarding;
  if (user.role === "recruiter") return !!o.needs_organization;
  if (user.role === "candidate")
    return !!(o.needs_profile || o.needs_resume);
  return false;
}
