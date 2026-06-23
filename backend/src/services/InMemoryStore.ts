import { BehavioralTrait, QuestionData, ScenarioCategory } from "../types";

export interface InMemoryDb {
  users: any[];
  sessions: any[];
  questions: any[];
  responses: any[];
  traitScores: any[];
  traitConfidence: any[];
  contradictions: any[];
  validityScores: any[];
  proctorEvents: any[];
  reports: any[];
  reportSummaries: any[];
  interviewQuestions: any[];
  auditLogs: any[];
  questionTemplates: any[];
}

export const inMemoryDb: InMemoryDb = {
  users: [],
  sessions: [],
  questions: [],
  responses: [],
  traitScores: [],
  traitConfidence: [],
  contradictions: [],
  validityScores: [],
  proctorEvents: [],
  reports: [],
  reportSummaries: [],
  interviewQuestions: [],
  auditLogs: [],
  questionTemplates: [],
};

// Seed Question Templates covering all 10 Behavioral Traits with everyday-life scenarios
export const SEED_TEMPLATES: Array<Omit<QuestionData, "id"> & { id?: string }> = [
  // 1. Integrity
  {
    targetTrait: "Integrity",
    difficulty: "medium",
    category: "Ethics",
    scenario: "You accidentally scratch a parked car in a supermarket lot. Nobody saw you. What do you do?",
    options: [
      {
        key: "A",
        text: "Leave a note with your phone number and insurance details under their windshield wiper.",
        weights: { Integrity: 2, Ownership: 1, Communication: 1 }
      },
      {
        key: "B",
        text: "Park in a different spot immediately and go inside to shop.",
        weights: { Integrity: -2, Ownership: -2 }
      },
      {
        key: "C",
        text: "Look around for camera security and leave only if you don't see any cameras.",
        weights: { Integrity: -3, Ownership: -2 }
      },
      {
        key: "D",
        text: "Ask the store customer service to make an announcement to find the owner.",
        weights: { Integrity: 2, Ownership: 2, Communication: 1 }
      }
    ]
  },
  {
    targetTrait: "Integrity",
    difficulty: "hard",
    category: "Financial Decisions",
    scenario: "A local cashier gives you change for a $100 bill, but you only handed them a $20 bill. You realize this after walking out. What is your action?",
    options: [
      {
        key: "A",
        text: "Return to the cashier immediately, explain the error, and return the excess cash.",
        weights: { Integrity: 3, Ownership: 1 }
      },
      {
        key: "B",
        text: "Keep it, reasoning that the supermarket chain is large and won't miss it.",
        weights: { Integrity: -3, Ownership: -2 }
      },
      {
        key: "C",
        text: "Keep it, but donate a portion of it to a local homeless shelter.",
        weights: { Integrity: -1, EmotionalRegulation: 1 }
      },
      {
        key: "D",
        text: "Wait to see if the store calls you before doing anything.",
        weights: { Integrity: -2, Ownership: -1 }
      }
    ]
  },
  // 2. Ownership
  {
    targetTrait: "Ownership",
    difficulty: "easy",
    category: "Responsibilities",
    scenario: "You forgot to water your family's house plants while they were away, and several have wilted. What do you tell them?",
    options: [
      {
        key: "A",
        text: "Admit you forgot, apologize, and offer to replace the wilted plants at your expense.",
        weights: { Ownership: 2, Integrity: 1 }
      },
      {
        key: "B",
        text: "Say they must have been sick before they left, and watering wouldn't have saved them.",
        weights: { Ownership: -2, Integrity: -2 }
      },
      {
        key: "C",
        text: "Claim that you watered them daily and blame the weather/extreme indoor heat.",
        weights: { Ownership: -3, Integrity: -3 }
      },
      {
        key: "D",
        text: "Quickly trim off the dead parts and hope they don't notice the size difference.",
        weights: { Ownership: -1, Integrity: -1 }
      }
    ]
  },
  {
    targetTrait: "Ownership",
    difficulty: "medium",
    category: "Unexpected Problems",
    scenario: "A shared community garden fence collapses on your watch. It requires heavy work to repair. What do you do?",
    options: [
      {
        key: "A",
        text: "Take the initiative to organize a repair day and invite the community members to join.",
        weights: { Ownership: 3, Teamwork: 2, Communication: 1 }
      },
      {
        key: "B",
        text: "Wait for the community committee to notice and hire a contractor.",
        weights: { Ownership: -1 }
      },
      {
        key: "C",
        text: "Repair only the post nearest your own plot and leave the rest.",
        weights: { Ownership: -1, Teamwork: -2 }
      },
      {
        key: "D",
        text: "Post about it on the neighborhood group app demanding someone fix it.",
        weights: { Ownership: -2, Communication: -1 }
      }
    ]
  },
  // 3. Adaptability
  {
    targetTrait: "Adaptability",
    difficulty: "medium",
    category: "Unexpected Problems",
    scenario: "You spent weeks planning an outdoor family reunion. On the morning of the event, a massive rainstorm begins. What is your reaction?",
    options: [
      {
        key: "A",
        text: "Quickly pivot to a backup indoor community hall, adapting the activities for indoors.",
        weights: { Adaptability: 3, Resilience: 1 }
      },
      {
        key: "B",
        text: "Postpone the reunion entirely, feeling frustrated that the hard work went to waste.",
        weights: { Adaptability: -2, Resilience: -1 }
      },
      {
        key: "C",
        text: "Go ahead with the outdoor picnic anyway, insisting everyone bring umbrellas.",
        weights: { Adaptability: -1, DecisionQuality: -1 }
      },
      {
        key: "D",
        text: "Delegate the planning of a backup to someone else while you take a break.",
        weights: { Adaptability: 1, Teamwork: 1 }
      }
    ]
  },
  {
    targetTrait: "Adaptability",
    difficulty: "hard",
    category: "Cooperation",
    scenario: "Your household agrees on a strict system to divide chores. A week later, a family member breaks their arm, meaning they cannot do physical work. What do you do?",
    options: [
      {
        key: "A",
        text: "Suggest a flexible meeting to re-allocate all tasks to fit their temporary physical limits.",
        weights: { Adaptability: 3, Teamwork: 2, EmotionalRegulation: 1 }
      },
      {
        key: "B",
        text: "Perform their chores yourself temporarily but complain about the unfair workload.",
        weights: { Adaptability: 1, Teamwork: 1, EmotionalRegulation: -1 }
      },
      {
        key: "C",
        text: "Insist they still perform light duties and hire a cleaner for the heavy ones.",
        weights: { Adaptability: 0, Teamwork: -1 }
      },
      {
        key: "D",
        text: "Refuse to change the schedule and expect them to pay someone to cover their chores.",
        weights: { Adaptability: -3, Teamwork: -3 }
      }
    ]
  },
  // 4. Resilience
  {
    targetTrait: "Resilience",
    difficulty: "medium",
    category: "Unexpected Problems",
    scenario: "You fail a driver's license exam for the third time, despite studying and practicing. How do you handle this?",
    options: [
      {
        key: "A",
        text: "Acknowledge your weak areas, book another exam, and hire a professional instructor.",
        weights: { Resilience: 3, LearningAgility: 2 }
      },
      {
        key: "B",
        text: "Assume you will never pass, give up driving, and rely permanently on public transit.",
        weights: { Resilience: -3, LearningAgility: -2 }
      },
      {
        key: "C",
        text: "Complain that the examiner was biased against you and file an official complaint.",
        weights: { Resilience: -1, Ownership: -2 }
      },
      {
        key: "D",
        text: "Take a break for a month to de-stress, then evaluate if you want to try again.",
        weights: { Resilience: 1, EmotionalRegulation: 2 }
      }
    ]
  },
  {
    targetTrait: "Resilience",
    difficulty: "hard",
    category: "Financial Decisions",
    scenario: "A small home craft business you started fails after six months, leaving you with minor debt. How do you respond?",
    options: [
      {
        key: "A",
        text: "Analyze what went wrong, create a budget to pay off the debt, and plan your next venture.",
        weights: { Resilience: 3, LearningAgility: 2, Ownership: 1 }
      },
      {
        key: "B",
        text: "Regret trying, declare that starting businesses is a scam, and try to forget it.",
        weights: { Resilience: -2, LearningAgility: -1 }
      },
      {
        key: "C",
        text: "Blame your suppliers/customers for the failure and avoid speaking about the debt.",
        weights: { Resilience: -1, Ownership: -3 }
      },
      {
        key: "D",
        text: "Accept the outcome, pay off the debt, and look for a steady job to recover.",
        weights: { Resilience: 2, DecisionQuality: 1 }
      }
    ]
  },
  // 5. Communication
  {
    targetTrait: "Communication",
    difficulty: "easy",
    category: "Conflict Resolution",
    scenario: "Your flatmate consistently leaves dirty dishes in the sink, which annoys you. What do you do?",
    options: [
      {
        key: "A",
        text: "Set a calm time to discuss a clean-up schedule that works for both of you.",
        weights: { Communication: 3, Teamwork: 2, EmotionalRegulation: 1 }
      },
      {
        key: "B",
        text: "Leave passive-aggressive notes around the kitchen asking them to clean up.",
        weights: { Communication: -2, Teamwork: -1 }
      },
      {
        key: "C",
        text: "Ignore them but build resentment, venting to other friends behind their back.",
        weights: { Communication: -2, EmotionalRegulation: -1 }
      },
      {
        key: "D",
        text: "Throw their dirty dishes into a box and place it on their bed in protest.",
        weights: { Communication: -3, Teamwork: -3 }
      }
    ]
  },
  {
    targetTrait: "Communication",
    difficulty: "medium",
    category: "Promises",
    scenario: "You agreed to help a friend paint their apartment on Saturday. An emergency forces you to cancel. What is your choice?",
    options: [
      {
        key: "A",
        text: "Call them immediately, explain the situation, apologize, and offer to help next weekend.",
        weights: { Communication: 3, Integrity: 2, Ownership: 1 }
      },
      {
        key: "B",
        text: "Send a text message a few hours before, keeping the explanation vague.",
        weights: { Communication: 0, Integrity: -1 }
      },
      {
        key: "C",
        text: "Avoid answering their calls and make up an elaborate excuse on Monday.",
        weights: { Communication: -3, Integrity: -3 }
      },
      {
        key: "D",
        text: "Hire a student to go in your place without discussing it with your friend first.",
        weights: { Communication: -1, DecisionQuality: -1 }
      }
    ]
  },
  // 6. Teamwork
  {
    targetTrait: "Teamwork",
    difficulty: "easy",
    category: "Cooperation",
    scenario: "Your neighborhood is arranging a clean-up drive. You aren't enthusiastic about picking up trash. What do you do?",
    options: [
      {
        key: "A",
        text: "Participate anyway, focusing on tasks where you can help team members the most.",
        weights: { Teamwork: 3, Integrity: 1 }
      },
      {
        key: "B",
        text: "Stay home and contribute a small donation to buy garbage bags instead.",
        weights: { Teamwork: 1 }
      },
      {
        key: "C",
        text: "Ignore the event, thinking it's the city council's job to clean the streets.",
        weights: { Teamwork: -2 }
      },
      {
        key: "D",
        text: "Walk through the neighborhood criticizing how the clean-up is organized.",
        weights: { Teamwork: -3, Communication: -2 }
      }
    ]
  },
  {
    targetTrait: "Teamwork",
    difficulty: "medium",
    category: "Conflict Resolution",
    scenario: "While planning a community block party, a group member constantly shoots down other members' suggestions. What do you do?",
    options: [
      {
        key: "A",
        text: "Mediate the conversation, encouraging them to propose alternatives rather than just criticize.",
        weights: { Teamwork: 3, EmotionalRegulation: 2, Communication: 2 }
      },
      {
        key: "B",
        text: "Argue with them in front of the group to defend the other members' ideas.",
        weights: { Teamwork: 1, Adaptability: -1, EmotionalRegulation: -1 }
      },
      {
        key: "C",
        text: "Stay silent and vote against their proposals in the final ballot.",
        weights: { Teamwork: 0, Adaptability: 0 }
      },
      {
        key: "D",
        text: "Form a separate subgroup with the other members, leaving the critical person out.",
        weights: { Teamwork: -3, Adaptability: -2 }
      }
    ]
  },
  // 7. Critical Thinking
  {
    targetTrait: "CriticalThinking",
    difficulty: "medium",
    category: "Decision Making",
    scenario: "You read a shocking social media post claiming a local brand of pet food is toxic, shared by a neighbor. What is your reaction?",
    options: [
      {
        key: "A",
        text: "Verify the claim by looking up statements from vets and food regulators before sharing.",
        weights: { CriticalThinking: 3, DecisionQuality: 1 }
      },
      {
        key: "B",
        text: "Immediately share the post to warn others, thinking it's better to be safe than sorry.",
        weights: { CriticalThinking: -2, DecisionQuality: -2 }
      },
      {
        key: "C",
        text: "Throw away your pet food immediately and buy a different brand without checking.",
        weights: { CriticalThinking: -2, EmotionalRegulation: -1 }
      },
      {
        key: "D",
        text: "Ignore the post entirely, assuming social media claims are always fake.",
        weights: { CriticalThinking: 0 }
      }
    ]
  },
  {
    targetTrait: "CriticalThinking",
    difficulty: "hard",
    category: "Financial Decisions",
    scenario: "An online group promises to double your savings in a month through an 'automated low-risk trading algorithm'. What do you do?",
    options: [
      {
        key: "A",
        text: "Research the algorithm, check for registration with financial regulators, and identify red flags.",
        weights: { CriticalThinking: 3, DecisionQuality: 2 }
      },
      {
        key: "B",
        text: "Invest a small amount of money that you can afford to lose, just to test it out.",
        weights: { CriticalThinking: -1, DecisionQuality: -1 }
      },
      {
        key: "C",
        text: "Invest your entire savings, trusting the positive reviews and screenshots posted on their site.",
        weights: { CriticalThinking: -3, DecisionQuality: -3 }
      },
      {
        key: "D",
        text: "Block the user and warn your friends that it exhibits classic pyramid scheme indicators.",
        weights: { CriticalThinking: 2, Integrity: 1 }
      }
    ]
  },
  // 8. Decision Quality
  {
    targetTrait: "DecisionQuality",
    difficulty: "medium",
    category: "Financial Decisions",
    scenario: "You need a laptop for studies. You find one that exceeds your budget but has high-end gaming specs you don't strictly need. What do you decide?",
    options: [
      {
        key: "A",
        text: "Buy a mid-range model that fits your budget and fulfills all studying requirements.",
        weights: { DecisionQuality: 3, Ownership: 1 }
      },
      {
        key: "B",
        text: "Buy the high-end model on credit, planning to pay it off with future part-time work.",
        weights: { DecisionQuality: -2 }
      },
      {
        key: "C",
        text: "Borrow a family member's old laptop indefinitely, restricting their usage.",
        weights: { DecisionQuality: -1, Teamwork: -1 }
      },
      {
        key: "D",
        text: "Delay the purchase, hoping the price drops, even if it delays your studies.",
        weights: { DecisionQuality: -1 }
      }
    ]
  },
  {
    targetTrait: "DecisionQuality",
    difficulty: "hard",
    category: "Time Management",
    scenario: "You have an important certification exam tomorrow morning. A close friend invites you to a rare reunion dinner tonight. What do you do?",
    options: [
      {
        key: "A",
        text: "Decline the dinner, explain the exam importance, and offer to meet them the next day.",
        weights: { DecisionQuality: 3, Ownership: 2, Communication: 1 }
      },
      {
        key: "B",
        text: "Attend the dinner but leave early, planning to study late into the night.",
        weights: { DecisionQuality: -1, Resilience: -1 }
      },
      {
        key: "C",
        text: "Go to the dinner and skip the exam, planning to retake it later.",
        weights: { DecisionQuality: -3, Ownership: -2 }
      },
      {
        key: "D",
        text: "Ask your friend to postpone the dinner for the entire group so you can attend.",
        weights: { DecisionQuality: -1, Communication: -1 }
      }
    ]
  },
  // 9. Learning Agility
  {
    targetTrait: "LearningAgility",
    difficulty: "medium",
    category: "Responsibilities",
    scenario: "Your community center switches to a complicated new digital room-booking software. How do you respond?",
    options: [
      {
        key: "A",
        text: "Watch training guides, practice using it, and teach other members who are struggling.",
        weights: { LearningAgility: 3, Teamwork: 2 }
      },
      {
        key: "B",
        text: "Avoid booking rooms, hoping someone else will do it for you.",
        weights: { LearningAgility: -2, Ownership: -1 }
      },
      {
        key: "C",
        text: "Complain about the change and ask the director to go back to paper charts.",
        weights: { LearningAgility: -2, Adaptability: -2 }
      },
      {
        key: "D",
        text: "Use only the basic features without trying to understand the rest of the application.",
        weights: { LearningAgility: 1 }
      }
    ]
  },
  {
    targetTrait: "LearningAgility",
    difficulty: "hard",
    category: "Unexpected Problems",
    scenario: "You take over management of a local food pantry. The current tracking system is highly inefficient. What do you do?",
    options: [
      {
        key: "A",
        text: "Analyze the current system, research modern inventory models, and implement a streamlined format.",
        weights: { LearningAgility: 3, CriticalThinking: 2, Ownership: 2 }
      },
      {
        key: "B",
        text: "Continue using the current system, thinking it is too difficult to learn something new.",
        weights: { LearningAgility: -3, Adaptability: -2 }
      },
      {
        key: "C",
        text: "Hire an expensive consultant to solve the problem without you learning how it works.",
        weights: { LearningAgility: -1, DecisionQuality: -1 }
      },
      {
        key: "D",
        text: "Make small random tweaks without researching proper inventory management.",
        weights: { LearningAgility: -1 }
      }
    ]
  },
  // 10. Emotional Regulation
  {
    targetTrait: "EmotionalRegulation",
    difficulty: "medium",
    category: "Conflict Resolution",
    scenario: "An aggressive driver cut you off in traffic, almost causing a collision, and rudely gestured at you. What is your reaction?",
    options: [
      {
        key: "A",
        text: "Take a deep breath, keep your distance from their car, and focus on safe driving.",
        weights: { EmotionalRegulation: 3, DecisionQuality: 2 }
      },
      {
        key: "B",
        text: "Honk your horn repeatedly and tailgate them to show your anger.",
        weights: { EmotionalRegulation: -3, DecisionQuality: -2 }
      },
      {
        key: "C",
        text: "Roll down your window and shout matching insults back at them.",
        weights: { EmotionalRegulation: -3, Communication: -2 }
      },
      {
        key: "D",
        text: "Feel extremely stressed and stop at a rest station to calm down before continuing.",
        weights: { EmotionalRegulation: 2, Resilience: 1 }
      }
    ]
  },
  {
    targetTrait: "EmotionalRegulation",
    difficulty: "hard",
    category: "Unexpected Problems",
    scenario: "A family member accidentally knocks over a cup of coffee, ruining a hand-crafted notebook you spent hours making. What do you do?",
    options: [
      {
        key: "A",
        text: "Acknowledge it was an accident, accept their apology, and see what can be salvaged.",
        weights: { EmotionalRegulation: 3, Teamwork: 2, Resilience: 1 }
      },
      {
        key: "B",
        text: "Yell at them for being careless and demand that they recreate it for you.",
        weights: { EmotionalRegulation: -3, Communication: -2 }
      },
      {
        key: "C",
        text: "Storm out of the room, slamming the door, and refuse to talk to them for the rest of the day.",
        weights: { EmotionalRegulation: -3 }
      },
      {
        key: "D",
        text: "Quietly clean it up without saying anything, but ignore them for a few hours.",
        weights: { EmotionalRegulation: 0, Teamwork: -1 }
      }
    ]
  },
  // 11. Learning Agility (Extra)
  {
    targetTrait: "LearningAgility",
    difficulty: "medium",
    category: "Unexpected Problems",
    scenario: "You are asked to use a new software tool at work, but the training manual is missing and the deadline is tight. What do you do?",
    options: [
      { key: "A", text: "Look for online tutorials and start experimenting with the tool immediately.", weights: { LearningAgility: 3, Resilience: 1 } },
      { key: "B", text: "Complain to your manager and wait until the manual is provided.", weights: { LearningAgility: -2, Ownership: -1 } },
      { key: "C", text: "Try to click around randomly without any structured approach, hoping it works.", weights: { LearningAgility: 0, CriticalThinking: -1 } },
      { key: "D", text: "Delegate the task to a colleague who has used similar tools before.", weights: { LearningAgility: -1, Teamwork: -1 } }
    ]
  },
  // 12. Critical Thinking (Extra)
  {
    targetTrait: "CriticalThinking",
    difficulty: "hard",
    category: "Decision Making",
    scenario: "You have two conflicting pieces of data for a major project. One comes from a trusted colleague, the other from an automated system. How do you resolve this?",
    options: [
      { key: "A", text: "Investigate the raw data sources to understand why the discrepancy exists.", weights: { CriticalThinking: 3, DecisionQuality: 2 } },
      { key: "B", text: "Trust your colleague, as human intuition is usually better than machines.", weights: { CriticalThinking: -2, DecisionQuality: -1 } },
      { key: "C", text: "Trust the automated system, as it cannot make human errors.", weights: { CriticalThinking: -1, DecisionQuality: -1 } },
      { key: "D", text: "Average the two numbers and use that to move forward quickly.", weights: { CriticalThinking: -2, DecisionQuality: -2 } }
    ]
  },
  // 13. Teamwork (Extra)
  {
    targetTrait: "Teamwork",
    difficulty: "medium",
    category: "Cooperation",
    scenario: "Your team is falling behind on a group presentation. One member is struggling with their portion. What is your response?",
    options: [
      { key: "A", text: "Offer to review their work and help them brainstorm solutions.", weights: { Teamwork: 3, Communication: 1 } },
      { key: "B", text: "Do their portion for them so the team doesn't fail.", weights: { Teamwork: 1, Ownership: 1, CriticalThinking: -1 } },
      { key: "C", text: "Report them to the group leader for slowing everyone down.", weights: { Teamwork: -2, Communication: -1 } },
      { key: "D", text: "Focus only on your own section and let them figure it out.", weights: { Teamwork: -3, Ownership: -1 } }
    ]
  },
  // 14. Integrity (Extra)
  {
    targetTrait: "Integrity",
    difficulty: "easy",
    category: "Ethics",
    scenario: "You find a USB drive on the floor of your office labeled 'Confidential Salaries'. What do you do?",
    options: [
      { key: "A", text: "Hand it directly to the HR department or IT security without plugging it in.", weights: { Integrity: 3, DecisionQuality: 2 } },
      { key: "B", text: "Plug it in just to see who it belongs to, then return it.", weights: { Integrity: -1, DecisionQuality: -2 } },
      { key: "C", text: "Leave it there; it's not your problem.", weights: { Integrity: 0, Ownership: -1 } },
      { key: "D", text: "Plug it in and read the salaries out of curiosity.", weights: { Integrity: -3, Ownership: -2 } }
    ]
  },
  // 15. Resilience (Extra)
  {
    targetTrait: "Resilience",
    difficulty: "hard",
    category: "Unexpected Problems",
    scenario: "You've been working on a complex puzzle for days, and someone accidentally knocks it off the table, shattering it. How do you react?",
    options: [
      { key: "A", text: "Take a deep breath and start sorting the pieces again.", weights: { Resilience: 3, EmotionalRegulation: 2 } },
      { key: "B", text: "Yell at the person who knocked it over and give up.", weights: { Resilience: -3, EmotionalRegulation: -3 } },
      { key: "C", text: "Sweep it into the trash angrily.", weights: { Resilience: -2, EmotionalRegulation: -2 } },
      { key: "D", text: "Walk away for a bit, then ask the person to help you rebuild it.", weights: { Resilience: 2, EmotionalRegulation: 1, Teamwork: 1 } }
    ]
  },
  // 16. Communication (Extra)
  {
    targetTrait: "Communication",
    difficulty: "medium",
    category: "Conflict Resolution",
    scenario: "A client misunderstands an email you sent and is now very angry. How do you handle it?",
    options: [
      { key: "A", text: "Call them immediately to clarify the misunderstanding and apologize for the confusion.", weights: { Communication: 3, EmotionalRegulation: 1 } },
      { key: "B", text: "Send another email pointing out exactly where they misread your original message.", weights: { Communication: -2, EmotionalRegulation: -1 } },
      { key: "C", text: "Ignore the email until they calm down.", weights: { Communication: -3, Resilience: -1 } },
      { key: "D", text: "Forward the email to your boss to handle.", weights: { Communication: -1, Ownership: -2 } }
    ]
  },
  // 17. Decision Quality (Extra)
  {
    targetTrait: "DecisionQuality",
    difficulty: "medium",
    category: "Financial Decisions",
    scenario: "You are given a $5,000 budget to upgrade your team's equipment, but requests total $8,000. How do you decide?",
    options: [
      { key: "A", text: "Evaluate which upgrades will have the highest impact on team productivity and prioritize those.", weights: { DecisionQuality: 3, CriticalThinking: 2 } },
      { key: "B", text: "Buy the cheapest items first until the budget runs out.", weights: { DecisionQuality: -2, CriticalThinking: -1 } },
      { key: "C", text: "Divide the money equally, even if it means some items can't be bought.", weights: { DecisionQuality: -1, CriticalThinking: 0 } },
      { key: "D", text: "Spend it all on the most expensive item to ensure at least one person is happy.", weights: { DecisionQuality: -3 } }
    ]
  },
  // 18. Adaptability (Extra)
  {
    targetTrait: "Adaptability",
    difficulty: "hard",
    category: "Unexpected Problems",
    scenario: "Your flight for an important family event is cancelled at the last minute due to weather. What is your immediate response?",
    options: [
      { key: "A", text: "Immediately search for alternative flights, trains, or driving options.", weights: { Adaptability: 3, Resilience: 2 } },
      { key: "B", text: "Complain to the airline staff and demand they fix the weather.", weights: { Adaptability: -2, EmotionalRegulation: -3 } },
      { key: "C", text: "Go home and cancel your attendance entirely.", weights: { Adaptability: -2, Resilience: -2 } },
      { key: "D", text: "Wait at the airport and hope another flight opens up naturally.", weights: { Adaptability: 0, CriticalThinking: -1 } }
    ]
  },
  // 19. Ownership (Extra)
  {
    targetTrait: "Ownership",
    difficulty: "medium",
    category: "Responsibilities",
    scenario: "You are leading a volunteer project and the main supplier backs out a week before the event. What do you do?",
    options: [
      { key: "A", text: "Communicate the issue to the team immediately and start calling backup suppliers.", weights: { Ownership: 3, Communication: 2 } },
      { key: "B", text: "Blame the supplier and tell the volunteers the event is likely cancelled.", weights: { Ownership: -2, Resilience: -1 } },
      { key: "C", text: "Try to handle it entirely on your own without telling anyone to avoid panic.", weights: { Ownership: 1, Communication: -2, Teamwork: -1 } },
      { key: "D", text: "Hope that the supplier changes their mind and wait a few days.", weights: { Ownership: -3, DecisionQuality: -2 } }
    ]
  },
  // 20. Emotional Regulation (Extra)
  {
    targetTrait: "EmotionalRegulation",
    difficulty: "easy",
    category: "Trust",
    scenario: "A friend shares a secret of yours with someone else by accident. They apologize profusely. How do you react?",
    options: [
      { key: "A", text: "Express your disappointment calmly but accept their apology, discussing boundaries.", weights: { EmotionalRegulation: 3, Communication: 2 } },
      { key: "B", text: "Yell at them and tell everyone a secret of theirs in retaliation.", weights: { EmotionalRegulation: -3, Integrity: -3 } },
      { key: "C", text: "Pretend it doesn't bother you but secretly cut them off.", weights: { EmotionalRegulation: -1, Communication: -2 } },
      { key: "D", text: "Tell them it's fine and let them continue sharing your secrets.", weights: { EmotionalRegulation: -2, Integrity: -1 } }
    ]
  }
];

// Initialize templates on database import
inMemoryDb.questionTemplates.push(
  ...SEED_TEMPLATES.map((t, idx) => ({
    id: `temp-q-${idx + 1}`,
    ...t
  }))
);
