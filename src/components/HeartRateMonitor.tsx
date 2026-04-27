import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Watch, Plus, Bluetooth, Smartphone, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";
import { getDeviceId } from "@/lib/consultation-data";

interface HeartRateEntry {
  id: string;
  bpm: number;
  timestamp: Date;
  source: "manual" | "device";
}

const HeartRateMonitor = () => {
  const [entries, setEntries] = useState<HeartRateEntry[]>([
    { id: "1", bpm: 72, timestamp: new Date(Date.now() - 3600000), source: "manual" },
    { id: "2", bpm: 68, timestamp: new Date(Date.now() - 7200000), source: "manual" },
    { id: "3", bpm: 85, timestamp: new Date(Date.now() - 10800000), source: "manual" },
  ]);
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualBpm, setManualBpm] = useState("");
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    const load = async () => {
      const deviceId = getDeviceId();
      const { data } = await (supabase as any)
        .from("vitals_samples")
        .select("id, bpm, recorded_at, source")
        .eq("device_id", deviceId)
        .order("recorded_at", { ascending: false })
        .limit(50);

      if (data?.length) {
        setEntries(
          data.map((row: any) => ({
            id: row.id,
            bpm: row.bpm,
            timestamp: new Date(row.recorded_at),
            source: row.source === "device" ? "device" : "manual",
          })),
        );
      }
    };
    load();
  }, []);

  const persistSample = async (bpm: number, source: "manual" | "device") => {
    const deviceId = getDeviceId();
    const { error } = await (supabase as any).from("vitals_samples").insert({ bpm, source, device_id: deviceId });
    if (error) console.error("Failed to save vitals:", error);
  };

  const latestBpm = entries[0]?.bpm || 0;
  const avgBpm = entries.length > 0 ? Math.round(entries.reduce((a, b) => a + b.bpm, 0) / entries.length) : 0;
  const prevBpm = entries[1]?.bpm;
  const trend = prevBpm ? latestBpm - prevBpm : 0;

  const getBpmStatus = (bpm: number) => {
    if (bpm < 60) return { label: "Low", color: "text-[hsl(210_80%_60%)]" };
    if (bpm <= 100) return { label: "Normal", color: "text-accent" };
    return { label: "Elevated", color: "text-destructive" };
  };

  const status = getBpmStatus(latestBpm);

  const addManualEntry = () => {
    const bpm = parseInt(manualBpm);
    if (isNaN(bpm) || bpm < 30 || bpm > 250) {
      toast.error("Please enter a valid heart rate (30-250 BPM)");
      return;
    }
    setEntries(prev => [
      { id: `${Date.now()}`, bpm, timestamp: new Date(), source: "manual" },
      ...prev,
    ]);
    persistSample(bpm, "manual");
    setManualBpm("");
    setShowManualInput(false);
    toast.success("Heart rate logged");
  };

  const handleConnectDevice = async () => {
    setConnecting(true);

    // Check for Web Bluetooth API
    if ("bluetooth" in navigator) {
      try {
        const device = await (navigator as any).bluetooth.requestDevice({
          filters: [{ services: ["heart_rate"] }],
          optionalServices: ["heart_rate"],
        });

        toast.success(`Connected to ${device.name || "device"}`);
        const server = await device.gatt.connect();
        const service = await server.getPrimaryService("heart_rate");
        const characteristic = await service.getCharacteristic("heart_rate_measurement");

        characteristic.addEventListener("characteristicvaluechanged", (event: any) => {
          const value = event.target.value;
          const bpm = value.getUint8(1);
          setEntries(prev => [
            { id: `${Date.now()}`, bpm, timestamp: new Date(), source: "device" },
            ...prev.slice(0, 49),
          ]);
          persistSample(bpm, "device");
        });

        await characteristic.startNotifications();
      } catch (e: any) {
        if (e.name !== "NotFoundError") {
          toast.error("Failed to connect to device");
        }
      }
    } else {
      toast.info("Bluetooth not available. Use Google Fit or Apple Health apps to sync data, or log manually.");
    }

    setConnecting(false);
  };

  return (
    <div className="glass-panel p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Heart className="w-4 h-4 text-destructive" />
          <h2 className="text-xs font-medium tracking-widest uppercase text-muted-foreground">
            Heart Rate Monitor
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            onClick={() => setShowManualInput(!showManualInput)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            whileTap={{ scale: 0.9 }}
          >
            <Plus className="w-3.5 h-3.5" />
          </motion.button>
        </div>
      </div>

      {/* Current BPM Display */}
      <div className="flex items-center gap-6 mb-6">
        <div className="relative">
          <motion.div
            className="w-20 h-20 rounded-full bg-destructive/10 border border-destructive/20 flex items-center justify-center"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
          >
            <span className="text-2xl font-bold text-foreground tabular-nums">{latestBpm}</span>
          </motion.div>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Current BPM</p>
          <p className={`text-sm font-medium ${status.color}`}>{status.label}</p>
          <div className="flex items-center gap-1 mt-1">
            {trend > 0 ? (
              <TrendingUp className="w-3 h-3 text-destructive" />
            ) : trend < 0 ? (
              <TrendingDown className="w-3 h-3 text-accent" />
            ) : (
              <Minus className="w-3 h-3 text-muted-foreground" />
            )}
            <span className="text-[10px] text-muted-foreground tabular-nums">
              {trend > 0 ? "+" : ""}{trend} from last
            </span>
          </div>
        </div>
        <div className="ml-auto text-right">
          <p className="text-xs text-muted-foreground">Average</p>
          <p className="text-lg font-semibold text-foreground tabular-nums">{avgBpm}</p>
          <p className="text-[10px] text-muted-foreground">BPM</p>
        </div>
      </div>

      {/* Mini graph */}
      <div className="flex items-end gap-1 h-12 mb-6">
        {entries.slice(0, 20).reverse().map((entry, i) => {
          const height = Math.max(10, ((entry.bpm - 50) / 100) * 100);
          const isElevated = entry.bpm > 100;
          const isLow = entry.bpm < 60;
          return (
            <motion.div
              key={entry.id}
              className={`flex-1 rounded-t-sm ${isElevated ? "bg-destructive/60" : isLow ? "bg-[hsl(210_80%_60%)]/60" : "bg-accent/60"}`}
              initial={{ height: 0 }}
              animate={{ height: `${height}%` }}
              transition={{ duration: 0.3, delay: i * 0.02 }}
            />
          );
        })}
      </div>

      {/* Manual Input */}
      <AnimatePresence>
        {showManualInput && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden mb-4"
          >
            <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/30 border border-border/50">
              <input
                type="number"
                value={manualBpm}
                onChange={(e) => setManualBpm(e.target.value)}
                placeholder="Enter BPM..."
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none tabular-nums"
                min={30}
                max={250}
                onKeyDown={(e) => e.key === "Enter" && addManualEntry()}
              />
              <motion.button
                onClick={addManualEntry}
                className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium"
                whileTap={{ scale: 0.95 }}
              >
                Log
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Connect Device */}
      <motion.button
        onClick={handleConnectDevice}
        disabled={connecting}
        className="w-full flex items-center justify-center gap-3 p-3 rounded-lg border border-dashed border-border/50 hover:border-primary/30 hover:bg-muted/20 transition-all group"
        whileHover={{ scale: 1.005 }}
        whileTap={{ scale: 0.995 }}
      >
        <div className="flex items-center gap-2">
          <Bluetooth className={`w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors ${connecting ? "animate-pulse" : ""}`} />
          <Watch className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
          <Smartphone className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
        </div>
        <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">
          {connecting ? "Searching for devices..." : "Connect Smartwatch / Fitness Tracker"}
        </span>
      </motion.button>

      {/* Recent entries */}
      <div className="mt-4 space-y-1.5">
        {entries.slice(0, 5).map((entry) => (
          <div key={entry.id} className="flex items-center justify-between px-2 py-1.5 rounded text-xs">
            <div className="flex items-center gap-2">
              <Heart className="w-3 h-3 text-destructive/50" />
              <span className="text-foreground tabular-nums font-medium">{entry.bpm} BPM</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground/60 capitalize">{entry.source}</span>
              <span className="text-muted-foreground">
                {entry.timestamp.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HeartRateMonitor;
