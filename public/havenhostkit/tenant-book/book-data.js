/* Tenant Welcome Book Builder: the book itself.
   A communication and onboarding guide, written in plain, warm
   language. Every term that sounds like a lease term (rent, late
   policy, notice, deposit) comes from a landlord-entered field and
   prints exactly as typed; the book itself states no rules, no
   amounts, and no deadlines of its own. */
window.BOOK = {
  "pages": [
    { "n": 1, "title": "Cover", "headline": "[Property Address]", "blocks": [] },
    { "n": 2, "title": "Welcome Home", "headline": "Welcome home", "blocks": [
      { "t": "intro", "x": "Dear neighbor," },
      { "t": "para", "x": "Welcome to [Property Address]. I am [Landlord Name], your landlord, and I am glad you are here. Moving is a lot, so this little book does one job: it puts the everyday answers in one place, so you can settle in without guessing." },
      { "t": "para", "x": "Inside you will find how rent works, how to ask for a repair, where the shutoffs live, what happens on trash day, and the handful of house notes that keep a shared home pleasant for everyone." },
      { "t": "para", "x": "One thing worth saying plainly: your lease is the official agreement between us. This book is the friendly companion to it, written to be read at the kitchen table. If the two ever seem to disagree, the lease is the one that counts, and you can always ask me." },
      { "t": "para", "x": "Keep this book somewhere handy. Almost every question of the first year is answered in it, and the rest you can bring straight to me." },
      { "t": "para", "x": "Warmly, **[Landlord Name]**" }
    ] },
    { "n": 3, "title": "Your Home at a Glance", "headline": "Your home at a glance", "blocks": [
      { "t": "propertyPhoto" },
      { "t": "intro", "x": "The facts about your home, all on one page." },
      { "t": "kv", "x": [
        ["Address", "[Property Address], [City], [State] [ZIP]"],
        ["Unit", "[Unit]"],
        ["Home type", "[Property Type]"],
        ["Bedrooms", "[Bedrooms]"],
        ["Bathrooms", "[Bathrooms]"],
        ["Living space", "[Square Feet] sq ft"],
        ["Move-in date", "[Move-In Date]"]
      ] },
      { "t": "para", "x": "Your landlord is [Landlord Name]. Day to day questions can go to [Landlord Phone] or [Landlord Email], and anything urgent has its own page later in this book." }
    ] },
    { "n": 4, "title": "Rent Basics", "headline": "Rent basics", "note": "Terms as provided by the landlord. This book is a welcome guide, not a lease.", "blocks": [
      { "t": "intro", "x": "How rent works at this home, in your landlord's own words." },
      { "t": "kv", "x": [
        ["Monthly rent", "[Rent Amount]"],
        ["Due", "[Rent Due Date]"]
      ] },
      { "t": "subhead", "x": "How to pay" },
      { "t": "para", "x": "[How to Pay Rent]" },
      { "t": "subhead", "x": "If a payment runs late" },
      { "t": "para", "x": "[Late Policy]" },
      { "t": "para", "x": "Life happens. If a hard month is coming, a short message before the due date is always better than silence after it." }
    ] },
    { "n": 5, "title": "Utilities and Services", "headline": "Utilities and services", "blocks": [
      { "t": "intro", "x": "What is covered, and what you set up in your own name." },
      { "t": "subhead", "x": "Included in your rent" },
      { "t": "bulletsFrom", "key": "utilities_included", "fallback": ["[Utility Included One]", "[Utility Included Two]", "[Utility Included Three]"] },
      { "t": "subhead", "x": "In your name" },
      { "t": "bulletsFrom", "key": "utilities_tenant", "fallback": ["[Utility in Your Name One]", "[Utility in Your Name Two]"] },
      { "t": "subhead", "x": "Renters insurance" },
      { "t": "para", "x": "[Renters Insurance Note]" }
    ] },
    { "n": 6, "title": "Maintenance Requests", "headline": "Maintenance requests", "blocks": [
      { "t": "intro", "x": "Something broken, dripping, or stuck? Here is how to get it fixed, and what to do when it cannot wait." },
      { "t": "subhead", "x": "How to ask" },
      { "t": "para", "x": "[How to Request Maintenance]" },
      { "t": "subhead", "x": "What counts as an emergency" },
      { "t": "bulletsFrom", "key": "maint_emergency", "fallback": ["[Emergency One]", "[Emergency Two]", "[Emergency Three]"] },
      { "t": "kv", "x": [["Emergency maintenance", "[Emergency Maintenance Phone]"]] },
      { "t": "subhead", "x": "When we will get to it" },
      { "t": "para", "x": "[Response Time]" },
      { "t": "subhead", "x": "When we need to come in" },
      { "t": "para", "x": "[Entry Note]" }
    ] },
    { "n": 7, "title": "Heating, Cooling and Plumbing", "headline": "Heating, cooling and plumbing", "blocks": [
      { "t": "intro", "x": "A few small habits keep the systems of this home happy, and keep small problems small." },
      { "t": "subhead", "x": "Heating and cooling" },
      { "t": "bulletsFrom", "key": "hvac_notes", "fallback": ["[Filter Size and Location]", "[How Often to Change the Filter]", "[Thermostat Note]"] },
      { "t": "subhead", "x": "Plumbing: please do" },
      { "t": "bulletsFrom", "key": "plumbing_do", "fallback": ["[Please Do One]", "[Please Do Two]", "[Please Do Three]"] },
      { "t": "subhead", "x": "Plumbing: please never" },
      { "t": "bulletsFrom", "key": "plumbing_dont", "fallback": ["[Please Never One]", "[Please Never Two]", "[Please Never Three]"] },
      { "t": "para", "x": "A slow drip is never a bother to hear about. It is how we catch a small fix before it becomes a big one." }
    ] },
    { "n": 8, "title": "Trash, Recycling and Appliances", "headline": "Trash, recycling and appliances", "blocks": [
      { "t": "intro", "x": "The weekly rhythm of the house, plus the quirks of the machines in it." },
      { "t": "subhead", "x": "Trash and recycling" },
      { "t": "bulletsFrom", "key": "trash_notes", "fallback": ["[Pickup Day]", "[Where the Bins Live]", "[Pickup Morning Routine]"] },
      { "t": "subhead", "x": "Appliance notes" },
      { "t": "bulletsFrom", "key": "appliance_notes", "fallback": ["[Appliance Note One]", "[Appliance Note Two]"] }
    ] },
    { "n": 9, "title": "Parking and Laundry", "headline": "Parking and laundry", "blocks": [
      { "t": "intro", "x": "Where the car goes, and how the washing gets done." },
      { "t": "subhead", "x": "Parking" },
      { "t": "bulletsFrom", "key": "parking_notes", "fallback": ["[Your Parking Spot]", "[Guest Parking]", "[Street Parking Note]"] },
      { "t": "subhead", "x": "Laundry" },
      { "t": "bulletsFrom", "key": "laundry_notes", "fallback": ["[Where the Laundry Is]", "[How the Machines Work]", "[Laundry Etiquette]"] }
    ] },
    { "n": 10, "title": "Quiet Hours, Guests and Shared Spaces", "headline": "Quiet hours, guests and shared spaces", "blocks": [
      { "t": "intro", "x": "The house notes that keep a home, and a building, easy to live in. These are your landlord's own words." },
      { "t": "subhead", "x": "Quiet hours" },
      { "t": "para", "x": "[Quiet Hours]" },
      { "t": "subhead", "x": "Shared spaces" },
      { "t": "bulletsFrom", "key": "shared_spaces", "fallback": ["[Shared Space One]", "[Shared Space Two]", "[Shared Space Three]"] },
      { "t": "subhead", "x": "Guests" },
      { "t": "para", "x": "[Guests Note]" }
    ] },
    { "n": 11, "title": "Pets, Smoking and Kind Requests", "headline": "Pets, smoking and kind requests", "blocks": [
      { "t": "intro", "x": "Two policies in your landlord's own words, and a few small courtesies that make shared living work." },
      { "t": "subhead", "x": "Pets" },
      { "t": "para", "x": "[Pets Note]" },
      { "t": "subhead", "x": "Smoking" },
      { "t": "para", "x": "[Smoking Note]" },
      { "t": "subhead", "x": "A few kind requests" },
      { "t": "checks", "x": [
        "Lock shared doors behind you, every time",
        "Keep hallways and stairs clear, so everyone can pass",
        "Break down boxes before they go in the recycling",
        "Wipe the laundry machines after a load, for the next neighbor",
        "Say hello. Small buildings run on it"
      ] }
    ] },
    { "n": 12, "title": "Safety First", "headline": "Safety first", "blocks": [
      { "t": "intro", "x": "The page nobody wants to need. Read it once now, while nothing is wrong." },
      { "t": "subhead", "x": "In an emergency" },
      { "t": "para", "x": "For fire, danger, or a medical emergency, call 911 first, then let us know when you can. For a gas smell, leave the home, then call 911 or your gas company from outside. Poison control, anywhere in the country: 1-800-222-1222." },
      { "t": "subhead", "x": "Know your shutoffs" },
      { "t": "kv", "x": [
        ["Water shutoff", "[Water Shutoff Location]"],
        ["Gas shutoff", "[Gas Shutoff Location]"],
        ["Breaker box", "[Breaker Box Location]"],
        ["Fire extinguisher", "[Fire Extinguisher Location]"]
      ] },
      { "t": "subhead", "x": "Alarms" },
      { "t": "para", "x": "Your home has smoke and carbon monoxide alarms. Test them with the button on the unit once a month, and tell us the same day if one chirps, is missing, or looks damaged. Please never remove or unplug one." },
      { "t": "kv", "x": [
        ["Police, non-emergency", "[Non-Emergency Line]"],
        ["Nearest hospital", "[Nearest Hospital]"]
      ] }
    ] },
    { "n": 13, "title": "Your First Week", "headline": "Your first week", "blocks": [
      { "t": "intro", "x": "Seven small things that make a new home feel like yours, and make the first emergency boring." },
      { "t": "checks", "x": [
        "Walk every room and note anything worn or damaged, then send us the list",
        "Find the water shutoff, the breaker box, and the fire extinguisher",
        "Test the smoke and carbon monoxide alarms",
        "Set up the utilities that go in your name, if you have not already",
        "Save our number in your phone, under a name you will find at 2 a.m.",
        "Learn trash day, and where the bins spend the week",
        "Meet one neighbor. It changes a building into a neighborhood"
      ] },
      { "t": "para", "x": "That is the whole list. Everything after this is just living here." }
    ] },
    { "n": 14, "title": "Moving Out", "headline": "Moving out", "note": "Terms as provided by the landlord. This book is a welcome guide, not a lease.", "blocks": [
      { "t": "intro", "x": "When the time comes, here is how the end of a stay works, in your landlord's own words." },
      { "t": "subhead", "x": "Giving notice" },
      { "t": "para", "x": "[Move-Out Notice]" },
      { "t": "subhead", "x": "Cleaning expectations" },
      { "t": "bulletsFrom", "key": "move_cleaning", "fallback": ["[Cleaning Expectation One]", "[Cleaning Expectation Two]", "[Cleaning Expectation Three]"] },
      { "t": "subhead", "x": "Getting the deposit back" },
      { "t": "para", "x": "[Deposit Return]" },
      { "t": "subhead", "x": "The walk-through" },
      { "t": "para", "x": "[Move-Out Walk-Through]" }
    ] },
    { "n": 15, "title": "Around the Neighborhood", "headline": "Around the neighborhood", "blocks": [
      { "t": "intro", "x": "The nearby essentials, and a few of your landlord's favorites, so the neighborhood feels familiar faster." },
      { "t": "subhead", "x": "Groceries" },
      { "t": "bulletsFrom", "key": "local_grocery", "fallback": ["[Everyday Grocery Store]", "[Bakery or Market]", "[Late-Night Option]"] },
      { "t": "subhead", "x": "Pharmacy and essentials" },
      { "t": "bulletsFrom", "key": "local_pharmacy", "fallback": ["[Pharmacy]", "[Hardware Store]"] },
      { "t": "subhead", "x": "Getting around" },
      { "t": "bulletsFrom", "key": "local_transit", "fallback": ["[Nearest Stop]", "[The Easy Way Downtown]"] },
      { "t": "subhead", "x": "Landlord favorites" },
      { "t": "bulletsFrom", "key": "local_favorites", "fallback": ["[Favorite Coffee]", "[Favorite Park]", "[Favorite Takeout]"] }
    ] },
    { "n": 16, "title": "Thank You", "headline": "Thank you", "blocks": [
      { "t": "intro", "x": "That is the whole book." },
      { "t": "para", "x": "Thank you for choosing this home, and for taking the time to read the guide. Most of living well in a rental is small communication, early and kindly meant, and this book is our head start on it." },
      { "t": "para", "x": "If something in here is unclear, or your copy of anything changes, ask. We would rather hear a small question today than fix a big misunderstanding later." },
      { "t": "kv", "x": [
        ["Landlord", "[Landlord Name]"],
        ["Manager", "[Management Company]"],
        ["Phone", "[Landlord Phone]"],
        ["Email", "[Landlord Email]"],
        ["Best times to reach us", "[Office Hours]"],
        ["Mailing address", "[Landlord Mailing Address]"]
      ] },
      { "t": "para", "x": "Welcome home, again. We hope it is a good chapter." }
    ] },
    { "n": 17, "title": "Back Cover", "headline": "", "blocks": [] }
  ],
  "kickers": {
    "2": "Welcome", "3": "The Home", "4": "Rent", "5": "Rent", "6": "Care",
    "7": "Care", "8": "Every Day", "9": "Every Day", "10": "Living Here",
    "11": "Living Here", "12": "Safety", "13": "Getting Settled",
    "14": "Moving On", "15": "The Neighborhood", "16": "Welcome"
  }
};
