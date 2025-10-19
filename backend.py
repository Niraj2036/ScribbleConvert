from flask import Flask, request, jsonify
from pdf2image import convert_from_path
from PIL import Image
import requests
import base64
import os
from io import BytesIO
from weasyprint import HTML
import tempfile
from urllib.parse import urlparse
from flask_cors import CORS
import cloudinary
import cloudinary.uploader
from docx import Document
from bs4 import BeautifulSoup

# ==============================
# 🌐 Flask & CORS
# ==============================
app = Flask(__name__)
CORS(app)

# ==============================
# 🔐 Gemini Config
# ==============================
GEMINI_API_KEY = "ENTER_GEMINI_API_KEY_HERE"
GEMINI_URL = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent?key={GEMINI_API_KEY}"
HEADERS = {"Content-Type": "application/json"}

# ==============================
# ☁️ Cloudinary Config
# ==============================
cloudinary.config(
    cloud_name="dyl2ptmmp",
    api_key="213394372734892",
    api_secret="Qh6l_lYLhoAf6HsnGHUXLd4bUmI"
)

# ==============================
# 📝 Prompts
# ==============================
DIGITIZE_PROMPT = """
You are an expert document digitizer. Analyze the provided image of a single document page.
Your task is to generate a block of HTML code that accurately digitizes its content.
1. Transcribe the text perfectly.
2. Replicate the page's layout (columns, paragraphs, lists, headings) using HTML tags.
3. Correct obvious spelling mistakes for clarity but preserve the original phrasing.
4. Where required construct tables, also maintain heading hierarchy when necessary.
Your output must be ONLY the HTML code for the content. Do NOT include <!DOCTYPE html>, <html>, <head>, or <body> tags.
"""

POLISH_PROMPT = """
You are an expert document formatter and digitizer.
Analyze the full HTML content of a multi-page document.
1. Correct any OCR or formatting errors.
2. Ensure proper heading hierarchy (h1, h2, h3, etc.).
3. Make sure tables, lists, and paragraphs are properly structured.
4. Maintain the original layout and readability.
5. Check if anything needs tables or structure improvement.
6. Output ONLY the final polished HTML content without <html>, <head>, <body> tags.
"""

# ==============================
# 🧰 Helper functions
# ==============================
def download_file_if_url(path_or_url):
    """Download file if it's a URL and return local path."""
    if path_or_url.startswith("http://") or path_or_url.startswith("https://"):
        r = requests.get(path_or_url)
        r.raise_for_status()
        filename = os.path.basename(urlparse(path_or_url).path) or "temp_file"
        temp_path = os.path.join(tempfile.gettempdir(), filename)
        with open(temp_path, "wb") as f:
            f.write(r.content)
        return temp_path
    return path_or_url

def call_gemini(prompt_text, image_base64=None):
    """Send text/image to Gemini and return clean HTML."""
    parts = [{"text": prompt_text}]
    if image_base64:
        parts.append({"inline_data": {"mime_type": "image/png", "data": image_base64}})
    payload = {"contents": [{"parts": parts}]}
    r = requests.post(GEMINI_URL, headers=HEADERS, json=payload)
    r.raise_for_status()
    text = r.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
    # Clean Markdown fences
    if text.startswith("```html"):
        text = text[7:-3].strip()
    elif text.startswith("```"):
        text = text[3:-3].strip()
    return text

def html_to_docx(html_content, output_path):
    """Convert simple HTML to DOCX using python-docx"""
    doc = Document()
    soup = BeautifulSoup(html_content, "html.parser")
    for elem in soup.descendants:
        if elem.name == "h1":
            doc.add_heading(elem.get_text(), level=1)
        elif elem.name == "h2":
            doc.add_heading(elem.get_text(), level=2)
        elif elem.name == "h3":
            doc.add_heading(elem.get_text(), level=3)
        elif elem.name == "p":
            doc.add_paragraph(elem.get_text())
        elif elem.name == "li":
            doc.add_paragraph(elem.get_text(), style="List Bullet")
        elif elem.name == "table":
            rows = elem.find_all("tr")
            if rows:
                table = doc.add_table(rows=0, cols=len(rows[0].find_all(["td","th"])))
                for r in rows:
                    cells = r.find_all(["td","th"])
                    row_cells = table.add_row().cells
                    for i, cell in enumerate(cells):
                        row_cells[i].text = cell.get_text()
    doc.save(output_path)

# ==============================
# 🚀 Main API
# ==============================
@app.route("/digitize", methods=["POST"])
def digitize():
    print("Digitizing...")
    data = request.get_json()
    if not data:
        return jsonify({"error": "Missing JSON body"}), 400

    pdf_path = data.get("pdf_path")
    image_path = data.get("image_path")
    image_filenames = []
    temp_files = []

    # Handle PDF
    if pdf_path:
        local_pdf_path = download_file_if_url(pdf_path)
        if local_pdf_path != pdf_path: temp_files.append(local_pdf_path)
        poppler_path = r"C:/Users/niraj/Downloads/Release-25.07.0-0/poppler-25.07.0/Library/bin"  # adjust
        pages = convert_from_path(local_pdf_path, dpi=200, poppler_path=poppler_path)
        for i, page in enumerate(pages):
            img_name = f"temp_page_{i+1}.png"
            page.save(img_name, "PNG")
            image_filenames.append(img_name)

    # Handle single image
    elif image_path:
        local_image_path = download_file_if_url(image_path)
        if local_image_path != image_path: temp_files.append(local_image_path)
        image_filenames.append(local_image_path)
    else:
        return jsonify({"error": "Either pdf_path or image_path must be provided"}), 400

    # Digitize pages
    html_blocks = []
    for fname in image_filenames:
        print(f"Processing page no. {fname}")
        with Image.open(fname) as img:
            buf = BytesIO()
            img.save(buf, format="PNG")
            img_b64 = base64.b64encode(buf.getvalue()).decode("utf-8")
        page_html = call_gemini(DIGITIZE_PROMPT, img_b64)
        html_blocks.append(page_html)

    # Merge & polish HTML
    merged_html = "\n".join(html_blocks)
    polished_html = call_gemini(POLISH_PROMPT + "\n\n" + merged_html)

    final_html = f"""
    <!DOCTYPE html>
    <html>
    <head>
    <meta charset="utf-8">
    <style>
      body {{ font-family: 'Helvetica', sans-serif; font-size: 14px; line-height: 1.6; margin: 2cm; }}
      h1, h2, h3 {{ margin-top: 1em; }}
      p {{ text-align: justify; }}
    </style>
    </head>
    <body>
    {polished_html}
    </body>
    </html>
    """

    # Generate PDF
    output_pdf = "digitized_document_polished.pdf"
    HTML(string=final_html).write_pdf(output_pdf)

    # Generate DOCX
    output_docx = "digitized_document_polished.docx"
    html_to_docx(polished_html, output_docx)

    # Upload to Cloudinary
    pdf_url = cloudinary.uploader.upload(output_pdf, resource_type="auto")["secure_url"]
    docx_url = cloudinary.uploader.upload(output_docx, resource_type="auto")["secure_url"]

    # Cleanup temp files
    for img_file in image_filenames:
        if img_file.startswith("temp_page_") and os.path.exists(img_file):
            os.remove(img_file)
    for temp_file in temp_files:
        if os.path.exists(temp_file):
            os.remove(temp_file)
    if os.path.exists(output_pdf): os.remove(output_pdf)
    if os.path.exists(output_docx): os.remove(output_docx)

    return jsonify({
        "status": "success",
        "html": polished_html,
        "pdf_url": pdf_url,
        "docx_url": docx_url
    })

# ==============================
# 🏁 Run
# ==============================
if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
a