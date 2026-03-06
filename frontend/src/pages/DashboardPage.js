import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { Line, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Car,
  Utensils,
  Zap,
  Flame,
  Trophy,
  TrendingDown,
  TrendingUp,
  Leaf,
  Activity,
} from "lucide-react";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const categoryIcons = {
  transport: Car,
  food: Utensils,
  energy: Zap,
};

const categoryColors = {
  transport: { bg: "bg-blue-500/10", text: "text-blue-500", chart: "#3B82F6" },
  food: { bg: "bg-emerald-500/10", text: "text-emerald-500", chart: "#10B981" },
  energy: { bg: "bg-amber-500/10", text: "text-amber-500", chart: "#F59E0B" },
};

export const DashboardPage = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState(null);
  const [chartPeriod, setChartPeriod] = useState("week");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [chartPeriod]);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, chartRes] = await Promise.all([
        axios.get(`${API_URL}/dashboard/stats`),
        axios.get(`${API_URL}/dashboard/chart-data?period=${chartPeriod}`),
      ]);
      setStats(statsRes.data);
      setChartData(chartRes.data);
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const lineChartData = chartData
    ? {
        labels: chartData.labels.map((d) => {
          const date = new Date(d);
          return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        }),
        datasets: [
          {
            label: "Total CO2",
            data: chartData.total,
            borderColor: theme === "dark" ? "#4ADE80" : "#2E5C55",
            backgroundColor: theme === "dark" ? "rgba(74, 222, 128, 0.1)" : "rgba(46, 92, 85, 0.1)",
            fill: true,
            tension: 0.4,
          },
        ],
      }
    : null;

  const doughnutData = stats
    ? {
        labels: ["Transport", "Food", "Energy"],
        datasets: [
          {
            data: [
              stats.carbon_by_category.transport,
              stats.carbon_by_category.food,
              stats.carbon_by_category.energy,
            ],
            backgroundColor: [
              categoryColors.transport.chart,
              categoryColors.food.chart,
              categoryColors.energy.chart,
            ],
            borderWidth: 0,
          },
        ],
      }
    : null;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: theme === "dark" ? "#1F2937" : "#FFFFFF",
        titleColor: theme === "dark" ? "#FFFFFF" : "#1A1D1C",
        bodyColor: theme === "dark" ? "#9CA3AF" : "#6B7280",
        borderColor: theme === "dark" ? "#374151" : "#E5E7EB",
        borderWidth: 1,
        padding: 12,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: theme === "dark" ? "#9CA3AF" : "#6B7280" },
      },
      y: {
        grid: { color: theme === "dark" ? "#374151" : "#E5E7EB" },
        ticks: { color: theme === "dark" ? "#9CA3AF" : "#6B7280" },
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "70%",
    plugins: {
      legend: {
        position: "bottom",
        labels: {
          color: theme === "dark" ? "#9CA3AF" : "#6B7280",
          padding: 20,
          usePointStyle: true,
        },
      },
    },
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-muted rounded animate-pulse" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-20 bg-muted rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Welcome back, {user?.name?.split(" ")[0]}!</h1>
        <p className="text-muted-foreground">Here's your carbon footprint overview</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Total Carbon */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="card-hover">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Leaf className="w-6 h-6 text-primary" />
                </div>
                <Badge variant="outline" className="text-xs">
                  Total
                </Badge>
              </div>
              <div className="stat-value text-primary" data-testid="total-carbon-value">
                {stats?.total_carbon?.toFixed(1)}
              </div>
              <div className="stat-label">kg CO2</div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Weekly Carbon */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="card-hover">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                  <Activity className="w-6 h-6 text-emerald-500" />
                </div>
                <Badge variant="outline" className="text-xs">
                  This Week
                </Badge>
              </div>
              <div className="stat-value" data-testid="weekly-carbon-value">
                {stats?.weekly_carbon?.toFixed(1)}
              </div>
              <div className="stat-label">kg CO2</div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Streak */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="card-hover">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center">
                  <Flame className="w-6 h-6 text-orange-500 flame-animated" />
                </div>
                <Badge variant="outline" className="text-xs">
                  Streak
                </Badge>
              </div>
              <div className="stat-value text-orange-500" data-testid="streak-value">
                {stats?.streak_days || 0}
              </div>
              <div className="stat-label">Days</div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Level */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="card-hover">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center">
                  <Trophy className="w-6 h-6 text-purple-500" />
                </div>
                <Badge variant="outline" className="text-xs">
                  Level
                </Badge>
              </div>
              <div className="stat-value text-purple-500" data-testid="level-value">
                {stats?.level || 1}
              </div>
              <div className="stat-label">
                <Progress value={stats?.level_progress || 0} className="h-2 mt-2" />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Charts Section */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Line Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="lg:col-span-2"
        >
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle>Carbon Footprint Trend</CardTitle>
                <Tabs value={chartPeriod} onValueChange={setChartPeriod}>
                  <TabsList>
                    <TabsTrigger value="week" data-testid="chart-week-tab">Week</TabsTrigger>
                    <TabsTrigger value="month" data-testid="chart-month-tab">Month</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </CardHeader>
            <CardContent>
              <div className="chart-container">
                {lineChartData && <Line data={lineChartData} options={chartOptions} />}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Doughnut Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card className="h-full">
            <CardHeader>
              <CardTitle>By Category</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                {doughnutData && <Doughnut data={doughnutData} options={doughnutOptions} />}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Category Breakdown & Recent Activities */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Category Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(stats?.carbon_by_category || {}).map(([category, value]) => {
                const Icon = categoryIcons[category];
                const colors = categoryColors[category];
                const total = Object.values(stats?.carbon_by_category || {}).reduce((a, b) => a + b, 0);
                const percentage = total > 0 ? (value / total) * 100 : 0;
                
                return (
                  <div key={category} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl ${colors.bg} flex items-center justify-center`}>
                          <Icon className={`w-5 h-5 ${colors.text}`} />
                        </div>
                        <span className="font-medium capitalize">{category}</span>
                      </div>
                      <span className="font-bold">{value.toFixed(1)} kg</span>
                    </div>
                    <Progress value={percentage} className="h-2" />
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent Activities */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Recent Activities</CardTitle>
            </CardHeader>
            <CardContent>
              {stats?.recent_activities?.length > 0 ? (
                <div className="activity-list">
                  {stats.recent_activities.map((activity) => {
                    const Icon = categoryIcons[activity.category] || Leaf;
                    const colors = categoryColors[activity.category] || categoryColors.transport;
                    
                    return (
                      <div key={activity.id} className="activity-item">
                        <div className={`activity-icon ${colors.bg}`}>
                          <Icon className={`w-5 h-5 ${colors.text}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium capitalize truncate">
                            {activity.activity_type.replace(/_/g, " ")}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {activity.value} {activity.category === "transport" ? "km" : activity.category === "food" ? "kg" : "kWh"}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold">{activity.carbon_footprint} kg</div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(activity.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-state py-8">
                  <Activity className="empty-state-icon" />
                  <p className="text-muted-foreground">No activities logged yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};
