import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Leaf, Car, Utensils, Zap, Trophy, LineChart, Sparkles } from "lucide-react";

const features = [
  {
    icon: Car,
    title: "Track Transport",
    description: "Log your daily commute, flights, and travel to see your transport footprint.",
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  {
    icon: Utensils,
    title: "Monitor Food",
    description: "Track your meals and discover how dietary choices impact the environment.",
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
  },
  {
    icon: Zap,
    title: "Energy Usage",
    description: "Monitor electricity, gas, and heating to optimize your energy consumption.",
    color: "text-amber-500",
    bg: "bg-amber-500/10",
  },
  {
    icon: Sparkles,
    title: "AI Recommendations",
    description: "Get personalized tips powered by AI to reduce your carbon footprint.",
    color: "text-purple-500",
    bg: "bg-purple-500/10",
  },
  {
    icon: Trophy,
    title: "Gamification",
    description: "Earn badges, maintain streaks, and compete on leaderboards.",
    color: "text-orange-500",
    bg: "bg-orange-500/10",
  },
  {
    icon: LineChart,
    title: "Analytics",
    description: "Visualize your impact with beautiful charts and progress tracking.",
    color: "text-cyan-500",
    bg: "bg-cyan-500/10",
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export const LandingPage = () => {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="landing-hero relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 -left-20 w-72 h-72 bg-primary/20 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-accent/20 rounded-full blur-3xl" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 max-w-4xl mx-auto"
        >
          {/* Logo */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
            className="w-20 h-20 mx-auto mb-8 rounded-2xl bg-primary flex items-center justify-center"
          >
            <Leaf className="w-10 h-10 text-primary-foreground" />
          </motion.div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black mb-6 tracking-tight">
            Track Your <span className="text-primary">Carbon</span>
            <br />
            Save The <span className="text-accent">Planet</span>
          </h1>

          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto mb-10">
            Carbonly helps you measure and reduce your environmental impact by tracking
            daily activities. Get AI-powered recommendations and compete with others.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register">
              <Button
                data-testid="get-started-btn"
                size="lg"
                className="rounded-full px-8 text-lg h-14 shadow-lg hover:shadow-xl transition-shadow"
              >
                Get Started Free
              </Button>
            </Link>
            <Link to="/login">
              <Button
                data-testid="login-btn"
                variant="outline"
                size="lg"
                className="rounded-full px-8 text-lg h-14"
              >
                Sign In
              </Button>
            </Link>
          </div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-16 flex flex-wrap justify-center gap-8"
          >
            {[
              { value: "10K+", label: "Users" },
              { value: "500K", label: "Activities Logged" },
              { value: "2.5M", label: "kg CO2 Tracked" },
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <div className="text-3xl font-bold text-primary">{stat.value}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="max-w-6xl mx-auto"
        >
          <motion.div variants={itemVariants} className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Everything You Need to Go Green
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Powerful features to help you understand, track, and reduce your carbon footprint.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <motion.div key={i} variants={itemVariants}>
                <Card className="h-full card-hover border-2">
                  <CardContent className="p-8">
                    <div className={`w-14 h-14 rounded-2xl ${feature.bg} flex items-center justify-center mb-6`}>
                      <feature.icon className={`w-7 h-7 ${feature.color}`} />
                    </div>
                    <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto"
        >
          <Card className="border-2 border-primary/20 bg-primary/5">
            <CardContent className="p-8 md:p-12 text-center">
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">
                Ready to Make a Difference?
              </h2>
              <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
                Join thousands of users who are taking action against climate change.
                Start tracking your carbon footprint today.
              </p>
              <Link to="/register">
                <Button
                  data-testid="cta-btn"
                  size="lg"
                  className="rounded-full px-10 text-lg h-14"
                >
                  Start Your Journey
                </Button>
              </Link>
            </CardContent>
          </Card>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Leaf className="w-5 h-5 text-primary" />
            <span className="font-bold">Carbonly</span>
          </div>
          <p className="text-sm text-muted-foreground">
            &copy; 2024 Carbonly. Making the world greener, one activity at a time.
          </p>
        </div>
      </footer>
    </div>
  );
};
