# Shared in-memory resume store
# main.py writes here after PDF extraction
# agent.py reads here via the get_resume_content tool

_resume_text: str = ""
_resume_filename: str = ""


def set_resume(text: str, filename: str = "") -> None:
    """Store extracted resume text (called from main.py after upload)."""
    global _resume_text, _resume_filename
    _resume_text = text.strip()
    _resume_filename = filename


def get_resume_content() -> dict:
    """
    Retrieve the user's uploaded resume content.
    Call this tool whenever the user asks about their resume, projects,
    skills, or wants interview questions based on their background.
    Returns the full resume text so you can tailor your coaching advice.
    """
    if not _resume_text:
        return {
            "status": "no_resume",
            "message": "No resume has been uploaded yet. Please ask the user to upload their CV/Resume using the Upload button in the Search section."
        }
    return {
        "status": "ok",
        "filename": _resume_filename,
        "resume_text": _resume_text
    }
