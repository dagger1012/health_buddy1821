import { motion } from "framer-motion";

interface MedicalReportData {
  id: string;
  date: string;
  complaints: string[];
  duration: string;
  severity: "mild" | "moderate" | "severe";
  recommendations: string[];
  suggestedSpecialists: string[];
  notes: string;
  heartRateLatest?: number | null;
  heartRateAvg?: number | null;
  emergencyAssistance?: {
    userLocation: { lat: number; lon: number };
    facilityName: string;
    facilityLocation: { lat: number; lon: number };
    directionsUrl: string;
  } | null;
}

interface MedicalReportProps {
  report: MedicalReportData;
}

const MedicalReport = ({ report }: MedicalReportProps) => {
  const severityColors = {
    mild: "text-accent border-accent/20 bg-accent/10",
    moderate: "text-warning border-warning/20 bg-warning/10",
    severe: "text-destructive border-destructive/20 bg-destructive/10",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="glass-panel p-8 space-y-6 max-w-2xl mx-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/50 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Medical Report</h2>
          <p className="text-xs text-muted-foreground mt-1">Consultation #{report.id.slice(0, 8)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">{report.date}</p>
          <span className={`text-[10px] font-medium tracking-wider uppercase px-2 py-0.5 rounded-full border mt-1 inline-block ${severityColors[report.severity]}`}>
            {report.severity}
          </span>
        </div>
      </div>

      {/* Complaints */}
      <div>
        <h3 className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-2">Complaints</h3>
        <ul className="space-y-1">
          {report.complaints.map((c, i) => (
            <li key={i} className="text-sm text-foreground flex items-start gap-2">
              <span className="w-1 h-1 rounded-full bg-primary mt-2 shrink-0" />
              {c}
            </li>
          ))}
        </ul>
      </div>

      {/* Duration */}
      <div>
        <h3 className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-1">Duration</h3>
        <p className="text-sm text-foreground">{report.duration}</p>
      </div>

      {/* Recommendations */}
      <div>
        <h3 className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-2">Recommendations</h3>
        <ul className="space-y-1">
          {report.recommendations.map((r, i) => (
            <li key={i} className="text-sm text-foreground flex items-start gap-2">
              <span className="w-1 h-1 rounded-full bg-accent mt-2 shrink-0" />
              {r}
            </li>
          ))}
        </ul>
      </div>

      {(typeof report.heartRateLatest === "number" || typeof report.heartRateAvg === "number") && (
        <div>
          <h3 className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-2">Heart Rate Context</h3>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-border/50 bg-muted/20 p-3">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Latest</p>
              <p className="text-sm text-foreground font-medium tabular-nums">{report.heartRateLatest ?? "N/A"} BPM</p>
            </div>
            <div className="rounded-lg border border-border/50 bg-muted/20 p-3">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Average</p>
              <p className="text-sm text-foreground font-medium tabular-nums">{report.heartRateAvg ?? "N/A"} BPM</p>
            </div>
          </div>
        </div>
      )}

      {/* Specialists */}
      <div>
        <h3 className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-2">Suggested Specialists</h3>
        <div className="flex flex-wrap gap-2">
          {report.suggestedSpecialists.map((s, i) => (
            <span key={i} className="text-xs px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
              {s}
            </span>
          ))}
        </div>
      </div>

      {/* Notes */}
      {report.notes && (
        <div className="border-t border-border/50 pt-4">
          <h3 className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-1">Additional Notes</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">{report.notes}</p>
        </div>
      )}

      {report.severity === "severe" && report.emergencyAssistance && (
        <div className="border-t border-border/50 pt-4 space-y-3">
          <h3 className="text-xs font-medium tracking-widest uppercase text-muted-foreground">Emergency Guidance</h3>
          <p className="text-sm text-foreground">
            Nearest facility: <span className="text-primary font-medium">{report.emergencyAssistance.facilityName}</span>
          </p>
          <iframe
            title="Nearest doctor map"
            className="w-full h-56 rounded-lg border border-border/50"
            loading="lazy"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${report.emergencyAssistance.userLocation.lon - 0.02}%2C${report.emergencyAssistance.userLocation.lat - 0.02}%2C${report.emergencyAssistance.facilityLocation.lon + 0.02}%2C${report.emergencyAssistance.facilityLocation.lat + 0.02}&layer=mapnik&marker=${report.emergencyAssistance.facilityLocation.lat}%2C${report.emergencyAssistance.facilityLocation.lon}`}
          />
          <a
            href={report.emergencyAssistance.directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center px-4 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium"
          >
            Open Turn-by-Turn Directions
          </a>
        </div>
      )}
    </motion.div>
  );
};

export default MedicalReport;
export type { MedicalReportData };
