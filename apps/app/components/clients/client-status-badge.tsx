import { Badge } from "@/components/ui/badge";
import { CLIENT_STATUS, type ClientStatus } from "@/lib/domain/client-status";

export function ClientStatusBadge({ status }: { status: ClientStatus }) {
  const { label, tone } = CLIENT_STATUS[status];
  return <Badge variant={tone}>{label}</Badge>;
}
