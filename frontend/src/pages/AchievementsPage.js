import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Leaf,
  Flame,
  Crown,
  Bike,
  TreePine,
  Globe,
  Carrot,
  Zap,
  Star,
  Award,
  Lock,
  Target,
  Trophy,
  Calendar,
} from "lucide-react";

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const badgeIcons = {
  leaf: Leaf,
  flame: Flame,
  crown: Crown,
  bike: Bike,
  tree: TreePine,
  globe: Globe,
  carrot: Carrot,
  zap: Zap,
  star: Star,
  award: Award,
};

const categoryColors = {
  general: { bg: "bg-primary/10", text: "text-primary" },
  streak: { bg: "bg-orange-500/10", text: "text-orange-500" },
  transport: { bg: "bg-blue-500/10", text: "text-blue-500" },
  savings: { bg: "bg-emerald-500/10", text: "text-emerald-500" },
  food: { bg: "bg-green-500/10", text: "text-green-500" },
  energy: { bg: "bg-amber-500/10", text: "text-amber-500" },
  level: { bg: "bg-purple-500/10", text: "text-purple-500" },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: { opacity: 1, scale: 1 },
};

export const AchievementsPage = () => {
  const [badges, setBadges] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("badges");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [badgesRes, challengesRes] = await Promise.all([
        axios.get(`${API_URL}/badges`),
        axios.get(`${API_URL}/challenges`),
      ]);
      setBadges(badgesRes.data);
      setChallenges(challengesRes.data);
    } catch (error) {
      console.error("Failed to fetch achievements:", error);
    } finally {
      setLoading(false);
    }
  };

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const completedChallenges = challenges.filter((c) => c.completed).length;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-muted rounded animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-40 bg-muted rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="achievements-page">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Achievements</h1>
        <p className="text-muted-foreground">
          Track your progress and unlock badges
        </p>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
              <Award className="w-7 h-7 text-primary" />
            </div>
            <div>
              <div className="text-2xl font-bold">
                {unlockedCount}/{badges.length}
              </div>
              <div className="text-sm text-muted-foreground">Badges Unlocked</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-emerald-500/10 flex items-center justify-center">
              <Target className="w-7 h-7 text-emerald-500" />
            </div>
            <div>
              <div className="text-2xl font-bold">
                {completedChallenges}/{challenges.length}
              </div>
              <div className="text-sm text-muted-foreground">Challenges Complete</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-purple-500/10 flex items-center justify-center">
              <Trophy className="w-7 h-7 text-purple-500" />
            </div>
            <div>
              <div className="text-2xl font-bold">
                {Math.round((unlockedCount / badges.length) * 100)}%
              </div>
              <div className="text-sm text-muted-foreground">Completion Rate</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="badges" data-testid="badges-tab">
            <Award className="w-4 h-4 mr-2" />
            Badges
          </TabsTrigger>
          <TabsTrigger value="challenges" data-testid="challenges-tab">
            <Target className="w-4 h-4 mr-2" />
            Challenges
          </TabsTrigger>
        </TabsList>

        {/* Badges Grid */}
        <TabsContent value="badges">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="badge-grid"
          >
            {badges.map((badge) => {
              const Icon = badgeIcons[badge.icon] || Award;
              const colors = categoryColors[badge.category] || categoryColors.general;

              return (
                <motion.div key={badge.id} variants={itemVariants}>
                  <Card
                    className={`badge-card ${badge.unlocked ? "unlocked" : "locked"}`}
                    data-testid={`badge-${badge.id}`}
                  >
                    {badge.unlocked && (
                      <div className="absolute -top-2 -right-2">
                        <Badge className="bg-primary text-primary-foreground">
                          Unlocked!
                        </Badge>
                      </div>
                    )}
                    <div
                      className={`w-16 h-16 rounded-2xl ${colors.bg} flex items-center justify-center mb-3 ${
                        badge.unlocked ? "badge-unlocked" : ""
                      }`}
                    >
                      {badge.unlocked ? (
                        <Icon className={`w-8 h-8 ${colors.text}`} />
                      ) : (
                        <Lock className="w-8 h-8 text-muted-foreground" />
                      )}
                    </div>
                    <h3 className="font-semibold text-center mb-1">{badge.name}</h3>
                    <p className="text-xs text-muted-foreground text-center">
                      {badge.description}
                    </p>
                    {badge.unlocked && badge.unlocked_at && (
                      <p className="text-xs text-primary mt-2">
                        {new Date(badge.unlocked_at).toLocaleDateString()}
                      </p>
                    )}
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        </TabsContent>

        {/* Challenges */}
        <TabsContent value="challenges">
          <div className="space-y-4">
            {challenges.map((challenge) => {
              const progress = Math.min((challenge.current / challenge.target) * 100, 100);
              const colors = categoryColors[challenge.category] || categoryColors.general;

              return (
                <motion.div
                  key={challenge.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Card
                    className={`challenge-card ${challenge.completed ? "border-primary/50 bg-primary/5" : ""}`}
                    data-testid={`challenge-${challenge.id}`}
                  >
                    <div className="flex items-start gap-4">
                      <div className={`w-14 h-14 rounded-xl ${colors.bg} flex items-center justify-center shrink-0`}>
                        {challenge.completed ? (
                          <Trophy className={`w-7 h-7 ${colors.text}`} />
                        ) : (
                          <Target className={`w-7 h-7 ${colors.text}`} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h3 className="font-semibold">{challenge.name}</h3>
                          {challenge.completed && (
                            <Badge className="bg-primary text-primary-foreground">
                              Completed!
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">
                          {challenge.description}
                        </p>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span>
                              Progress: {challenge.current}/{challenge.target}
                            </span>
                            <span className="font-medium">
                              +{challenge.reward_points} pts
                            </span>
                          </div>
                          <Progress value={progress} className="h-2" />
                        </div>
                        <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
                          <Calendar size={14} />
                          <span>
                            {new Date(challenge.start_date).toLocaleDateString()} -{" "}
                            {new Date(challenge.end_date).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              );
            })}

            {challenges.length === 0 && (
              <Card>
                <CardContent className="p-12 text-center">
                  <Target className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">No active challenges</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
