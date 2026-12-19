import { X } from "lucide-react";
import { FilterSelect } from "@/components/common/filter-select";
import { SearchInput } from "@/components/common/search-input";
import { Button } from "@/components/ui/button";
import { BRANCH_LABEL, TIER_LABEL } from "@/lib/domain/contract";
import {
  type ClientFilters,
  DEFAULT_FILTERS,
  hasActiveFilters,
  SORT_LABEL,
  type SortKey,
} from "./client-filters";

interface ClientsToolbarProps {
  filters: ClientFilters;
  onChange: (change: Partial<ClientFilters>) => void;
}

export function ClientsToolbar({ filters, onChange }: ClientsToolbarProps) {
  return (
    <div className="flex flex-col gap-3 @5xl:flex-row @5xl:items-center">
      <SearchInput
        value={filters.search}
        onChange={(search) => onChange({ search })}
        placeholder="Nom, ville ou code client"
        className="sm:w-full @5xl:flex-1"
      />
      <div className="grid grid-cols-2 gap-3 @xl:flex @xl:flex-wrap">
        <FilterSelect
          label="Agence"
          value={filters.branch}
          options={BRANCH_LABEL}
          allLabel="Toutes agences"
          onChange={(branch) => onChange({ branch })}
        />
        <FilterSelect
          label="Formule"
          value={filters.tier}
          options={TIER_LABEL}
          allLabel="Toutes formules"
          onChange={(tier) => onChange({ tier })}
        />
        <FilterSelect<SortKey>
          label="Trier par"
          value={filters.sort}
          options={SORT_LABEL}
          onChange={(sort) => onChange({ sort: sort ?? DEFAULT_FILTERS.sort })}
        />
        {hasActiveFilters(filters) && (
          <Button variant="ghost" onClick={() => onChange(DEFAULT_FILTERS)}>
            <X />
            Réinitialiser
          </Button>
        )}
      </div>
    </div>
  );
}
