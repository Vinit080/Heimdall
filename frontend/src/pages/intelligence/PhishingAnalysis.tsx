import { useState } from 'react';
import { useAnalyzePhishing } from '@/hooks/useAi';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Bot, Loader2, ShieldAlert, CheckCircle, AlertTriangle, ExternalLink } from 'lucide-react';

export default function PhishingAnalysis() {
  const [emailText, setEmailText] = useState('');
  const analyzeMutation = useAnalyzePhishing();

  const handleAnalyze = () => {
    if (!emailText.trim()) return;
    analyzeMutation.mutate(emailText);
  };

  const renderThreatBadge = (level: string) => {
    switch (level) {
      case 'Malicious':
        return <Badge variant="destructive" className="text-lg py-1 px-3"><ShieldAlert className="w-5 h-5 mr-2" /> MALICIOUS</Badge>;
      case 'Suspicious':
        return <Badge className="bg-yellow-500 hover:bg-yellow-600 text-lg py-1 px-3"><AlertTriangle className="w-5 h-5 mr-2" /> SUSPICIOUS</Badge>;
      case 'Safe':
        return <Badge className="bg-emerald-500 hover:bg-emerald-600 text-lg py-1 px-3"><CheckCircle className="w-5 h-5 mr-2" /> SAFE</Badge>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl mx-auto">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Bot className="h-8 w-8 text-indigo-500" />
          AI Phishing Analysis
        </h2>
        <p className="text-muted-foreground mt-1">
          Paste suspicious email content below. Our Gemini-powered AI heuristic engine will extract IoCs and analyze psychological threat vectors.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: Input */}
        <div className="space-y-4">
          <div className="glass-panel p-4 rounded-md border border-border/50 h-[500px] flex flex-col">
            <h3 className="font-semibold text-lg mb-2">Raw Email Sandbox</h3>
            <Textarea
              className="flex-1 resize-none bg-secondary/30 font-mono text-sm border-border"
              placeholder="Paste email headers and body here..."
              value={emailText}
              onChange={(e) => setEmailText(e.target.value)}
            />
            <div className="mt-4 flex justify-end">
              <Button 
                onClick={handleAnalyze} 
                disabled={analyzeMutation.isPending || !emailText.trim()}
                className={`w-full md:w-auto transition-all ${analyzeMutation.isPending ? 'bg-indigo-600 shadow-[0_0_15px_rgba(79,70,229,0.5)]' : 'bg-indigo-600 hover:bg-indigo-700'}`}
              >
                {analyzeMutation.isPending ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing Threat Vectors...</>
                ) : (
                  <><Bot className="mr-2 h-4 w-4" /> Analyze with AI</>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Right Column: Results */}
        <div className="space-y-4">
          <div className="glass-panel p-6 rounded-md border border-border/50 min-h-[500px] relative overflow-hidden">
            {!analyzeMutation.data && !analyzeMutation.isPending && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                <Bot className="h-16 w-16 mb-4 opacity-20" />
                <p>Awaiting payload for analysis...</p>
              </div>
            )}

            {analyzeMutation.isPending && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/50 backdrop-blur-sm z-10">
                <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mb-4" />
                <p className="text-indigo-400 font-mono animate-pulse">Running heuristic analysis...</p>
              </div>
            )}

            {analyzeMutation.data && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex justify-between items-start border-b border-border/50 pb-4">
                  <div className="space-y-1">
                    <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Threat Level</h3>
                    {renderThreatBadge(analyzeMutation.data.threat_level)}
                  </div>
                  <div className="text-right space-y-1">
                    <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">AI Confidence</h3>
                    <div className="text-2xl font-mono font-bold text-primary">
                      {analyzeMutation.data.confidence}%
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="font-semibold text-lg flex items-center gap-2">
                    <ShieldAlert className="h-5 w-5 text-indigo-400" />
                    Analysis Summary
                  </h3>
                  <div className="bg-secondary/20 p-4 rounded-md border border-indigo-500/20 text-sm leading-relaxed">
                    {analyzeMutation.data.analysis_summary}
                  </div>
                </div>

                {analyzeMutation.data.extracted_iocs.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                      <ExternalLink className="h-5 w-5 text-red-400" />
                      Extracted Indicators ({analyzeMutation.data.extracted_iocs.length})
                    </h3>
                    <Table className="border border-border/50 rounded-md overflow-hidden">
                      <TableHeader className="bg-secondary/50">
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead>Indicator</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {analyzeMutation.data.extracted_iocs.map((ioc, idx) => (
                          <TableRow key={idx} className="border-border/50">
                            <TableCell>
                              <Badge variant="outline" className="font-mono text-xs">
                                {ioc.type}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-sm text-red-400 break-all">
                              {ioc.indicator}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
