#!/usr/bin/env python3
"""
Seed Script — Populates the database with sample data for development.

Usage:
    python seed.py

Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env file.
"""

import json
import os
import sys
import uuid
from datetime import datetime

from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

SUPABASE_URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")


def main():
    if not all([SUPABASE_URL, SUPABASE_KEY]):
        print("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env")
        sys.exit(1)

    supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

    # Categories
    categories = [
        {"id": str(uuid.uuid4()), "slug": "medical-spas", "name": "Medical Spas",
         "description": "Botox, fillers, and aesthetic treatments",
         "long_description": "Medical spas combine relaxing spa experiences with medical-grade treatments. Services typically include Botox, dermal fillers, laser treatments, and skin rejuvenation procedures performed by licensed professionals.",
         "icon": "💉", "display_order": 1},
        {"id": str(uuid.uuid4()), "slug": "auto-repair", "name": "Auto Repair",
         "description": "Mechanics and auto body shops",
         "long_description": "Find trusted auto repair shops near you. From oil changes and brake repairs to engine diagnostics and collision repair, these shops keep your vehicle running smoothly.",
         "icon": "🔧", "display_order": 2},
    ]

    # Cities
    cities = [
        {"id": str(uuid.uuid4()), "slug": "miami", "name": "Miami", "state": "Florida", "state_abbr": "FL",
         "lat": 25.7617, "lng": -80.1918, "population": 442241,
         "intro_copy": "Miami is a vibrant coastal city known for its diverse culture, beautiful beaches, and thriving business scene. The city offers a wide range of local services for residents and visitors.",
         "neighborhoods": json.dumps(["South Beach", "Brickell", "Wynwood", "Coral Gables", "Little Havana"])},
        {"id": str(uuid.uuid4()), "slug": "austin", "name": "Austin", "state": "Texas", "state_abbr": "TX",
         "lat": 30.2672, "lng": -97.7431, "population": 964177,
         "intro_copy": "Austin, the capital of Texas, is known for its live music scene, tech industry, and outdoor recreation. The city has a growing number of local businesses serving its expanding population.",
         "neighborhoods": json.dumps(["Downtown", "East Austin", "South Congress", "Zilker", "Domain"])},
        {"id": str(uuid.uuid4()), "slug": "los-angeles", "name": "Los Angeles", "state": "California", "state_abbr": "CA",
         "lat": 34.0522, "lng": -118.2437, "population": 3898747,
         "intro_copy": "Los Angeles is the entertainment capital of the world, home to diverse neighborhoods, world-class dining, and a wide array of local services.",
         "neighborhoods": json.dumps(["Hollywood", "Beverly Hills", "Santa Monica", "Venice", "Silver Lake"])},
    ]

    now = datetime.utcnow().isoformat()

    # Businesses
    businesses = [
        {"slug": "glow-aesthetics-miami", "name": "Glow Aesthetics", "tagline": "Your skin, perfected",
         "category_id": categories[0]["id"], "city_id": cities[0]["id"],
         "address": "1234 Collins Ave, Miami Beach, FL 33139",
         "lat": 25.7907, "lng": -80.1300, "phone": "305-555-0101",
         "website": "https://glowaesthetics.example.com", "price_range": 3,
         "rating": 4.8, "review_count": 127, "description": "Glow Aesthetics is a premier medical spa in Miami Beach offering Botox, fillers, laser treatments, and skin rejuvenation. Our board-certified team ensures natural-looking results.",
         "services": json.dumps(["Botox", "Dermal Fillers", "Laser Skin Resurfacing", "Chemical Peels", "Microneedling"]),
         "is_featured": True, "is_verified": True, "last_verified_at": now,
         "hours": json.dumps({"mon": {"open": "09:00", "close": "18:00", "closed": False}, "tue": {"open": "09:00", "close": "18:00", "closed": False}, "wed": {"open": "09:00", "close": "18:00", "closed": False}, "thu": {"open": "09:00", "close": "20:00", "closed": False}, "fri": {"open": "09:00", "close": "18:00", "closed": False}, "sat": {"open": "10:00", "close": "16:00", "closed": False}, "sun": {"open": "00:00", "close": "00:00", "closed": True}})},

        {"slug": "skin-studio-miami", "name": "Skin Studio Miami", "tagline": "Where science meets beauty",
         "category_id": categories[0]["id"], "city_id": cities[0]["id"],
         "address": "456 Brickell Ave, Miami, FL 33131",
         "lat": 25.7641, "lng": -80.1914, "phone": "305-555-0102",
         "price_range": 4, "rating": 4.9, "review_count": 89,
         "description": "Skin Studio Miami specializes in advanced aesthetic treatments including Botox, PDO threads, and IV therapy. Located in the heart of Brickell.",
         "services": json.dumps(["Botox", "PDO Threads", "IV Therapy", "Lip Fillers"]),
         "is_featured": True, "is_verified": True, "last_verified_at": now,
         "hours": json.dumps({"mon": {"open": "10:00", "close": "19:00", "closed": False}, "tue": {"open": "10:00", "close": "19:00", "closed": False}, "wed": {"open": "10:00", "close": "19:00", "closed": False}, "thu": {"open": "10:00", "close": "19:00", "closed": False}, "fri": {"open": "10:00", "close": "17:00", "closed": False}, "sat": {"open": "10:00", "close": "15:00", "closed": False}, "sun": {"open": "00:00", "close": "00:00", "closed": True}})},

        {"slug": "rejuvenate-medspa-miami", "name": "Rejuvenate MedSpa", "tagline": "Look younger, feel better",
         "category_id": categories[0]["id"], "city_id": cities[0]["id"],
         "address": "789 Coral Way, Miami, FL 33145",
         "lat": 25.7518, "lng": -80.2266, "phone": "305-555-0103",
         "price_range": 2, "rating": 4.5, "review_count": 203,
         "description": "Affordable aesthetic treatments in Coral Way. Rejuvenate MedSpa offers Botox starting at competitive prices with experienced injectors.",
         "services": json.dumps(["Botox", "Fillers", "Laser Hair Removal"]),
         "is_featured": False, "is_verified": True, "last_verified_at": now,
         "hours": json.dumps({"mon": {"open": "08:00", "close": "17:00", "closed": False}, "tue": {"open": "08:00", "close": "17:00", "closed": False}, "wed": {"open": "08:00", "close": "17:00", "closed": False}, "thu": {"open": "08:00", "close": "17:00", "closed": False}, "fri": {"open": "08:00", "close": "17:00", "closed": False}, "sat": {"open": "09:00", "close": "14:00", "closed": False}, "sun": {"open": "00:00", "close": "00:00", "closed": True}})},

        {"slug": "austin-auto-pros", "name": "Austin Auto Pros", "tagline": "Honest service, fair prices",
         "category_id": categories[1]["id"], "city_id": cities[1]["id"],
         "address": "321 S Congress Ave, Austin, TX 78704",
         "lat": 30.2470, "lng": -97.7494, "phone": "512-555-0201",
         "price_range": 2, "rating": 4.7, "review_count": 312,
         "description": "Austin Auto Pros provides comprehensive auto repair services including oil changes, brake repair, engine diagnostics, and transmission service.",
         "services": json.dumps(["Oil Change", "Brake Repair", "Engine Diagnostics", "Transmission", "AC Repair"]),
         "is_featured": True, "is_verified": True, "last_verified_at": now,
         "hours": json.dumps({"mon": {"open": "07:30", "close": "18:00", "closed": False}, "tue": {"open": "07:30", "close": "18:00", "closed": False}, "wed": {"open": "07:30", "close": "18:00", "closed": False}, "thu": {"open": "07:30", "close": "18:00", "closed": False}, "fri": {"open": "07:30", "close": "18:00", "closed": False}, "sat": {"open": "08:00", "close": "14:00", "closed": False}, "sun": {"open": "00:00", "close": "00:00", "closed": True}})},

        {"slug": "la-beauty-lounge", "name": "LA Beauty Lounge", "tagline": "Hollywood's best-kept secret",
         "category_id": categories[0]["id"], "city_id": cities[2]["id"],
         "address": "100 N La Cienega Blvd, Los Angeles, CA 90048",
         "lat": 34.0736, "lng": -118.3765, "phone": "323-555-0301",
         "price_range": 4, "rating": 4.6, "review_count": 178,
         "description": "LA Beauty Lounge brings celebrity-grade aesthetic treatments to everyone. Located on La Cienega, we offer Botox, filler, and body sculpting.",
         "services": json.dumps(["Botox", "Fillers", "CoolSculpting", "PRP Facial"]),
         "is_featured": True, "is_verified": True, "last_verified_at": now,
         "hours": json.dumps({"mon": {"open": "09:00", "close": "19:00", "closed": False}, "tue": {"open": "09:00", "close": "19:00", "closed": False}, "wed": {"open": "09:00", "close": "19:00", "closed": False}, "thu": {"open": "09:00", "close": "21:00", "closed": False}, "fri": {"open": "09:00", "close": "19:00", "closed": False}, "sat": {"open": "10:00", "close": "17:00", "closed": False}, "sun": {"open": "11:00", "close": "16:00", "closed": False}})},
    ]

    # Insert data
    print("Seeding categories...")
    supabase.table("categories").upsert(categories, on_conflict="slug").execute()

    print("Seeding cities...")
    supabase.table("cities").upsert(cities, on_conflict="slug").execute()

    print("Seeding businesses...")
    supabase.table("businesses").upsert(businesses, on_conflict="slug").execute()

    # Seed some reviews
    reviews = [
        {"business_id": None, "business_slug": "glow-aesthetics-miami", "author_name": "Sarah M.", "rating": 5, "body": "Amazing experience! The staff was professional and my results look so natural. Highly recommend for anyone considering Botox.", "source": "google"},
        {"business_id": None, "business_slug": "glow-aesthetics-miami", "author_name": "Jessica T.", "rating": 5, "body": "Best medspa in Miami! I've been coming here for over a year and the results are consistently excellent.", "source": "google"},
        {"business_id": None, "business_slug": "austin-auto-pros", "author_name": "Mike R.", "rating": 5, "body": "Honest mechanics that don't try to upsell you. Fixed my brake issue quickly and at a fair price.", "source": "google"},
        {"business_id": None, "business_slug": "austin-auto-pros", "author_name": "David L.", "rating": 4, "body": "Good work, reasonable prices. Wait time was a bit long but the quality of service makes up for it.", "source": "google"},
    ]

    # Look up business IDs
    biz_result = supabase.table("businesses").select("id, slug").execute()
    biz_map = {b["slug"]: b["id"] for b in biz_result.data}

    for review in reviews:
        slug = review.pop("business_slug")
        if slug in biz_map:
            review["business_id"] = biz_map[slug]
        else:
            continue

    print("Seeding reviews...")
    supabase.table("reviews").insert(reviews).execute()

    print("")
    print("Seed complete!")
    print(f"  Categories: {len(categories)}")
    print(f"  Cities: {len(cities)}")
    print(f"  Businesses: {len(businesses)}")
    print(f"  Reviews: {len(reviews)}")


if __name__ == "__main__":
    main()
