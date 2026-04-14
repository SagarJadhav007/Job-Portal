import { Badge } from "@/components/ui/badge.jsx";

const variantMap = {
  pending: "warning",
  shortlisted: "secondary",
  rejected: "destructive",
  accepted: "success",
};

export function ApplicationStatusBadge({ status }) {
  const v = variantMap[status] || "muted";
  return (
    <Badge variant={v} className="capitalize">
      {String(status || "").replace(/_/g, " ")}
    </Badge>
  );
}
