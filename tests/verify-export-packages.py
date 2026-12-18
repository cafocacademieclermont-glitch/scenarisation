"""Check actual OOXML packages and optionally PDFs, without Office dependencies."""
import pathlib
import subprocess
import sys
import xml.etree.ElementTree as ET
import zipfile

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "export-verification")
ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
for scope in ("full", "students"):
    for extension in ("docx", "xlsx"):
        with zipfile.ZipFile(root / f"{scope}.{extension}") as archive:
            assert archive.testzip() is None
            parts = {name: ET.fromstring(archive.read(name)) for name in archive.namelist()
                     if name.endswith((".xml", ".rels"))}
            assert "[Content_Types].xml" in parts
            assert "_rels/.rels" in parts
            text = " ".join(" ".join(part.itertext()) for part in parts.values())
            assert "Consigne publique" in text
            assert "Autre consigne" not in text
            if scope == "students":
                assert not any(term in text for term in ("Note interne", "Note séance", "unknown-id"))
            else:
                assert "Note interne" in text
            if extension == "xlsx":
                sheets = [s.get("name") for s in parts["xl/workbook.xml"].findall(".//s:sheet", ns)]
                assert sheets == (["Scénario", "Chronologie", "Séances", "Analyse"] if scope == "full" else ["Consignes élèves"])
                if scope == "full":
                    cell = parts["xl/worksheets/sheet2.xml"].find(".//s:c[@r='G2']/s:v", ns)
                    assert cell is not None and cell.text == "15"
        print(f"{scope}.{extension}: archive and content verified")
    if "--pdf" in sys.argv:
        pdf = root / f"{scope}-browser.pdf"
        text = subprocess.check_output(["pdftotext", str(pdf), "-"], text=True)
        assert "Consigne publique" in text and "Autre consigne" not in text
        if scope == "students":
            assert not any(term in text for term in ("Note interne", "Note séance", "unknown-id"))
        else:
            assert "Note interne" in text
        print(f"{pdf.name}: extracted text verified")
