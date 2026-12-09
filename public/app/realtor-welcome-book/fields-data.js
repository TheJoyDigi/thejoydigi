/* Realtor Book Builder: the guided-flow field set.
   Steps of fields, each field maps to one or more [Placeholders] in
   book-data.js, so a detail typed once fills in everywhere it belongs.
   Field types: text input, "area" (multi-line), "lines" (one item per
   line, becomes a bullet list), "check" (a tick box stored as "1"),
   "choice" (pick one of several ready-written paragraphs), and
   "photo" (an image upload, cropped to a square in the browser and
   stored as a data URL in the same autosave state).
   Picker/input kinds added 2026-12-08: "date" and "time" render
   native pickers but store the same prose strings as before;
   "tel"/"email"/"url"/"num"/"money"/"numfmt"/"select"/"state"/"zip"
   are input-kind hints the renderer uses for keyboards, autofill and
   formatting. "ac" is an autocomplete token.
*/
window.FIELDS = {
  "steps": [
    {
      "id": "agent", "title": "You and Your Brokerage",
      "fields": [
        { "key": "agent_photo", "label": "Your photo", "type": "photo", "ph": [],
          "help": "Optional. A headshot for your cover and your Meet Your Agent page. It is cropped to a square here in your browser and never uploaded anywhere." },
        { "key": "agent_name", "ac": "name", "label": "Your name", "ph": ["[Agent Name]"], "required": true },
        { "key": "brokerage", "label": "Brokerage", "ph": ["[Brokerage]"], "required": true },
        { "key": "agent_phone", "type": "tel", "label": "Phone", "ph": ["[Agent Phone]"], "required": true },
        { "key": "agent_email", "type": "email", "label": "Email", "ph": ["[Agent Email]"], "required": true },
        { "key": "license_line", "label": "License line", "ph": ["[License Line]"],
          "help": "Printed exactly as you type it, exactly as your brokerage requires." },
        { "key": "service_area", "label": "Where you work", "ph": ["[Service Area]"],
          "help": "The towns or neighborhoods you serve." },
        { "key": "agent_website", "type": "url", "label": "Website", "ph": ["[Agent Website]"] }
      ]
    },
    {
      "id": "property", "title": "The Property",
      "fields": [
        { "key": "property_address", "ac": "street-address", "label": "Street address", "ph": ["[Property Address]"], "required": true,
          "help": "Goes on the cover, big and proud." },
        { "key": "property_city", "ac": "address-level2", "label": "City", "ph": ["[City]"], "required": true },
        { "key": "property_state", "type": "state", "label": "State", "ph": ["[State]"] },
        { "key": "property_zip", "type": "zip", "label": "ZIP code", "ph": ["[ZIP]"] },
        { "key": "beds", "type": "num", "min": 0, "max": 30, "label": "Bedrooms", "ph": ["[Beds]"] },
        { "key": "baths", "type": "num", "min": 0, "max": 30, "step": 0.5, "label": "Bathrooms", "ph": ["[Baths]"] },
        { "key": "sqft", "type": "numfmt", "label": "Living space (sq ft)", "ph": ["[Square Feet]"] },
        { "key": "lot_size", "label": "Lot size", "ph": ["[Lot Size]"] },
        { "key": "year_built", "type": "num", "min": 1600, "max": 2100, "label": "Year built", "ph": ["[Year Built]"] },
        { "key": "property_type", "type": "select", "options": ["single-family home","condo","townhouse","duplex","multi-family home","manufactured home","land / lot"], "label": "Home type", "ph": ["[Property Type]"], "default": "single-family home",
          "help": "For example: single-family home, townhome, condo." },
        { "key": "features", "label": "Headline features", "type": "lines", "ph": [], "rows": 6,
          "help": "One feature per line. These become the standout features page, word for word." }
      ]
    },
    {
      "id": "pricing", "title": "The Pricing Story",
      "fields": [
        { "key": "list_price", "type": "money", "label": "List price", "ph": ["[List Price]"], "required": true,
          "help": "As it will appear on the listing, for example $685,000." },
        { "key": "pricing_strategy", "label": "Pricing strategy", "type": "choice", "ph": ["[Pricing Strategy]"],
          "help": "Pick the approach that fits this home. The paragraph prints word for word.",
          "options": [
            { "title": "Priced at the market",
              "text": "We priced your home right at what the evidence supports. Homes priced at the market from day one tend to see the strongest early interest, and early interest is what brings buyers to the table while your home is new to the market." },
            { "title": "Priced to invite competition",
              "text": "We priced your home a touch under the comparable evidence on purpose. A sharp opening price invites more showings and more offers, and lets buyers compete the price up to where the market truly sits." },
            { "title": "Priced with room to negotiate",
              "text": "We priced your home with a little room built in. This gives us space to negotiate while still signaling the quality and care that set your home apart, and we will watch the first two weeks of showing feedback closely together." }
          ],
          "default": "We priced your home right at what the evidence supports. Homes priced at the market from day one tend to see the strongest early interest, and early interest is what brings buyers to the table while your home is new to the market." },
        { "key": "comp_notes", "label": "Comparable sales notes", "type": "lines", "ph": [], "rows": 5,
          "help": "One comparable per line, in your own words. Only what you type here appears in the book." },
        { "key": "pricing_notes", "label": "Anything else about pricing", "type": "area", "rows": 3, "ph": ["[Pricing Notes]"],
          "help": "Optional. A short note in your own words, printed under the evidence." }
      ]
    },
    {
      "id": "marketing", "title": "The Marketing Plan",
      "fields": [
        { "key": "mkt_photos", "label": "Professional photography", "ph": [], "type": "check", "default": "1" },
        { "key": "mkt_twilight", "label": "Twilight or drone photography", "ph": [], "type": "check" },
        { "key": "mkt_video", "label": "Video walkthrough tour", "ph": [], "type": "check" },
        { "key": "mkt_matterport", "label": "3D virtual tour", "ph": [], "type": "check" },
        { "key": "mkt_staging", "label": "Staging consultation", "ph": [], "type": "check" },
        { "key": "mkt_floorplan", "label": "Measured floor plan", "ph": [], "type": "check" },
        { "key": "mkt_portals", "label": "Listing on the major home search sites", "ph": [], "type": "check", "default": "1" },
        { "key": "mkt_social", "label": "Social media campaign", "ph": [], "type": "check", "default": "1" },
        { "key": "mkt_email", "label": "Email announcement to local buyer agents", "ph": [], "type": "check" },
        { "key": "mkt_openhouse", "label": "Public open house weekend", "ph": [], "type": "check", "default": "1" },
        { "key": "mkt_broker", "label": "Broker open house", "ph": [], "type": "check" },
        { "key": "mkt_sign", "label": "Yard sign and rider", "ph": [], "type": "check", "default": "1" },
        { "key": "mkt_print", "label": "Print brochures in the home", "ph": [], "type": "check", "default": "1" },
        { "key": "mkt_direct", "label": "Direct mail to the neighborhood", "ph": [], "type": "check" },
        { "key": "marketing_notes", "label": "Your notes on the plan", "type": "area", "rows": 3, "ph": ["[Marketing Notes]"],
          "help": "Optional. Anything specific you promised this seller about the launch." }
      ]
    },
    {
      "id": "timeline", "title": "The Selling Timeline",
      "fields": [
        { "key": "tl_prep", "label": "Preparation window", "ph": ["[Prep Window]"],
          "help": "For example: March 3 to March 7." },
        { "key": "tl_photos", "label": "Photography day", "ph": ["[Photo Day]"] },
        { "key": "tl_launch", "label": "Launch day", "ph": ["[Launch Day]"] },
        { "key": "tl_open", "label": "Open house", "ph": ["[Open House]"] },
        { "key": "tl_offers", "label": "Offer review", "ph": ["[Offer Review]"] },
        { "key": "tl_closing", "label": "Closing window", "ph": ["[Closing Window]"] }
      ]
    },
    {
      "id": "about", "title": "About You",
      "fields": [
        { "key": "bio", "label": "Your bio", "type": "area", "rows": 5, "ph": ["[Agent Bio]"],
          "help": "A short paragraph in your own voice. Background, approach, why sellers choose you." },
        { "key": "stat_homes_sold", "type": "num", "min": 0, "label": "Homes sold (career)", "ph": ["[Homes Sold]"],
          "help": "Your own numbers, printed exactly as you enter them." },
        { "key": "stat_volume", "label": "Career sales volume", "ph": ["[Sales Volume]"] },
        { "key": "stat_years", "type": "num", "min": 0, "max": 80, "label": "Years in real estate", "ph": ["[Years in Business]"] },
        { "key": "stat_dom", "label": "Average days on market, your listings", "ph": ["[Average Days on Market]"] },
        { "key": "stat_ratio", "label": "Average sale price to list price", "ph": ["[List to Sale Ratio]"] },
        { "key": "testimonial_1", "label": "Testimonial 1", "type": "area", "rows": 3, "ph": ["[Testimonial 1]"],
          "help": "Paste a quote from a past client, exactly as they wrote it." },
        { "key": "testimonial_1_by", "label": "Testimonial 1, from", "ph": ["[Testimonial 1 Name]"],
          "help": "Name and neighborhood, as the client agreed to share." },
        { "key": "testimonial_2", "label": "Testimonial 2", "type": "area", "rows": 3, "ph": ["[Testimonial 2]"] },
        { "key": "testimonial_2_by", "label": "Testimonial 2, from", "ph": ["[Testimonial 2 Name]"] },
        { "key": "testimonial_3", "label": "Testimonial 3", "type": "area", "rows": 3, "ph": ["[Testimonial 3]"] },
        { "key": "testimonial_3_by", "label": "Testimonial 3, from", "ph": ["[Testimonial 3 Name]"] }
      ]
    }
  ]
};
