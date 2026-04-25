from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from google import genai
from contextlib import asynccontextmanager

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
print("Using DB:", os.environ['DB_NAME'])

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'carbonly-secret-key-2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# OpenAI Configuration
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")

ai_client = None
if GEMINI_API_KEY:
    ai_client = genai.Client(api_key=GEMINI_API_KEY)

# Security
security = HTTPBearer()

# Create the main app
@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    client.close()

app = FastAPI(
    title="Carbonly API",
    description="AI-Powered Carbon Footprint Tracker",
    lifespan=lifespan
)

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# ==================== MODELS ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    level: int = 1
    total_carbon: float = 0.0
    streak_days: int = 0
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class ActivityCreate(BaseModel):
    category: str  # transport, food, energy
    activity_type: str  # car, bus, train, beef, chicken, electricity, etc.
    value: float  # km, kg, kWh depending on type
    date: Optional[str] = None
    notes: Optional[str] = None

class ActivityResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    category: str
    activity_type: str
    value: float
    carbon_footprint: float
    date: str
    notes: Optional[str] = None
    created_at: str

class BadgeResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    description: str
    icon: str
    category: str
    requirement: float
    unlocked: bool = False
    unlocked_at: Optional[str] = None

class ChallengeResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    description: str
    target: float
    current: float = 0.0
    category: str
    reward_points: int
    start_date: str
    end_date: str
    completed: bool = False

class LeaderboardEntry(BaseModel):
    rank: int
    user_id: str
    name: str
    total_carbon_saved: float
    level: int
    badges_count: int

class RecommendationRequest(BaseModel):
    focus_area: Optional[str] = None  # transport, food, energy, or None for general

class RecommendationResponse(BaseModel):
    recommendations: List[str]
    personalized: bool = True

class DashboardStats(BaseModel):
    total_carbon: float
    weekly_carbon: float
    monthly_carbon: float
    carbon_by_category: dict
    streak_days: int
    level: int
    level_progress: float
    badges_unlocked: int
    total_badges: int
    recent_activities: List[ActivityResponse]

# ==================== CARBON EMISSION FACTORS ====================

EMISSION_FACTORS = {
    "transport": {
        "car": 0.21,  # kg CO2 per km
        "bus": 0.089,
        "train": 0.041,
        "bike": 0.0,
        "walk": 0.0,
        "flight_short": 0.255,  # <1500km
        "flight_long": 0.195,   # >1500km
        "motorcycle": 0.103,
        "electric_car": 0.053,
    },
    "food": {
        "beef": 27.0,  # kg CO2 per kg
        "lamb": 39.2,
        "pork": 12.1,
        "chicken": 6.9,
        "fish": 6.1,
        "eggs": 4.8,
        "dairy": 3.2,
        "vegetables": 2.0,
        "fruits": 1.1,
        "grains": 2.7,
        "legumes": 2.0,
    },
    "energy": {
        "electricity": 0.4,  # kg CO2 per kWh
        "natural_gas": 2.0,  # kg CO2 per m³
        "heating_oil": 2.68,  # kg CO2 per liter
        "lpg": 1.51,
        "solar": 0.0,
        "wind": 0.0,
    }
}

# ==================== BADGES CONFIGURATION ====================

BADGES = [
    {"id": "first_log", "name": "First Step", "description": "Log your first activity", "icon": "leaf", "category": "general", "requirement": 1},
    {"id": "week_streak", "name": "Weekly Warrior", "description": "Maintain a 7-day streak", "icon": "flame", "category": "streak", "requirement": 7},
    {"id": "month_streak", "name": "Monthly Master", "description": "Maintain a 30-day streak", "icon": "crown", "category": "streak", "requirement": 30},
    {"id": "eco_transport", "name": "Green Commuter", "description": "Log 50 eco-friendly transport activities", "icon": "bike", "category": "transport", "requirement": 50},
    {"id": "carbon_saver_100", "name": "Carbon Saver", "description": "Save 100 kg of CO2", "icon": "tree", "category": "savings", "requirement": 100},
    {"id": "carbon_saver_500", "name": "Climate Champion", "description": "Save 500 kg of CO2", "icon": "globe", "category": "savings", "requirement": 500},
    {"id": "veggie_lover", "name": "Veggie Lover", "description": "Log 30 plant-based meals", "icon": "carrot", "category": "food", "requirement": 30},
    {"id": "energy_efficient", "name": "Energy Efficient", "description": "Reduce energy usage by 20%", "icon": "zap", "category": "energy", "requirement": 20},
    {"id": "level_5", "name": "Rising Star", "description": "Reach level 5", "icon": "star", "category": "level", "requirement": 5},
    {"id": "level_10", "name": "Eco Hero", "description": "Reach level 10", "icon": "award", "category": "level", "requirement": 10},
]

# ==================== HELPER FUNCTIONS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def calculate_carbon_footprint(category: str, activity_type: str, value: float) -> float:
    if category in EMISSION_FACTORS and activity_type in EMISSION_FACTORS[category]:
        return round(EMISSION_FACTORS[category][activity_type] * value, 2)
    return 0.0

def calculate_level(total_activities: int, total_carbon_saved: float) -> int:
    base_level = total_activities // 10 + 1
    bonus = int(total_carbon_saved / 100)
    return min(base_level + bonus, 50)

async def update_user_streak(user_id: str):
    today = datetime.now(timezone.utc).date()
    yesterday = today - timedelta(days=1)
    
    # Check if user logged activity today
    today_activity = await db.activities.find_one({
        "user_id": user_id,
        "date": {"$regex": f"^{today.isoformat()}"}
    })
    
    if today_activity:
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        last_activity_date = user.get("last_activity_date", "")
        
        if last_activity_date == yesterday.isoformat():
            # Continue streak
            await db.users.update_one(
                {"id": user_id},
                {"$inc": {"streak_days": 1}, "$set": {"last_activity_date": today.isoformat()}}
            )
        elif last_activity_date != today.isoformat():
            # Reset or start streak
            await db.users.update_one(
                {"id": user_id},
                {"$set": {"streak_days": 1, "last_activity_date": today.isoformat()}}
            )

async def check_and_unlock_badges(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    activities = await db.activities.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    user_badges = await db.user_badges.find({"user_id": user_id}, {"_id": 0}).to_list(100)
    unlocked_badge_ids = {b["badge_id"] for b in user_badges}
    
    new_badges = []
    
    for badge in BADGES:
        if badge["id"] in unlocked_badge_ids:
            continue
            
        unlocked = False
        
        if badge["id"] == "first_log" and len(activities) >= 1:
            unlocked = True
        elif badge["id"] == "week_streak" and user.get("streak_days", 0) >= 7:
            unlocked = True
        elif badge["id"] == "month_streak" and user.get("streak_days", 0) >= 30:
            unlocked = True
        elif badge["id"] == "eco_transport":
            eco_count = sum(1 for a in activities if a["category"] == "transport" and a["activity_type"] in ["bike", "walk", "train", "bus"])
            if eco_count >= 50:
                unlocked = True
        elif badge["id"] == "carbon_saver_100" and user.get("total_carbon_saved", 0) >= 100:
            unlocked = True
        elif badge["id"] == "carbon_saver_500" and user.get("total_carbon_saved", 0) >= 500:
            unlocked = True
        elif badge["id"] == "veggie_lover":
            veggie_count = sum(1 for a in activities if a["category"] == "food" and a["activity_type"] in ["vegetables", "fruits", "legumes", "grains"])
            if veggie_count >= 30:
                unlocked = True
        elif badge["id"] == "level_5" and user.get("level", 1) >= 5:
            unlocked = True
        elif badge["id"] == "level_10" and user.get("level", 1) >= 10:
            unlocked = True
        
        if unlocked:
            badge_doc = {
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "badge_id": badge["id"],
                "unlocked_at": datetime.now(timezone.utc).isoformat()
            }
            await db.user_badges.insert_one(badge_doc)
            new_badges.append(badge)
    
    return new_badges

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "name": user_data.name,
        "level": 1,
        "total_carbon": 0.0,
        "total_carbon_saved": 0.0,
        "streak_days": 0,
        "last_activity_date": "",
        "created_at": now
    }
    
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id, user_data.email)
    user_response = UserResponse(
        id=user_id,
        email=user_data.email,
        name=user_data.name,
        level=1,
        total_carbon=0.0,
        streak_days=0,
        created_at=now
    )
    
    return TokenResponse(access_token=token, user=user_response)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_token(user["id"], user["email"])
    user_response = UserResponse(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        level=user.get("level", 1),
        total_carbon=user.get("total_carbon", 0.0),
        streak_days=user.get("streak_days", 0),
        created_at=user["created_at"]
    )
    
    return TokenResponse(access_token=token, user=user_response)

@api_router.get("/auth/profile", response_model=UserResponse)
async def get_profile(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        name=current_user["name"],
        level=current_user.get("level", 1),
        total_carbon=current_user.get("total_carbon", 0.0),
        streak_days=current_user.get("streak_days", 0),
        created_at=current_user["created_at"]
    )

@api_router.put("/auth/profile", response_model=UserResponse)
async def update_profile(name: str, current_user: dict = Depends(get_current_user)):
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"name": name}})
    current_user["name"] = name
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        name=name,
        level=current_user.get("level", 1),
        total_carbon=current_user.get("total_carbon", 0.0),
        streak_days=current_user.get("streak_days", 0),
        created_at=current_user["created_at"]
    )

# ==================== ACTIVITY ROUTES ====================

@api_router.post("/activities", response_model=ActivityResponse)
async def create_activity(activity: ActivityCreate, current_user: dict = Depends(get_current_user)):
    activity_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    activity_date = activity.date or now.date().isoformat()
    
    carbon = calculate_carbon_footprint(activity.category, activity.activity_type, activity.value)
    
    activity_doc = {
        "id": activity_id,
        "user_id": current_user["id"],
        "category": activity.category,
        "activity_type": activity.activity_type,
        "value": activity.value,
        "carbon_footprint": carbon,
        "date": activity_date,
        "notes": activity.notes,
        "created_at": now.isoformat()
    }
    
    await db.activities.insert_one(activity_doc)
    
    # Update user totals
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$inc": {"total_carbon": carbon}}
    )
    
    # Update streak
    await update_user_streak(current_user["id"])
    
    # Update level
    activities_count = await db.activities.count_documents({"user_id": current_user["id"]})
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    new_level = calculate_level(activities_count, user.get("total_carbon_saved", 0))
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"level": new_level}})
    
    # Check badges
    await check_and_unlock_badges(current_user["id"])
    
    return ActivityResponse(
        id=activity_id,
        user_id=current_user["id"],
        category=activity.category,
        activity_type=activity.activity_type,
        value=activity.value,
        carbon_footprint=carbon,
        date=activity_date,
        notes=activity.notes,
        created_at=now.isoformat()
    )

@api_router.get("/activities", response_model=List[ActivityResponse])
async def get_activities(
    category: Optional[str] = None,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    query = {"user_id": current_user["id"]}
    if category:
        query["category"] = category
    
    activities = await db.activities.find(query, {"_id": 0}).sort("date", -1).limit(limit).to_list(limit)
    return [ActivityResponse(**a) for a in activities]

@api_router.get("/activities/{activity_id}", response_model=ActivityResponse)
async def get_activity(activity_id: str, current_user: dict = Depends(get_current_user)):
    activity = await db.activities.find_one(
        {"id": activity_id, "user_id": current_user["id"]},
        {"_id": 0}
    )
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")
    return ActivityResponse(**activity)

@api_router.delete("/activities/{activity_id}")
async def delete_activity(activity_id: str, current_user: dict = Depends(get_current_user)):
    activity = await db.activities.find_one(
        {"id": activity_id, "user_id": current_user["id"]},
        {"_id": 0}
    )
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")
    
    await db.activities.delete_one({"id": activity_id})
    
    # Update user totals
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$inc": {"total_carbon": -activity["carbon_footprint"]}}
    )
    
    return {"message": "Activity deleted successfully"}

# ==================== DASHBOARD ROUTES ====================

@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    week_ago = (now - timedelta(days=7)).isoformat()
    month_ago = (now - timedelta(days=30)).isoformat()
    
    # Get all user activities
    activities = await db.activities.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).to_list(1000)
    
    # Calculate totals
    total_carbon = sum(a["carbon_footprint"] for a in activities)
    weekly_carbon = sum(a["carbon_footprint"] for a in activities if a["date"] >= week_ago[:10])
    monthly_carbon = sum(a["carbon_footprint"] for a in activities if a["date"] >= month_ago[:10])
    
    # Carbon by category
    carbon_by_category = {"transport": 0, "food": 0, "energy": 0}
    for a in activities:
        if a["category"] in carbon_by_category:
            carbon_by_category[a["category"]] += a["carbon_footprint"]
    
    # Round values
    carbon_by_category = {k: round(v, 2) for k, v in carbon_by_category.items()}
    
    # Get badges
    user_badges = await db.user_badges.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(100)
    
    # Recent activities
    recent = sorted(activities, key=lambda x: x["date"], reverse=True)[:5]
    
    # Level progress
    activities_count = len(activities)
    current_level = current_user.get("level", 1)
    next_level_req = current_level * 10
    level_progress = min((activities_count % 10) / 10 * 100, 100)
    
    return DashboardStats(
        total_carbon=round(total_carbon, 2),
        weekly_carbon=round(weekly_carbon, 2),
        monthly_carbon=round(monthly_carbon, 2),
        carbon_by_category=carbon_by_category,
        streak_days=current_user.get("streak_days", 0),
        level=current_level,
        level_progress=level_progress,
        badges_unlocked=len(user_badges),
        total_badges=len(BADGES),
        recent_activities=[ActivityResponse(**a) for a in recent]
    )

@api_router.get("/dashboard/chart-data")
async def get_chart_data(period: str = "week", current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    
    if period == "week":
        days = 7
    elif period == "month":
        days = 30
    else:
        days = 365
    
    start_date = (now - timedelta(days=days)).date()
    
    activities = await db.activities.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).to_list(1000)
    
    # Group by date and category
    daily_data = {}
    for i in range(days):
        date = (start_date + timedelta(days=i)).isoformat()
        daily_data[date] = {"transport": 0, "food": 0, "energy": 0, "total": 0}
    
    for a in activities:
        if a["date"] in daily_data:
            daily_data[a["date"]][a["category"]] += a["carbon_footprint"]
            daily_data[a["date"]]["total"] += a["carbon_footprint"]
    
    # Format for charts
    labels = list(daily_data.keys())
    chart_data = {
        "labels": labels,
        "transport": [round(daily_data[d]["transport"], 2) for d in labels],
        "food": [round(daily_data[d]["food"], 2) for d in labels],
        "energy": [round(daily_data[d]["energy"], 2) for d in labels],
        "total": [round(daily_data[d]["total"], 2) for d in labels]
    }
    
    return chart_data

# ==================== BADGES ROUTES ====================

@api_router.get("/badges", response_model=List[BadgeResponse])
async def get_badges(current_user: dict = Depends(get_current_user)):
    user_badges = await db.user_badges.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(100)
    unlocked_map = {b["badge_id"]: b["unlocked_at"] for b in user_badges}
    
    badges = []
    for badge in BADGES:
        badges.append(BadgeResponse(
            id=badge["id"],
            name=badge["name"],
            description=badge["description"],
            icon=badge["icon"],
            category=badge["category"],
            requirement=badge["requirement"],
            unlocked=badge["id"] in unlocked_map,
            unlocked_at=unlocked_map.get(badge["id"])
        ))
    
    return badges

# ==================== LEADERBOARD ROUTES ====================

@api_router.get("/leaderboard", response_model=List[LeaderboardEntry])
async def get_leaderboard(limit: int = 10):
    users = await db.users.find({}, {"_id": 0, "password": 0}).sort("total_carbon_saved", -1).limit(limit).to_list(limit)
    
    leaderboard = []
    for i, user in enumerate(users):
        badges_count = await db.user_badges.count_documents({"user_id": user["id"]})
        leaderboard.append(LeaderboardEntry(
            rank=i + 1,
            user_id=user["id"],
            name=user["name"],
            total_carbon_saved=user.get("total_carbon_saved", 0),
            level=user.get("level", 1),
            badges_count=badges_count
        ))
    
    return leaderboard

# ==================== CHALLENGES ROUTES ====================

@api_router.get("/challenges", response_model=List[ChallengeResponse])
async def get_challenges(current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    
    # Generate weekly challenges based on current week
    week_start = (now - timedelta(days=now.weekday())).date().isoformat()
    week_end = (now + timedelta(days=6-now.weekday())).date().isoformat()
    
    challenges = [
        {
            "id": "weekly_transport",
            "name": "Green Commute Week",
            "description": "Use eco-friendly transport 5 times this week",
            "target": 5,
            "category": "transport",
            "reward_points": 50,
            "start_date": week_start,
            "end_date": week_end
        },
        {
            "id": "weekly_food",
            "name": "Plant-Based Challenge",
            "description": "Log 7 plant-based meals this week",
            "target": 7,
            "category": "food",
            "reward_points": 70,
            "start_date": week_start,
            "end_date": week_end
        },
        {
            "id": "weekly_energy",
            "name": "Energy Saver",
            "description": "Keep daily energy usage under 10 kWh for 5 days",
            "target": 5,
            "category": "energy",
            "reward_points": 60,
            "start_date": week_start,
            "end_date": week_end
        }
    ]
    
    # Calculate progress for each challenge
    activities = await db.activities.find({
        "user_id": current_user["id"],
        "date": {"$gte": week_start, "$lte": week_end}
    }, {"_id": 0}).to_list(1000)
    
    result = []
    for c in challenges:
        current = 0
        if c["id"] == "weekly_transport":
            current = sum(1 for a in activities if a["category"] == "transport" and a["activity_type"] in ["bike", "walk", "train", "bus"])
        elif c["id"] == "weekly_food":
            current = sum(1 for a in activities if a["category"] == "food" and a["activity_type"] in ["vegetables", "fruits", "legumes", "grains"])
        elif c["id"] == "weekly_energy":
            # Count days with low energy
            daily_energy = {}
            for a in activities:
                if a["category"] == "energy":
                    daily_energy[a["date"]] = daily_energy.get(a["date"], 0) + a["value"]
            current = sum(1 for v in daily_energy.values() if v < 10)
        
        result.append(ChallengeResponse(
            id=c["id"],
            name=c["name"],
            description=c["description"],
            target=c["target"],
            current=current,
            category=c["category"],
            reward_points=c["reward_points"],
            start_date=c["start_date"],
            end_date=c["end_date"],
            completed=current >= c["target"]
        ))
    
    return result

# ==================== AI RECOMMENDATIONS ROUTES ====================

@api_router.post("/recommendations", response_model=RecommendationResponse)
async def get_recommendations(
    request: RecommendationRequest,
    current_user: dict = Depends(get_current_user)
):
    # Get user's activity data for context
    activities = await db.activities.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).sort("date", -1).limit(50).to_list(50)
    
    # Calculate category totals
    category_totals = {"transport": 0, "food": 0, "energy": 0}
    for a in activities:
        if a["category"] in category_totals:
            category_totals[a["category"]] += a["carbon_footprint"]
    
    # Find highest impact category
    if category_totals:
        highest_category = max(category_totals, key=category_totals.get)
    else:
        highest_category = "general"
    
    focus = request.focus_area or highest_category
    
    # Create context for AI
    context = f"""
User carbon footprint data (last 50 activities):
- Transport: {round(category_totals['transport'], 2)} kg CO2
- Food: {round(category_totals['food'], 2)} kg CO2  
- Energy: {round(category_totals['energy'], 2)} kg CO2
- Total: {round(sum(category_totals.values()), 2)} kg CO2

Focus area: {focus}
User level: {current_user.get('level', 1)}
Streak days: {current_user.get('streak_days', 0)}
"""
    
    # Try AI recommendations first
    # Try Gemini AI recommendations first
    if ai_client:
        try:
            prompt = f"""
You are an eco-friendly lifestyle coach helping users reduce their carbon footprint.

User carbon footprint data:
Transport: {round(category_totals['transport'], 2)} kg CO2
Food: {round(category_totals['food'], 2)} kg CO2
Energy: {round(category_totals['energy'], 2)} kg CO2

Focus area: {focus}
User level: {current_user.get('level', 1)}
Streak days: {current_user.get('streak_days', 0)}

Provide 3-5 actionable recommendations to reduce carbon emissions.
Each recommendation should be concise and practical.
"""

            response = ai_client.models.generate_content(
                model="gemini-1.5-flash",
                contents=prompt
            )

            text = response.text

            lines = [line.strip() for line in text.split("\n") if line.strip()]
            recommendations = []

            for line in lines:
                if line and line[0].isdigit():
                    line = line.lstrip("0123456789. ").strip()
                recommendations.append(line)

                if recommendations:
                    return RecommendationResponse(
                    recommendations=recommendations[:5],
                    personalized=True
                )

        except Exception as e:
            logging.error(f"Gemini recommendation error: {e}")
    
    # Fallback to rule-based recommendations
    recommendations = []
    
    if focus == "transport" or category_totals["transport"] > category_totals["food"]:
        recommendations.extend([
            "Consider cycling or walking for trips under 3km - it's free and great exercise!",
            "Try public transit for your commute - buses emit 75% less CO2 per passenger than cars.",
            "If you must drive, consider carpooling to split emissions with others.",
            "Plan errands efficiently to reduce total driving distance."
        ])
    
    if focus == "food" or category_totals["food"] > category_totals["energy"]:
        recommendations.extend([
            "Replace one beef meal per week with chicken or fish to cut food emissions by 20%.",
            "Try 'Meatless Mondays' - plant-based meals have 10x lower carbon footprint.",
            "Buy local and seasonal produce to reduce transportation emissions.",
            "Reduce food waste by meal planning and using leftovers creatively."
        ])
    
    if focus == "energy" or category_totals["energy"] > 0:
        recommendations.extend([
            "Switch to LED bulbs - they use 75% less energy than incandescent lights.",
            "Unplug devices when not in use - phantom power can account for 10% of energy bills.",
            "Lower your thermostat by 1°C to save up to 10% on heating costs.",
            "Use cold water for laundry - 90% of washing machine energy goes to heating water."
        ])
    
    if not recommendations:
        recommendations = [
            "Start tracking your daily activities to identify your biggest carbon sources.",
            "Set a goal to reduce your carbon footprint by 10% this month.",
            "Share your progress with friends - social accountability increases success!",
            "Explore renewable energy options for your home.",
            "Consider offsetting unavoidable emissions through certified programs."
        ]
    
    return RecommendationResponse(recommendations=recommendations[:5], personalized=False)

# ==================== EMISSION FACTORS ROUTE ====================

@api_router.get("/emission-factors")
async def get_emission_factors():
    return EMISSION_FACTORS

# ==================== ROOT ROUTE ====================

@api_router.get("/")
async def root():
    return {"message": "Carbonly API - AI-Powered Carbon Footprint Tracker"}

 # ==================== SIMPLE ROUTES FOR FRONTEND ====================

@app.post("/signup")
async def simple_signup(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="User already exists")

    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()

    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "name": user_data.name,
        "level": 1,
        "total_carbon": 0.0,
        "total_carbon_saved": 0.0,
        "streak_days": 0,
        "last_activity_date": "",
        "created_at": now
    }

    await db.users.insert_one(user_doc)

    return {"message": "User created successfully"}


@app.post("/login")
async def simple_login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})

    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_token(user["id"], user["email"])

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "email": user["email"],
            "name": user["name"]
        }
    }

# Include the router
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
