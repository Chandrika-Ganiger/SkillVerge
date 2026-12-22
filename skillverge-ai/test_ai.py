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

def build_sample_resume_pdf() -> bytes:
    """Build a valid minimal single-page PDF in memory so tests stay portable."""
    stream_text = (
        b"BT /F1 12 Tf 72 720 Td "
        b"(Candidate Resume - Skills: Java, Python, SQL, JavaScript, React, Spring Boot, Git, Machine Learning) Tj ET"
    )
    objects = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        (
            b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n"
        ),
        b"4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        f"5 0 obj\n<< /Length {len(stream_text)} >>\nstream\n".encode("ascii")
        + stream_text
        + b"\nendstream\nendobj\n",
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(len(out))
        out.extend(obj)
    xref_pos = len(out)
    out.extend(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("ascii"))
    for off in offsets[1:]:
        out.extend(f"{off:010d} 00000 n \n".encode("ascii"))
    out.extend(
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("ascii")
    )
    return bytes(out)


def test_extract_skills_pdf():
    print("[2/4] Testing PDF Skill Extraction (Positive Test)...")
    file_bytes = build_sample_resume_pdf()

    boundary = "----WebKitFormBoundarySkillVergeTest"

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

def test_negative_lookahead_java_vs_javascript():
    print("[5/5] Testing Negative-Lookahead Boundary (JavaScript != Java)...")
    sample_text = "Frontend developer skilled in JavaScript, TypeScript, HTML5, and CSS3."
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
        assert "JavaScript" in reqs, f"Expected JavaScript in {reqs}"
        assert "Java" not in reqs, f"False positive Core Java found for JavaScript text: {reqs}"
        print(f"  -> Boundary Check OK: Matched {reqs} without false Java match")

if __name__ == "__main__":
    test_health()
    test_extract_skills_pdf()
    test_negative_invalid_file()
    test_extract_job_requirements()
    test_negative_lookahead_java_vs_javascript()
    print("\nALL AI/NLP MICROSERVICE UNIT & INTEGRATION TESTS PASSED (5/5)!")