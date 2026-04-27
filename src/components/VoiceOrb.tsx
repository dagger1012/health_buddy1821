import { motion } from "framer-motion";

interface VoiceOrbProps {
  status: "idle" | "listening" | "thinking" | "speaking";
  onClick?: () => void;
  audioLevel?: number; // 0..1
}

const VoiceOrb = ({ status, onClick, audioLevel = 0 }: VoiceOrbProps) => {
  const getAnimationClass = () => {
    switch (status) {
      case "listening": return "animate-orb-listening";
      case "thinking": return "animate-orb-breathe";
      case "speaking": return "animate-orb-pulse";
      default: return "animate-orb-breathe";
    }
  };

  const getStatusLabel = () => {
    switch (status) {
      case "listening": return "Listening...";
      case "thinking": return "Analyzing...";
      case "speaking": return "Speaking...";
      default: return "Ready";
    }
  };

  const getOrbColors = () => {
    switch (status) {
      case "listening": return "from-primary via-primary/60 to-accent";
      case "thinking": return "from-accent via-primary/40 to-primary";
      case "speaking": return "from-primary via-accent/50 to-primary";
      default: return "from-primary/50 via-primary/30 to-accent/30";
    }
  };

  const isListening = status === "listening";
  // Scale boost from audio level (1.0 → ~1.15)
  const levelScale = isListening ? 1 + audioLevel * 0.15 : 1;
  // 12 bars around the orb
  const bars = Array.from({ length: 12 });

  return (
    <div className="flex flex-col items-center gap-8">
      <motion.button
        onClick={onClick}
        className="relative w-56 h-56 md:w-72 md:h-72 flex items-center justify-center cursor-pointer group"
        whileTap={{ scale: 0.96 }}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Outer glow rings */}
        <div className={`absolute inset-0 rounded-full bg-gradient-to-br ${getOrbColors()} opacity-20 blur-3xl ${getAnimationClass()}`} />
        <div className={`absolute inset-4 rounded-full bg-gradient-to-br ${getOrbColors()} opacity-30 blur-2xl animate-glow-ring`} />

        {/* Audio level reactive ring (radial bars) */}
        {isListening && (
          <div className="absolute inset-0 pointer-events-none">
            {bars.map((_, i) => {
              const angle = (i / bars.length) * 360;
              // Each bar reacts with phase variation for a more natural look
              const phase = Math.sin((i / bars.length) * Math.PI * 2);
              const reactive = Math.max(0.15, audioLevel * (0.7 + phase * 0.3));
              const heightPct = 6 + reactive * 18;
              return (
                <div
                  key={i}
                  className="absolute left-1/2 top-1/2 origin-bottom"
                  style={{
                    transform: `translate(-50%, -100%) rotate(${angle}deg) translateY(-46%)`,
                  }}
                >
                  <div
                    className="w-1 rounded-full bg-gradient-to-t from-primary/0 via-primary/60 to-accent transition-[height] duration-75"
                    style={{ height: `${heightPct * 4}px`, opacity: 0.4 + reactive * 0.6 }}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* Core orb */}
        <motion.div
          className={`relative w-40 h-40 md:w-52 md:h-52 rounded-full bg-gradient-to-br ${getOrbColors()} ${getAnimationClass()} shadow-[0_0_60px_hsl(186_100%_50%/0.3)]`}
          animate={{ scale: levelScale }}
          transition={{ type: "spring", stiffness: 220, damping: 18, mass: 0.4 }}
        >
          <div className="absolute inset-[2px] rounded-full bg-gradient-to-br from-background/40 via-transparent to-transparent" />
          <div className="absolute inset-0 rounded-full border border-primary/30" />
        </motion.div>

        {/* Inner highlight */}
        <div className="absolute w-20 h-20 md:w-24 md:h-24 rounded-full bg-primary/20 blur-xl" />
      </motion.button>

      <div className="flex flex-col items-center gap-2">
        <motion.p
          className="text-sm font-medium tracking-widest uppercase text-muted-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          {getStatusLabel()}
        </motion.p>
        {isListening && (
          <div className="w-32 h-1 rounded-full bg-muted/40 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-accent transition-[width] duration-75"
              style={{ width: `${Math.min(100, audioLevel * 100)}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default VoiceOrb;
