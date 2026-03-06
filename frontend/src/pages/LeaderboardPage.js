import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Trophy, Medal, Award, TrendingUp, Users } from "lucide-react";

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const getRankStyle = (rank) => {
  switch (rank) {
    case 1:
      return { bg: "bg-yellow-500", text: "text-yellow-900", icon: Trophy };
    case 2:
      return { bg: "bg-gray-300", text: "text-gray-700", icon: Medal };
    case 3:
      return { bg: "bg-amber-600", text: "text-amber-100", icon: Medal };
    default:
      return { bg: "bg-muted", text: "text-muted-foreground", icon: null };
  }
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0 },
};

export const LeaderboardPage = () => {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const response = await axios.get(`${API_URL}/leaderboard?limit=20`);
      setLeaderboard(response.data);
    } catch (error) {
      console.error("Failed to fetch leaderboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const userRank = leaderboard.findIndex((entry) => entry.user_id === user?.id) + 1;

  const getInitials = (name) => {
    return name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U";
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-muted rounded animate-pulse" />
        <div className="space-y-3">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8" data-testid="leaderboard-page">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Leaderboard</h1>
        <p className="text-muted-foreground">
          See how you rank against other eco-warriors
        </p>
      </div>

      {/* User Rank Card */}
      {userRank > 0 && (
        <Card className="border-2 border-primary/30 bg-primary/5">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-primary flex items-center justify-center">
                <span className="text-2xl font-bold text-primary-foreground">
                  #{userRank}
                </span>
              </div>
              <div>
                <h3 className="font-semibold text-lg">Your Ranking</h3>
                <p className="text-muted-foreground">
                  {userRank <= 3
                    ? "Amazing! You're in the top 3!"
                    : userRank <= 10
                    ? "Great job! You're in the top 10!"
                    : "Keep going to climb the ranks!"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top 3 Podium */}
      {leaderboard.length >= 3 && (
        <div className="grid grid-cols-3 gap-4">
          {[1, 0, 2].map((index) => {
            const entry = leaderboard[index];
            if (!entry) return null;
            const style = getRankStyle(entry.rank);
            const Icon = style.icon;
            const isCenter = index === 0;

            return (
              <motion.div
                key={entry.user_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={isCenter ? "row-start-1" : "row-start-1 mt-8"}
              >
                <Card className={`text-center ${isCenter ? "border-yellow-500/50" : ""}`}>
                  <CardContent className="p-6">
                    <div className="relative inline-block mb-4">
                      <Avatar className={`h-16 w-16 mx-auto ${style.bg}`}>
                        <AvatarFallback className={`text-xl ${style.text} font-bold`}>
                          {getInitials(entry.name)}
                        </AvatarFallback>
                      </Avatar>
                      {Icon && (
                        <div className={`absolute -top-2 -right-2 w-8 h-8 rounded-full ${style.bg} flex items-center justify-center`}>
                          <Icon className={`w-4 h-4 ${style.text}`} />
                        </div>
                      )}
                    </div>
                    <h3 className="font-semibold truncate">{entry.name}</h3>
                    <div className="text-2xl font-bold text-primary mt-1">
                      {entry.total_carbon_saved?.toFixed(0) || 0}
                    </div>
                    <div className="text-xs text-muted-foreground">kg CO2 saved</div>
                    <div className="flex items-center justify-center gap-2 mt-3">
                      <Badge variant="secondary">Lvl {entry.level}</Badge>
                      <Badge variant="outline">{entry.badges_count} badges</Badge>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Full Leaderboard */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            All Rankings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-2"
          >
            {leaderboard.map((entry) => {
              const style = getRankStyle(entry.rank);
              const isCurrentUser = entry.user_id === user?.id;

              return (
                <motion.div
                  key={entry.user_id}
                  variants={itemVariants}
                  data-testid={`leaderboard-entry-${entry.rank}`}
                  className={`leaderboard-row ${
                    isCurrentUser ? "bg-primary/10 border border-primary/30 rounded-xl" : ""
                  }`}
                >
                  {/* Rank */}
                  <div className={`leaderboard-rank ${style.bg} ${style.text}`}>
                    {entry.rank}
                  </div>

                  {/* Avatar & Name */}
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {getInitials(entry.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">
                      {entry.name}
                      {isCurrentUser && (
                        <Badge variant="outline" className="ml-2 text-xs">
                          You
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Level {entry.level} • {entry.badges_count} badges
                    </div>
                  </div>

                  {/* Score */}
                  <div className="text-right">
                    <div className="font-bold text-primary">
                      {entry.total_carbon_saved?.toFixed(0) || 0}
                    </div>
                    <div className="text-xs text-muted-foreground">kg saved</div>
                  </div>
                </motion.div>
              );
            })}

            {leaderboard.length === 0 && (
              <div className="text-center py-12">
                <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No users on the leaderboard yet</p>
              </div>
            )}
          </motion.div>
        </CardContent>
      </Card>
    </div>
  );
};
