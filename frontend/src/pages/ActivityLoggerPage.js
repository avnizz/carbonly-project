import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import axios from "axios";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import {
  Car,
  Utensils,
  Zap,
  CalendarIcon,
  Loader2,
  Plus,
  Bike,
  Bus,
  Train,
  Plane,
  Beef,
  Carrot,
  Egg,
  Lightbulb,
  Flame,
} from "lucide-react";

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const activityTypes = {
  transport: [
    { value: "car", label: "Car", icon: Car, unit: "km" },
    { value: "electric_car", label: "Electric Car", icon: Car, unit: "km" },
    { value: "bus", label: "Bus", icon: Bus, unit: "km" },
    { value: "train", label: "Train", icon: Train, unit: "km" },
    { value: "bike", label: "Bicycle", icon: Bike, unit: "km" },
    { value: "walk", label: "Walking", icon: Bike, unit: "km" },
    { value: "motorcycle", label: "Motorcycle", icon: Car, unit: "km" },
    { value: "flight_short", label: "Short Flight (<1500km)", icon: Plane, unit: "km" },
    { value: "flight_long", label: "Long Flight (>1500km)", icon: Plane, unit: "km" },
  ],
  food: [
    { value: "beef", label: "Beef", icon: Beef, unit: "kg" },
    { value: "lamb", label: "Lamb", icon: Beef, unit: "kg" },
    { value: "pork", label: "Pork", icon: Beef, unit: "kg" },
    { value: "chicken", label: "Chicken", icon: Beef, unit: "kg" },
    { value: "fish", label: "Fish", icon: Beef, unit: "kg" },
    { value: "eggs", label: "Eggs", icon: Egg, unit: "kg" },
    { value: "dairy", label: "Dairy", icon: Egg, unit: "kg" },
    { value: "vegetables", label: "Vegetables", icon: Carrot, unit: "kg" },
    { value: "fruits", label: "Fruits", icon: Carrot, unit: "kg" },
    { value: "grains", label: "Grains", icon: Carrot, unit: "kg" },
    { value: "legumes", label: "Legumes", icon: Carrot, unit: "kg" },
  ],
  energy: [
    { value: "electricity", label: "Electricity", icon: Lightbulb, unit: "kWh" },
    { value: "natural_gas", label: "Natural Gas", icon: Flame, unit: "m³" },
    { value: "heating_oil", label: "Heating Oil", icon: Flame, unit: "L" },
    { value: "lpg", label: "LPG", icon: Flame, unit: "kg" },
    { value: "solar", label: "Solar Power", icon: Lightbulb, unit: "kWh" },
    { value: "wind", label: "Wind Power", icon: Lightbulb, unit: "kWh" },
  ],
};

const categoryColors = {
  transport: { bg: "bg-blue-500/10", text: "text-blue-500", border: "border-blue-500/30" },
  food: { bg: "bg-emerald-500/10", text: "text-emerald-500", border: "border-emerald-500/30" },
  energy: { bg: "bg-amber-500/10", text: "text-amber-500", border: "border-amber-500/30" },
};

const categoryIcons = {
  transport: Car,
  food: Utensils,
  energy: Zap,
};

export const ActivityLoggerPage = () => {
  const [category, setCategory] = useState("transport");
  const [activityType, setActivityType] = useState("");
  const [value, setValue] = useState("");
  const [date, setDate] = useState(new Date());
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const currentTypes = activityTypes[category] || [];
  const selectedType = currentTypes.find((t) => t.value === activityType);

  const handleCategoryChange = (newCategory) => {
    setCategory(newCategory);
    setActivityType("");
    setValue("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!activityType) {
      toast.error("Please select an activity type");
      return;
    }

    if (!value || parseFloat(value) <= 0) {
      toast.error("Please enter a valid value");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/activities`, {
        category,
        activity_type: activityType,
        value: parseFloat(value),
        date: format(date, "yyyy-MM-dd"),
        notes: notes || null,
      });

      toast.success(
        `Activity logged! Carbon footprint: ${response.data.carbon_footprint} kg CO2`,
        { duration: 4000 }
      );

      // Reset form
      setActivityType("");
      setValue("");
      setNotes("");
      setDate(new Date());

      // Optional: Navigate to dashboard
      // navigate("/dashboard");
    } catch (error) {
      const message = error.response?.data?.detail || "Failed to log activity";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const CategoryIcon = categoryIcons[category];
  const colors = categoryColors[category];

  return (
    <div className="max-w-2xl mx-auto space-y-8" data-testid="activity-logger-page">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Log Activity</h1>
        <p className="text-muted-foreground">Track your daily activities to measure your carbon footprint</p>
      </div>

      {/* Category Tabs */}
      <Tabs value={category} onValueChange={handleCategoryChange}>
        <TabsList className="grid grid-cols-3 h-auto p-1">
          {Object.keys(activityTypes).map((cat) => {
            const Icon = categoryIcons[cat];
            const isActive = category === cat;
            return (
              <TabsTrigger
                key={cat}
                value={cat}
                data-testid={`category-tab-${cat}`}
                className="flex items-center gap-2 py-3 capitalize"
              >
                <Icon size={18} />
                <span className="hidden sm:inline">{cat}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {Object.keys(activityTypes).map((cat) => (
          <TabsContent key={cat} value={cat}>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Card className={`border-2 ${categoryColors[cat].border}`}>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl ${categoryColors[cat].bg} flex items-center justify-center`}>
                      {(() => {
                        const Icon = categoryIcons[cat];
                        return <Icon className={`w-6 h-6 ${categoryColors[cat].text}`} />;
                      })()}
                    </div>
                    <div>
                      <CardTitle className="capitalize">{cat} Activity</CardTitle>
                      <CardDescription>
                        {cat === "transport" && "Log your travel and commute"}
                        {cat === "food" && "Track your meals and food consumption"}
                        {cat === "energy" && "Record your energy usage"}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Activity Type */}
                    <div className="space-y-2">
                      <Label>Activity Type</Label>
                      <Select value={activityType} onValueChange={setActivityType}>
                        <SelectTrigger data-testid="activity-type-select">
                          <SelectValue placeholder="Select activity type" />
                        </SelectTrigger>
                        <SelectContent>
                          {currentTypes.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              <div className="flex items-center gap-2">
                                <type.icon size={16} />
                                <span>{type.label}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Value Input */}
                    <div className="space-y-2">
                      <Label>
                        Amount {selectedType && `(${selectedType.unit})`}
                      </Label>
                      <Input
                        data-testid="activity-value-input"
                        type="number"
                        step="0.1"
                        min="0"
                        placeholder={`Enter ${selectedType?.unit || "value"}`}
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        disabled={loading}
                      />
                    </div>

                    {/* Date Picker */}
                    <div className="space-y-2">
                      <Label>Date</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            data-testid="date-picker-btn"
                            className="w-full justify-start text-left font-normal"
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {date ? format(date, "PPP") : "Pick a date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={date}
                            onSelect={(d) => d && setDate(d)}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    {/* Notes */}
                    <div className="space-y-2">
                      <Label>Notes (optional)</Label>
                      <Textarea
                        data-testid="activity-notes-input"
                        placeholder="Add any notes about this activity..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        disabled={loading}
                        rows={3}
                      />
                    </div>

                    {/* Submit Button */}
                    <Button
                      type="submit"
                      data-testid="log-activity-btn"
                      className="w-full h-12 rounded-xl"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Logging...
                        </>
                      ) : (
                        <>
                          <Plus className="mr-2 h-4 w-4" />
                          Log Activity
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>
        ))}
      </Tabs>

      {/* Quick Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Emission Factors Reference</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className={`p-4 rounded-xl ${categoryColors.transport.bg}`}>
              <div className={`font-medium ${categoryColors.transport.text} mb-2`}>Transport</div>
              <div className="text-sm text-muted-foreground space-y-1">
                <div>Car: 0.21 kg/km</div>
                <div>Bus: 0.089 kg/km</div>
                <div>Train: 0.041 kg/km</div>
              </div>
            </div>
            <div className={`p-4 rounded-xl ${categoryColors.food.bg}`}>
              <div className={`font-medium ${categoryColors.food.text} mb-2`}>Food</div>
              <div className="text-sm text-muted-foreground space-y-1">
                <div>Beef: 27 kg/kg</div>
                <div>Chicken: 6.9 kg/kg</div>
                <div>Vegetables: 2 kg/kg</div>
              </div>
            </div>
            <div className={`p-4 rounded-xl ${categoryColors.energy.bg}`}>
              <div className={`font-medium ${categoryColors.energy.text} mb-2`}>Energy</div>
              <div className="text-sm text-muted-foreground space-y-1">
                <div>Electricity: 0.4 kg/kWh</div>
                <div>Natural Gas: 2.0 kg/m³</div>
                <div>Solar: 0 kg/kWh</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
