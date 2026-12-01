/* Memorial Program Builder: the program itself.
   Twelve pages, US Letter, each printed as a single sheet and stacked
   in order. Fixed words are kept gentle and neutral: the builder holds
   no religious text, no poems, and no advice of its own. Everything
   personal, faithful, or specific is the family's, entered by them. */
window.BOOK = {
  "pages": [
    { "n": 1, "title": "Cover", "headline": "[Full Name]", "blocks": [] },
    { "n": 2, "title": "Welcome", "headline": "Welcome, and thank you",
      "blocks": [
        { "t": "intro", "x": "We are grateful you are here." },
        { "t": "para", "x": "Today we gather to remember [Full Name], to share our stories, and to hold one another up. However you knew them, and however long it has been, your being here matters to our family." },
        { "t": "para", "x": "[Welcome Note]" },
        { "t": "para", "x": "There is no right way to feel today. Laugh at the stories that deserve it. Cry when you need to. Both are welcome here, and both are a kind of love." },
        { "t": "para", "x": "Thank you for your presence, your kindness, and your care for [Full Name] and for all of us." }
      ] },
    { "n": 3, "title": "The Service", "headline": "The service",
      "blocks": [
        { "t": "intro", "x": "The details of today's gathering, in one place." },
        { "t": "kv", "x": [["Date", "[Service Date]"], ["Time", "[Service Time]"], ["Place", "[Service Place]"], ["Address", "[Service Address]"], ["Led by", "[Officiant]"], ["Music", "[Music By]"]] },
        { "t": "para", "x": "Please stay as long as you would like after the service. Our family would love to see you, hear your stories, and thank you in person." }
      ] },
    { "n": 4, "title": "Order of Service", "headline": "Order of service",
      "blocks": [
        { "t": "intro", "x": "The shape of our time together today." },
        { "t": "serviceFrom", "key": "service_items", "fallback": ["[Opening Music]", "[A Reading]", "[Words of Remembrance]", "[A Moment of Quiet]", "[Closing]"] },
        { "t": "para", "x": "If a part of the service moves you to stand, sing, or simply sit quietly, follow your own heart. There is no wrong way to take part." }
      ] },
    { "n": 5, "title": "A Life Story", "headline": "A life story",
      "blocks": [
        { "t": "kv", "x": [["Born", "[Birth Date], [Birth Place]"], ["Passed", "[Passing Date]"]] },
        { "t": "parasFrom", "key": "life_story", "fallback": ["[Life Story]"] },
        { "t": "subhead", "x": "Loved and remembered by" },
        { "t": "para", "x": "[Survived By]" }
      ] },
    { "n": 6, "title": "A First Reading", "headline": "[Reading One Title]",
      "blocks": [
        { "t": "versesFrom", "key": "reading1_text", "fallback": ["[Reading One Text]"] },
        { "t": "sourceLine", "x": "[Reading One Source]" }
      ] },
    { "n": 7, "title": "Photographs", "headline": "Photographs we treasure",
      "blocks": [
        { "t": "intro", "x": "A few moments we hold close." },
        { "t": "memPhotos" }
      ] },
    { "n": 8, "title": "A Second Reading", "headline": "[Reading Two Title]",
      "blocks": [
        { "t": "versesFrom", "key": "reading2_text", "fallback": ["[Reading Two Text]"] },
        { "t": "sourceLine", "x": "[Reading Two Source]" }
      ] },
    { "n": 9, "title": "With Gratitude", "headline": "With gratitude",
      "blocks": [
        { "t": "intro", "x": "Our family thanks you, sincerely and by name where we can." },
        { "t": "para", "x": "[Thank You Note]" },
        { "t": "subhead", "x": "Special thanks" },
        { "t": "bulletsFrom", "key": "thanks_list", "fallback": ["[Special Thanks One]", "[Special Thanks Two]", "[Special Thanks Three]"] },
        { "t": "subhead", "x": "Pallbearers and flower bearers" },
        { "t": "bulletsFrom", "key": "pallbearers", "fallback": ["[Pallbearer One]", "[Pallbearer Two]"] }
      ] },
    { "n": 10, "title": "After the Service", "headline": "After the service",
      "blocks": [
        { "t": "para", "x": "[Reception Details]" },
        { "t": "subhead", "x": "In place of flowers" },
        { "t": "para", "x": "[Flowers Note]" },
        { "t": "para", "x": "However you choose to remember [Full Name], whether with flowers, a gift to a cause, or simply a story told at your own table, please know it is received with gratitude." }
      ] },
    { "n": 11, "title": "A Closing Word", "headline": "A closing word",
      "blocks": [
        { "t": "bigquoteFrom", "key": "closing_line", "fallback": "May the love we shared carry us, gently, through the days ahead." },
        { "t": "para", "x": "Thank you for holding [Full Name] in your hearts today, and for walking a little way with our family." }
      ] },
    { "n": 12, "title": "Back Cover", "headline": "", "blocks": [] }
  ],
  "kickers": { "2": "Welcome", "3": "The Service", "4": "The Service", "5": "Remembering", "6": "A Reading", "7": "Photographs", "8": "A Reading", "9": "With Thanks", "10": "Afterwards", "11": "Closing" }
};
