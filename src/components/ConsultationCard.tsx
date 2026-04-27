import { motion } from "framer-motion";
import { Activity, Clock, FileText, Mic } from "lucide-react";

interface ConsultationCardProps {
  id: string;
  date: string;
  summary: string;
  symptoms: string[];
  status: "completed" | "in-progress";
  onClick?: () => void;
}

const ConsultationCard = ({ date, summary, symptoms, status, onClick }: ConsultationCardProps) => {
  return (
    <motion.div
      onClick={onClick}
      className="glass-panel-hover p-5 cursor-pointer group"
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" />
          <span className="text-xs font-medium text-muted-foreground">{date}</span>
        </div>
        <span className={`text-[10px] font-medium tracking-wider uppercase px-2 py-0.5 rounded-full ${
          status === "completed" 
            ? "bg-accent/10 text-accent border border-accent/20" 
            : "bg-warning/10 text-warning border border-warning/20"
        }`}>
          {status}
        </span>
      </div>

      <p className="text-sm text-foreground mb-3 line-clamp-2">{summary}</p>

      <div className="flex flex-wrap gap-1.5">
        {symptoms.slice(0, 3).map((s, i) => (
          <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border/50">
            {s}
          </span>
        ))}
        {symptoms.length > 3 && (
          <span className="text-[10px] px-2 py-0.5 text-muted-foreground">
            +{symptoms.length - 3} more
          </span>
        )}
      </div>
    </motion.div>
  );
};

export default ConsultationCard;

const StatCard = ({ icon: Icon, label, value, trend }: {
  icon: typeof Activity;
  label: string;
  value: string;
  trend?: string;
}) => (
  <div className="glass-panel p-5">
    <div className="flex items-center gap-2 mb-3">
      <Icon className="w-4 h-4 text-primary" />
      <span className="text-xs font-medium tracking-wider uppercase text-muted-foreground">{label}</span>
    </div>
    <p className="text-2xl font-semibold text-foreground tabular-nums">{value}</p>
    {trend && <p className="text-xs text-accent mt-1">{trend}</p>}
  </div>
);

export { StatCard };
