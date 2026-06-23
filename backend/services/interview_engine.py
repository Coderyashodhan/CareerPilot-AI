import random
import re


QUESTION_BANK = {
    "hr": [
        "Tell me about yourself.",
        "Why do you want this role?",
        "What are your strengths and weaknesses?",
        "Describe a time you handled pressure.",
        "Where do you see yourself in five years?",
    ],
    "technical": [
        "Explain the difference between an array and a linked list.",
        "How would you design a REST API for a job tracker?",
        "What happens when you enter a URL in the browser?",
        "Explain SQL joins with examples.",
        "How do you debug a slow application?",
    ],
    "behavioral": [
        "Tell me about a time you solved a difficult problem.",
        "Describe a conflict in a team and how you handled it.",
        "Give an example of a time you showed ownership.",
        "Tell me about a failure and what you learned.",
        "Describe a time you had to learn something quickly.",
    ],
}

TECHNICAL_KEYWORDS = [
    "tradeoff", "complexity", "data", "api", "database", "testing",
    "security", "scalable", "performance", "edge case", "monitoring"
]

BEHAVIORAL_KEYWORDS = [
    "situation", "task", "action", "result", "learned", "impact",
    "team", "ownership", "feedback", "improved"
]


def random_question(question_type="technical"):
    q_type = (question_type or "technical").lower()
    if q_type not in QUESTION_BANK:
        q_type = "technical"
    return {
        "question_type": q_type,
        "question": random.choice(QUESTION_BANK[q_type]),
    }


def score_answer(question_type, answer):
    text = (answer or "").strip()
    lower = text.lower()
    words = re.findall(r"\w+", lower)
    word_count = len(words)

    score = 0
    feedback = []

    if word_count >= 120:
        score += 35
    elif word_count >= 70:
        score += 26
    elif word_count >= 35:
        score += 16
    else:
        score += 6
        feedback.append("Add more detail. Aim for 70-120 words with clear examples.")

    keywords = BEHAVIORAL_KEYWORDS if question_type == "behavioral" else TECHNICAL_KEYWORDS
    hits = [keyword for keyword in keywords if keyword in lower]
    score += min(35, len(hits) * 7)

    if question_type == "behavioral":
        if all(keyword in lower for keyword in ["situation", "action", "result"]):
            score += 20
        else:
            feedback.append("Use the STAR structure: situation, task, action, result.")
    elif question_type == "hr":
        if any(word in lower for word in ["role", "company", "learn", "growth", "impact"]):
            score += 20
        else:
            feedback.append("Connect your answer to the role, company, learning, or impact.")
    else:
        if any(word in lower for word in ["complexity", "tradeoff", "edge", "test", "scale"]):
            score += 20
        else:
            feedback.append("Mention tradeoffs, edge cases, testing, or complexity.")

    if word_count > 180:
        score -= 5
        feedback.append("Trim the answer slightly so the main point lands faster.")

    score = max(0, min(100, score))
    if score >= 80:
        feedback.append("Strong answer. Keep it concise and add one measurable result if possible.")
    elif score >= 60:
        feedback.append("Good foundation. Add stronger evidence and tighter structure.")
    else:
        feedback.append("Needs more structure, keywords, and a concrete example.")

    return {
        "score": score,
        "feedback": feedback,
        "keyword_hits": hits,
        "word_count": word_count,
    }
