"""Assemble a working copy of the modern-html kit into a standalone file."""
import argparse
import re
import subprocess
from pathlib import Path


def build(mode: str, assets: Path, output: Path) -> None:
    def read(name: str) -> str:
        return (assets / name).read_text(encoding="utf-8")

    template_path = assets / f"{mode}.html"
    if output.resolve() == template_path.resolve():
        raise ValueError("Choose an output path separate from the editable template.")
    template = read(template_path.name)
    boot = read("boot.html")
    styles = read("base.css")
    if mode == "deck":
        boot = boot.replace("? t : 'light'", "? t : 'dark'")
        styles += read("deck.css")
    sources = ["core.js", "forms.js", "process.js", "field.js", f"{mode}.js", "ui.js"]
    script = "\n".join(read(name) for name in sources)
    for marker, replacement in (
        ("<!-- BOOT SCRIPT -->", boot),
        ("/* STYLES */", styles),
        ("/* SCRIPTS */", script),
    ):
        if template.count(marker) != 1:
            raise ValueError(f"Expected exactly one {marker} in {template_path}")
        template = template.replace(marker, replacement)
    for inline in re.findall(r"<script>(.*?)</script>", template, flags=re.DOTALL):
        subprocess.run(["node", "--check"], input=inline, text=True, check=True)
    output.write_text(template, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("page", "deck"))
    parser.add_argument("assets", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    build(args.mode, args.assets, args.output)
