import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Branch } from "@/lib/api/types";

export type BranchFilterValue = Branch | "all";

interface BranchFilterProps {
  value: BranchFilterValue;
  onChange: (value: BranchFilterValue) => void;
}

export function BranchFilter({ value, onChange }: BranchFilterProps) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as BranchFilterValue)}>
      <TabsList>
        <TabsTrigger value="all">Tous</TabsTrigger>
        <TabsTrigger value="paris">Paris</TabsTrigger>
        <TabsTrigger value="lyon">Lyon</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
