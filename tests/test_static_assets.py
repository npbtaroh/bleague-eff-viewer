import importlib.util
from pathlib import Path
import tempfile
import unittest
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("static_export", ROOT / "tools/build_static_data.py")
export = importlib.util.module_from_spec(spec)
spec.loader.exec_module(export)


class StaticAssetTests(unittest.TestCase):
    def test_actual_pages_version_all_scripts_and_styles_and_update_changed_assets(self):
        with tempfile.TemporaryDirectory() as tmp:
            source, output = Path(tmp)/"source", Path(tmp)/"out"
            source.mkdir(); output.mkdir()
            for name in ("index.html", "calculator.html", "app.js", "calculator.js", "styles.css"):
                (source/name).write_bytes((ROOT/"eff_app/static"/name).read_bytes())
            export.copy_static_assets(source, output)
            before = (output/"index.html").read_text()
            for name in ("index.html", "calculator.html"):
                soup = BeautifulSoup((output/name).read_text(), "html.parser")
                urls = [x["src"] for x in soup.select("script[src]")] + [x["href"] for x in soup.select('link[rel=stylesheet]')]
                self.assertEqual(len(urls), 2)
                for url in urls:
                    self.assertIn("?v=", url)
                    self.assertTrue((output/url.split("?")[0]).is_file())
            export.copy_static_assets(source, output)
            self.assertEqual(before, (output/"index.html").read_text())
            with (source/"app.js").open("a") as stream: stream.write("\n// new version\n")
            export.copy_static_assets(source, output)
            self.assertNotEqual(before, (output/"index.html").read_text())
            self.assertEqual((source/"app.js").read_bytes(), (output/"app.js").read_bytes())
