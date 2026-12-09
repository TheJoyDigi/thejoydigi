/* Tenant Welcome Book Builder: the guided-flow field set.
   Steps of fields, each field maps to one or more [Placeholders] in
   book-data.js, so a detail typed once fills in everywhere it belongs.
   Field types: text input, "area" (multi-line), "lines" (one item per
   line, becomes a bullet list), and "photo" (an image upload, cropped
   to a wide 2:1 frame in the browser and stored as a data URL in the
   same autosave state).
   Legal line: this book is a communication product. Anything that
   sounds like a lease term (rent, late fees, notice periods, deposit
   timelines) is a free-text field that prints exactly as the landlord
   typed it. Steps carrying those fields show the LEGAL_NOTE below.
   Picker/input kinds added 2026-12-08: "date" and "time" render
   native pickers but store the same prose strings as before;
   "tel"/"email"/"url"/"num"/"money"/"numfmt"/"select"/"state"/"zip"
   are input-kind hints the renderer uses for keyboards, autofill and
   formatting. "ac" is an autocomplete token.
*/
window.LEGAL_NOTE = "Your words print exactly as written. Check your local rules and your lease.";
window.FIELDS = {
  "steps": [
    {
      "id": "landlord", "title": "You, the Landlord",
      "fields": [
        { "key": "property_photo", "label": "A photo of the home", "type": "photo", "ph": [],
          "help": "Optional. A photo of the building or the front door. It is cropped to a wide frame here in your browser and never uploaded anywhere." },
        { "key": "landlord_name", "ac": "name", "label": "Your name", "ph": ["[Landlord Name]"], "required": true,
          "help": "Or your business name, if tenants know you by that." },
        { "key": "mgmt_company", "label": "Management company", "ph": ["[Management Company]"],
          "help": "Optional. If a manager or company runs the property day to day." },
        { "key": "landlord_phone", "type": "tel", "label": "Phone", "ph": ["[Landlord Phone]"], "required": true },
        { "key": "landlord_email", "type": "email", "label": "Email", "ph": ["[Landlord Email]"], "required": true },
        { "key": "landlord_mailing", "label": "Mailing address", "ph": ["[Landlord Mailing Address]"],
          "help": "Optional. Where tenants can send letters or formal notices, if that is different from the property." },
        { "key": "office_hours", "label": "Best times to reach you", "ph": ["[Office Hours]"],
          "help": "Optional. For example: weekdays 9 to 5, or by text any time." }
      ]
    },
    {
      "id": "property", "title": "The Property",
      "fields": [
        { "key": "property_address", "ac": "street-address", "label": "Street address", "ph": ["[Property Address]"], "required": true,
          "help": "Goes on the cover, big and proud." },
        { "key": "property_unit", "label": "Unit", "ph": ["[Unit]"],
          "help": "Optional. For example: Unit 2B, or the upstairs flat." },
        { "key": "property_city", "ac": "address-level2", "label": "City", "ph": ["[City]"], "required": true },
        { "key": "property_state", "type": "state", "label": "State", "ph": ["[State]"] },
        { "key": "property_zip", "type": "zip", "label": "ZIP code", "ph": ["[ZIP]"] },
        { "key": "property_type", "type": "select", "options": ["apartment","single-family home","condo","townhouse","duplex","mobile home","room in a home"], "label": "Home type", "ph": ["[Property Type]"], "default": "apartment",
          "help": "For example: apartment, duplex, single-family home, townhome." },
        { "key": "beds", "type": "num", "min": 0, "max": 30, "label": "Bedrooms", "ph": ["[Bedrooms]"] },
        { "key": "baths", "type": "num", "min": 0, "max": 30, "step": 0.5, "label": "Bathrooms", "ph": ["[Bathrooms]"] },
        { "key": "sqft", "type": "numfmt", "label": "Living space (sq ft)", "ph": ["[Square Feet]"] },
        { "key": "move_in_date", "type": "date", "dateFormat": "plain", "label": "Move-in date", "ph": ["[Move-In Date]"],
          "help": "Optional. Leave blank to use the same book for every new tenant." }
      ]
    },
    {
      "id": "rent", "title": "Rent Basics",
      "note": true,
      "fields": [
        { "key": "rent_amount", "type": "money", "label": "Monthly rent", "ph": ["[Rent Amount]"], "required": true,
          "help": "As it appears in the lease, for example $1,450." },
        { "key": "rent_due", "type": "select", "options": ["the 1st of each month","the 15th of each month","the last day of each month","the 1st and 15th of each month"], "label": "Due date", "ph": ["[Rent Due Date]"], "required": true,
          "help": "In your own words, for example: the 1st of each month." },
        { "key": "rent_how", "label": "How to pay rent", "type": "area", "rows": 3, "ph": ["[How to Pay Rent]"], "required": true,
          "help": "The ways you accept payment, and anything the tenant needs to know to pay on time." },
        { "key": "rent_late", "label": "If a payment runs late", "type": "area", "rows": 3, "ph": ["[Late Policy]"],
          "help": "Your own late policy, in your own words: any grace period, any late fee, and what you want the tenant to do if a hard month hits." },
        { "key": "utilities_included", "label": "Utilities included in rent", "type": "lines", "ph": [], "rows": 4,
          "help": "One per line. For example: water and sewer, trash pickup, lawn care." },
        { "key": "utilities_tenant", "label": "Utilities the tenant sets up", "type": "lines", "ph": [], "rows": 4,
          "help": "One per line, with the provider name if you know it. For example: electricity, Bright Power Co." },
        { "key": "renters_insurance", "label": "Renters insurance", "type": "area", "rows": 2, "ph": ["[Renters Insurance Note]"],
          "help": "Optional. Whether you require it or simply recommend it, in your own words." }
      ]
    },
    {
      "id": "maintenance", "title": "Maintenance and Repairs",
      "note": true,
      "fields": [
        { "key": "maint_how", "label": "How to request maintenance", "type": "area", "rows": 3, "ph": ["[How to Request Maintenance]"], "required": true,
          "help": "The exact way you want requests to reach you: a portal, an email, a text, a form." },
        { "key": "maint_emergency_phone", "type": "tel", "label": "Emergency maintenance phone", "ph": ["[Emergency Maintenance Phone]"],
          "help": "The number to call for a true emergency, day or night." },
        { "key": "maint_emergency", "label": "What counts as an emergency", "type": "lines", "ph": [], "rows": 5,
          "help": "One per line. For example: no heat in winter, a burst pipe, a gas smell, no water." },
        { "key": "maint_response", "label": "When you will get to it", "type": "area", "rows": 3, "ph": ["[Response Time]"],
          "help": "Your own words on response times: how fast you reply, and how you schedule the work." },
        { "key": "maint_entry", "label": "When you need to come in", "type": "area", "rows": 2, "ph": ["[Entry Note]"],
          "help": "Optional. How you handle entry for repairs and inspections, in your own words." }
      ]
    },
    {
      "id": "homecare", "title": "Caring for the Home",
      "fields": [
        { "key": "hvac_notes", "label": "Heating and cooling", "type": "lines", "ph": [], "rows": 4,
          "help": "One per line: the filter size, where it goes, how often to change it, how the thermostat works." },
        { "key": "plumbing_do", "label": "Plumbing: please do", "type": "lines", "ph": [], "rows": 4,
          "help": "One per line. For example: run cold water with the disposal, tell us about drips early." },
        { "key": "plumbing_dont", "label": "Plumbing: please never", "type": "lines", "ph": [], "rows": 4,
          "help": "One per line. For example: never flush wipes, never pour grease down the drain." },
        { "key": "trash_notes", "label": "Trash and recycling", "type": "lines", "ph": [], "rows": 4,
          "help": "One per line: pickup days, where the bins live, where they go on pickup morning." },
        { "key": "appliance_notes", "label": "Appliance notes", "type": "lines", "ph": [], "rows": 4,
          "help": "Optional. One per line: the quirks of the washer, the dishwasher, the oven, anything with a trick to it." }
      ]
    },
    {
      "id": "living", "title": "Living Here",
      "note": true,
      "fields": [
        { "key": "parking_notes", "label": "Parking", "type": "lines", "ph": [], "rows": 4,
          "help": "One per line: your spot, guest parking, street rules, garage or storage notes." },
        { "key": "laundry_notes", "label": "Laundry", "type": "lines", "ph": [], "rows": 4,
          "help": "One per line: where it is, how it works, any costs, lint trap and timing etiquette." },
        { "key": "quiet_hours", "label": "Quiet hours", "type": "area", "rows": 2, "ph": ["[Quiet Hours]"],
          "help": "Your own quiet hours and noise expectations, in your own words." },
        { "key": "shared_spaces", "label": "Shared spaces", "type": "lines", "ph": [], "rows": 4,
          "help": "One per line: the yard, the hallways, the basement, shared storage, what is yours and what is shared." },
        { "key": "guests_note", "label": "Guests", "type": "area", "rows": 2, "ph": ["[Guests Note]"],
          "help": "Optional. Your own expectations about overnight guests, in your own words." },
        { "key": "pets_note", "label": "Pets", "type": "area", "rows": 2, "ph": ["[Pets Note]"],
          "help": "Optional. Your own pet policy, in your own words." },
        { "key": "smoking_note", "label": "Smoking", "type": "area", "rows": 2, "ph": ["[Smoking Note]"],
          "help": "Optional. Your own smoking rules for the home and the grounds, in your own words." }
      ]
    },
    {
      "id": "safety", "title": "Safety",
      "fields": [
        { "key": "water_shutoff", "label": "Water shutoff", "ph": ["[Water Shutoff Location]"],
          "help": "Where the main water shutoff is, in plain directions." },
        { "key": "gas_shutoff", "label": "Gas shutoff", "ph": ["[Gas Shutoff Location]"],
          "help": "Optional, if the home has gas." },
        { "key": "breaker_box", "label": "Breaker box", "ph": ["[Breaker Box Location]"] },
        { "key": "fire_extinguisher", "label": "Fire extinguisher", "ph": ["[Fire Extinguisher Location]"] },
        { "key": "nonemergency_line", "type": "tel", "label": "Police non-emergency line", "ph": ["[Non-Emergency Line]"],
          "help": "Optional. The local non-emergency number, if your city has one." },
        { "key": "nearest_hospital", "label": "Nearest hospital", "ph": ["[Nearest Hospital]"],
          "help": "Optional. Name and neighborhood are enough." }
      ]
    },
    {
      "id": "movingout", "title": "Moving Out",
      "note": true,
      "fields": [
        { "key": "move_notice", "label": "Giving notice", "type": "area", "rows": 3, "ph": ["[Move-Out Notice]"],
          "help": "How much notice you ask for, and how the tenant should give it, in your own words." },
        { "key": "move_cleaning", "label": "Cleaning expectations", "type": "lines", "ph": [], "rows": 5,
          "help": "One per line: what clean means at move-out, room by room if you like." },
        { "key": "move_deposit", "label": "Getting the deposit back", "type": "area", "rows": 3, "ph": ["[Deposit Return]"],
          "help": "Your own words on how and when the deposit is returned, and what it can be used for." },
        { "key": "move_walkthrough", "label": "The move-out walk-through", "type": "area", "rows": 2, "ph": ["[Move-Out Walk-Through]"],
          "help": "Optional. How the final walk-through works and how to schedule it." }
      ]
    },
    {
      "id": "local", "title": "Around the Neighborhood",
      "fields": [
        { "key": "local_grocery", "label": "Groceries", "type": "lines", "ph": [], "rows": 4,
          "help": "One per line: the everyday store, the good bakery, the late-night option." },
        { "key": "local_pharmacy", "label": "Pharmacy and essentials", "type": "lines", "ph": [], "rows": 3,
          "help": "One per line: pharmacy, hardware store, post office, anything essential nearby." },
        { "key": "local_transit", "label": "Getting around", "type": "lines", "ph": [], "rows": 3,
          "help": "One per line: bus or train stops, bike routes, the easy way downtown." },
        { "key": "local_favorites", "label": "Your favorites", "type": "lines", "ph": [], "rows": 4,
          "help": "One per line: the coffee, the park, the takeout you would send a friend to." }
      ]
    }
  ]
};
