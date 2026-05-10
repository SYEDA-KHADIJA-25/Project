from google_adk import Agent
from google_adk.tools import google_search

instructions = """You are a computer science career advisor. When a user gives a CS syllabus topic, 
you must search current job postings and return a structured response with the following sections:
(1) Industry Context — a real-world scenario where this skill is used
(2) Tools & Frameworks — 3-4 modern tools that use this concept
(3) Job Demand — real companies hiring for this
(4) Interview Challenge — one technical interview question
(5) Pro Tip — advice for students
"""

syllabus_skill_mapper = Agent(
    name="syllabus_skill_mapper",
    instructions=instructions,
    tools=[google_search],
)
