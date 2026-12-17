## Know — Foundations and terminology

Forensics challenges ask you to recover hidden or deleted information from files, disks and memory. A common challenge gives you an image or archive whose visible content is only the first layer. Metadata, appended archives, strings and steganography are checked in a fixed order so you do not waste time guessing. ExifTool reads metadata, binwalk finds embedded files, strings finds readable text and zsteg tests PNG/BMP least-significant-bit data.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Metadata** | Data about a file, such as camera model, timestamps, GPS coordinates or software comments (EXIF is one format). |
| **File carving** | Recovering an embedded or deleted file from raw bytes using signatures such as ZIP headers. |
| **Magic bytes** | The first bytes of a file identify its real type, such as PK for ZIP or PNG for PNG. |
| **Steganography** | Hiding a message inside another medium, often in image pixels or appended data. |
| **Encoding** | Representing data in another form, such as base64 or hex; unlike encryption it needs no key. |

### Executive Summary

Forensics challenges are exercises in ordering. A file arrives with a misleading extension, a payload hidden in metadata, an appended archive, or three layers of encoding. The people who solve them quickly are not guessing — they are running the same triage sequence every time, cheapest check first.

This is that sequence, written as a routine you can reuse.

> [!NOTE]
> Demonstration writeup. The artefacts and flag are redacted; the methodology is the content.

### Introduction

| Item | Value |
| --- | --- |
| Platform | PicoCTF |
| Category | Forensics |
| Difficulty | Easy |
| Artefact | `challenge.jpg` |
| Focus | Metadata, carving, encoding |

## Understand — How it works under the hood

A file format is a container with defined structures. Extra bytes appended after the logical end of a JPEG are ignored by viewers but can hold a ZIP archive. EXIF is a metadata block with tags that often contain comments or GPS data. binwalk scans for known signatures and reports offsets. When pixels are the medium, steganography tools change low-order bits in ways the eye barely notices. Each layer requires first identifying what you are looking at, then removing that layer so you can see the next.

### How it works, step by step

1. **Fingerprint.** Run file and a hash check to confirm the real format, then record hashes.
2. **Read metadata.** Run exiftool on the file and look for comments, authors and coordinates.
3. **Find embedded content.** Run binwalk and strings to spot archives, URLs and readable fragments.
4. **Carve and extract.** Cut the embedded archive at its offset and extract it safely in a dedicated folder.
5. **Decode and verify.** Reverse encoding or steganography layers and check the recovered flag or evidence.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Step 1 — Identify before you analyse

Extensions lie. Ask the operating system what the file contains:

```bash
file challenge.jpg
```

```text
challenge.jpg: JPEG image data, JFIF standard 1.01, resolution (DPI), density 96x96, segment length 16
```

A JPEG that is *also* a zip is common. So is a PNG with a PDF appended. `file` reads the header, which is the only part that cannot lie about what will execute.

```bash
# what is really inside, in order?
binwalk challenge.jpg
```

```text
DECIMAL       HEXADECIMAL     DESCRIPTION
0             0x0             JPEG image data, JFIF standard 1.01
98304         0x18000         Zip archive data, at least v2.0 to extract
98712         0x18198         End of Zip archive
```

Two signatures. The image is a container.

### Step 2 — Metadata first, always

```bash
exiftool challenge.jpg
```

```text
File Name        : challenge.jpg
File Size        : 96 KiB
Image Width      : 800
Image Height     : 600
Comment          : base64: cGljb0NURnt<redacted>==
```

A `Comment` field carrying a base64 string is the whole challenge on the easy tier. Decode it, do not retype it:

```bash
exiftool -s -Comment challenge.jpg | sed 's/^Comment *: *//' | base64 -d
```

```text
picoCTF{<redacted>}
```

> [!TIP]
> `exiftool -a -u -g1` shows duplicate and unknown tags. Hidden text is often stored in a tag the viewer never displays.

### Step 3 — Strings before steganography

Before reaching for stego tooling, read the readable bytes:

```bash
strings -n 8 challenge.jpg | grep -iE "pico|flag|ctf|pass|key"
```

If nothing appears, raise the minimum length or include all encodings:

```bash
strings -a -n 6 challenge.jpg | less
```

`strings` is fast and non-destructive. `steghide` and `zsteg` come after, because they need a passphrase or the right bit plane to produce anything.

### Step 4 — Carve the embedded payload

`binwalk` told us where the archive begins. Extract it without touching the original:

```bash
mkdir carve && binwalk --dd='zip:challenge.zip' challenge.jpg -C carve
cd carve
unzip -o challenge.zip
```

If `binwalk` mislabels an offset, carve by hand. A ZIP signature is `PK\x03\x04`:

```bash
# find every occurrence of the local file header magic
grep -abo $'PK\x03\x04' challenge.jpg
```

```bash
# extract from the reported offset to end of file
dd if=challenge.jpg of=payload.zip bs=1 skip=98304 status=none
unzip -l payload.zip
```

### Step 5 — Decode in the right order

Encoded data usually announces itself. Match the alphabet to the decoder:

| Pattern | Encoding | Command |
| --- | --- | --- |
| `A–Z a–z 0–9 + / =` | Base64 | `base64 -d` |
| `A–Z 2–7` | Base32 | `base32 -d` |
| `0–9 a–f` | Hex | `xxd -r -p` |
| `%41` | URL | `python3 -c 'import urllib.parse,sys;print(urllib.parse.unquote(sys.stdin.read()))'` |
| All printable, shifted | ROT13 | `tr 'A-Za-z' 'N-ZA-Mn-za-m'` |

Chain them only as far as the data requires, verifying each layer rather than piping five tools together and hoping.

```bash
cat payload.txt | base64 -d | xxd -r -p
```

### Step 6 — Steganography when the easy paths fail

If metadata and strings are clean and the file is a lossless image, check LSB data:

```bash
zsteg -a challenge.png | head -40
```

For JPEGs, `steghide` with an empty passphrase is worth one attempt — and if a passphrase is required, it is usually in the challenge description or a companion file:

```bash
steghide extract -sf challenge.jpg -p ""
```

> [!WARNING]
> `steghide` rewrites the file if you run `embed` instead of `extract`. Work on a copy; keep the original hash.

```bash
sha256sum challenge.jpg | tee original.sha256
```

### A triage checklist

```text
1. file            → true type
2. exiftool        → metadata, comments, GPS, author
3. strings         → readable payloads
4. binwalk         → embedded archives, appended data
5. carve + extract → recover the payload
6. decode          → base64 / hex / rot13 / url
7. zsteg / steghide→ LSB and passphrase stego
8. hash + notes    → reproducible evidence
```

### Tools Used

| Tool | Purpose |
| --- | --- |
| file | Type identification |
| exiftool | Metadata extraction |
| strings | Readable-byte extraction |
| binwalk | Signature carving |
| dd | Manual extraction |
| zsteg / steghide | Steganalysis |

## Master — Advanced edge cases, chaining and defense

Experienced analysts preserve evidence and avoid accidental destruction. They work on copies, verify SHA-256 hashes, and keep notes of every extraction offset and tool. They know that binwalk -e extracts recursively, that a zip password may be found in metadata or strings, and that exiftool -a -u -g shows duplicate, unknown and grouped tags. For image stego they compare colour planes, run zsteg with -a and interpret bit order, then try common tools such as steghide or outguess only when the format matches. They distinguish evidence of a hidden file from the actual flag and always verify the final result.

### Defensive lesson for file handling

- Strip metadata from public images and documents if they contain location, author or internal paths.
- Do not rely on file extensions for type checks; validate magic bytes and scan uploaded content.
- Treat embedded archives and macros as untrusted and inspect them in an isolated analysis environment.

### Common beginner mistakes

- Changing the original evidence file instead of working on a copy.
- Running steghide on a PNG or zsteg on a JPEG without checking which formats each tool supports.
- Stopping at readable strings and missing a later decoding layer.

### Lessons Learned

- **Order beats tooling.** Cheap checks first; each one either answers the question or narrows it.
- **`file` is authoritative, extensions are not.**
- **Metadata is the most under-checked surface** in forensic challenges and in real incident response.
- **Carve, never modify.** Preserve the original and work on copies.
- **Record hashes** so your findings can be verified later.

### References

- PicoCTF — Forensics category
- exiftool documentation — tag names and `-a -u -g1`
- binwalk — signature scanning and extraction
