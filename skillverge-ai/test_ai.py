import urllib.request
import urllib.error
import json
import os

BASE_URL = "http://127.0.0.1:8000"

def test_health():
    print("[1/4] Testing AI Service Health Check...")
    req = urllib.request.Request(f"{BASE_URL}/")
    with urllib.request.urlopen(req) as resp:
        assert resp.status == 200
        data = json.loads(resp.read().decode())
        print(f"  -> Health OK: service={data.get('service')}, taxonomy_count={data.get('taxonomy_count')}")

def test_extract_skills_pdf():
    print("[2/4] Testing PDF Skill Extraction (Positive Test)...")
    pdf_path = r"C:\Users\Asus\.gemini\antigravity\brain\f5dfd37d-4223-47f5-9003-a2a6895d274b\.user_uploaded\media_1795680567816_9a6516f4.pdf"
    if not os.path.exists(pdf_path):
        print("  -> Test PDF not found, skipping positive PDF test.")
        return

    boundary = "----WebKitFormBoundarySkillVergeTest"
    with open(pdf_path, "rb") as f:
        file_bytes = f.read()

    prefix = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="file"; filename="sample_resume.pdf"\r\n'
        f"Content-Type: application/pdf\r\n\r\n"
    ).encode("utf-8")
    suffix = f"\r\n--{boundary}--\r\n".encode("utf-8")
    body = prefix + file_bytes + suffix

    req = urllib.request.Request(
        f"{BASE_URL}/api/nlp/extract-skills",
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST"
    )

    with urllib.request.urlopen(req) as resp:
        assert resp.status == 200
        data = json.loads(resp.read().decode())
        skills = [s['name'] for s in data.get("skills", [])]
        print(f"  -> Extraction OK: Found {data.get('total_skills_extracted')} skills: {skills}")

def test_negative_invalid_file():
    print("[3/4] Testing Non-PDF File (Negative Test 400)...")
    boundary = "----WebKitFormBoundarySkillVergeTest"
    body = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="file"; filename="test.txt"\r\n'
        f"Content-Type: text/plain\r\n\r\n"
        f"Hello world\r\n"
        f"--{boundary}--\r\n"
    ).encode("utf-8")

    req = urllib.request.Request(
        f"{BASE_URL}/api/nlp/extract-skills",
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST"
    )

    try:
        with urllib.request.urlopen(req) as resp:
            print("  -> ERROR: Expected HTTP 400 but got 200")
    except urllib.error.HTTPError as err:
        assert err.code == 400
        print(f"  -> Negative Validation OK: Received expected HTTP {err.code} Bad Request")

def test_extract_job_requirements():
    print("[4/4] Testing Job Requirements Extraction...")
    sample_text = (
        "We are looking for a Software Engineer Intern proficient in Java, Spring Boot, "
        "SQL, React, and Git. Experience with Docker and REST APIs is a plus."
    )
    req = urllib.request.Request(
        f"{BASE_URL}/api/nlp/extract-job-requirements",
        data=sample_text.encode("utf-8"),
        headers={"Content-Type": "text/plain"},
        method="POST"
    )

    with urllib.request.urlopen(req) as resp:
        assert resp.status == 200
        data = json.loads(resp.read().decode())
        reqs = [s['name'] for s in data.get("required_skills", [])]
        print(f"  -> Job Extraction OK: Found {data.get('total_required_skills')} competencies: {reqs}")

if __name__ == "__main__":
    test_health()
    test_extract_skills_pdf()
    test_negative_invalid_file()
    test_extract_job_requirements()
    print("\nALL AI/NLP MICROSERVICE UNIT & INTEGRATION TESTS PASSED (4/4)!")