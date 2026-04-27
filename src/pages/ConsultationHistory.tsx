import { motion } from "framer-motion";
import { ArrowLeft, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import MedicalReport, { type MedicalReportData } from "../components/MedicalReport";
import { supabase } from "@/integrations/supabase/client";
import { getDeviceId } from "@/lib/consultation-data";

const ConsultationHistory = () => {
  const navigate = useNavigate();
  const [reports, setReports] = useState<MedicalReportData[]>([]);
  const [selectedReport, setSelectedReport] = useState<MedicalReportData | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const load = async () => {
      const deviceId = getDeviceId();
      const { data } = await (supabase as any)
        .from("consultations")
        .select("id, created_at, complaints, duration, severity, recommendations, suggested_specialists, notes, heart_rate_latest, heart_rate_avg, emergency_assistance")
        .eq("device_id", deviceId)
        .order("created_at", { ascending: false });

      const mapped: MedicalReportData[] = (data ?? []).map((row: any) => ({
        id: row.id,
        date: new Date(row.created_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
        complaints: row.complaints ?? [],
        duration: row.duration ?? "Not specified",
        severity: row.severity,
        recommendations: row.recommendations ?? [],
        suggestedSpecialists: row.suggested_specialists ?? [],
        notes: row.notes ?? "",
        heartRateLatest: row.heart_rate_latest,
        heartRateAvg: row.heart_rate_avg,
        emergencyAssistance: row.emergency_assistance,
      }));

      setReports(mapped);
      setSelectedReport(mapped[0] ?? null);
    };
    load();
  }, []);

  const filteredReports = reports.filter(
    (r) =>
      r.complaints.some((c) => c.toLowerCase().includes(searchQuery.toLowerCase())) ||
      r.notes.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-4 mb-8"
      >
        <button onClick={() => navigate("/")} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Consultation History</h1>
          <p className="text-sm text-muted-foreground">{reports.length} records</p>
        </div>
      </motion.div>

      {/* Search */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="relative mb-8"
      >
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search by symptom or keyword..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full glass-panel pl-11 pr-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/30 transition-colors"
        />
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Report list */}
        <div className="space-y-3">
          {filteredReports.map((report, i) => (
            <motion.button
              key={report.id}
              onClick={() => setSelectedReport(report)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={`w-full text-left glass-panel-hover p-5 transition-all ${
                selectedReport?.id === report.id ? "border-primary/30 glow-primary" : ""
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">{report.date}</span>
                <span className={`text-[10px] font-medium tracking-wider uppercase px-2 py-0.5 rounded-full border ${
                  report.severity === "mild"
                    ? "text-accent border-accent/20 bg-accent/10"
                    : report.severity === "moderate"
                    ? "text-warning border-warning/20 bg-warning/10"
                    : "text-destructive border-destructive/20 bg-destructive/10"
                }`}>
                  {report.severity}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {report.complaints.map((c, j) => (
                  <span key={j} className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                    {c}
                  </span>
                ))}
              </div>
            </motion.button>
          ))}
        </div>

        {/* Report detail */}
        <div>
          {selectedReport ? (
            <MedicalReport report={selectedReport} />
          ) : (
            <div className="glass-panel p-12 flex items-center justify-center text-center">
              <p className="text-sm text-muted-foreground">Select a consultation to view the report</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConsultationHistory;
