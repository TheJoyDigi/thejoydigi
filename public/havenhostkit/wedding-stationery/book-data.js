/* Wedding Stationery Builder: the ceremony program page, the one suite
   piece written as flowing book blocks. The other pieces (welcome sign,
   table numbers, place cards, menu, thank you card, favor tags) are
   drawn by dedicated piece renderers in renderer.js, reading the same
   values, so a name typed once appears on every piece. */
window.BOOK = {"pages": [{"n": 2, "title": "The Ceremony Program", "headline": "[Partner One] and [Partner Two]", "blocks": [{"t": "paraFrom", "key": "ceremony_intro", "fallback": "Thank you for being here to witness this day. Please take your seats, silence your phones, and let the ceremony unfold; every moment from here is one we will remember together."}, {"t": "kv", "x": [["Officiant", "[Officiant]"], ["Venue", "[Venue Name], [Venue City]"], ["The ceremony begins", "[Ceremony Time]"]]}, {"t": "subhead", "x": "Order of service"}, {"t": "serviceRows", "key": "order_of_service"}, {"t": "subhead", "x": "Readings"}, {"t": "readings"}, {"t": "para", "x": "[Reception Note]"}]}], "kickers": {"2": "The Ceremony"}};
