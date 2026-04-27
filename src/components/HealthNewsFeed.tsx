import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Newspaper, RefreshCw, Clock, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface NewsArticle {
  title: string;
  summary: string;
  category: string;
  source: string;
  url: string;
  timeAgo: string;
}

const categoryColors: Record<string, string> = {
  Nutrition: "bg-accent/10 text-accent border-accent/20",
  Fitness: "bg-primary/10 text-primary border-primary/20",
  "Mental Health": "bg-[hsl(270_60%_60%)]/10 text-[hsl(270_60%_60%)] border-[hsl(270_60%_60%)]/20",
  Research: "bg-[hsl(210_80%_60%)]/10 text-[hsl(210_80%_60%)] border-[hsl(210_80%_60%)]/20",
  Wellness: "bg-[hsl(38_92%_50%)]/10 text-[hsl(38_92%_50%)] border-[hsl(38_92%_50%)]/20",
  "Public Health": "bg-destructive/10 text-destructive border-destructive/20",
};

const HealthNewsFeed = () => {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNews = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("health-news");
      if (error) throw error;
      if (data?.articles) setArticles(data.articles);
    } catch (e) {
      console.error("Failed to fetch health news:", e);
      toast.error("Failed to load health news");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchNews();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Newspaper className="w-4 h-4 text-primary" />
          <h2 className="text-xs font-medium tracking-widest uppercase text-muted-foreground">
            Health News
          </h2>
        </div>
        <motion.button
          onClick={handleRefresh}
          disabled={refreshing || loading}
          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-50"
          whileTap={{ scale: 0.9 }}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
        </motion.button>
      </div>

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-panel p-5 animate-pulse">
              <div className="h-3 bg-muted rounded w-16 mb-3" />
              <div className="h-4 bg-muted rounded w-full mb-2" />
              <div className="h-3 bg-muted rounded w-3/4 mb-3" />
              <div className="h-3 bg-muted rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {articles.map((article, i) => (
              <motion.div
                key={`${article.title}-${i}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                className="glass-panel-hover p-5 group"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-[10px] font-medium tracking-wider uppercase px-2 py-0.5 rounded-full border ${categoryColors[article.category] || "bg-muted text-muted-foreground border-border/50"}`}>
                    {article.category}
                  </span>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    <span className="text-[10px]">{article.timeAgo}</span>
                  </div>
                </div>

                <h3 className="text-sm font-medium text-foreground mb-2 line-clamp-2 text-balance">
                  {article.title}
                </h3>

                <p className="text-xs text-muted-foreground mb-3 line-clamp-3">
                  {article.summary}
                </p>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[10px] text-muted-foreground italic">
                    {article.source}
                  </span>
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[10px] text-primary"
                  >
                    Source <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default HealthNewsFeed;
