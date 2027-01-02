"""Pack only referenced, managed article images. Never write to the source tree."""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import sys
from tempfile import NamedTemporaryFile

from PIL import Image, __version__, features

ROOT = Path(__file__).resolve().parents[1]
VERSION = (sha256(Path(__file__).read_bytes()).hexdigest(), __version__,
           features.version('webp'), features.version('jpg'), features.version('libjpeg_turbo'))
NAME = re.compile(r'[0-9a-f]{24}\.(?:png|jpe?g|gif|webp|avif)')


def digest(data):
    return sha256(data).hexdigest()


def atomic_write(path, data):
    with NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        tmp.write(data)
    Path(tmp.name).replace(path)


def ordinary_png(data):
    # Pillow may ignore unknown colour chunks or downsample 16-bit RGB on open.
    if data[24] > 8:
        return False
    offset = 8
    while offset < len(data):
        chunk = data[offset + 4:offset + 8]
        if chunk not in {b'IHDR', b'PLTE', b'tRNS', b'pHYs', b'gAMA', b'sRGB', b'IDAT', b'IEND'}:
            return False
        offset += 12 + int.from_bytes(data[offset:offset + 4], 'big')
    return True


def candidate(data, suffix):
    """Return an equivalence key and optional smaller, verified WebP bytes."""
    if suffix not in ('.png', '.jpg', '.jpeg'):
        return None, None
    with Image.open(BytesIO(data)) as image:
        png = image.format == 'PNG'
        if (image.format not in ('PNG', 'JPEG') or image.mode not in ('RGB', 'RGBA', 'L', 'LA', 'P')
                or getattr(image, 'is_animated', False)
                or 'icc_profile' in image.info or 'exif' in image.info):
            return None, None
        if png and (not ordinary_png(data) or max(image.size) > 16383
                    or ('gamma' in image.info and 'srgb' not in image.info)
                    or image.info.get('gamma', 0.45455) != 0.45455
                    or image.info.get('srgb', 0) != 0):
            return None, None
        rgba = image.convert('RGBA')
        pixels = digest(rgba.tobytes())
        key = f'{image.size}:{image.info.get("srgb")}:{image.info.get("gamma")}:{pixels}'
        if not png:
            return key, None
        buf = BytesIO()
        rgba.save(buf, 'WEBP', lossless=True, exact=True, quality=85, method=4)
        encoded = buf.getvalue()
        if len(encoded) >= len(data):
            return key, None
        with Image.open(BytesIO(encoded)) as check:
            if check.size != image.size or digest(check.convert('RGBA').tobytes()) != pixels:
                return key, None
        return key, encoded


def cached_candidate(cache, source, data, original):
    # Include the complete input digest and codec versions, independent of filename.
    token = digest(json.dumps([VERSION, original, source.suffix]).encode())
    record = cache / (token + '.json')
    webp = cache / (token + '.webp')
    try:
        saved = json.loads(record.read_bytes())
        key, output = saved['key'], saved['output']
        path = source if original == output else webp
        if (saved['checksum'] == digest(json.dumps([token, key, output]).encode())
                and (path == source or digest(path.read_bytes()) == output)):
            return key, output, path, True
    except (OSError, ValueError, TypeError, KeyError):
        pass
    key, encoded = candidate(data, source.suffix)
    output, path = original, source
    if encoded is not None:
        output, path = digest(encoded), webp
        atomic_write(webp, encoded)
    checksum = digest(json.dumps([token, key, output]).encode())
    atomic_write(record, json.dumps(dict(key=key, output=output, checksum=checksum)).encode())
    return key, output, path, False


def pack(names, assets, cache, public):
    cache.mkdir(parents=True, exist_ok=True)
    public.mkdir(parents=True, exist_ok=True)
    groups, choices = {}, {}
    hits = total = 0
    for name in sorted(set(names)):
        if not NAME.fullmatch(name):
            raise ValueError(f'Invalid managed image name: {name}')
        source = assets / name
        data = source.read_bytes()
        original = digest(data)
        if original[:24] != source.stem:
            raise ValueError(f'Image digest mismatch: {name}')
        key, output, path, hit = cached_candidate(cache, source, data, original)
        hits += hit
        total += len(data)
        # Recompute winners from this build only, including on a fully warm cache.
        group = key or original
        groups[name] = group
        choice = (path.stat().st_size, output, path)
        if group not in choices or choice < choices[group]:
            choices[group] = choice

    winners, published = {}, {}
    for group, (_, output, path) in choices.items():
        filename = output[:24] + path.suffix
        winners[group] = filename
        data = path.read_bytes()
        if digest(data) != output or published.setdefault(filename, output) != output:
            raise ValueError(f'Image changed or digest collision: {filename}')
        (public / filename).write_bytes(data)
    return dict(files={name: winners[group] for name, group in groups.items()},
                hits=hits, before=total, after=sum((public / f).stat().st_size for f in published))


if __name__ == '__main__':
    result = pack(json.load(sys.stdin), ROOT / 'docs/generated/assets',
                  ROOT / '.cache/article-images', Path(sys.argv[1]))
    print(json.dumps(result))
