/* Wedding Day-Of Binder Builder: the guided-flow field set.
   One topic per screen, essentials first. Each simple field maps to one
   or more [Placeholders] in book-data.js, so a detail typed once fills
   in everywhere it belongs. Field types:
   - text (default), "area" (multi-line), "lines" (one item per line)
   - "repeat": a list of rows the couple adds one at a time (guests,
     vendors, timeline...). Each row has columns; a column is text,
     "select" (fixed options) or "check" (a yes/no box). The binder caps
     how many rows print on the pages set aside for that list; {cap} in
     help text is replaced with the renderer's real cap at runtime.
   Only the two names are required. Everything else can be skipped. */
window.FIELDS = {
  "steps": [
    {
      "id": "couple", "title": "The couple",
      "fields": [
        { "key": "partner1", "label": "Partner one, full name", "ph": ["[Partner One]"], "required": true,
          "help": "Printed on the cover, the footer of every page, and everywhere the binder says your names." },
        { "key": "partner2", "label": "Partner two, full name", "ph": ["[Partner Two]"], "required": true },
        { "key": "wedding_date", "label": "Wedding date", "ph": ["[Wedding Date]"],
          "help": "Written the way you like it. For example: Saturday, June 12, 2027." },
        { "key": "website", "label": "Wedding website", "ph": ["[Wedding Website]"],
          "help": "Optional. For example: mayaandjordan.example.com" },
        { "key": "colors", "label": "Your colors", "ph": ["[Our Colors]"],
          "help": "Optional. For example: Sage, ivory, and soft gold." }
      ]
    },
    {
      "id": "venues", "title": "Venues",
      "fields": [
        { "key": "ceremony_venue", "label": "Ceremony venue", "ph": ["[Ceremony Venue]"] },
        { "key": "ceremony_address", "label": "Ceremony address", "ph": ["[Ceremony Address]"] },
        { "key": "ceremony_time", "label": "Ceremony start time", "ph": ["[Ceremony Time]"],
          "help": "For example: 4:30 PM" },
        { "key": "reception_venue", "label": "Reception venue", "ph": ["[Reception Venue]"],
          "help": "Same place as the ceremony? Type it again here, so both pages read clearly." },
        { "key": "reception_address", "label": "Reception address", "ph": ["[Reception Address]"] },
        { "key": "reception_time", "label": "Reception start time", "ph": ["[Reception Time]"] },
        { "key": "ready1", "label": "Where partner one gets ready", "ph": ["[Getting Ready One]"],
          "help": "Optional. A hotel suite, a house, a room at the venue." },
        { "key": "ready2", "label": "Where partner two gets ready", "ph": ["[Getting Ready Two]"] }
      ]
    },
    { "id": "countdown", "title": "Countdown", "fields": [] },
    {
      "id": "budget", "title": "Budget",
      "fields": [
        { "key": "budget_total", "label": "Your total budget", "ph": ["[Total Budget]"],
          "help": "Optional. The number you agreed on together, for example 32000." },
        { "key": "budget", "label": "Budget items", "type": "repeat", "noun": "budget item", "ph": [],
          "help": "One row per cost. Amounts are plain numbers, like 4500. The binder totals them by category. Up to {cap} rows print across the budget pages; each category has its own share of rows.",
          "cols": [
            { "k": "cat", "label": "Category", "type": "select", "span": 3,
              "options": ["Venue", "Catering", "Attire", "Photography", "Videography", "Music", "Flowers", "Cake", "Rentals", "Stationery", "Gifts", "Other"] },
            { "k": "item", "label": "Item", "span": 9 },
            { "k": "est", "label": "Estimated", "span": 4, "num": true },
            { "k": "actual", "label": "Actual", "span": 4, "num": true },
            { "k": "paid", "label": "Paid so far", "span": 4, "num": true }
          ] }
      ]
    },
    {
      "id": "guests", "title": "Guests",
      "fields": [
        { "key": "guests", "label": "Guest list", "type": "repeat", "noun": "guest", "ph": [],
          "help": "One row per invitation or household, with how many people it covers. Up to {cap} rows print across three guest list pages.",
          "cols": [
            { "k": "name", "label": "Name or household", "span": 4 },
            { "k": "side", "label": "Side", "type": "select", "span": 3, "options": ["Partner one", "Partner two", "Both"] },
            { "k": "size", "label": "Party size", "span": 2, "num": true },
            { "k": "rsvp", "label": "RSVP", "type": "select", "span": 3, "options": ["Waiting", "Yes", "No"] }
          ] }
      ]
    },
    {
      "id": "seating", "title": "Seating",
      "fields": [
        { "key": "seating", "label": "Tables", "type": "repeat", "noun": "table", "ph": [],
          "help": "One row per table. Name a table Head table or Sweetheart and it prints on the head table plan. Separate guest names with commas. Up to {cap} guest tables print as circles, with up to 12 names each; more tables print as a list on the next page.",
          "cols": [
            { "k": "table", "label": "Table name", "span": 3 },
            { "k": "names", "label": "Guests at this table, separated by commas", "span": 9 }
          ] },
        { "key": "seating_notes", "label": "Seating notes", "type": "area", "rows": 3, "ph": ["[Seating Notes]"],
          "help": "Optional. Who must sit apart, who needs to be near an exit, high chairs, accessibility." }
      ]
    },
    {
      "id": "vendors", "title": "Vendors",
      "fields": [
        { "key": "vendors", "label": "Your vendors", "type": "repeat", "noun": "vendor", "ph": [],
          "help": "One row per vendor. Arrival is when they arrive on the day. Balance is what you still owe. Up to {cap} vendors print in the directory (six per page, grouped by role) and on the payment schedule.",
          "cols": [
            { "k": "role", "label": "Role", "type": "select", "span": 4,
              "options": ["Venue", "Caterer", "Photographer", "Videographer", "Music", "Florist", "Cake", "Rentals", "Officiant", "Transportation", "Hair and makeup", "Planner", "Other"] },
            { "k": "name", "label": "Business name", "span": 8 },
            { "k": "contact", "label": "Contact person", "span": 4 },
            { "k": "phone", "label": "Phone", "span": 4 },
            { "k": "email", "label": "Email", "span": 4 },
            { "k": "arrival", "label": "Arrives", "span": 4 },
            { "k": "balance", "label": "Balance due", "span": 4, "num": true },
            { "k": "due", "label": "Due date", "span": 4 }
          ] }
      ]
    },
    {
      "id": "party", "title": "Wedding party",
      "fields": [
        { "key": "party", "label": "Wedding party and family", "type": "repeat", "noun": "person", "ph": [],
          "help": "Your wedding party, parents, and family members with a role on the day. Choose Family for parents and relatives; they print on the family contacts page. Up to {cap} people print per side.",
          "cols": [
            { "k": "name", "label": "Name", "span": 3 },
            { "k": "role", "label": "Role", "span": 3 },
            { "k": "side", "label": "Side", "type": "select", "span": 3, "options": ["Partner one", "Partner two", "Family"] },
            { "k": "phone", "label": "Phone", "span": 3 }
          ] }
      ]
    },
    {
      "id": "ceremony", "title": "Ceremony",
      "fields": [
        { "key": "ceremony", "label": "Order of the ceremony", "type": "repeat", "noun": "part", "ph": [],
          "help": "One row per part, in order. Up to {cap} parts print.",
          "cols": [
            { "k": "part", "label": "Part", "span": 4 },
            { "k": "who", "label": "Who", "span": 4 },
            { "k": "music", "label": "Music cue", "span": 4 }
          ] },
        { "key": "processional", "label": "Processional order", "type": "lines", "rows": 6, "ph": [],
          "help": "One person or group per line, in the order they walk in. Up to 12 lines print." },
        { "key": "readings", "label": "Readings", "type": "lines", "rows": 3, "ph": [],
          "help": "One reading per line. To name the reader, add a | after it, like this: A reading | Read by Sam." },
        { "key": "license_notes", "label": "Marriage license notes", "type": "area", "rows": 3, "ph": ["[License Notes]"],
          "help": "Optional. Your own notes from the office that issues your license: appointment, documents, who signs. They print exactly as you type them." }
      ]
    },
    {
      "id": "reception", "title": "Reception",
      "fields": [
        { "key": "reception", "label": "Reception order of events", "type": "repeat", "noun": "event", "ph": [],
          "help": "One row per moment, in order. Up to {cap} events print.",
          "cols": [
            { "k": "time", "label": "Time", "span": 2 },
            { "k": "event", "label": "Event", "span": 4 },
            { "k": "who", "label": "Who", "span": 3 },
            { "k": "music", "label": "Music cue", "span": 3 }
          ] },
        { "key": "first_dance", "label": "First dance song", "ph": ["[First Dance Song]"] },
        { "key": "parent_dances", "label": "Parent dances", "type": "lines", "rows": 2, "ph": [],
          "help": "One per line. For example: Maya and her dad | Song title" },
        { "key": "toasts", "label": "Toasts", "type": "lines", "rows": 3, "ph": [],
          "help": "One per line, in speaking order. Add the role after a |, like this: Lena Chen | Maid of honor" },
        { "key": "last_dance", "label": "Last dance song", "ph": ["[Last Dance Song]"] },
        { "key": "send_off", "label": "Send-off plan", "ph": ["[Send-Off Plan]"],
          "help": "For example: Sparkler exit at 10:45 PM, cars waiting at the barn doors." },
        { "key": "cleanup", "label": "Cleanup and pickup plan", "type": "area", "rows": 3, "ph": ["[Cleanup Plan]"],
          "help": "Who takes gifts, cards, decor, and leftover cake home, and when rentals get picked up." }
      ]
    },
    {
      "id": "timeline", "title": "Timeline",
      "fields": [
        { "key": "timeline", "label": "The day, hour by hour", "type": "repeat", "noun": "timeline row", "ph": [],
          "help": "Choose which part of the day each row belongs to, and it prints on that timeline page and in the phone itinerary. Rows sort by time when every time in a part is written like 9:30 AM. Up to {cap} rows print per part of the day.",
          "cols": [
            { "k": "part", "label": "Part of day", "type": "select", "span": 3, "options": ["Morning", "Ceremony", "Reception", "End of night"] },
            { "k": "time", "label": "Time", "span": 2 },
            { "k": "event", "label": "What happens", "span": 7 },
            { "k": "who", "label": "Who", "span": 6 },
            { "k": "where", "label": "Where", "span": 6 }
          ] }
      ]
    },
    {
      "id": "emergency", "title": "Emergency",
      "fields": [
        { "key": "coordinator", "label": "Day-of coordinator", "ph": ["[Coordinator]"],
          "help": "The person everyone should call first on the day." },
        { "key": "coordinator_phone", "label": "Coordinator phone", "ph": ["[Coordinator Phone]"] },
        { "key": "venue_phone", "label": "Venue phone on the day", "ph": ["[Venue Phone]"] },
        { "key": "contact1_name", "label": "Key contact one", "ph": ["[Key Contact One]"],
          "help": "Someone calm who knows the plan. For example: your maid of honor." },
        { "key": "contact1_role", "label": "Key contact one, role", "ph": ["[Contact One Role]"] },
        { "key": "contact1_phone", "label": "Key contact one, phone", "ph": ["[Contact One Phone]"] },
        { "key": "contact2_name", "label": "Key contact two", "ph": ["[Key Contact Two]"] },
        { "key": "contact2_role", "label": "Key contact two, role", "ph": ["[Contact Two Role]"] },
        { "key": "contact2_phone", "label": "Key contact two, phone", "ph": ["[Contact Two Phone]"] },
        { "key": "kit_notes", "label": "Emergency kit notes", "type": "area", "rows": 3, "ph": ["[Kit Notes]"],
          "help": "Optional. Who carries the kit, where it lives during the day, anything extra in it." },
        { "key": "backup_plan", "label": "Rain or backup plan", "type": "area", "rows": 4, "ph": ["[Backup Plan]"],
          "help": "Your plan if the weather turns: where the ceremony moves, who decides, and by when." }
      ]
    },
    {
      "id": "photos", "title": "Photos",
      "fields": [
        { "key": "photo_family", "label": "Extra family groupings", "type": "lines", "rows": 4, "ph": [],
          "help": "One grouping per line. The binder already lists the classic family groupings with your names; add any others here. Up to 6 print." },
        { "key": "photo_extras", "label": "Extra shots you want", "type": "lines", "rows": 4, "ph": [],
          "help": "One shot per line. For example: Grandma's ring on the bouquet. Up to 6 print." },
        { "key": "photo_notes", "label": "Notes for your photographer", "type": "area", "rows": 3, "ph": ["[Photographer Notes]"] }
      ]
    },
    {
      "id": "vows", "title": "Vows",
      "fields": [
        { "key": "vows1", "label": "Partner one's vows", "type": "area", "rows": 7, "ph": ["[Vows One]"],
          "help": "Optional, and private to this device. Leave it blank to get a lined page to write on by hand. About 250 words fits the page." },
        { "key": "vows2", "label": "Partner two's vows", "type": "area", "rows": 7, "ph": ["[Vows Two]"] },
        { "key": "speech_notes", "label": "Notes on speeches and toasts", "type": "area", "rows": 3, "ph": ["[Speech Notes]"],
          "help": "Optional. Time limits, microphone handoffs, who introduces whom." }
      ]
    },
    {
      "id": "honeymoon", "title": "Honeymoon",
      "fields": [
        { "key": "hm_destination", "label": "Destination", "ph": ["[Destination]"] },
        { "key": "hm_dates", "label": "Travel dates", "ph": ["[Travel Dates]"] },
        { "key": "hm_flights", "label": "Flights and travel", "type": "area", "rows": 3, "ph": ["[Flights]"],
          "help": "Airline, flight numbers, times, confirmation codes." },
        { "key": "hm_hotel", "label": "Where you are staying", "type": "area", "rows": 3, "ph": ["[Hotel]"],
          "help": "Hotel name, address, phone, confirmation number." },
        { "key": "hm_notes", "label": "Plans and reservations", "type": "area", "rows": 3, "ph": ["[Honeymoon Plans]"] }
      ]
    },
    {
      "id": "thanks", "title": "Thank yous",
      "fields": [
        { "key": "gifts", "label": "Gifts received", "type": "repeat", "noun": "gift", "ph": [],
          "help": "Optional. Gifts from showers and early arrivals. The tracker page has blank rows for the rest. Up to {cap} rows print.",
          "cols": [
            { "k": "gift", "label": "Gift", "span": 5 },
            { "k": "from", "label": "From", "span": 5 },
            { "k": "sent", "label": "Thank you sent", "type": "check", "span": 2 }
          ] }
      ]
    }
  ]
};
