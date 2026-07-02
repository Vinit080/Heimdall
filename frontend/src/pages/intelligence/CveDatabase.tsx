import { useCveFeed } from '@/hooks/useIntel';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Bug, ShieldAlert } from 'lucide-react';
import type { CveEntry } from '@/hooks/useIntel';

export default function CveDatabase() {
  const { data: cves, isLoading, isError } = useCveFeed();

  const getCvssBadge = (score: number) => {
    if (score >= 9.0) return <Badge variant="destructive">{score.toFixed(1)}</Badge>;
    if (score >= 7.0) return <Badge className="bg-orange-500 hover:bg-orange-600">{score.toFixed(1)}</Badge>;
    if (score >= 4.0) return <Badge className="bg-yellow-500 hover:bg-yellow-600">{score.toFixed(1)}</Badge>;
    return <Badge className="bg-blue-500 hover:bg-blue-600">{score.toFixed(1)}</Badge>;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          Vulnerability Database
        </h2>
        <p className="text-muted-foreground mt-1">
          Recent Common Vulnerabilities and Exposures (CVEs) impacting global infrastructure.
        </p>
      </div>

      <div className="glass-panel rounded-md border border-border/50">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50 hover:bg-transparent">
              <TableHead className="w-[150px]">CVE ID</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Target Software</TableHead>
              <TableHead>CVSS Score</TableHead>
              <TableHead>Published Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-destructive">
                  <ShieldAlert className="h-6 w-6 mx-auto mb-2" />
                  Failed to load CVE database.
                </TableCell>
              </TableRow>
            ) : !cves || cves.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  No CVEs found.
                </TableCell>
              </TableRow>
            ) : (
              cves.map((cve: CveEntry) => (
                <TableRow key={cve.id} className="border-border/50 hover:bg-secondary/30 transition-colors">
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2 text-primary">
                      <Bug className="h-4 w-4" />
                      {cve.id}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm max-w-md truncate" title={cve.description}>
                    {cve.description}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {cve.software}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getCvssBadge(cve.cvss)}
                      <span className="text-xs font-semibold text-muted-foreground uppercase">{cve.severity}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(cve.published_date).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
