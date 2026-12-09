/* Memorial Program Builder: the guided-flow field set.
   Steps of fields, each field maps to one or more [Placeholders] in
   book-data.js, so a detail typed once fills in everywhere it belongs.
   Field types: text input, "area" (multi-line), "lines" (one item per
   line), and "photo" (an image upload, cropped in the browser and
   stored as a data URL in the same autosave state; "crop" is "portrait"
   for the cover photo and "square" for the memory photos).
   The builder ships no readings, poems, or religious text of its own.
   Every word like that is the family's, typed or pasted by them.
   Picker/input kinds added 2026-12-08: "date" and "time" render
   native pickers but store the same prose strings as before;
   "tel"/"email"/"url"/"num"/"money"/"numfmt"/"select"/"state"/"zip"
   are input-kind hints the renderer uses for keyboards, autofill and
   formatting. "ac" is an autocomplete token.
*/
window.FIELDS = {
  "steps": [
    {
      "id": "details", "title": "Their Details",
      "fields": [
        { "key": "cover_photo", "label": "A favorite photo of them", "type": "photo", "crop": "portrait", "ph": [],
          "help": "Optional, and you can add it now or later. It is cropped here in your browser and never uploaded anywhere." },
        { "key": "full_name", "label": "Their full name", "ph": ["[Full Name]"], "required": true },
        { "key": "birth_date", "type": "date", "dateFormat": "plain", "label": "Born", "ph": ["[Birth Date]"],
          "help": "For example: April 12, 1941. A year alone is fine too." },
        { "key": "passing_date", "type": "date", "dateFormat": "plain", "label": "Passed away", "ph": ["[Passing Date]"],
          "help": "For example: November 3, 2026." },
        { "key": "cover_line", "label": "A line for the cover", "ph": ["[Cover Line]"],
          "help": "Optional. For example: Beloved mother, grandmother, and friend." }
      ]
    },
    {
      "id": "service", "title": "The Service",
      "fields": [
        { "key": "service_date", "type": "date", "dateFormat": "long", "label": "Service date", "ph": ["[Service Date]"],
          "help": "For example: Saturday, November 14, 2026." },
        { "key": "service_time", "type": "time", "label": "Service time", "ph": ["[Service Time]"],
          "help": "For example: 11 in the morning." },
        { "key": "service_place", "label": "Where the service is held", "ph": ["[Service Place]"] },
        { "key": "service_address", "label": "Address of the service", "ph": ["[Service Address]"] },
        { "key": "officiant", "label": "Led by", "ph": ["[Officiant]"],
          "help": "The person leading the service, if you would like them named." },
        { "key": "music_by", "label": "Music by", "ph": ["[Music By]"] },
        { "key": "welcome_note", "label": "A note from the family", "type": "area", "rows": 3, "ph": ["[Welcome Note]"],
          "help": "Optional. A few words from your family, printed on the welcome page." }
      ]
    },
    {
      "id": "order", "title": "Order of Service",
      "fields": [
        { "key": "service_items", "label": "The order of service", "type": "lines", "ph": [], "rows": 10,
          "help": "One part of the service per line, in the order it happens. To name who leads a part, add a | after it, like this: A Reading | Read by Tom. Change, remove, or add lines freely. This is your family's service." }
      ]
    },
    {
      "id": "story", "title": "Life Story",
      "fields": [
        { "key": "birth_place", "label": "Born in", "ph": ["[Birth Place]"] },
        { "key": "life_story", "label": "Their story", "type": "area", "rows": 10, "ph": ["[Life Story]"],
          "help": "Their life, in your words: where they grew up, the work they loved, the people they held close, what made them laugh. About 250 to 350 words fits this page comfortably." },
        { "key": "survived_by", "label": "Loved and remembered by", "type": "area", "rows": 3, "ph": ["[Survived By]"],
          "help": "Family and dear ones, named as you would like them to appear." }
      ]
    },
    {
      "id": "readings", "title": "Readings",
      "fields": [
        { "key": "reading1_title", "label": "First reading, title", "ph": ["[Reading One Title]"] },
        { "key": "reading1_text", "label": "First reading", "type": "area", "rows": 8, "ph": ["[Reading One Text]"],
          "help": "Paste or type a reading your family loves. Each line you type prints on its own line." },
        { "key": "reading1_source", "label": "First reading, from", "ph": ["[Reading One Source]"],
          "help": "Who wrote it, or where it comes from, as you would like it credited." },
        { "key": "reading2_title", "label": "Second reading, title", "ph": ["[Reading Two Title]"],
          "help": "Optional. Leave the second reading blank if one is enough." },
        { "key": "reading2_text", "label": "Second reading", "type": "area", "rows": 8, "ph": ["[Reading Two Text]"] },
        { "key": "reading2_source", "label": "Second reading, from", "ph": ["[Reading Two Source]"] }
      ]
    },
    {
      "id": "photos", "title": "Photos",
      "fields": [
        { "key": "photo_1", "label": "Photo one", "type": "photo", "crop": "square", "ph": [],
          "help": "Optional. Up to four photographs print together on one page." },
        { "key": "cap_1", "label": "Caption for photo one", "ph": ["[Caption One]"],
          "help": "Optional. A few words: a place, a year, a moment." },
        { "key": "photo_2", "label": "Photo two", "type": "photo", "crop": "square", "ph": [] },
        { "key": "cap_2", "label": "Caption for photo two", "ph": ["[Caption Two]"] },
        { "key": "photo_3", "label": "Photo three", "type": "photo", "crop": "square", "ph": [] },
        { "key": "cap_3", "label": "Caption for photo three", "ph": ["[Caption Three]"] },
        { "key": "photo_4", "label": "Photo four", "type": "photo", "crop": "square", "ph": [] },
        { "key": "cap_4", "label": "Caption for photo four", "ph": ["[Caption Four]"] }
      ]
    },
    {
      "id": "thanks", "title": "Thank You",
      "fields": [
        { "key": "thanks_note", "label": "Your thank you note", "type": "area", "rows": 4, "ph": ["[Thank You Note]"],
          "help": "A few words of thanks from your family, in your own voice." },
        { "key": "thanks_list", "label": "Special thanks", "type": "lines", "ph": [], "rows": 5,
          "help": "One person, family, or kindness per line." },
        { "key": "pallbearers", "label": "Pallbearers and flower bearers", "type": "lines", "ph": [], "rows": 4,
          "help": "One name per line. Leave blank if this does not apply to your service." },
        { "key": "reception_details", "label": "After the service", "type": "area", "rows": 3, "ph": ["[Reception Details]"],
          "help": "If family and friends are gathering afterwards, the place and time go here." },
        { "key": "flowers_note", "label": "In place of flowers", "type": "area", "rows": 3, "ph": ["[Flowers Note]"],
          "help": "If your family would rather gifts go to a cause they loved, write it here in your own words." },
        { "key": "closing_line", "label": "A closing line", "ph": ["[Closing Line]"],
          "help": "Optional. One short line for the quiet page near the end. Leave it blank and a gentle standard line prints instead." }
      ]
    }
  ]
};
