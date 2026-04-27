import { useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { TranscriptLine } from "@/components/LiveTranscript";
import type { MedicalReportData } from "@/components/MedicalReport";
import { ensureProfileExists, fetchHeartRateContext, findEmergencyAssistance, saveConsultation } from "@/lib/consultation-data";

type OrbStatus = "idle" | "listening" | "thinking" | "speaking";
type ConsultationPhase = "ready" | "active" | "analyzing" | "report";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export function useAIConsultation() {
  const [phase, setPhase] = useState<ConsultationPhase>("ready");
  const [orbStatus, setOrbStatus] = useState<OrbStatus>("idle");
  const [transcriptLines, setTranscriptLines] = useState<TranscriptLine[]>([]);
  const [report, setReport] = useState<MedicalReportData | null>(null);
  const chatHistory = useRef<ChatMessage[]>([]);
  const transcriptRef = useRef<TranscriptLine[]>([]);
  const recognitionRef = useRef<any>(null);
  const isProcessing = useRef(false);

  const addTranscriptLine = useCallback((speaker: "user" | "ai", text: string) => {
    const nextLine = { id: `${Date.now()}-${Math.random()}`, speaker, text, timestamp: new Date() };
    transcriptRef.current = [...transcriptRef.current, nextLine];
    setTranscriptLines((prev) => [...prev, nextLine]);
  }, []);

  const getAIResponse = useCallback(async (userText: string) => {
    chatHistory.current.push({ role: "user", content: userText });
    setOrbStatus("thinking");

    try {
      const { data, error } = await supabase.functions.invoke("medical-consult", {
        body: { messages: chatHistory.current, action: "chat" },
      });

      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        setOrbStatus("idle");
        return;
      }

      const aiText = data.response;
      chatHistory.current.push({ role: "assistant", content: aiText });
      addTranscriptLine("ai", aiText);
      setOrbStatus("speaking");

      // Estimate read time from text length (~14 chars/sec, min 1.2s, max 4s)
      const readDelay = Math.min(4000, Math.max(1200, aiText.length * 70));
      setTimeout(() => {
        if (isProcessing.current) return;
        setOrbStatus("listening");
        startListening();
      }, readDelay);
    } catch (e) {
      console.error("AI response error:", e);
      toast.error("Failed to get AI response. Please try again.");
      setOrbStatus("idle");
    }
  }, [addTranscriptLine]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null;
    }
  }, []);

  const startListening = useCallback(() => {
    if (isProcessing.current) return;

    // Stop any existing recognition first
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null;
    }

    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      toast.error("Speech recognition not supported. Please use Chrome or Edge.");
      setOrbStatus("idle");
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.maxAlternatives = 1;

    let pendingTranscript = "";
    let silenceTimer: ReturnType<typeof setTimeout> | null = null;
    let lastProcessedIndex = 0;

    const clearSilenceTimer = () => {
      if (silenceTimer) {
        clearTimeout(silenceTimer);
        silenceTimer = null;
      }
    };

    const submitPending = () => {
      const text = pendingTranscript.trim();
      if (!text || isProcessing.current) return;
      pendingTranscript = "";
      isProcessing.current = true;
      // Pause recognition while AI processes; we'll restart in getAIResponse
      try { recognition.stop(); } catch {}
      addTranscriptLine("user", text);
      getAIResponse(text).finally(() => {
        isProcessing.current = false;
      });
    };

    const startSilenceTimer = () => {
      clearSilenceTimer();
      // 1.2s of silence after speech feels natural without cutting people off
      silenceTimer = setTimeout(submitPending, 1200);
    };

    recognition.onresult = (event: any) => {
      let gotFinal = false;
      let gotInterim = false;

      // Only process results we haven't seen yet to avoid duplication
      for (let i = lastProcessedIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0].transcript;
        if (result.isFinal) {
          pendingTranscript += (pendingTranscript ? " " : "") + transcript.trim();
          lastProcessedIndex = i + 1;
          gotFinal = true;
        } else {
          gotInterim = true;
        }
      }

      // Reset silence timer on any speech activity (interim or final)
      if (gotFinal || gotInterim) {
        startSilenceTimer();
      }
    };

    recognition.onerror = (event: any) => {
      console.warn("Speech recognition error:", event.error);
      // Ignore "no-speech" / "aborted" — onend will handle restart
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        toast.error("Microphone access denied. Please allow mic permissions.");
        clearSilenceTimer();
        setOrbStatus("idle");
      }
    };

    recognition.onend = () => {
      // If we have unsubmitted speech, submit it now
      if (pendingTranscript.trim() && !isProcessing.current) {
        clearSilenceTimer();
        submitPending();
        return;
      }
      clearSilenceTimer();
      // Auto-restart if recognition ended unexpectedly while we should be listening
      if (!isProcessing.current && recognitionRef.current === recognition) {
        recognitionRef.current = null;
        setTimeout(() => {
          if (!isProcessing.current) startListening();
        }, 200);
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
      setOrbStatus("listening");
    } catch (e) {
      console.warn("Failed to start recognition:", e);
      setTimeout(() => {
        if (!isProcessing.current) startListening();
      }, 500);
    }
  }, [addTranscriptLine, getAIResponse]);

  const startConsultation = useCallback(() => {
    setPhase("active");
    setTranscriptLines([]);
    transcriptRef.current = [];
    chatHistory.current = [];
    isProcessing.current = false;

    const greeting = "Hello, I'm Aura, your medical assistant. Please describe your symptoms and I'll help analyze them.";
    chatHistory.current.push({ role: "assistant", content: greeting });
    addTranscriptLine("ai", greeting);

    setTimeout(() => {
      startListening();
    }, 2000);
  }, [addTranscriptLine, startListening]);

  const endConsultation = useCallback(async () => {
    isProcessing.current = true;
    stopListening();
    setPhase("analyzing");
    setOrbStatus("thinking");

    try {
      await ensureProfileExists();
      const heartRateContext = await fetchHeartRateContext();

      const { data, error } = await supabase.functions.invoke("medical-consult", {
        body: {
          messages: chatHistory.current,
          action: "generate_report",
          heartRateContext,
        },
      });

      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        setPhase("active");
        setOrbStatus("idle");
        isProcessing.current = false;
        return;
      }

      const reportData = data.report;
      const nextReport: MedicalReportData = {
        id: `rpt-${Date.now()}`,
        date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
        complaints: reportData.complaints,
        duration: reportData.duration,
        severity: reportData.severity,
        recommendations: reportData.recommendations,
        suggestedSpecialists: reportData.suggestedSpecialists,
        notes: reportData.notes,
        heartRateLatest: heartRateContext.latestBpm,
        heartRateAvg: heartRateContext.averageBpm,
        emergencyAssistance: null,
      };

      if (nextReport.severity === "severe") {
        try {
          nextReport.emergencyAssistance = await findEmergencyAssistance();
        } catch {
          nextReport.emergencyAssistance = null;
          toast.warning("Unable to fetch live location for emergency directions.");
        }
      }

      setReport(nextReport);
      await saveConsultation(nextReport, transcriptRef.current);
      setPhase("report");
      setOrbStatus("idle");
    } catch (e) {
      console.error("Report generation error:", e);
      toast.error("Failed to generate report. Please try again.");
      setPhase("active");
      setOrbStatus("idle");
    } finally {
      isProcessing.current = false;
    }
  }, []);

  const resetConsultation = useCallback(() => {
    setPhase("ready");
    setReport(null);
    setTranscriptLines([]);
    transcriptRef.current = [];
    chatHistory.current = [];
    isProcessing.current = false;
    setOrbStatus("idle");
  }, []);

  return {
    phase,
    orbStatus,
    transcriptLines,
    report,
    startConsultation,
    endConsultation,
    resetConsultation,
  };
}
