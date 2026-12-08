"""HavenHostKit web filler — field definitions (single source of truth).

Each field maps a form key to the [bracket placeholders] it fills in the
flagship welcome book. Enter once, fill everywhere: every placeholder name
listed for a field is replaced by that one value across the whole book,
including the cover, back cover, and page footers (handled in generate.py).
"""

STEPS = [
    {
        "id": "property",
        "title": "Your Property",
        "blurb": "The basics. These appear on the cover and throughout the book.",
        "fields": [
            {"key": "property_name", "label": "Property name", "ph": ["[Property Name]"], "default": "", "required": True, "help": "As guests know it, e.g. Seabreeze Cottage."},
            {"key": "street_address", "label": "Street address", "ph": ["[Street Address]", "[Address]"], "default": "", "required": True},
            {"key": "city", "label": "City", "ph": ["[City]"], "default": "", "required": True},
            {"key": "state", "label": "State", "ph": ["[State]"], "default": ""},
            {"key": "zip", "label": "ZIP code", "ph": ["[ZIP]"], "default": ""},
            {"key": "neighborhood", "label": "Neighborhood name", "ph": ["[Neighborhood Name]"], "default": "", "help": "Optional. Names the neighborhood section."},
            {"key": "host_name", "label": "Your name (host)", "ph": ["[Host Name]"], "default": "", "required": True},
            {"key": "host_phone", "label": "Host phone", "ph": ["[Host Phone]"], "default": "", "required": True, "help": "Shown on the welcome letter, emergency page, and back cover."},
            {"key": "host_email", "label": "Host email", "ph": ["[Host Email]"], "default": ""},
            {"key": "host_website", "label": "Website or listing link", "ph": ["[Host Website]"], "default": "", "help": "Optional. Appears on the back cover."},
            {"key": "booking_platform", "label": "Where guests book you", "ph": ["[Booking Platform]"], "default": "Airbnb", "help": "Used in the thank-you page review ask."},
            {"key": "guest_name", "label": "Guest name (optional)", "ph": ["[Guest Name]"], "default": "friend", "help": "Personalizes the welcome letter for a specific stay."},
        ],
    },
    {
        "id": "access",
        "title": "WiFi & Access",
        "blurb": "The details guests look for first. Type them once, they repeat everywhere.",
        "fields": [
            {"key": "wifi_network", "label": "WiFi network name", "ph": ["[WiFi Network]"], "default": "", "required": True},
            {"key": "wifi_password", "label": "WiFi password", "ph": ["[WiFi Password]"], "default": "", "required": True},
            {"key": "router_location", "label": "Router location", "ph": ["[Router Location]"], "default": "in the living room"},
            {"key": "checkin_time", "label": "Check-in time", "ph": ["[Check-in Time]"], "default": "4:00 PM"},
            {"key": "checkout_time", "label": "Checkout time", "ph": ["[Checkout Time]"], "default": "11:00 AM"},
            {"key": "entry", "label": "Door code / key instructions", "ph": ["[Entry Code / Key Instructions]", "[Entry Code]"], "default": "", "help": "e.g. Keypad code 2468, or key in the lockbox by the door."},
            {"key": "parking", "label": "Parking instructions", "ph": ["[Parking Instructions]"], "default": "", "help": "Where to park, any permits or limits."},
            {"key": "arrival_tip", "label": "Landmark / arrival tip", "ph": ["[Landmark / Arrival Tip]"], "default": "", "help": "Optional. e.g. Look for the blue door past the bakery."},
        ],
    },
    {
        "id": "home",
        "title": "House Rules & Home",
        "blurb": "Rules and where things live. Skip anything that does not apply.",
        "fields": [
            {"key": "quiet_start", "label": "Quiet hours start", "ph": ["[Quiet Hours Start]"], "default": "10:00 PM"},
            {"key": "quiet_end", "label": "Quiet hours end", "ph": ["[Quiet Hours End]"], "default": "8:00 AM"},
            {"key": "max_guests", "label": "Maximum guests", "ph": ["[Maximum Guests]"], "default": "6"},
            {"key": "thermostat_location", "label": "Thermostat location", "ph": ["[Thermostat Location]"], "default": "in the hallway"},
            {"key": "away_setting", "label": "Away / checkout thermostat setting", "ph": ["[Away Setting]"], "default": "78 degrees in summer, 62 in winter"},
            {"key": "trash_day", "label": "Trash day", "ph": ["[Trash Day]"], "default": "Tuesday"},
            {"key": "trash_location", "label": "Trash / bin location", "ph": ["[Trash Location]", "[Bin Location]"], "default": "in the side yard"},
            {"key": "recycling_location", "label": "Recycling location", "ph": ["[Recycling Location]"], "default": "next to the trash bins"},
            {"key": "smoking_area", "label": "Designated smoking area", "ph": ["[Designated Smoking Area]"], "default": "on the front porch only"},
            {"key": "first_aid", "label": "First aid kit location", "ph": ["[First Aid Location]"], "default": "in the bathroom cabinet"},
            {"key": "extinguisher", "label": "Fire extinguisher location", "ph": ["[Extinguisher Location]"], "default": "under the kitchen sink"},
        ],
    },
    {
        "id": "safety",
        "title": "Safety & Nearby Help",
        "blurb": "For the emergency page. Hopefully never used, always appreciated.",
        "fields": [
            {"key": "hospital_name", "label": "Nearest hospital / ER", "ph": ["[Hospital Name]"], "default": ""},
            {"key": "hospital_distance", "label": "Hospital distance", "ph": ["[Hospital Distance]"], "default": "", "help": "e.g. 10 minutes by car."},
            {"key": "hospital_address", "label": "Hospital address", "ph": ["[Hospital Address]"], "default": ""},
            {"key": "urgent_care_name", "label": "Urgent care name", "ph": ["[Urgent Care Name]"], "default": ""},
            {"key": "urgent_care_phone", "label": "Urgent care phone", "ph": ["[Urgent Care Phone]"], "default": ""},
            {"key": "police_phone", "label": "Local police (non-emergency)", "ph": ["[Police Phone]"], "default": ""},
            {"key": "pharmacy_name", "label": "Nearest pharmacy", "ph": ["[Pharmacy Name]"], "default": ""},
            {"key": "pharmacy_address", "label": "Pharmacy address", "ph": ["[Pharmacy Address]"], "default": ""},
        ],
    },
]

# Local picks: each pick fills one named card in the local guide (pp. 20-22).
# The generic card placeholders ([Distance], [Short Description], [Favorite Order],
# [Hours]) are replaced inside that card's block only, in generate.py.
PICKS = [
    {"key": "pick_cafe1", "label": "Morning coffee pick", "name_ph": "[Cafe Name 1]",
     "defaults": {"name": "The Corner Cafe", "distance": "5-minute walk", "description": "A small neighborhood cafe with good espresso and fresh baked goods. We like it for a quiet start.", "order": "a flat white and the almond croissant", "hours": "7 AM to 3 PM"}},
    {"key": "pick_cafe2", "label": "Second coffee / light breakfast pick", "name_ph": "[Cafe Name 2]",
     "defaults": {"name": "", "distance": "", "description": "", "order": "", "hours": ""}},
    {"key": "pick_bakery", "label": "Bakery pick", "name_ph": "[Bakery Name]",
     "defaults": {"name": "", "distance": "", "description": "", "order": "", "hours": ""}},
    {"key": "pick_lunch1", "label": "Lunch pick", "name_ph": "[Lunch Spot 1]",
     "defaults": {"name": "", "distance": "", "description": "", "order": "", "hours": ""}},
    {"key": "pick_dinner1", "label": "Dinner pick", "name_ph": "[Dinner Spot 1]",
     "defaults": {"name": "", "distance": "", "description": "", "order": "", "hours": ""}},
]

PICK_SUBFIELDS = ["name", "distance", "description", "order", "hours"]


def all_fields():
    out = []
    for step in STEPS:
        out.extend(step["fields"])
    return out
