import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SearchForm({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <form
      action="/dashboard/search"
      method="get"
      role="search"
      className="flex flex-col gap-2 sm:flex-row"
    >
      <div className="flex-1">
        <Label htmlFor="search-query" className="sr-only">
          Search your vault
        </Label>
        <Input
          id="search-query"
          name="q"
          type="search"
          defaultValue={defaultValue}
          placeholder="Title, summary, or text inside a file"
          maxLength={120}
          autoComplete="off"
        />
      </div>
      <Button type="submit" variant="outline" className="gap-2">
        <Search aria-hidden="true" />
        Search
      </Button>
    </form>
  );
}
