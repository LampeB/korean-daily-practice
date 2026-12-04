#!/usr/bin/env python3
"""Generate Korean MP3 clips for GitHub Pages from generic public lesson text.

All source strings are generic Korean teaching material; never collect user
answers, private progress, passwords, or authenticated API data at build time.
Use Microsoft Edge neural TTS with a gTTS fallback. Generated MP3 files and a
browser-readable manifest are published on the gh-pages branch.
"""
from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
from pathlib import Path
import tempfile

import edge_tts
from gtts import gTTS

def media_filename(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:24] + ".mp3"

async def generate_edge(text: str, dest: Path, voice: str) -> None:
    await edge_tts.Communicate(text, voice=voice, rate="-15%").save(str(dest))

def generate_google(text: str, dest: Path) -> None:
    gTTS(text=text, lang="ko", slow=False).save(str(dest))

async def build(input_path: Path, site: Path) -> None:
    src = json.loads(input_path.read_text(encoding="utf-8"))
    texts = list(dict.fromkeys(t.strip() for t in src["texts"] if t.strip()))
    assert texts and all(any("\uac00" <= ch <= "\ud7a3" for ch in t) for t in texts)
    assets = site / "audio"
    assets.mkdir(parents=True, exist_ok=True)
    semaphore = asyncio.Semaphore(3)
    manifest: dict[str, str] = {}
    failures: list[str] = []

    async def render(text: str) -> None:
        filename = media_filename(text)
        target = assets / filename
        if target.is_file() and target.stat().st_size >= 1300:
            manifest[text] = "audio/" + filename
            return
        async with semaphore:
            for attempt in range(2):
                staging = target.with_suffix(".temporary")
                try:
                    if staging.exists():
                        staging.unlink()
                    await generate_edge(text, staging, src["voice"])
                    if staging.stat().st_size < 1300:
                        raise ValueError("MP3 too short")
                    staging.replace(target)
                    manifest[text] = "audio/" + filename
                    return
                except Exception as e:
                    print(f"Edge voice unavailable ({attempt + 1}/2): {str(e)[:120]}")
                    staging.unlink(missing_ok=True)
                    await asyncio.sleep(.8 * (attempt + 1))
            try:
                # A different synthesis service, for when Edge blocks requests.
                await asyncio.to_thread(generate_google, text, staging)
                if staging.stat().st_size < 1300:
                    raise ValueError("fallback MP3 too short")
                staging.replace(target)
                manifest[text] = "audio/" + filename
            except Exception as e:
                staging.unlink(missing_ok=True)
                failures.append(text)
                print(f"No speech generated: {text[:50]} ({str(e)[:120]})")

    await asyncio.gather(*(render(text) for text in texts))
    print(f"Generated and cached {len(manifest)}/{len(texts)} Korean MP3 clips")
    if failures:
        print(f"Missing {len(failures)}: {failures[:8]}")
    if len(manifest) < len(texts):
        raise SystemExit("Audio build incomplete; do not deploy silently broken buttons.")

    # JS is loaded synchronously by the page: playback on a user click does not
    # depend on an async manifest fetch, which mobile browsers may block.
    payload = json.dumps(manifest, ensure_ascii=False, sort_keys=True).replace("<", "\\u003c")
    (site / "audio-manifest.js").write_text(
        "// Built Korean MP3 index; contains no answers or progress.\n"
        "window.KoreanAudioManifest=Object.freeze(" + payload + ");\n",
        encoding="utf-8",
    )

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, default=Path("seances/audio-texts.json"))
    parser.add_argument("--site", type=Path, required=True)
    args = parser.parse_args()
    asyncio.run(build(args.input, args.site))

if __name__ == "__main__":
    main()
