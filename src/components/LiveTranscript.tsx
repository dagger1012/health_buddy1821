import { motion, AnimatePresence } from "framer-motion";

interface TranscriptLine {
  id: string;
  speaker: "user" | "ai";
  text: string;
  timestamp: Date;
}

interface LiveTranscriptProps {
  lines: TranscriptLine[];
  isActive: boolean;
}

const LiveTranscript = ({ lines, isActive }: LiveTranscriptProps) => {
  return (
    <div className="glass-panel p-6 max-h-80 overflow-y-auto">
      <div className="flex items-center gap-2 mb-4">
        <div className={`w-2 h-2 rounded-full ${isActive ? "bg-accent animate-pulse" : "bg-muted-foreground"}`} />
        <h3 className="text-xs font-medium tracking-widest uppercase text-muted-foreground">
          Live Transcript
        </h3>
      </div>

      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {lines.map((line) => (
            <motion.div
              key={line.id}
              initial={{ opacity: 0, filter: "blur(4px)", y: 10 }}
              animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="flex gap-3"
            >
              <span className={`text-xs font-medium tracking-wider uppercase mt-1 shrink-0 ${
                line.speaker === "user" ? "text-primary" : "text-accent"
              }`}>
                {line.speaker === "user" ? "You" : "Aura"}
              </span>
              <p className="text-sm text-foreground/90 leading-relaxed">
                {line.text}
              </p>
            </motion.div>
          ))}
        </AnimatePresence>

        {lines.length === 0 && (
          <p className="text-sm text-muted-foreground italic">
            Start speaking to begin transcription...
          </p>
        )}
      </div>
    </div>
  );
};

export default LiveTranscript;
export type { TranscriptLine };
