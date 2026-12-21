
#!/usr/bin/env python3

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
IMAGE_DIR = ROOT / "images"
OUTPUT = ROOT / "portfolio.json"

SUPPORTED_FORMATS = {
    ".png": "image",
    ".jpg": "image",
    ".jpeg": "image",
    ".mp4": "video",
}


def natural_sort_key(path):
    """
    Sort numbered filenames naturally:
    01, 02, 03 ... 10, 11
    """
    parts = re.split(r"(\d+)", path.as_posix().lower())

    return [
        (0, int(part)) if part.isdigit() else (1, part)
        for part in parts
    ]


def scan_files():
    files = []

    if not IMAGE_DIR.exists():
        print(f"Error: folder not found: {IMAGE_DIR}")
        return files

    for file in IMAGE_DIR.rglob("*"):
        if not file.is_file():
            continue

        # Ignore hidden files and hidden folders.
        relative_to_images = file.relative_to(IMAGE_DIR)

        if any(part.startswith(".") for part in relative_to_images.parts):
            continue

        extension = file.suffix.lower()

        if extension not in SUPPORTED_FORMATS:
            continue

        relative_path = file.relative_to(ROOT).as_posix()
        relative_folder = file.parent.relative_to(IMAGE_DIR).as_posix()

        if relative_folder == ".":
            relative_folder = ""

        files.append({
            "path": relative_path,
            "filename": file.name,
            "name": file.stem,
            "folder": relative_folder,
            "type": SUPPORTED_FORMATS[extension],
            "extension": extension.lstrip(".")
        })

    files.sort(key=lambda item: natural_sort_key(Path(item["path"])))

    return files


def main():
    files = scan_files()

    data = {
        "files": files
    }

    with OUTPUT.open("w", encoding="utf-8") as json_file:
        json.dump(data, json_file, indent=4, ensure_ascii=False)
        json_file.write("\n")

    image_count = sum(item["type"] == "image" for item in files)
    video_count = sum(item["type"] == "video" for item in files)

    print()
    print("Portfolio updated!")
    print("------------------")
    print(f"Total files: {len(files)}")
    print(f"Images:      {image_count}")
    print(f"Videos:      {video_count}")
    print()
    print(f"Manifest saved to: {OUTPUT}")


if __name__ == "__main__":
    main()
