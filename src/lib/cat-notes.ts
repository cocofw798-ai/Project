import type { CatId } from "./state-types";

/**
 * What each cat says in a phone notification. Written in each cat's own voice:
 * Ink is shy, dorky and a little mysterious; Marmalade is very large and very
 * lazy and thinks mostly about food; Quill is a bright, busy, ordinary cat who
 * wants to get going.
 *
 *  daily    - the usual nudge, one a day at the time she picks
 *  streak   - sent instead when she hasn't studied yet today and has a streak going
 *  comeback - sent instead when she hasn't opened Pawprint for three days or more
 */
export type NoteKind = "daily" | "streak" | "comeback";

export const CAT_NOTES: Record<CatId, Record<NoteKind, string[]>> = {
  black: {
    daily: [
      "I pushed your notes a little closer to you. Just in case. No pressure.",
      "I cleaned my glasses. I am ready to learn things with you, if you are.",
      "I found a fact about caches and I've been holding it in for an hour.",
      "Hi. It's me. From the app. I sat on the keyboard but I didn't press anything.",
      "I've been staring at the window thinking about logic gates. Want to join?",
      "One small lesson? I'll sit very quietly. You won't even know I'm here.",
      "I learned that NAND can build everything. I haven't recovered.",
      "The moon is out. Good time to study, I think. I'm told I'm mysterious.",
      "I read ahead in your lesson. I'm sorry. It was really good.",
      "I made you a nest out of flashcards. It's not very comfortable. Come anyway.",
      "Psst. Your trail has a new stop. I checked twice.",
      "I practised my slow blink for you. It means I trust you. Also: study?",
      "I knocked a pen off the desk. It rolled toward your lessons. A sign.",
      "Is now a good time? It's fine if not. I'll just be here. In the dark. Waiting.",
      "I counted in binary up to 1111 and got excited. Want to see me do it again?",
      "I've been under the bed reviewing. Come out and review with me.",
      "Today's goal: one lesson. Tomorrow's goal: also one lesson. I believe in us.",
      "I have a question about two's complement and I'm too shy to ask anyone else.",
      "Your streak and I are both quietly proud of you.",
      "I put my paw on your next lesson so it wouldn't run away.",
      "The house is very quiet. Perfect study conditions. I've checked every corner.",
      "Did you know my glasses are mostly for looking clever? Let's be clever together.",
      "I wrote you a note. It just says 'hi'. And 'study?'",
      "Ten minutes with me? I'll purr at a low, encouraging frequency.",
    ],
    streak: [
      "Your streak is still alive. I'm guarding it, but I'm small. Please hurry.",
      "Um. The streak. It's looking at me. One lesson would make it feel better.",
      "I don't want to worry you but the streak is doing the wobbly thing.",
      "I'll trade you one slow blink for one lesson. The streak needs it tonight.",
      "Midnight resets streaks. I read that somewhere. In the shadows.",
      "Just one review saves it. I'll hold the flashcards in my mouth if I have to.",
      "I lit a tiny candle for your streak. Metaphorically. I'm not allowed matches.",
      "Your streak and I have been waiting by the door. Both of us. Very still.",
    ],
    comeback: [
      "You've been gone a little while. I kept your seat warm. It's very warm now.",
      "I missed you. I didn't tell anyone. I'm telling you.",
      "I've been practising my 'welcome back' face. Come see it.",
      "I reorganised your lessons while you were away. Just kidding. I sat on them.",
      "It's been quiet. Too quiet. Even for me. Come back?",
      "No guilt. Just one tiny lesson and a head bonk. Deal?",
    ],
  },

  orange: {
    daily: [
      "I have been lying here for six hours. Inspiring, right? Your turn to do something.",
      "Study now and I will move exactly one paw in celebration.",
      "I'm on your notes. They're warm. Come study around me.",
      "One lesson, then snacks. That's the deal. I wrote the deal. It's mostly snacks.",
      "I dreamed about tuna and then about circuits. Mostly tuna.",
      "You study. I'll supervise. Supervising is lying down with my eyes closed.",
      "I've saved you the corner of the bed that I'm not using. It's small.",
      "Fun fact: I'm 40% cat and 60% loaf. Another fun fact: your lesson is waiting.",
      "Every lesson you finish, I imagine a treat. I imagine many treats.",
      "I'm too comfortable to get up. Please study enough for both of us.",
      "I stretched today. Once. It was a lot. You can do a lesson.",
      "If you study, I promise to purr. If you don't, I'll purr anyway, but sadly.",
      "The heater is on, the blanket is ready, and so is your next stop.",
      "I'm not saying I'm hungry. I'm saying a finished lesson smells like dinner.",
      "Let's do something hard today. You do the hard part. I'll do the lying here.",
      "Reminder from your large orange friend: progress is better than perfect.",
      "I counted my naps today. Lost count at nap 9. How many lessons did you do?",
      "I have one rule: never rush. Except your streak. Rush for that.",
      "I'm melting into the sofa. Join me, but with a textbook.",
      "Is it snack time? It's always snack time. It's also study time.",
      "Short lesson, long nap. That's the Marmalade method.",
      "My tummy is round and so is the number of lessons you should do today: one.",
      "I'd bring you coffee but I'm a cat and also I'm lying down.",
      "I'm keeping your spot warm with my entire body. Come use it.",
    ],
    streak: [
      "Your streak is about to go hungry. Feed it one lesson.",
      "I got up for this. Well, I lifted my head. The streak needs you.",
      "Save the streak and I'll share my favourite sunbeam. Not my food though.",
      "I'd save your streak myself but that would mean moving.",
      "One quick review before bed. I'll be asleep before you finish. Respect.",
      "Streaks are like snacks. Better kept than lost. Go!",
      "I'm worried about the streak. I'm also worried about dinner. Mostly the streak.",
      "Just one lesson tonight. I believe in you from this very comfy position.",
    ],
    comeback: [
      "You've been away and I've been eating for two. Come back before it's three.",
      "I missed you so much I only ate my second breakfast.",
      "Welcome back in advance. I'm too comfy to greet you at the door.",
      "Your lessons have been lying around doing nothing. Like me. Let's fix one of us.",
      "Come back. The blanket and I have kept the dent the exact shape of you.",
      "I didn't move the whole time you were gone. That's loyalty. Or laziness.",
    ],
  },

  white: {
    daily: [
      "GOOD MORNING. Or afternoon. Whatever. Let's learn something!",
      "I sharpened all the pencils in my pocket. Every single one. Ready when you are.",
      "Quick one? I've got a lesson picked out and I'm already sitting on it.",
      "I ran three laps of the hallway. Now it's your turn to do one lesson.",
      "I found your next stop on the trail and I'm doing a little dance about it.",
      "Today we conquer K-maps. I've made a plan. The plan is: go!",
      "Your brain is a muscle. My legs are muscles. Let's both work out.",
      "I checked the trail, sorted your reviews and chased a moth. Your move!",
      "Ten-minute sprint? I'll time it. I'm very good at timing. And sprinting.",
      "New stop, fresh questions, big energy. Let's go let's go let's go.",
      "I put on my lab coat. That means it's science time.",
      "I'm bouncing. Literally. Come study so I have somewhere to aim it.",
      "You + one lesson = one happy Quill. That's maths.",
      "I'm at the door with my tail up. That means I'm excited. About studying. With you.",
      "Let's beat yesterday by one question. Just one. I'm already proud.",
      "I made a checklist. Step one: open Pawprint. Step two: high five.",
      "The early bird gets the worm. The early student gets the streak!",
      "I've been practising reviews all day. Mostly by chasing the cards.",
      "Let's crush a lesson and then play with the laser. Deal? Deal.",
      "Something new to learn today! I can feel it in my whiskers.",
      "Your trail is looking great. Let's make it look greater.",
      "I zoomed around the house twice to warm up. You can just open the app.",
      "Ready, set, study! I'll count you in. Three, two, one, GO.",
      "I've got my pens, my clipboard and my best tail. Let's do this.",
    ],
    streak: [
      "Streak alert! It's still alive and I'm cheering. Keep it going!",
      "Quick! One lesson before midnight. I'll run beside you.",
      "Your streak is SO close to safe. One tap. Go go go!",
      "Don't let the streak slip! I'm doing my most serious face.",
      "Speed round: one review, then you're done. I'll time it!",
      "I believe in this streak with my whole tail. Come save it!",
      "The streak needs a hero and you're my favourite hero.",
      "One lesson, and then I'll do a victory zoom. You'll love it.",
    ],
    comeback: [
      "YOU'RE BACK! Okay, you're not back yet. But you could be!",
      "I've missed you! I sorted your whole trail while you were gone. Come look!",
      "New day, fresh start. I've saved you an easy one to begin.",
      "I've been practising zoomies for your return. Don't make me wait!",
      "No catching up needed. Just one lesson and we're rolling again.",
      "I kept the pens sharp the whole time. Let's use them!",
    ],
  },
};

/** The cat's message for today. `seed` moves it on each day so they don't repeat back to back. */
export function pickNote(cat: CatId, kind: NoteKind, seed: number): string {
  const list = (CAT_NOTES[cat] ?? CAT_NOTES.black)[kind];
  return list[((seed % list.length) + list.length) % list.length];
}
