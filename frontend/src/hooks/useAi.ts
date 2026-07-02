import { useMutation } from '@tanstack/react-query';
import api from '@/services/api';

export interface AiAnalysisResult {
  threat_level: 'Safe' | 'Suspicious' | 'Malicious';
  confidence: number;
  analysis_summary: string;
  extracted_iocs: { indicator: string; type: string }[];
}

export function useAnalyzePhishing() {
  return useMutation({
    mutationFn: async (emailText: string) => {
      const response = await api.post('/ai/analyze-phishing', { email_text: emailText });
      return response.data as AiAnalysisResult;
    },
  });
}
