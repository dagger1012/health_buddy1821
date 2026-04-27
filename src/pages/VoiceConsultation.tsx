import { motion, AnimatePresence } from "framer-motion";
import { PhoneOff, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";
import VoiceOrb from "../components/VoiceOrb";
import LiveTranscript from "../components/LiveTranscript";
import MedicalReport from "../components/MedicalReport";
import { useAIConsultation } from "../hooks/useAIConsultation";
import { useAudioLevel } from "../hooks/useAudioLevel";

const VoiceConsultation = () => {
  const navigate = useNavigate();
  const {
    phase,
    orbStatus,
    transcriptLines,
    report,
    startConsultation,
    endConsultation,
    resetConsultation,
  } = useAIConsultation();

  // Mic level meter is active whenever a consultation is in progress
  const audioLevel = useAudioLevel(phase === "active");

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 md:p-10">
      <AnimatePresence mode="wait">
        {phase === "ready" && (
          <motion.div
            key="ready"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-8 text-center"
          >
            <VoiceOrb status="idle" onClick={startConsultation} />
            <div>
              <h1 className="text-2xl font-semibold text-foreground">Ready to Consult</h1>
              <p className="text-sm text-muted-foreground mt-2">Tap the orb to begin your consultation</p>
            </div>
          </motion.div>
        )}

        {phase === "active" && (
          <motion.div
            key="active"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full max-w-3xl flex flex-col items-center gap-8"
          >
            <VoiceOrb status={orbStatus} audioLevel={audioLevel} />
            <div className="w-full">
              <LiveTranscript lines={transcriptLines} isActive={orbStatus === "listening"} />
            </div>
            <div className="flex gap-3">
              <motion.button
                onClick={endConsultation}
                className="flex items-center gap-2 px-6 py-3 rounded-full bg-destructive/10 text-destructive border border-destructive/20 text-sm font-medium transition-all hover:bg-destructive/20"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <PhoneOff className="w-4 h-4" />
                End & Generate Report
              </motion.button>
            </div>
          </motion.div>
        )}

        {phase === "analyzing" && (
          <motion.div
            key="analyzing"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="flex flex-col items-center gap-6"
          >
            <VoiceOrb status="thinking" />
            <div className="text-center">
              <h2 className="text-lg font-medium text-foreground">Distilling Report</h2>
              <p className="text-sm text-muted-foreground mt-1">Analyzing symptoms and generating recommendations...</p>
            </div>
          </motion.div>
        )}

        {phase === "report" && report && (
          <motion.div
            key="report"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full max-w-2xl"
          >
            <MedicalReport report={report} />
            <div className="flex justify-center gap-3 mt-6">
              <motion.button
                onClick={resetConsultation}
                className="flex items-center gap-2 px-5 py-2.5 rounded-full glass-panel-hover text-sm font-medium text-foreground"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                New Consultation
              </motion.button>
              <motion.button
                onClick={() => navigate("/")}
                className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-sm font-medium"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <FileText className="w-4 h-4" />
                Dashboard
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VoiceConsultation;
