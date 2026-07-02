from fpdf import FPDF
import markdown

with open(r'e:\ThreatNexus\Heimdall_Portfolio_Guide.md', 'r', encoding='utf-8') as f:
    text = f.read()

html = markdown.markdown(text)

pdf = FPDF()
pdf.add_page()
pdf.write_html(html)
pdf.output(r'e:\ThreatNexus\Heimdall_Portfolio_Guide.pdf')
