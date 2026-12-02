"""Domain services for SMS dispatch, Overpass nearby services, and reverse geocoding."""

import math
import requests
from django.conf import settings

OVERPASS_URL = "https://overpass-api.de/api/interpreter"
NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse"
USER_AGENT = "SheSafeWomenSafetyApp/1.0"


def haversine_km(lat1, lng1, lat2, lng2):
    radius_km = 6371.0
    phi1, phi2 = math.radians(float(lat1)), math.radians(float(lat2))
    d_phi = math.radians(float(lat2) - float(lat1))
    d_lambda = math.radians(float(lng2) - float(lng1))
    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    return round(radius_km * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 2)


def build_sos_sms_body(user, message, latitude=None, longitude=None, location_address=""):
    sender_name = user.full_name or user.username or user.email
    parts = [f"SOS ALERT from {sender_name}: {message}"]
    if location_address:
        parts.append(f"Location: {location_address}")
    if latitude is not None and longitude is not None:
        parts.append(f"Map: https://www.google.com/maps?q={latitude},{longitude}")
    if user.phone_number:
        parts.append(f"Caller: {user.phone_number}")
    return "\n".join(parts)


def dispatch_sos_sms(user, contacts, message, latitude=None, longitude=None, location_address=""):
    sms_body = build_sos_sms_body(
        user, message, latitude, longitude, location_address
    )

    recipients = [
        {
            "id": c.id,
            "name": c.name,
            "phone_number": c.phone_number,
        }
        for c in contacts
    ]

    if not recipients:
        return {
            "mode": "no_contacts",
            "gateway_configured": False,
            "sent_count": 0,
            "failed_count": 0,
            "sms_body": sms_body,
            "results": [],
        }

    api_key = getattr(settings, "TEXTBEE_API_KEY", "")
    base_url = getattr(
        settings,
        "TEXTBEE_BASE_URL",
        "https://api.textbee.dev/api/v1",
    )

    if not api_key:
        return {
            "mode": "textbee_not_configured",
            "gateway_configured": False,
            "sent_count": 0,
            "failed_count": len(recipients),
            "sms_body": sms_body,
            "results": [
                {
                    "contact_id": c["id"],
                    "name": c["name"],
                    "phone_number": c["phone_number"],
                    "status": "failed",
                    "error": "TextBee API key is not configured.",
                }
                for c in recipients
            ],
        }

    # Convert Indian mobile numbers to international format.
    def normalize_phone(phone):
        phone = str(phone).strip()
        phone = phone.replace(" ", "").replace("-", "").replace("(", "").replace(")", "")

        if phone.startswith("0"):
            phone = phone[1:]

        if phone.startswith("+"):
            return phone

        if len(phone) == 10 and phone.isdigit():
            return "+91" + phone

        if len(phone) == 12 and phone.startswith("91") and phone.isdigit():
            return "+" + phone

        raise ValueError(f"Invalid phone number: {phone}")

    valid_recipients = []
    results = []

    for contact in recipients:
        try:
            phone = normalize_phone(contact["phone_number"])
            valid_recipients.append({
                **contact,
                "normalized_phone": phone,
            })
        except ValueError as exc:
            results.append({
                "contact_id": contact["id"],
                "name": contact["name"],
                "phone_number": contact["phone_number"],
                "status": "failed",
                "error": str(exc),
            })

    if not valid_recipients:
        return {
            "mode": "textbee_gateway",
            "gateway_configured": True,
            "sent_count": 0,
            "failed_count": len(recipients),
            "sms_body": sms_body,
            "results": results,
        }

    url = f"{base_url.rstrip('/')}/gateway/send-sms"

    headers = {
        "x-api-key": api_key,
        "Content-Type": "application/json",
    }

    payload = {
        "recipients": [
            contact["normalized_phone"]
            for contact in valid_recipients
        ],
        "message": sms_body,
    }

    try:
        response = requests.post(
            url,
            headers=headers,
            json=payload,
            timeout=20,
        )

        response.raise_for_status()

        # TextBee accepts the request and queues the SMS.
        for contact in valid_recipients:
            results.append({
                "contact_id": contact["id"],
                "name": contact["name"],
                "phone_number": contact["normalized_phone"],
                "status": "queued",
            })

        return {
            "mode": "textbee_gateway",
            "gateway_configured": True,
            "sent_count": len(valid_recipients),
            "failed_count": len(recipients) - len(valid_recipients),
            "queued_count": len(valid_recipients),
            "sms_body": sms_body,
            "results": results,
        }

    except requests.exceptions.RequestException as exc:
        error_message = str(exc)

        for contact in valid_recipients:
            results.append({
                "contact_id": contact["id"],
                "name": contact["name"],
                "phone_number": contact["normalized_phone"],
                "status": "failed",
                "error": error_message,
            })

        return {
            "mode": "textbee_error",
            "gateway_configured": True,
            "sent_count": 0,
            "failed_count": len(recipients),
            "sms_body": sms_body,
            "error": error_message,
            "results": results,
        }


CATEGORY_OVERPASS_FILTERS = {
    "hospital": [
        'node["amenity"~"hospital|clinic"](around:{radius},{lat},{lng});',
        'way["amenity"~"hospital|clinic"](around:{radius},{lat},{lng});',
    ],
    "police": [
        'node["amenity"="police"](around:{radius},{lat},{lng});',
        'way["amenity"="police"](around:{radius},{lat},{lng});',
    ],
    "bus_stop": [
        'node["highway"="bus_stop"](around:{radius},{lat},{lng});',
        'node["amenity"="bus_station"](around:{radius},{lat},{lng});',
        'way["amenity"="bus_station"](around:{radius},{lat},{lng});',
        'node["public_transport"="platform"]["bus"="yes"](around:{radius},{lat},{lng});',
    ],
}


def _format_osm_address(tags):
    parts = [
        tags.get("addr:housenumber"), tags.get("addr:street"),
        tags.get("addr:suburb") or tags.get("addr:neighbourhood"),
        tags.get("addr:city") or tags.get("addr:town") or tags.get("addr:village"),
    ]
    return ", ".join(p for p in parts if p) or tags.get("addr:full", "")


def fetch_nearby_services(category, lat, lng, radius_meters=5000):
    if category not in CATEGORY_OVERPASS_FILTERS:
        raise ValueError("Unsupported service category.")

    filters = "\n  ".join(c.format(radius=radius_meters, lat=lat, lng=lng) for c in CATEGORY_OVERPASS_FILTERS[category])
    query = f"[out:json][timeout:15];\n(\n  {filters}\n);\nout center 40;"

    response = requests.post(OVERPASS_URL, data={"data": query}, headers={"User-Agent": USER_AGENT}, timeout=18)
    response.raise_for_status()
    data = response.json()

    places, seen_keys = [], set()
    default_labels = {"hospital": "Hospital / Medical Center", "police": "Police Station", "bus_stop": "Bus Stop / Transit Point"}

    for elem in data.get("elements", []):
        tags = elem.get("tags", {})
        elem_lat = elem.get("lat") or elem.get("center", {}).get("lat")
        elem_lng = elem.get("lon") or elem.get("center", {}).get("lon")
        if elem_lat is None or elem_lng is None:
            continue

        name = tags.get("name") or tags.get("operator") or default_labels[category]
        dedup_key = (name.lower(), round(float(elem_lat), 4), round(float(elem_lng), 4))
        if dedup_key in seen_keys:
            continue
        seen_keys.add(dedup_key)

        places.append({
            "id": f"{elem.get('type', 'node')}-{elem.get('id')}",
            "name": name,
            "category": category,
            "latitude": round(float(elem_lat), 6),
            "longitude": round(float(elem_lng), 6),
            "distance_km": haversine_km(lat, lng, elem_lat, elem_lng),
            "address": _format_osm_address(tags),
            "phone": tags.get("phone") or tags.get("contact:phone") or "",
            "opening_hours": tags.get("opening_hours", ""),
            "maps_url": f"https://www.google.com/maps/dir/?api=1&destination={elem_lat},{elem_lng}",
        })

    places.sort(key=lambda item: item["distance_km"])
    return places


def reverse_geocode_coordinates(lat, lng):
    response = requests.get(
        NOMINATIM_REVERSE_URL,
        params={"format": "jsonv2", "lat": lat, "lon": lng},
        headers={"User-Agent": USER_AGENT},
        timeout=10,
    )
    response.raise_for_status()
    payload = response.json()
    return {"display_name": payload.get("display_name", ""), "address": payload.get("address", {})}