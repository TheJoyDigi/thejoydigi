/* Wedding Stationery Builder: the guided-flow field set.
   Steps of fields, each field maps to one or more [Placeholders] in
   book-data.js or to a suite piece in renderer.js, so a detail typed
   once fills in everywhere it belongs: the welcome sign, the ceremony
   program, the table numbers, the place cards, the menu, the thank
   you card and the favor tags.
   Field types: text input, "area" (multi-line), "lines" (one item per
   line), "check" (a tick box stored as "1"), "choice" (pick one of
   several ready-written paragraphs), and "photo" (an image upload,
   cropped in the browser and stored as a data URL in the same
   autosave state).
   Picker/input kinds added 2026-12-08: "date" and "time" render
   native pickers but store the same prose strings as before;
   "tel"/"email"/"url"/"num"/"money"/"numfmt"/"select"/"state"/"zip"
   are input-kind hints the renderer uses for keyboards, autofill and
   formatting. "ac" is an autocomplete token.
*/
window.FIELDS = {
  "steps": [
    {
      "id": "names", "title": "Your Names and Date",
      "fields": [
        { "key": "couple_photo", "label": "Your photo", "type": "photo", "crop": "portrait", "ph": [],
          "help": "Optional. One favorite photo for the welcome sign. It is cropped to a portrait frame here in your browser and never uploaded anywhere." },
        { "key": "partner_one", "label": "First partner's name", "ph": ["[Partner One]"], "required": true,
          "help": "Exactly as it should print, everywhere in the suite." },
        { "key": "partner_two", "label": "Second partner's name", "ph": ["[Partner Two]"], "required": true },
        { "key": "wedding_date", "type": "date", "dateFormat": "long", "label": "Wedding date", "ph": ["[Wedding Date]"], "required": true,
          "help": "Write it the pretty way, for example: Saturday, June 12, 2027." },
        { "key": "welcome_line", "label": "Welcome line", "ph": ["[Welcome Line]"], "default": "Welcome to our wedding",
          "help": "The line at the top of the welcome sign. Keep ours or write your own." }
      ]
    },
    {
      "id": "venue", "title": "Venue and Details",
      "fields": [
        { "key": "venue_name", "label": "Venue name", "ph": ["[Venue Name]"], "required": true,
          "help": "Goes on the welcome sign and the ceremony program." },
        { "key": "venue_city", "label": "Town or city", "ph": ["[Venue City]"],
          "help": "For example: Napa, California." },
        { "key": "ceremony_time", "type": "time", "label": "Ceremony time", "ph": ["[Ceremony Time]"],
          "help": "For example: four in the afternoon." },
        { "key": "reception_note", "label": "After the ceremony", "ph": ["[Reception Note]"],
          "help": "One line for the program, for example: Cocktails, dinner and dancing follow in the barn." }
      ]
    },
    {
      "id": "ceremony", "title": "The Ceremony",
      "fields": [
        { "key": "officiant", "label": "Officiant", "ph": ["[Officiant]"],
          "help": "The name of the person marrying you, as it should print." },
        { "key": "ceremony_intro", "label": "A welcome note", "type": "area", "rows": 3, "ph": ["[Ceremony Intro]"],
          "help": "Optional. Two or three sentences at the top of the program, in your own words." },
        { "key": "order_of_service", "label": "Order of service", "type": "lines", "ph": [], "rows": 8,
          "help": "One part per line. Add who leads it after a | sign, for example: Reading | Read by Aunt May. Leave a part off by deleting its line." },
        { "key": "reading_one", "label": "First reading", "ph": ["[Reading One]"],
          "help": "Title and reader, for example: Song of Songs, read by Claire Bennett." },
        { "key": "reading_two", "label": "Second reading", "ph": ["[Reading Two]"] }
      ]
    },
    {
      "id": "tables", "title": "Tables and Guests",
      "fields": [
        { "key": "guest_list", "label": "Guest list for the place cards", "type": "lines", "ph": [], "rows": 10,
          "help": "One guest per line. Add their table after a | sign, for example: Ava Sinclair | Table 3. Paste the whole list in at once; the builder makes a card for every name, eight to a sheet, with dashed cut guides. No list yet? The suite still prints blank placeholder cards you can write on." }
      ]
    },
    {
      "id": "menu", "title": "Menu and Thanks",
      "fields": [
        { "key": "starters", "label": "To start", "type": "lines", "ph": [], "rows": 4,
          "help": "One dish per line, exactly as it should print on the menu card." },
        { "key": "mains", "label": "The main course", "type": "lines", "ph": [], "rows": 4,
          "help": "One dish per line. List both choices if your guests choose." },
        { "key": "desserts", "label": "Something sweet", "type": "lines", "ph": [], "rows": 3 },
        { "key": "drinks", "label": "To drink", "type": "lines", "ph": [], "rows": 3 },
        { "key": "menu_note", "label": "A note under the menu", "ph": ["[Menu Note]"],
          "help": "Optional. For example: Please tell your server about any allergies; every dish can be made without nuts." },
        { "key": "thank_you_note", "label": "Your thank you note", "type": "area", "rows": 4, "ph": ["[Thank You Note]"],
          "help": "For the thank you card. A few sentences from the two of you, in your own words." },
        { "key": "favor_line", "label": "Favor tag line", "ph": ["[Favor Line]"], "default": "Please take a little something sweet home with you",
          "help": "The line on the favor tags, under your names." }
      ]
    }
  ]
};
