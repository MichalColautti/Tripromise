export const tripChats = [
  {
    id: "amalfi",
    name: "Amalfi Coast Crew",
    details: "6 travelers · Italy",
    participantCount: 6,
    participantNames: ["Maya Chen", "Leo Martin", "Sofia Rossi", "Nora Patel", "Ethan Brooks"],
    preview: "Maya: Boat tour for Saturday?",
    time: "10:42",
    unread: 2,
    messages: [
      { id: "a1", sender: "Maya Chen", initials: "MC", text: "Good morning! I found a boat tour along the coast for Saturday ☀️", time: "10:18" },
      { id: "a2", sender: "Leo Martin", initials: "LM", text: "That sounds amazing. How long is it?", time: "10:22" },
      { id: "a3", sender: "Maya Chen", initials: "MC", text: "About 4 hours, with a swim stop in a little cove.", time: "10:25" },
      { id: "a4", mine: true, text: "I’m in! I’ll bring sunscreen for everyone.", time: "10:31" },
      { id: "a5", sender: "Sofia Rossi", initials: "SR", text: "Perfect. Let’s meet by the marina at 9?", time: "10:36" },
      { id: "a6", sender: "Maya Chen", initials: "MC", text: "Boat tour for Saturday? I can book it once we have a headcount.", time: "10:42" },
    ],
  },
  {
    id: "lisbon",
    name: "Lisbon Weekend",
    details: "4 travelers · Portugal",
    participantCount: 4,
    participantNames: ["Lucas Meyer", "Sofia Rossi", "You"],
    preview: "You: Added sunset photos from our walk",
    time: "Yesterday",
    unread: 1,
    messages: [
      { id: "l1", sender: "Lucas Meyer", initials: "LM", text: "The light from Miradouro da Senhora do Monte was unreal.", time: "Yesterday · 17:26" },
      { id: "l2", mine: true, text: "Added sunset photos from our walk 📸", time: "Yesterday · 17:31" },
      { id: "l3", sender: "Sofia Rossi", initials: "SR", text: "These are beautiful! Sharing them with everyone.", time: "Yesterday · 17:40" },
    ],
  },
  {
    id: "dolomites",
    name: "Dolomites Hiking",
    details: "5 travelers · Italy",
    participantCount: 5,
    participantNames: ["Luca Bianchi", "Maya Chen", "Nora Patel", "You"],
    preview: "Luca: Trail weather looks perfect!",
    time: "Mon",
    unread: 0,
    messages: [
      { id: "d1", sender: "Nora Patel", initials: "NP", text: "Has anyone checked the forecast for the Tre Cime trail?", time: "Mon · 09:12" },
      { id: "d2", sender: "Luca Bianchi", initials: "LB", text: "Trail weather looks perfect! Clear skies all day.", time: "Mon · 09:28" },
      { id: "d3", mine: true, text: "Great, I’ll pack an extra water bottle.", time: "Mon · 09:34" },
    ],
  },
  {
    id: "copenhagen",
    name: "Copenhagen Winter Trip",
    details: "3 travelers · Denmark",
    participantCount: 3,
    participantNames: ["Sofia Rossi", "Ethan Brooks"],
    preview: "Sofia: Dinner booked for 7:30",
    time: "Nov 23",
    unread: 0,
    messages: [
      { id: "c1", sender: "Ethan Brooks", initials: "EB", text: "Any cozy dinner spots near Nyhavn?", time: "Nov 23 · 14:02" },
      { id: "c2", sender: "Sofia Rossi", initials: "SR", text: "Found a great little place. Dinner booked for 7:30 🍽️", time: "Nov 23 · 14:18" },
      { id: "c3", mine: true, text: "Lovely, see you there!", time: "Nov 23 · 14:24" },
    ],
  },
];

export const recentConversations = [
  {
    id: "sofia",
    initials: "SR",
    name: "Sofia Rossi",
    preview: "That café looks perfect!",
    time: "2m",
    unread: true,
    messages: [
      { id: "s1", text: "I found a tiny café near the old town with a terrace.", time: "10:27" },
      { id: "s2", mine: true, text: "That café looks perfect! Shall we meet there after lunch?", time: "10:30" },
      { id: "s3", text: "Yes! I’ll send you the pin 😊", time: "10:32" },
    ],
  },
  {
    id: "lucas",
    initials: "LM",
    name: "Lucas Meyer",
    preview: "I’ll share the route tonight",
    time: "1h",
    unread: false,
    messages: [
      { id: "m1", text: "Did you get a chance to look at the coastal route?", time: "09:14" },
      { id: "m2", mine: true, text: "Just did — the viewpoint detour looks worth it.", time: "09:20" },
      { id: "m3", text: "I’ll share the route tonight so we can pick a start time.", time: "09:26" },
    ],
  },
];

export function createFriendChat(friend) {
  return {
    id: friend.id,
    kind: "friend",
    name: friend.name,
    initials: friend.initials,
    messages: [
      { id: `${friend.id}-1`, text: "Hey! What are you planning for your next trip?", time: "09:14" },
      { id: `${friend.id}-2`, mine: true, text: "Still deciding — open to a few ideas!", time: "09:20" },
      { id: `${friend.id}-3`, text: "I’ll send you a couple of places I’ve saved ✈️", time: "09:26" },
    ],
  };
}
