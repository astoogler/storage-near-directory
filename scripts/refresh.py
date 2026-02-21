#!/usr/bin/env python3
"""
Refresh Script — Updates business data from Google Places API.

Fetches businesses where last_verified_at is older than 30 days,
re-checks their rating, review count, hours, and phone number.

Usage:
    python refresh.py

Requires SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and GOOGLE_PLACES_API_KEY
in .env file.
"""

import logging
import os
import sys
import time
from datetime import datetime, timedelta

import requests
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
logger = logging.getLogger(__name__)

SUPABASE_URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
PLACES_API_KEY = os.getenv("GOOGLE_PLACES_API_KEY")


def main():
    if not all([SUPABASE_URL, SUPABASE_KEY, PLACES_API_KEY]):
        logger.error("Missing required environment variables. Check .env file.")
        sys.exit(1)

    supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

    # Get businesses needing refresh (last verified > 30 days ago or never)
    cutoff = (datetime.utcnow() - timedelta(days=30)).isoformat()

    result = supabase.table("businesses").select("id, name, lat, lng, phone").or_(
        f"last_verified_at.is.null,last_verified_at.lt.{cutoff}"
    ).execute()

    businesses = result.data or []
    logger.info(f"Found {len(businesses)} businesses needing refresh")

    if not businesses:
        logger.info("Nothing to refresh.")
        return

    # Cost estimate
    cost = len(businesses) * 0.032
    logger.info(f"Estimated cost: ~${cost:.2f} of $200 free monthly credit")

    updated = 0
    for i, biz in enumerate(businesses):
        logger.info(f"Refreshing {i + 1}/{len(businesses)}: {biz['name']}")

        if not (biz.get("lat") and biz.get("lng")):
            logger.warning(f"  Skipping — no coordinates")
            continue

        try:
            # Use Nearby Search to find the place by location
            url = "https://places.googleapis.com/v1/places:searchNearby"
            headers = {
                "Content-Type": "application/json",
                "X-Goog-Api-Key": PLACES_API_KEY,
                "X-Goog-FieldMask": "places.rating,places.userRatingCount,places.nationalPhoneNumber,places.currentOpeningHours",
            }
            body = {
                "locationRestriction": {
                    "circle": {
                        "center": {"latitude": biz["lat"], "longitude": biz["lng"]},
                        "radius": 50.0,
                    }
                },
                "maxResultCount": 1,
            }

            resp = requests.post(url, headers=headers, json=body)
            resp.raise_for_status()
            data = resp.json()

            places = data.get("places", [])
            if not places:
                logger.warning(f"  No Places result found")
                # Still update last_verified_at so we don't re-try immediately
                supabase.table("businesses").update({
                    "last_verified_at": datetime.utcnow().isoformat(),
                }).eq("id", biz["id"]).execute()
                continue

            place = places[0]
            old_rating = biz.get("rating")
            new_rating = place.get("rating")
            old_reviews = biz.get("review_count")
            new_reviews = place.get("userRatingCount")

            updates = {"last_verified_at": datetime.utcnow().isoformat()}

            if new_rating is not None:
                updates["rating"] = new_rating
            if new_reviews is not None:
                updates["review_count"] = new_reviews
            if place.get("nationalPhoneNumber"):
                updates["phone"] = place["nationalPhoneNumber"]

            supabase.table("businesses").update(updates).eq("id", biz["id"]).execute()

            logger.info(
                f"  Updated: rating {old_rating}→{new_rating}, "
                f"reviews {old_reviews}→{new_reviews}"
            )
            updated += 1

        except Exception as e:
            logger.error(f"  Error: {e}")

        time.sleep(1)  # Rate limit

    logger.info(f"")
    logger.info(f"Refresh complete. Updated {updated}/{len(businesses)} businesses.")


if __name__ == "__main__":
    main()
