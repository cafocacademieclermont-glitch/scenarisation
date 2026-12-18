"""Check LibreOffice's actual import of generated DOCX and XLSX files."""
import pathlib
import subprocess
import sys
import xml.etree.ElementTree as ET
import zipfile

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "export-verification").resolve()
out = root / "libreoffice"
out.mkdir(exist_ok=True)
for scope in ("full", "students"):
    for source_ext, target_ext in (("docx", "odt"), ("xlsx", "ods")):
        source = root / f"{scope}.{source_ext}"
        target = out / f"{scope}.{target_ext}"
        target.unlink(missing_ok=True)
        subprocess.run(["libreoffice", f"-env:UserInstallation={(out / 'profile').as_uri()}",
                        "--headless", "--convert-to", target_ext, "--outdir", str(out), str(source)],
                       check=True, timeout=120)
        assert target.is_file() and target.stat().st_size > 0, f"Missing {target}"
        with zipfile.ZipFile(target) as archive:
            doc = ET.fromstring(archive.read("content.xml"))
            content = " ".join(doc.itertext())
            assert "Consigne publique" in content and "Autre consigne" not in content
            if scope == "students":
                assert not any(term in content for term in ("Note interne", "Note séance", "unknown-id"))
            else:
                assert "Note interne" in content
            if target_ext == "ods":
                ns = "{urn:oasis:names:tc:opendocument:xmlns:table:1.0}"
                names = [table.attrib[ns + "name"] for table in doc.iter(ns + "table")]
                assert names == (["Scénario", "Chronologie", "Séances", "Analyse"] if scope == "full" else ["Consignes élèves"])
        print(f"LibreOffice: {source.name} opened and converted correctly")
    pdf = out / f"{scope}.pdf"
    pdf.unlink(missing_ok=True)
    subprocess.run(["libreoffice", f"-env:UserInstallation={(out / 'profile').as_uri()}",
                    "--headless", "--convert-to", "pdf", "--outdir", str(out), str(root / f"{scope}.docx")],
                   check=True, timeout=120)
    assert pdf.is_file() and pdf.stat().st_size > 0
    text = subprocess.check_output(["pdftotext", str(pdf), "-"], text=True)
    assert "Consigne publique" in text and "Autre consigne" not in text
    if scope == "students":
        assert not any(term in text for term in ("Note interne", "Note séance", "unknown-id"))
    else:
        assert "Note interne" in text
