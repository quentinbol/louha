import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";

export interface Crumb {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  crumbs: Crumb[];
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}

/** Breadcrumb, title and actions at the top of every screen (the app has no top bar). */
export function PageHeader({ crumbs, title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <SidebarTrigger className="-ml-1.5 text-muted-foreground md:hidden" />
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="text-2xl leading-tight font-semibold tracking-[-0.02em] text-balance">
            {title}
          </h1>
          {description && (
            <p className="max-w-3xl text-sm leading-normal text-muted-foreground">{description}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
