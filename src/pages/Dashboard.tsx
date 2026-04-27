import { motion } from "framer-motion";
import { Activity, Clock, FileText, Mic, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import ConsultationCard, { StatCard } from "../components/ConsultationCard";
import HealthNewsFeed from "../components/HealthNewsFeed";
import HeartRateMonitor from "../components/HeartRateMonitor";
import { supabase } from "@/integrations/supabase/client";
import { getDeviceId } from "@/lib/consultation-data";

type ConsultationRow = {
  id: string;
  created_at: string;
  summary: string;
  complaints: string[];
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [recentConsultations, setRecentConsultations] = useState<ConsultationRow[]>([]);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  })();

  useEffect(() => {
    const load = async () => {
      const deviceId = getDeviceId();
      const { data } = await (supabase as any)
        .from("consultations")
        .select("id, created_at, summary, complaints")
        .eq("device_id", deviceId)
        .order("created_at", { ascending: false })
        .limit(6);
      setRecentConsultations(data ?? []);
    };
    load();
  }, []);

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="mb-10"
      >
        <h1 className="text-3xl md:text-4xl font-semibold text-foreground tracking-tight">
          {greeting}
        </h1>
        <p className="text-muted-foreground mt-2">
          Your health assistant is ready. How are you feeling today?
        </p>
      </motion.div>

      {/* Start consultation CTA */}
      <motion.button
        onClick={() => navigate("/consult")}
        className="w-full glass-panel-hover p-8 mb-10 flex items-center gap-6 group"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        whileHover={{ scale: 1.005 }}
        whileTap={{ scale: 0.995 }}
      >
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0 shadow-[0_0_30px_hsl(186_100%_50%/0.2)]">
          <Mic className="w-6 h-6 text-primary-foreground" />
        </div>
        <div className="text-left">
          <h2 className="text-lg font-medium text-foreground">Initiate Consultation</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Speak with Aura about your symptoms</p>
        </div>
      </motion.button>

      {/* Stats + Heart Rate Row */}
      <motion.div
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        {/* Stats Grid */}
        <div className="lg:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-4">
           <StatCard icon={FileText} label="Consultations" value={String(recentConsultations.length)} trend="Latest synced" />
          <StatCard icon={Clock} label="Avg Duration" value="4:32" />
          <StatCard icon={Activity} label="Health Score" value="92" trend="↑ 5%" />
          <StatCard icon={TrendingUp} label="Follow-ups" value="2" />
        </div>

        {/* Heart Rate Monitor */}
        <HeartRateMonitor />
      </motion.div>

      {/* Health News */}
      <motion.div
        className="mb-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.25 }}
      >
        <HealthNewsFeed />
      </motion.div>

      {/* Recent consultations */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.3 }}
      >
        <h2 className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-4">
          Recent Consultations
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recentConsultations.map((c) => (
            <ConsultationCard
              key={c.id}
              id={c.id}
              date={new Date(c.created_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
              summary={c.summary}
              symptoms={c.complaints}
              status="completed"
              onClick={() => navigate("/history")}
            />
          ))}
        </div>
      </motion.div>

      {/* Footer */}
      <div className="mt-16 pt-4 border-t border-border/30 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-accent" />
          <span className="text-[10px] text-muted-foreground tracking-wider">System Status: Optimal</span>
        </div>
        <span className="text-[10px] text-muted-foreground">© 2026 Aura Med</span>
      </div>
    </div>
  );
};

export default Dashboard;
