import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { DocumentSearchResult } from "@/server/domain/document";

export function SearchBox({
  query,
  results,
}: {
  query: string;
  results: DocumentSearchResult[];
}) {
  return (
    <div className="space-y-3">
      <form method="GET" className="flex gap-2">
        <Input
          name="q"
          defaultValue={query}
          placeholder="Search your documents…"
          className="max-w-sm"
        />
        <Button type="submit" variant="outline">
          <Search className="size-4" />
          Search
        </Button>
      </form>
      {query && (
        <div className="space-y-2">
          {results.length === 0 ? (
            <p className="text-sm text-muted-foreground">No matches for &quot;{query}&quot;.</p>
          ) : (
            results.map((result) => (
              <Card key={result.id}>
                <CardContent className="py-3">
                  <div className="font-medium">{result.title}</div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {result.snippetParts.map((part, index) =>
                      part.highlighted ? (
                        <strong key={index} className="font-semibold text-foreground">
                          {part.text}
                        </strong>
                      ) : (
                        <span key={index}>{part.text}</span>
                      ),
                    )}
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}
