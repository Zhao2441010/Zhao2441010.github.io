from io import BytesIO
from pathlib import Path
from random import Random
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from PIL import Image, ImageCms

from article_images import digest, pack


class ArticleImages(TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.cache = self.root / 'cache'
        self.runs = 0

    def add(self, image, fmt='PNG', **options):
        buf = BytesIO()
        image.save(buf, fmt, **options)
        data = buf.getvalue()
        name = digest(data)[:24] + '.' + fmt.lower()
        (self.root / name).write_bytes(data)
        return name

    def build(self, *names):
        self.runs += 1
        self.out = self.root / str(self.runs)
        result = pack(names, self.root, self.cache, self.out)
        self.assertEqual(set(result['files'].values()), {p.name for p in self.out.iterdir()})
        for name, published in result['files'].items():
            self.assertEqual(digest((self.out / published).read_bytes())[:24], published.split('.')[0])
            with Image.open(self.root / name) as src, Image.open(self.out / published) as dst:
                self.assertEqual(src.size, dst.size)
                self.assertEqual(src.convert('RGBA').tobytes(), dst.convert('RGBA').tobytes())
        return result

    def test_exact_alpha_incremental_and_recovery(self):
        image = Image.new('RGBA', (256, 256), (220, 110, 30, 0))
        image.putpixel((0, 0), (1, 2, 3, 255))
        a = self.add(image)
        cold = self.build(a, a)
        self.assertTrue(cold['files'][a].endswith('.webp'))
        self.assertLess(cold['after'], cold['before'])
        with patch('article_images.candidate', side_effect=AssertionError('unexpected encode')):
            self.assertEqual(self.build(a), dict(cold, hits=1))
        next(self.cache.glob('*.webp')).write_bytes(b'broken')
        self.assertEqual(self.build(a), cold)
        next(self.cache.glob('*.json')).write_bytes(b'broken')
        self.assertEqual(self.build(a), cold)
        image.putpixel((1, 1), (9, 5, 3, 100))
        b = self.add(image)
        self.assertEqual(self.build(a, b)['hits'], 1)
        with patch('article_images.VERSION', ('new',)):
            self.assertEqual(self.build(a, b)['hits'], 0)

    def test_dedup_reselects_only_current_images(self):
        rgb = Image.frombytes('RGB', (128, 128), Random(42).randbytes(128 * 128 * 3))
        jpg = self.add(rgb, 'JPEG', quality=65)
        with Image.open(self.root / jpg) as im:
            png = self.add(im.convert('RGB'))
        both = self.build(png, jpg)
        self.assertEqual(both['files'], {png: jpg, jpg: jpg})
        self.assertEqual(self.build(jpg, png), dict(both, hits=2))
        self.assertNotEqual(self.build(png)['files'][png], jpg)

    def test_metadata_animations_depth_and_larger_output(self):
        im = Image.new('RGB', (128, 128), 'orange')
        profile = ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes()
        exif = Image.Exif()
        exif[274] = 6
        protected = [
            self.add(im, icc_profile=profile), self.add(im, exif=exif),
            self.add(im, 'JPEG', exif=exif), self.add(im, 'WEBP', lossless=True),
            self.add(Image.new('I;16', im.size, 30000)),
        ]
        for fmt in ('PNG', 'GIF'):
            protected.append(self.add(im, fmt, save_all=True,
                                      append_images=[Image.new('RGB', im.size, 'blue')]))
        small = self.add(Image.frombytes('RGB', (8, 8), Random(7).randbytes(192)))
        normal = self.add(im)
        files = self.build(*protected, small, normal)['files']
        for name in protected + [small]:
            self.assertEqual(files[name], name)
        self.assertTrue(files[normal].endswith('.webp'))

    def test_wrong_digest_stops_build(self):
        name = self.add(Image.new('RGB', (128, 128)))
        (self.root / name).write_bytes(b'unexpected change')
        with self.assertRaisesRegex(ValueError, 'digest mismatch'):
            self.build(name)
