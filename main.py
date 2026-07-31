import os
import io
from dotenv import load_dotenv

# Load environment variables from .env BEFORE importing ADK
load_dotenv()

from google.adk.cli.fast_api import get_fast_api_app
from fastapi.responses import FileResponse
from fastapi import UploadFile, File, HTTPException
from fastapi.staticfiles import StaticFiles
from pypdf import PdfReader

# Import the shared resume store so we can populate it on upload
from my_agent.resume_store import set_resume, get_resume_content

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

app = get_fast_api_app(
    agents_dir=BASE_DIR,
    session_service_uri=None,
    allow_origins=["*"],
    web=True,
)

# Mount the frontend folder for static files (CSS, JS)
app.mount("/static", StaticFiles(directory=os.path.join(BASE_DIR, "frontend")), name="static")

# Serve skillp.html at the /skillbridge URL
@app.get("/skillbridge", include_in_schema=False)
async def serve_skillbridge():
    return FileResponse(os.path.join(BASE_DIR, "frontend", "skillp.html"))


@app.post("/upload_resume")
async def upload_resume(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        if not contents:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")

        # Validate it's a PDF — search in first 1024 bytes
        # (some PDF creators prepend metadata/BOM before the %PDF header)
        if b"%PDF" not in contents[:1024]:
            raise HTTPException(
                status_code=415,
                detail="Only PDF files are supported. Please upload a .pdf version of your resume."
            )

        pdf_reader = PdfReader(io.BytesIO(contents), strict=False)
        text = ""
        for page in pdf_reader.pages:
            extracted = page.extract_text()
            if extracted:
                text += extracted + "\n"

        if not text.strip():
            raise HTTPException(
                status_code=422,
                detail="Could not extract text from this PDF. It may be image-based or password-protected. Try a text-based PDF."
            )

        # Store in shared resume store so the agent can access it
        set_resume(text, filename=file.filename)

        print(f"[OK] Resume uploaded: {file.filename} ({len(pdf_reader.pages)} pages)")
        print(f"[Preview] {text[:300]}")

        return {
            "message": "Resume uploaded successfully",
            "filename": file.filename,
            "pages": len(pdf_reader.pages),
            "resume_text": text,          # Full text for frontend injection
            "text_preview": text[:300]
        }

    except HTTPException:
        raise
    except Exception as e:
        print(f"[ERROR] Upload failed: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to read PDF: {str(e)}")


# Endpoint to retrieve stored resume text (for frontend to fetch on demand)
@app.get("/resume_text", include_in_schema=False)
async def get_resume_text():
    result = get_resume_content()
    if result["status"] == "no_resume":
        return {"resume_text": "", "available": False}
    return {"resume_text": result["resume_text"], "available": True}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", 8000)))
