import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Lightbulb,
  Sparkles,
  Car,
  Utensils,
  Zap,
  RefreshCw,
  Loader2,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const focusAreas = [
  { value: "all", label: "All Categories", icon: Sparkles },
  { value: "transport", label: "Transport", icon: Car },
  { value: "food", label: "Food", icon: Utensils },
  { value: "energy", label: "Energy", icon: Zap },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0 },
};

export const RecommendationsPage = () => {
  const [recommendations, setRecommendations] = useState([]);
  const [focusArea, setFocusArea] = useState("all");
  const [loading, setLoading] = useState(true);
  const [isPersonalized, setIsPersonalized] = useState(false);
  const [completedTips, setCompletedTips] = useState(new Set());

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const fetchRecommendations = async (focus = null) => {
    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/recommendations`, {
        focus_area: focus === "all" ? null : focus,
      });
      setRecommendations(response.data.recommendations);
      setIsPersonalized(response.data.personalized);
    } catch (error) {
      console.error("Failed to fetch recommendations:", error);
      toast.error("Failed to load recommendations");
    } finally {
      setLoading(false);
    }
  };

  const handleFocusChange = (value) => {
    setFocusArea(value);
    fetchRecommendations(value);
  };

  const handleRefresh = () => {
    fetchRecommendations(focusArea === "all" ? null : focusArea);
  };

  const toggleComplete = (index) => {
    const newCompleted = new Set(completedTips);
    if (newCompleted.has(index)) {
      newCompleted.delete(index);
    } else {
      newCompleted.add(index);
      toast.success("Great job! Keep up the good work!", { duration: 2000 });
    }
    setCompletedTips(newCompleted);
  };

  const FocusIcon = focusAreas.find((f) => f.value === focusArea)?.icon || Sparkles;

  return (
    <div className="max-w-3xl mx-auto space-y-8" data-testid="recommendations-page">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">AI Recommendations</h1>
        <p className="text-muted-foreground">
          Personalized tips to reduce your carbon footprint
        </p>
      </div>

      {/* Controls */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex items-center gap-4 flex-wrap">
              <Select value={focusArea} onValueChange={handleFocusChange}>
                <SelectTrigger className="w-48" data-testid="focus-area-select">
                  <SelectValue placeholder="Focus Area" />
                </SelectTrigger>
                <SelectContent>
                  {focusAreas.map((area) => (
                    <SelectItem key={area.value} value={area.value}>
                      <div className="flex items-center gap-2">
                        <area.icon size={16} />
                        <span>{area.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {isPersonalized && (
                <Badge variant="secondary" className="gap-1">
                  <Sparkles size={12} />
                  AI Personalized
                </Badge>
              )}
            </div>

            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={loading}
              data-testid="refresh-recommendations-btn"
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recommendations List */}
      {loading ? (
        <Card>
          <CardContent className="p-12 flex flex-col items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Generating personalized recommendations...</p>
          </CardContent>
        </Card>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-4"
        >
          {recommendations.map((recommendation, index) => (
            <motion.div key={index} variants={itemVariants}>
              <Card
                className={`transition-all duration-300 ${
                  completedTips.has(index)
                    ? "bg-primary/5 border-primary/30"
                    : "card-hover"
                }`}
              >
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        completedTips.has(index)
                          ? "bg-primary text-primary-foreground"
                          : "bg-primary/10 text-primary"
                      }`}
                    >
                      {completedTips.has(index) ? (
                        <CheckCircle2 size={20} />
                      ) : (
                        <Lightbulb size={20} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-base leading-relaxed ${
                          completedTips.has(index)
                            ? "text-muted-foreground line-through"
                            : ""
                        }`}
                      >
                        {recommendation}
                      </p>
                    </div>
                    <Button
                      variant={completedTips.has(index) ? "default" : "outline"}
                      size="sm"
                      onClick={() => toggleComplete(index)}
                      data-testid={`complete-tip-${index}`}
                      className="shrink-0"
                    >
                      {completedTips.has(index) ? "Done!" : "Mark Done"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Info Card */}
      <Card className="border-2 border-dashed">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6 text-purple-500" />
            </div>
            <div>
              <h3 className="font-semibold mb-1">How It Works</h3>
              <p className="text-sm text-muted-foreground">
                Our AI analyzes your activity patterns and provides personalized recommendations
                based on your highest-impact areas. The more activities you log, the more
                accurate and helpful the suggestions become.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
