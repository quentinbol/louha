import { Mail, MapPin, Phone, User } from "lucide-react";
import type { Client } from "@/lib/api/types";

/** Address and ways to reach the client, on one wrapping line. */
export function ContactStrip({ client }: { client: Client }) {
  const city = [client.postalCode, client.city].filter(Boolean).join(" ");
  const items = [
    {
      icon: MapPin,
      empty: "Adresse non renseignée",
      value: [client.address, city].filter(Boolean).join(", "),
    },
    { icon: User, empty: "Contact non renseigné", value: client.contactName },
    {
      icon: Phone,
      empty: "Téléphone non renseigné",
      value: client.phone,
      href: client.phone && `tel:${client.phone.replace(/[^\d+]/g, "")}`,
    },
    {
      icon: Mail,
      empty: "Email non renseigné",
      value: client.email,
      href: client.email && `mailto:${client.email}`,
    },
  ];

  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-2 border-t bg-muted/50 px-5 py-3 text-sm">
      {items.map(({ icon: Icon, empty, value, href }) => (
        <li key={empty} className="flex min-w-0 items-center gap-2">
          <Icon className="size-4 shrink-0 text-muted-foreground" />
          {!value ? (
            <span className="text-muted-foreground">{empty}</span>
          ) : href ? (
            <a href={href} className="break-all hover:text-primary hover:underline">
              {value}
            </a>
          ) : (
            <span className="min-w-0 break-words">{value}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
