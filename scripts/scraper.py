#!/usr/bin/env python3
"""
Directory Scraper — Scrapes Google Maps for businesses and enriches with Places API.

Usage:
    python scraper.py --query "botox clinics" --city "Miami, FL" --limit 50
    python scraper.py --query "auto repair" --city "Austin, TX" --limit 20 --dry-run

Outputs: businesses.csv formatted for admin CSV import.

COST WARNING: Each Google Places API detail call costs ~$0.032.
The script will show estimated cost and ask for confirmation before proceeding.
"""

import argparse
import csv
import json
import logging
import os
import re
import sys
import time
from datetime import datetime

import requests
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
logger = logging.getLogger(__name__)

PLACES_API_KEY = os.getenv("GOOGLE_PLACES_API_KEY")
COST_PER_DETAIL_CALL = 0.032
FREE_MONTHLY_CREDIT = 200.0


def slugify(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[\s]+", "-", text)
    text = re.sub(r"-+", "-", text)
    return text


def search_places(query: str, city: str, limit: int = 50) -> list[dict]:
    """Search Google Places Text Search API for businesses."""
    if not PLACES_API_KEY:
        logger.error("GOOGLE_PLACES_API_KEY not set in environment")
        sys.exit(1)

    url = "https://places.googleapis.com/v1/places:searchText"
    headers = {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": PLACES_API_KEY,
        "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.websiteUri,places.nationalPhoneNumber,places.currentOpeningHours,places.priceLevel,places.photos",
    }

    results = []
    page_token = None

    while len(results) < limit:
        body = {
            "textQuery": f"{query} in {city}",
            "maxResultCount": min(20, limit - len(results)),
        }
        if page_token:
            body["pageToken"] = page_token

        logger.info(f"Searching: '{query}' in '{city}' (found {len(results)} so far)")

        try:
            resp = requests.post(url, headers=headers, json=body)
            resp.raise_for_status()
            data = resp.json()
        except requests.RequestException as e:
            logger.error(f"Search API error: {e}")
            break

        places = data.get("places", [])
        if not places:
            break

        results.extend(places)
        page_token = data.get("nextPageToken")

        if not page_token:
            break

        time.sleep(1)  # Rate limiting

    return results[:limit]


def enrich_place(place: dict, category_slug: str, city_slug: str, city_name: str, state_abbr: str) -> dict:
    """Transform a Places API result into our CSV format."""
    name = place.get("displayName", {}).get("text", "Unknown")
    address = place.get("formattedAddress", "")
    location = place.get("location", {})

    # Parse hours
    hours = {}
    opening_hours = place.get("currentOpeningHours", {})
    periods = opening_hours.get("periods", [])
    day_map = {0: "sun", 1: "mon", 2: "tue", 3: "wed", 4: "thu", 5: "fri", 6: "sat"}

    for period in periods:
        open_info = period.get("open", {})
        close_info = period.get("close", {})
        day_num = open_info.get("day", 0)
        day_key = day_map.get(day_num, "mon")

        open_time = f"{open_info.get('hour', 9):02d}:{open_info.get('minute', 0):02d}"
        close_time = f"{close_info.get('hour', 17):02d}:{close_info.get('minute', 0):02d}"

        hours[day_key] = {"open": open_time, "close": close_time, "closed": False}

    # Fill in missing days as closed
    for day in day_map.values():
        if day not in hours:
            hours[day] = {"open": "09:00", "close": "17:00", "closed": True}

    # Price level
    price_map = {"PRICE_LEVEL_FREE": 1, "PRICE_LEVEL_INEXPENSIVE": 1,
                 "PRICE_LEVEL_MODERATE": 2, "PRICE_LEVEL_EXPENSIVE": 3,
                 "PRICE_LEVEL_VERY_EXPENSIVE": 4}
    price_range = price_map.get(place.get("priceLevel", ""), None)

    slug = slugify(f"{name}-{city_name}")

    return {
        "name": name,
        "slug": slug,
        "tagline": "",
        "address": address,
        "lat": location.get("latitude", ""),
        "lng": location.get("longitude", ""),
        "phone": place.get("nationalPhoneNumber", ""),
        "website": place.get("websiteUri", ""),
        "price_range": price_range or "",
        "rating": place.get("rating", ""),
        "review_count": place.get("userRatingCount", 0),
        "description": f"{name} is a {category_slug.replace('-', ' ')} located in {city_name}, {state_abbr}.",
        "services": "",
        "is_featured": "false",
        "is_verified": "false",
        "hours": json.dumps(hours),
        "meta_title": f"{name} - {category_slug.replace('-', ' ').title()} in {city_name}, {state_abbr}",
        "meta_description": f"{name} is a top-rated {category_slug.replace('-', ' ')} in {city_name}, {state_abbr}. Read reviews, check hours, and contact today.",
    }


def main():
    parser = argparse.ArgumentParser(description="Scrape businesses for your directory")
    parser.add_argument("--query", required=True, help='Search query, e.g. "botox clinics"')
    parser.add_argument("--city", required=True, help='City + state, e.g. "Miami, FL"')
    parser.add_argument("--limit", type=int, default=50, help="Max businesses to scrape (default: 50)")
    parser.add_argument("--output", default="businesses.csv", help="Output CSV filename")
    parser.add_argument("--dry-run", action="store_true", help="Show cost estimate without scraping")
    args = parser.parse_args()

    # Parse city/state
    city_parts = args.city.split(",")
    city_name = city_parts[0].strip()
    state_abbr = city_parts[1].strip() if len(city_parts) > 1 else ""
    city_slug = slugify(city_name)
    category_slug = slugify(args.query)

    # Cost estimate
    estimated_cost = args.limit * COST_PER_DETAIL_CALL
    logger.info(f"")
    logger.info(f"=== COST ESTIMATE ===")
    logger.info(f"Query: '{args.query}' in '{args.city}'")
    logger.info(f"Limit: {args.limit} businesses")
    logger.info(f"Estimated API calls: ~{args.limit}")
    logger.info(f"Estimated cost: ~${estimated_cost:.2f} of ${FREE_MONTHLY_CREDIT:.2f} free monthly credit")
    logger.info(f"=====================")
    logger.info(f"")

    if args.dry_run:
        logger.info("Dry run — no API calls made.")
        return

    # Confirm
    response = input(f"Proceed with scraping? This will use ~${estimated_cost:.2f} of API credit. [y/N] ")
    if response.lower() != "y":
        logger.info("Cancelled.")
        return

    # Search
    places = search_places(args.query, args.city, args.limit)
    logger.info(f"Found {len(places)} businesses")

    if not places:
        logger.warning("No results found. Check your query and API key.")
        return

    # Enrich and write CSV
    fieldnames = [
        "name", "slug", "tagline", "address", "lat", "lng", "phone", "website",
        "price_range", "rating", "review_count", "description", "services",
        "is_featured", "is_verified", "hours", "meta_title", "meta_description",
    ]

    businesses = []
    for i, place in enumerate(places):
        logger.info(f"Processing {i + 1}/{len(places)}: {place.get('displayName', {}).get('text', 'Unknown')}")
        biz = enrich_place(place, category_slug, city_slug, city_name, state_abbr)
        businesses.append(biz)
        time.sleep(0.2)  # Be polite

    with open(args.output, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(businesses)

    logger.info(f"")
    logger.info(f"Done! Wrote {len(businesses)} businesses to {args.output}")
    logger.info(f"")
    logger.info(f"Next steps:")
    logger.info(f"  1. Create category '{args.query}' in admin dashboard")
    logger.info(f"  2. Create city '{args.city}' in admin dashboard")
    logger.info(f"  3. Add category_id and city_id columns to the CSV")
    logger.info(f"  4. Import via /admin/import")


if __name__ == "__main__":
    main()
